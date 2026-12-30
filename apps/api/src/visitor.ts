import type { Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { z } from "zod";

const COOKIE = "visitor_id";
const ONE_YEAR = 60 * 60 * 24 * 365;

export function getVisitorId(c: Context) {
    const saved = z.uuid().safeParse(getCookie(c, COOKIE));
    if (saved.success) return saved.data;

    const visitorId = crypto.randomUUID();
    setCookie(c, COOKIE, visitorId, {
        httpOnly: true,
        sameSite: "Lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: ONE_YEAR,
    });
    return visitorId;
}