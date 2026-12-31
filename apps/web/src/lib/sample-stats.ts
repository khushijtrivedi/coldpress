import type { Stats } from "./api";

/** Made-up numbers, shown blurred behind the lock. Real data is never sent there. */
export const sampleStats: Stats = {
    summary: { calls: 1284, errorRate: 0.021, averageLatencyMs: 1200, tokens: 486_000 },
    bucketMinutes: 60,
    buckets: Array.from({ length: 24 }, (_, hour) => ({
        time: new Date(Date.UTC(2026, 0, 1, hour)).toISOString(),
        calls: 60 + Math.round(30 * Math.sin(hour / 2)),
        errors: hour % 4,
        p50: 1000 + 300 * Math.sin(hour / 3),
        p95: 1900 + 500 * Math.sin(hour / 3),
    })),
    recent: [],
};