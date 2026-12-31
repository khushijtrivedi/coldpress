import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    cancelConversation,
    fetchConversation,
    fetchConversations,
    type Conversation,
} from "@/lib/api";

export const conversationsKey = ["conversations"];
export const conversationKey = (id: string) => ["conversation", id];

export function useConversations() {
    return useQuery({ queryKey: conversationsKey, queryFn: fetchConversations });
}

export function useConversation(id: string | null) {
    return useQuery({
        queryKey: conversationKey(id ?? "new"),
        queryFn: () => fetchConversation(id ?? ""),
        enabled: id !== null,
        staleTime: Infinity, // The chat updates this itself while a reply streams in.
        retry: false,
    });
}

export function useCancelConversation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: cancelConversation,
        onSuccess: (_, id) => {
            queryClient.setQueryData<Conversation>(
                conversationKey(id),
                (chat) => chat && { ...chat, status: "cancelled" },
            );
            return queryClient.invalidateQueries({ queryKey: conversationsKey });
        },
    });
}