import { db } from "@coldpress/db";

export const RANGES = {
    "1h": { hours: 1, bucketMinutes: 5 },
    "24h": { hours: 24, bucketMinutes: 60 },
    "7d": { hours: 168, bucketMinutes: 360 },
};

export type Range = keyof typeof RANGES;

type Bucket = {
    time: Date;
    calls: number;
    errors: number;
    p50: number | null;
    p95: number | null;
};

const RECENT_LIMIT = 20;

export async function getStats(range: Range) {
    const { hours, bucketMinutes } = RANGES[range];
    const bucketMs = bucketMinutes * 60_000;
    const lastBucket = Math.floor(Date.now() / bucketMs) * bucketMs;
    const from = new Date(lastBucket - hours * 3_600_000 + bucketMs);

    const [summary, latency, errors, buckets, recent] = await Promise.all([
        db.inferenceLog.aggregate({
            where: { startedAt: { gte: from } },
            _count: true,
            _sum: { inputTokens: true, outputTokens: true },
        }),
        db.inferenceLog.aggregate({
            where: { startedAt: { gte: from }, status: "success" },
            _avg: { latencyMs: true },
        }),
        db.inferenceLog.count({ where: { startedAt: { gte: from }, status: "error" } }),
        getBuckets(from, new Date(lastBucket), bucketMinutes),
        db.inferenceLog.findMany({
            orderBy: { startedAt: "desc" },
            take: RECENT_LIMIT,
            // No previews here: the dashboard must not show what people typed.
            select: {
                id: true,
                app: true,
                model: true,
                status: true,
                errorType: true,
                inputTokens: true,
                outputTokens: true,
                latencyMs: true,
                startedAt: true,
            },
        }),
    ]);

    return {
        summary: {
            calls: summary._count,
            errorRate: summary._count ? errors / summary._count : 0,
            averageLatencyMs: latency._avg.latencyMs,
            tokens: (summary._sum.inputTokens ?? 0) + (summary._sum.outputTokens ?? 0),
        },
        bucketMinutes,
        buckets,
        recent,
    };
}

/** One row per time slot, including empty ones, so quiet times show up as gaps. */
function getBuckets(from: Date, to: Date, bucketMinutes: number) {
    const size = `${bucketMinutes} minutes`;

    return db.$queryRaw<Bucket[]>`
    SELECT
      slot AS time,
      count(log.id)::int AS calls,
      count(log.id) FILTER (WHERE log.status = 'error')::int AS errors,
      percentile_cont(0.5) WITHIN GROUP (ORDER BY log.latency_ms)
        FILTER (WHERE log.status = 'success') AS p50,
      percentile_cont(0.95) WITHIN GROUP (ORDER BY log.latency_ms)
        FILTER (WHERE log.status = 'success') AS p95
    FROM generate_series(${from}::timestamptz, ${to}::timestamptz, ${size}::interval) AS slot
    LEFT JOIN inference_logs AS log
      ON log.started_at >= slot AND log.started_at < slot + ${size}::interval
    GROUP BY slot
    ORDER BY slot
  `;
}