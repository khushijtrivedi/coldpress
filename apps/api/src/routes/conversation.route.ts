import { Hono } from "hono";
import { z } from "zod";
import {
    cancelConversation,
    getConversation,
    listConversations,
} from "../services/conversation.service";
import { getVisitorId } from "../visitor";

const idSchema = z.uuid();

export const conversationRoute = new Hono()
    .get("/", async (c) => c.json(await listConversations(getVisitorId(c))))

    .get("/:id", async (c) => {
        const id = idSchema.safeParse(c.req.param("id"));
        const conversation = id.success && (await getConversation(id.data, getVisitorId(c)));
        if (!conversation) return c.json({ error: "Chat not found" }, 404);

        return c.json(conversation);
    })

    .post("/:id/cancel", async (c) => {
        const id = idSchema.safeParse(c.req.param("id"));
        const cancelled = id.success && (await cancelConversation(id.data, getVisitorId(c)));
        if (!cancelled) return c.json({ error: "Chat not found" }, 404);

        return c.json({ status: "cancelled" });
    });