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
    /** Returns the model name, or undefined if this isn't an AI call. */
    matchModel(url: URL): string | undefined;
    readInput(body: string): string | undefined;
    readOutput(body: string): Pick<InferenceLog, "inputTokens" | "outputTokens" | "errorMessage"> & {
        text: string;
    };
};
