import { Hono } from "hono";
import { stream } from "hono/streaming";
import { z } from "zod";
import { saveUserMessage, streamReply } from "../services/chat.service";
import { getVisitorId } from "../visitor";
import { withContext } from "@coldpress/sdk";

const bodySchema = z.object({
    message: z.string().trim().min(1).max(4000),
    conversationId: z.uuid().optional(),
});

export const chatRoute = new Hono().post("/", async (c) => {
    const body = bodySchema.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ error: "Invalid message" }, 400);

    const saved = await saveUserMessage({
        visitorId: getVisitorId(c),
        conversationId: body.data.conversationId,
        content: body.data.message,
    });
    if (!saved) return c.json({ error: "Chat not found" }, 404);

    c.header("Content-Type", "text/plain; charset=utf-8");
    c.header("X-Conversation-Id", saved.conversationId);

    return stream(c, async (output) => {
        const stopped = new AbortController();
        output.onAbort(() => stopped.abort());

        const context = { flow: "chat-reply", conversationId: saved.conversationId };
        await withContext(context, async () => {
            for await (const text of streamReply(saved.replyId, saved.history, stopped.signal)) {
                await output.write(text);
            }
        });
    });
});