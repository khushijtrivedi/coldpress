import { db } from "@coldpress/db";

const LIST_LIMIT = 50;

export function listConversations(visitorId: string) {
    return db.conversation.findMany({
        where: { visitorId },
        orderBy: { updatedAt: "desc" },
        take: LIST_LIMIT,
        select: { id: true, title: true, status: true, updatedAt: true },
    });
}

export function getConversation(id: string, visitorId: string) {
    return db.conversation.findFirst({
        where: { id, visitorId },
        select: {
            id: true,
            title: true,
            status: true,
            messages: {
                orderBy: { id: "asc" },
                select: { id: true, role: true, content: true, status: true },
            },
        },
    });
}

/** Returns false if the chat isn't theirs. */
export async function cancelConversation(id: string, visitorId: string) {
    const { count } = await db.conversation.updateMany({
        where: { id, visitorId },
        data: { status: "cancelled" },
    });
    return count > 0;
}