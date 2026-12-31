import { hostname } from "node:os";
import { setTimeout as sleep } from "node:timers/promises";
import { checkDatabase, saveLogs } from "./services/log.service";
import {
    createGroup,
    keepFailedLog,
    readLogs,
    removeLogs,
    type QueuedLog,
} from "./services/queue.service";

const worker = `${hostname()}-${process.pid}`;
let running = true;
let hasGroup = false;

async function processLogs(logs: QueuedLog[]) {
    try {
        await saveLogs(logs.map((item) => item.log));
    } catch {
        // If the database is down this throws, and the logs stay in the queue.
        await checkDatabase();

        // The database is fine, so one of the logs is bad. Save them one by one.
        for (const item of logs) {
            await saveLogs([item.log]).catch(() => keepFailedLog(item));
        }
    }
    await removeLogs(logs);
    console.log(`Processed ${logs.length} logs`);
}

process.on("SIGTERM", () => (running = false));
process.on("SIGINT", () => (running = false));

console.log("Worker started");
while (running) {
    try {
        if (!hasGroup) await createGroup();
        hasGroup = true;

        const logs = await readLogs(worker);
        if (logs.length > 0) await processLogs(logs);
    } catch (error) {
        console.error("Worker error:", error instanceof Error ? error.message : error);
        hasGroup = false;
        await sleep(2000);
    }
}
process.exit(0);