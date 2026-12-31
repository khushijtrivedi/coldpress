import { db } from "@coldpress/db";

const HOUR = 60 * 60 * 1000;
const PER_VISITOR_EACH_HOUR = 20;
// Clearing cookies makes someone a new visitor, so this also protects the free AI quota.
const EVERYONE_EACH_DAY = 300;

/** Returns a message if this visitor can't send right now. */
export async function findLimitReached(visitorId: string) {
    const [byVisitor, byEveryone] = await Promise.all([
        countMessages(HOUR, visitorId),
        countMessages(24 * HOUR),
    ]);

    if (byVisitor >= PER_VISITOR_EACH_HOUR) {
        return "You have sent a lot of messages. Please try again in an hour.";
    }
    if (byEveryone >= EVERYONE_EACH_DAY) {
        return "This demo has reached its limit for today. Please try again tomorrow.";
    }
}

function countMessages(within: number, visitorId?: string) {
    return db.message.count({
        where: {
            role: "user",
            createdAt: { gte: new Date(Date.now() - within) },
            conversation: { visitorId },
        },
    });
}