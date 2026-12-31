export type ConversationSummary = {
    id: string;
    title: string;
    status: "active" | "cancelled";
    updatedAt: string;
};

export type Message = {
    id: string;
    role: "user" | "assistant";
    content: string;
    status: "streaming" | "completed" | "cancelled" | "failed";
};

export type Conversation = Omit<ConversationSummary, "updatedAt"> & { messages: Message[] };

async function request(path: string, init?: RequestInit) {
    const response = await fetch(`/api${path}`, init);
    if (!response.ok) throw new Error(`Request failed (${response.status})`);
    return response;
}

export async function fetchConversations(): Promise<ConversationSummary[]> {
    return (await request("/conversations")).json();
}

export async function fetchConversation(id: string): Promise<Conversation> {
    return (await request(`/conversations/${id}`)).json();
}

export async function cancelConversation(id: string) {
    await request(`/conversations/${id}/cancel`, { method: "POST" });
}

export async function sendMessage(
    body: { message: string; conversationId?: string },
    signal: AbortSignal,
) {
    const response = await request("/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal,
    });

    const conversationId = response.headers.get("X-Conversation-Id");
    if (!conversationId || !response.body) throw new Error("The reply was empty");

    return { conversationId, text: response.body.pipeThrough(new TextDecoderStream()) };
}