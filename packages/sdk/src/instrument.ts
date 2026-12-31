import { gemini } from "./providers/gemini";
import type { InferenceLog, Provider } from "./types";
import { getContext } from "./context";

const PROVIDERS: Provider[] = [gemini];
const PREVIEW_LENGTH = 200;

type OnLog = (log: Omit<InferenceLog, "app">) => void;

/** Replaces the global fetch with one that also watches AI calls. */
export function instrumentFetch(onLog: OnLog) {
    const originalFetch = globalThis.fetch;

    globalThis.fetch = async (input, init) => {
        const url = new URL(input instanceof Request ? input.url : input);
        const provider = PROVIDERS.find((item) => item.matchModel(url));
        const model = provider?.matchModel(url);
        if (!provider || !model) return originalFetch(input, init);

        const context = getContext();
        const startedAt = new Date();
        const start = performance.now();
        const elapsed = () => Math.round(performance.now() - start);
        const decoder = new TextDecoder();
        let body = "";
        let ttftMs: number | undefined;
        let finished = false;

        const finish = (status: InferenceLog["status"], errorType?: string, error?: unknown) => {
            if (finished) return;
            finished = true;

            // A problem in our logging must never break the app.
            try {
                const output = safely(() => provider.readOutput(body));
                const requestBody = init?.body;
                onLog({
                    id: crypto.randomUUID(),
                    ...context,
                    provider: provider.name,
                    model,
                    status,
                    errorType,
                    errorMessage: output?.errorMessage ?? (error instanceof Error ? error.message : undefined),
                    inputTokens: output?.inputTokens,
                    outputTokens: output?.outputTokens,
                    latencyMs: elapsed(),
                    ttftMs,
                    inputPreview:
                        typeof requestBody === "string"
                            ? safely(() => provider.readInput(requestBody))?.slice(0, PREVIEW_LENGTH)
                            : undefined,
                    outputPreview: output?.text.slice(0, PREVIEW_LENGTH) || undefined,
                    startedAt: startedAt.toISOString(),
                });
            } catch (problem) {
                console.warn("Coldpress could not record a call:", problem);
            }
        };

        const fail = (error: unknown) => {
            const stopped = init?.signal?.aborted;
            if (stopped) finish("cancelled");
            else finish("error", error instanceof Error ? error.name : "unknown", error);
        };

        let response: Response;
        try {
            response = await originalFetch(input, init);
        } catch (error) {
            fail(error);
            throw error;
        }

        const done = () =>
            response.ok ? finish("success") : finish("error", `http_${response.status}`);

        if (!response.body) {
            done();
            return response;
        }

        const isStream = response.headers.get("content-type")?.includes("text/event-stream");
        const reader = response.body.getReader();
        const watched = new ReadableStream<Uint8Array>({
            async pull(controller) {
                try {
                    const { value, done: ended } = await reader.read();
                    if (ended) {
                        done();
                        controller.close();
                        return;
                    }
                    if (isStream) ttftMs ??= elapsed();
                    body += decoder.decode(value, { stream: true });
                    controller.enqueue(value);
                } catch (error) {
                    fail(error);
                    controller.error(error);
                }
            },
            async cancel(reason) {
                finish("cancelled");
                await reader.cancel(reason);
            },
        });

        return new Response(watched, response);
    };
}

function safely<T>(read: () => T): T | undefined {
    try {
        return read();
    } catch {
        return undefined;
    }
}