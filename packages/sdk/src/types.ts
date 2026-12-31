export type InferenceLog = {
    id: string;
    app: string;
    flow?: string;
    runId?: string;
    conversationId?: string;
    provider: string;
    model: string;
    status: "success" | "error" | "cancelled";
    errorType?: string;
    errorMessage?: string;
    inputTokens?: number;
    outputTokens?: number;
    latencyMs: number;
    ttftMs?: number;
    inputPreview?: string;
    outputPreview?: string;
    startedAt: string;
};

export type Provider = {
    name: string;
    matches(url: URL): boolean;
    readModel(url: URL, body: string): string;
    readInput(body: string): string | undefined;
    readOutput(body: string): Pick<InferenceLog, "inputTokens" | "outputTokens" | "errorMessage"> & {
        text: string;
    };
};
