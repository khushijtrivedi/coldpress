-- CreateEnum
CREATE TYPE "InferenceStatus" AS ENUM ('success', 'error', 'cancelled');

-- CreateTable
CREATE TABLE "inference_logs" (
    "id" UUID NOT NULL,
    "app" TEXT NOT NULL,
    "flow" TEXT,
    "run_id" UUID,
    "conversation_id" TEXT,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "status" "InferenceStatus" NOT NULL,
    "error_type" TEXT,
    "error_message" TEXT,
    "input_tokens" INTEGER,
    "output_tokens" INTEGER,
    "latency_ms" INTEGER NOT NULL,
    "ttft_ms" INTEGER,
    "input_preview" TEXT,
    "output_preview" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "started_at" TIMESTAMPTZ(3) NOT NULL,
    "received_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inference_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "inference_logs_started_at_idx" ON "inference_logs"("started_at");

-- CreateIndex
CREATE INDEX "inference_logs_app_started_at_idx" ON "inference_logs"("app", "started_at");

-- CreateIndex
CREATE INDEX "inference_logs_run_id_idx" ON "inference_logs"("run_id");

-- CreateIndex
CREATE INDEX "inference_logs_conversation_id_idx" ON "inference_logs"("conversation_id");
