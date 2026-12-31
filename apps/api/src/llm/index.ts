import { streamGemini } from "./gemini";
import { streamGroq } from "./groq";

export const MODELS = { gemini: streamGemini, groq: streamGroq };

export type ModelName = keyof typeof MODELS;