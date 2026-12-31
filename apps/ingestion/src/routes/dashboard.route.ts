import { Hono } from "hono";
import { getSignedCookie, setSignedCookie } from "hono/cookie";
import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { getStats, RANGES, type Range } from "../services/stats.service";

const COOKIE = "dashboard_access";
const ONE_WEEK = 60 * 60 * 24 * 7;

const codeSchema = z.object({ code: z.string() });
const rangeSchema = z.enum(Object.keys(RANGES) as [Range, ...Range[]]).default("24h");

const hash = (text: string) => createHash("sha256").update(text).digest();

/** The cookie is signed with the code, so changing the code locks everyone out. */
export function createDashboardRoute(accessCode: string) {
    return new Hono()
        .post("/access", async (c) => {
            const body = codeSchema.safeParse(await c.req.json().catch(() => null));
            if (!body.success || !timingSafeEqual(hash(body.data.code), hash(accessCode))) {
                return c.json({ error: "Wrong code" }, 401);
            }

            await setSignedCookie(c, COOKIE, "yes", accessCode, {
                httpOnly: true,
                sameSite: "Lax",
                secure: process.env.NODE_ENV === "production",
                maxAge: ONE_WEEK,
            });
            return c.json({ status: "ok" });
        })

        .get("/stats", async (c) => {
            const access = await getSignedCookie(c, accessCode, COOKIE);
            if (access !== "yes") return c.json({ error: "Locked" }, 401);

            const range = rangeSchema.safeParse(c.req.query("range"));
            if (!range.success) return c.json({ error: "Unknown range" }, 400);

            return c.json(await getStats(range.data));
        });
}