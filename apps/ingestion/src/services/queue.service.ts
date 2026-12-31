import { redis } from "../redis";
import type { InferenceLog } from "../schema";
import { once } from "node:events";

const STREAM = "inference-logs";
const MAX_QUEUED = 100_000;

export async function queueLogs(logs: InferenceLog[]) {
    const batch = redis.multi();
    for (const log of logs) {
        batch.xadd(STREAM, "MAXLEN", "~", MAX_QUEUED, "*", "log", JSON.stringify(log));
    }
    await batch.exec();
}
const GROUP = "savers";
const FAILED_STREAM = "inference-logs-failed";
const RETRY_AFTER_MS = 30_000;

export type QueuedLog = { queueId: string; log: InferenceLog };
type StreamEntry = [queueId: string, fields: string[]];

export async function createGroup() {
    if (redis.status !== "ready") await once(redis, "ready");

    await redis.xgroup("CREATE", STREAM, GROUP, "0", "MKSTREAM").catch((error: Error) => {
        if (!error.message.includes("BUSYGROUP")) throw error; // It already exists.
    });
}

/** Returns logs a crashed worker left behind, or waits up to 5 seconds for new ones. */
export async function readLogs(worker: string): Promise<QueuedLog[]> {
    const [, leftBehind] = (await redis.xautoclaim(
        STREAM, GROUP, worker, RETRY_AFTER_MS, "0", "COUNT", 100,
    )) as [string, StreamEntry[]];

    if (leftBehind.length > 0) return leftBehind.map(toQueuedLog);

    const result = (await redis.xreadgroup(
        "GROUP", GROUP, worker, "COUNT", 100, "BLOCK", 5000, "STREAMS", STREAM, ">",
    )) as [string, StreamEntry[]][] | null;

    return result?.[0]?.[1].map(toQueuedLog) ?? [];
}

export async function removeLogs(logs: QueuedLog[]) {
    const ids = logs.map((item) => item.queueId);
    await redis.multi().xack(STREAM, GROUP, ...ids).xdel(STREAM, ...ids).exec();
}

/** Keeps logs we could not save, so they can be checked later. */
export async function keepFailedLog({ log }: QueuedLog) {
    await redis.xadd(FAILED_STREAM, "MAXLEN", "~", 10_000, "*", "log", JSON.stringify(log));
}

function toQueuedLog([queueId, fields]: StreamEntry): QueuedLog {
    return { queueId, log: JSON.parse(fields[1] ?? "") };
}