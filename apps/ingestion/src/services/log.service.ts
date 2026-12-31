import { db } from "@coldpress/db";
import type { InferenceLog } from "../schema";

/** A log that is already saved is skipped, so sending it twice is safe. */
export async function saveLogs(logs: InferenceLog[]) {
    await db.inferenceLog.createMany({ data: logs, skipDuplicates: true });
}

export async function checkDatabase() {
    await db.$queryRaw`SELECT 1`;
}