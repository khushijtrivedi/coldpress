export const MODELS = { gemini: "Gemini Flash-Lite", groq: "GPT-OSS 120B" };

export type ModelName = keyof typeof MODELS;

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

export type Range = "1h" | "24h" | "7d";

export type Stats = {
    summary: {
        calls: number;
        errorRate: number;
        averageLatencyMs: number | null;
        tokens: number;
    };
    bucketMinutes: number;
    buckets: {
        time: string;
        calls: number;
        errors: number;
        p50: number | null;
        p95: number | null;
    }[];
    recent: {
        id: string;
        app: string;
        model: string;
        status: "success" | "error" | "cancelled";
        errorType: string | null;
        inputTokens: number | null;
        outputTokens: number | null;
        latencyMs: number;
        startedAt: string;
    }[];
};

export class RequestError extends Error {
    constructor(
        readonly status: number,
        message?: string,
    ) {
        super(message ?? `Request failed (${status})`);
    }
}

async function request(path: string, init?: RequestInit) {
    const response = await fetch(`/api${path}`, init);
    if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new RequestError(response.status, body?.error);
    }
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
    body: { message: string; model: ModelName; conversationId?: string },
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

export async function fetchStats(range: Range): Promise<Stats> {
    return (await request(`/dashboard/stats?range=${range}`)).json();
}

export async function unlockDashboard(code: string) {
    await request("/dashboard/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
    });
}