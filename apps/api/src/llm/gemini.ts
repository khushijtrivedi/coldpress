import { GoogleGenAI } from "@google/genai";
import type { ChatMessage } from "./types";

const MODEL = "gemini-3.5-flash-lite";

const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function* streamGemini(messages: ChatMessage[], signal: AbortSignal) {
    const stream = await client.models.generateContentStream({
        model: MODEL,
        contents: messages.map((message) => ({
            role: message.role === "assistant" ? "model" : "user",
            parts: [{ text: message.content }],
        })),
        config: { abortSignal: signal },
    });

    for await (const chunk of stream) {
        if (chunk.text) yield chunk.text;
    }
}