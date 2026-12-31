export const formatSeconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

export const formatCount = (count: number) =>
    count.toLocaleString("en", { notation: count >= 10_000 ? "compact" : "standard" });

export const formatTime = (time: string, withDay = false) =>
    new Date(time).toLocaleString("en", {
        ...(withDay && { month: "short", day: "numeric" }),
        hour: "numeric",
        minute: "2-digit",
    });