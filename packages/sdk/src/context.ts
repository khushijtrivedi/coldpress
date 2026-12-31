import { AsyncLocalStorage } from "node:async_hooks";
import type { InferenceLog } from "./types";

type Context = Pick<InferenceLog, "flow" | "runId" | "conversationId">;

const storage = new AsyncLocalStorage<Context>();

export const getContext = () => storage.getStore();

/** Every AI call made inside `run` gets these details, and the same run ID. */
export function withContext<T>(context: Omit<Context, "runId">, run: () => T): T {
    return storage.run({ runId: crypto.randomUUID(), ...context }, run);
}