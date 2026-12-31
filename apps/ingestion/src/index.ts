import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { bearerAuth } from "hono/bearer-auth";
import { logRoute } from "./routes/log.route";

const apiKey = process.env.INGESTION_API_KEY;
if (!apiKey) throw new Error("INGESTION_API_KEY is missing");

const app = new Hono()
    .get("/health", (c) => c.json({ status: "ok" }))
    .use("/logs", bearerAuth({ token: apiKey }))
    .route("/logs", logRoute);

serve({ fetch: app.fetch, port: 4001 }, ({ port }) => {
    console.log(`Ingestion running on http://localhost:${port}`);
});