import type { Provider } from "../types";
import { readChunks } from "./read-chunks";

type Usage = { prompt_tokens?: number; completion_tokens?: number };

type Chunk = {
    choices?: { delta?: { content?: string | null }; message?: { content?: string | null } }[];
    usage?: Usage | null;
    x_groq?: { usage?: Usage };
    error?: { message?: string };
};

type RequestBody = { model: string; messages?: { content?: unknown }[] };

/** Many providers copy OpenAI's format, so one reader works for all of them. */
export const openAiFormat = (name: string, hostname: string): Provider => ({
    name,

    matches: (url) => url.hostname === hostname && url.pathname.endsWith("/chat/completions"),

    readModel: (_, body) => (JSON.parse(body) as RequestBody).model,

    readInput(body) {
        const content = (JSON.parse(body) as RequestBody).messages?.at(-1)?.content;
        return typeof content === "string" ? content : undefined;
    },

    readOutput(body) {
        const chunks = readChunks<Chunk>(body);
        const usageOf = (chunk: Chunk) => chunk.usage ?? chunk.x_groq?.usage;
        const usage = chunks.map(usageOf).findLast((item) => item);

        return {
            text: chunks
                .map(({ choices }) => choices?.[0]?.delta?.content ?? choices?.[0]?.message?.content ?? "")
                .join(""),
            inputTokens: usage?.prompt_tokens,
            outputTokens: usage?.completion_tokens,
            errorMessage: chunks.find((chunk) => chunk.error)?.error?.message,
        };
    },
});