import { getContext } from "./context";
import { gemini } from "./providers/gemini";
import { openAiFormat } from "./providers/openai";
import { redact } from "./redact";
import type { InferenceLog, Provider } from "./types";

const PROVIDERS: Provider[] = [
    gemini,
    openAiFormat("groq", "api.groq.com"),
    openAiFormat("openai", "api.openai.com"),
];
const PREVIEW_LENGTH = 200;
const LAST_LINE = /^data: ?\[DONE\]/m;

type OnLog = (log: Omit<InferenceLog, "app">) => void;

/** Replaces the global fetch with one that also watches AI calls. */
export function instrumentFetch(onLog: OnLog) {
    const originalFetch = globalThis.fetch;

    globalThis.fetch = async (input, init) => {
        const url = new URL(input instanceof Request ? input.url : input);
        const provider = PROVIDERS.find((item) => item.matches(url));
        if (!provider) return originalFetch(input, init);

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
                const requestBody = typeof init?.body === "string" ? init.body : "";
                onLog({
                    id: crypto.randomUUID(),
                    ...context,
                    provider: provider.name,
                    model: safely(() => provider.readModel(url, requestBody)) ?? "unknown",
                    status,
                    errorType,
                    errorMessage: preview(
                        output?.errorMessage ?? (error instanceof Error ? error.message : undefined),
                    ),
                    inputTokens: output?.inputTokens,
                    outputTokens: output?.outputTokens,
                    latencyMs: elapsed(),
                    ttftMs,
                    inputPreview: preview(safely(() => provider.readInput(requestBody))),
                    outputPreview: preview(output?.text),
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
                // Some libraries stop reading after the last line or an error. That isn't the user stopping.
                if (!response.ok || LAST_LINE.test(body)) done();
                else finish("cancelled");
                await reader.cancel(reason);
            },
        });

        return new Response(watched, response);
    };
}

/** Redact first and cut after, so half an email can't slip through at the end. */
function preview(text: string | undefined) {
    return text ? redact(text).slice(0, PREVIEW_LENGTH) : undefined;
}

function safely<T>(read: () => T): T | undefined {
    try {
        return read();
    } catch {
        return undefined;
    }
}