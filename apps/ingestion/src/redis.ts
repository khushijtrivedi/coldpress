import { Redis } from "ioredis";

// Fail fast when Redis is down, so the SDK gets an error and can retry.
export const redis = new Redis(process.env.REDIS_URL ?? "", {
    enableOfflineQueue: false,
    maxRetriesPerRequest: 1,
});

redis.on("error", (error) => console.error("Redis error:", error.message));