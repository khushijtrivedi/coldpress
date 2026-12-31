import type { Provider } from "../types";
import { readChunks } from "./read-chunks";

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

const MODEL_IN_PATH = /\/models\/([^/:]+):(?:streamGenerateContent|generateContent)$/;

const joinText = (parts: Part[] = []) => parts.map((part) => part.text ?? "").join("");

export const gemini: Provider = {
    name: "google",

    matches: (url) =>
        url.hostname === "generativelanguage.googleapis.com" && MODEL_IN_PATH.test(url.pathname),

    readModel: (url) => url.pathname.match(MODEL_IN_PATH)?.[1] ?? "unknown",

    readInput(body) {
        const { contents } = JSON.parse(body) as { contents?: { parts?: Part[] }[] };
        return joinText(contents?.at(-1)?.parts);
    },

    readOutput(body) {
        const chunks = readChunks<GeminiChunk>(body);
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