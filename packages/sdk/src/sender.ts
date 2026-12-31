import type { InferenceLog } from "./types";

const SEND_EVERY_MS = 1000;
const BATCH_SIZE = 50;
const MAX_WAITING = 1000;
const TIMEOUT_MS = 5000;
const RETRY_DELAYS_MS = [500, 2000, 5000];

export type SenderOptions = { url: string; apiKey: string };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Collects logs and sends them in the background, so the app never waits. */
export function createSender({ url, apiKey }: SenderOptions) {
    const waiting: InferenceLog[] = [];
    let timer: NodeJS.Timeout | undefined;
    let sending: Promise<void> | undefined;

    function add(log: InferenceLog) {
        if (waiting.length >= MAX_WAITING) {
            console.warn("Coldpress has too many waiting logs, dropped one");
            return;
        }
        waiting.push(log);
        timer ??= setTimeout(flush, SEND_EVERY_MS);
    }

    /** Sends everything that is waiting. Useful before a server or function stops. */
    function flush() {
        clearTimeout(timer);
        timer = undefined;
        sending ??= sendAll().finally(() => (sending = undefined));
        return sending;
    }

    async function sendAll() {
        while (waiting.length > 0) await sendBatch(waiting.splice(0, BATCH_SIZE));
    }

    async function sendBatch(logs: InferenceLog[]) {
        for (const delay of [0, ...RETRY_DELAYS_MS]) {
            await sleep(delay);
            const status = await post(logs);
            if (status === 202) return;

            // Our own mistake, like a wrong key. Trying again won't help.
            if (status && status < 500 && status !== 429) break;
        }
        console.warn(`Coldpress could not send ${logs.length} logs`);
    }

    async function post(logs: InferenceLog[]) {
        try {
            const response = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
                body: JSON.stringify({ logs }),
                signal: AbortSignal.timeout(TIMEOUT_MS),
            });
            return response.status;
        } catch {
            return undefined; // Could not reach the server.
        }
    }

    return { add, flush };
}