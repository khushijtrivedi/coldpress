import { z } from "zod";

const count = z.number().int().nonnegative();
const name = z.string().min(1).max(200);

export const inferenceLogSchema = z.object({
    id: z.uuid(),
    app: name,
    flow: name.optional(),
    runId: z.uuid().optional(),
    conversationId: name.optional(),

    provider: name,
    model: name,
    status: z.enum(["success", "error", "cancelled"]),
    errorType: name.optional(),
    errorMessage: z.string().max(1000).optional(),

    inputTokens: count.optional(),
    outputTokens: count.optional(),
    latencyMs: count,
    ttftMs: count.optional(),

    inputPreview: z.string().max(1000).optional(),
    outputPreview: z.string().max(1000).optional(),
    metadata: z.record(z.string(), z.json()).default({}),

    startedAt: z.iso.datetime(),
});

export type InferenceLog = z.infer<typeof inferenceLogSchema>;