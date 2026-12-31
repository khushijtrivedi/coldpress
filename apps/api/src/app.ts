import { Hono } from "hono";
import { chatRoute } from "./routes/chat.route";
import { conversationRoute } from "./routes/conversation.route";

export const app = new Hono()
    .get("/health", (c) => c.json({ status: "ok" }))
    .route("/api/chat", chatRoute)
    .route("/api/conversations", conversationRoute);