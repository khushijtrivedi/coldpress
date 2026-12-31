import { Hono } from "hono";
import { z } from "zod";
import { inferenceLogSchema, type InferenceLog } from "../schema";
import { queueLogs } from "../services/queue.service";

const bodySchema = z.object({ logs: z.array(z.unknown()).min(1).max(100) });

export const logRoute = new Hono().post("/", async (c) => {
    const body = bodySchema.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ error: "Send 1 to 100 logs" }, 400);

    // Check each log on its own, so one bad log doesn't lose the good ones.
    const valid: InferenceLog[] = [];
    for (const log of body.data.logs) {
        const result = inferenceLogSchema.safeParse(log);
        if (result.success) valid.push(result.data);
        else console.warn("Rejected log:", z.prettifyError(result.error));
    }
    if (valid.length === 0) return c.json({ error: "No valid logs" }, 400);

    try {
        await queueLogs(valid);
    } catch {
        return c.json({ error: "Queue is unavailable" }, 503);
    }

    return c.json({ accepted: valid.length, rejected: body.data.logs.length - valid.length }, 202);
});