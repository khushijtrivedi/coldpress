import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { sendMessage, type Conversation, type Message, type ModelName, RequestError } from "@/lib/api";
import { conversationKey, conversationsKey } from "./use-conversations";

type Options = {
    conversationId: string | null;
    onCreated: (conversationId: string) => void;
};

export function useChat({ conversationId, onCreated }: Options) {
    const queryClient = useQueryClient();
    const controller = useRef<AbortController | null>(null);
    const [pending, setPending] = useState<string | null>(null); // Sent, but not accepted yet.
    const [isReplying, setIsReplying] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function send(message: string, model: ModelName) {
        const abort = new AbortController();
        controller.current = abort;
        setPending(message);
        setIsReplying(true);
        setError(null);

        let id = conversationId;
        let reply: Message = { id: crypto.randomUUID(), role: "assistant", content: "", status: "streaming" };

        const updateReply = (change: Partial<Message>) => {
            reply = { ...reply, ...change };
            if (!id) return;
            queryClient.setQueryData<Conversation>(
                conversationKey(id),
                (chat) =>
                    chat && {
                        ...chat,
                        messages: chat.messages.map((item) => (item.id === reply.id ? reply : item)),
                    },
            );
        };

        try {
            const response = await sendMessage(
                { message, model, conversationId: conversationId ?? undefined },
                abort.signal,
            );
            id = response.conversationId;

            const question: Message = {
                id: crypto.randomUUID(),
                role: "user",
                content: message,
                status: "completed",
            };
            queryClient.setQueryData<Conversation>(conversationKey(id), (chat) => ({
                id: response.conversationId,
                title: chat?.title ?? message.slice(0, 60),
                status: "active",
                messages: [...(chat?.messages ?? []), question, reply],
            }));
            setPending(null);
            if (!conversationId) onCreated(id);
            void queryClient.invalidateQueries({ queryKey: conversationsKey });

            const reader = response.text.getReader();
            for (let part = await reader.read(); !part.done; part = await reader.read()) {
                updateReply({ content: reply.content + part.value });
            }

            // The server knows if the reply finished or failed.
            await queryClient.invalidateQueries({ queryKey: conversationKey(id) });
        } catch (problem) {
            if (abort.signal.aborted) updateReply({ status: "cancelled" });
            else if (reply.content) updateReply({ status: "failed" });
            else if (problem instanceof RequestError && problem.status === 429) setError(problem.message);
            else setError("Your message could not be sent. Please try again.");
        } finally {
            setPending(null);
            setIsReplying(false);
        }
    }

    return { send, stop: () => controller.current?.abort(), pending, isReplying, error };
}