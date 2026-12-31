import type { Provider } from "../types";

type Part = { text?: string };

type GeminiChunk = {
    candidates?: { content?: { parts?: Part[] } }[];
    usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
        thoughtsTokenCount?: number;
    };
    error?: { message?: string };
};

const joinText = (parts: Part[] = []) => parts.map((part) => part.text ?? "").join("");

/** A streamed reply comes as many "data: {...}" lines, a normal one as a single JSON. */
function readChunks(body: string): GeminiChunk[] {
    if (body.trimStart().startsWith("{")) return [JSON.parse(body)];

    return body
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => JSON.parse(line.slice(5)));
}

export const gemini: Provider = {
    name: "google",

    matchModel(url) {
        if (url.hostname !== "generativelanguage.googleapis.com") return undefined;
        return url.pathname.match(/\/models\/([^/:]+):(?:streamGenerateContent|generateContent)$/)?.[1];
    },

    readInput(body) {
        const { contents } = JSON.parse(body) as { contents?: { parts?: Part[] }[] };
        return joinText(contents?.at(-1)?.parts);
    },

    readOutput(body) {
        const chunks = readChunks(body);
        const usage = chunks.findLast((chunk) => chunk.usageMetadata)?.usageMetadata;

        return {
            text: chunks.map((chunk) => joinText(chunk.candidates?.[0]?.content?.parts)).join(""),
            inputTokens: usage?.promptTokenCount,
            // Missing if the reply was stopped before Gemini counted it.
            outputTokens:
                usage?.candidatesTokenCount === undefined
                    ? undefined
                    : usage.candidatesTokenCount + (usage.thoughtsTokenCount ?? 0),
            errorMessage: chunks.find((chunk) => chunk.error)?.error?.message,
        };
    },
};