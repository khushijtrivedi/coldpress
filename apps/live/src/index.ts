import { app as api } from "@coldpress/api/app";
import { app as ingestion } from "@coldpress/ingestion/app";
import { serve } from "@hono/node-server";
import { Hono } from "hono";

// The free host gives us one server, so the API, ingestion and worker share it here.
// Docker Compose and Kubernetes run them separately.
const app = new Hono().route("/", api).route("/", ingestion);

serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 4000) }, ({ port }) => {
    console.log(`Live server running on port ${port}`);
});

void import("@coldpress/ingestion/worker");