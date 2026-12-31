import { db, type MessageStatus } from "@coldpress/db";
import { MODELS, type ModelName } from "../llm";
import type { ChatMessage } from "../llm/types";

const HISTORY_LIMIT = 20;
const TITLE_LENGTH = 60;

type NewMessage = {
    visitorId: string;
    conversationId?: string;
    content: string;
};

/** Saves the user's message and an empty reply. Returns null if the chat isn't theirs. */
export async function saveUserMessage({ visitorId, conversationId, content }: NewMessage) {
    return db.$transaction(async (tx) => {
        if (conversationId) {
            const { count } = await tx.conversation.updateMany({
                where: { id: conversationId, visitorId },
                data: { status: "active" },
            });
            if (count === 0) return null;
        }

        const conversation = conversationId
            ? { id: conversationId }
            : await tx.conversation.create({
                data: { visitorId, title: content.slice(0, TITLE_LENGTH) },
            });

        const recent = await tx.message.findMany({
            where: { conversationId: conversation.id },
            orderBy: { id: "desc" },
            take: HISTORY_LIMIT,
        });

        const userMessage = await tx.message.create({
            data: {
                conversationId: conversation.id,
                parentId: recent[0]?.id,
                role: "user",
                content,
            },
        });

        const reply = await tx.message.create({
            data: {
                conversationId: conversation.id,
                parentId: userMessage.id,
                role: "assistant",
                content: "",
                status: "streaming",
            },
        });

        const history: ChatMessage[] = [...recent.reverse(), userMessage]
            .filter((message) => message.content)
            .map(({ role, content }) => ({ role, content }));

        return { conversationId: conversation.id, replyId: reply.id, history };
    });
}

/** Streams the reply and saves whatever text we got, even if it stops halfway. */
export async function* streamReply(
    model: ModelName,
    replyId: string,
    history: ChatMessage[],
    signal: AbortSignal,
) {
    let content = "";
    let status: MessageStatus = "cancelled";

    try {
        for await (const text of MODELS[model](history, signal)) {
            content += text;
            yield text;
        }
        status = signal.aborted ? "cancelled" : "completed";
    } catch (error) {
        if (signal.aborted) return;
        status = "failed";
        throw error;
    } finally {
        await db.message.update({ where: { id: replyId }, data: { content, status } });
    }
}