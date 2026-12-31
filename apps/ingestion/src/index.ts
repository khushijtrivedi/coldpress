import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { bearerAuth } from "hono/bearer-auth";
import { createDashboardRoute } from "./routes/dashboard.route";
import { logRoute } from "./routes/log.route";

const apiKey = process.env.INGESTION_API_KEY;
const dashboardCode = process.env.DASHBOARD_CODE;
if (!apiKey || !dashboardCode) throw new Error("INGESTION_API_KEY or DASHBOARD_CODE is missing");

const app = new Hono()
    .get("/health", (c) => c.json({ status: "ok" }))
    .use("/logs", bearerAuth({ token: apiKey }))
    .route("/logs", logRoute)
    .route("/api/dashboard", createDashboardRoute(dashboardCode));

serve({ fetch: app.fetch, port: 4001 }, ({ port }) => {
    console.log(`Ingestion running on http://localhost:${port}`);
});