import OpenAI from "openai";
import type { ChatMessage } from "./types";

const MODEL = "openai/gpt-oss-120b";

// Groq copies OpenAI's API, so we use OpenAI's library with Groq's address.
const client = new OpenAI({
    apiKey: process.env.GROQ_API_KEY ?? "missing",
    baseURL: "https://api.groq.com/openai/v1",
    maxRetries: 1,
});

export async function* streamGroq(messages: ChatMessage[], signal: AbortSignal) {
    const stream = await client.chat.completions.create(
        { model: MODEL, messages, stream: true, stream_options: { include_usage: true } },
        { signal },
    );

    for await (const chunk of stream) {
        const text = chunk.choices[0]?.delta.content;
        if (text) yield text;
    }
}