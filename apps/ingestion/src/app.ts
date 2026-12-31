import { Hono } from "hono";
import { bearerAuth } from "hono/bearer-auth";
import { createDashboardRoute } from "./routes/dashboard.route";
import { logRoute } from "./routes/log.route";

const apiKey = process.env.INGESTION_API_KEY;
const dashboardCode = process.env.DASHBOARD_CODE;
if (!apiKey || !dashboardCode) throw new Error("INGESTION_API_KEY or DASHBOARD_CODE is missing");

export const app = new Hono()
    .get("/health", (c) => c.json({ status: "ok" }))
    .use("/logs", bearerAuth({ token: apiKey }))
    .route("/logs", logRoute)
    .route("/api/dashboard", createDashboardRoute(dashboardCode));