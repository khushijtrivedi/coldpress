import { serve } from "@hono/node-server";
import { app } from "./app";

serve({ fetch: app.fetch, port: 4001 }, ({ port }) => {
    console.log(`Ingestion running on http://localhost:${port}`);
});