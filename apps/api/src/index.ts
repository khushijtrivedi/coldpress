import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { chatRoute } from "./routes/chat.route";
import { conversationRoute } from "./routes/conversation.route";
import "./instrument"; // Must stay first, so it is ready before any AI call.

const app = new Hono()
    .get("/health", (c) => c.json({ status: "ok" }))
    .route("/api/chat", chatRoute)
    .route("/api/conversations", conversationRoute);

serve({ fetch: app.fetch, port: 4000 }, ({ port }) => {
    console.log(`API running on http://localhost:${port}`);
});