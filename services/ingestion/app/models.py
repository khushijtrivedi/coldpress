from datetime import datetime
from typing import Any
from uuid import UUID

from sqlalchemy import CheckConstraint, DateTime, Index, MetaData, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    metadata = MetaData(schema="logs")
    type_annotation_map = {datetime: DateTime(timezone=True)}


class InferenceLog(Base):
    __tablename__ = "inference_logs"

    # Created by the SDK, so a log sent twice is saved only once.
    id: Mapped[UUID] = mapped_column(primary_key=True)

    app: Mapped[str]
    flow: Mapped[str | None]
    run_id: Mapped[UUID | None]
    conversation_id: Mapped[str | None]

    provider: Mapped[str]
    model: Mapped[str]
    status: Mapped[str]
    error_type: Mapped[str | None]
    error_message: Mapped[str | None]

    # Empty when the call fails before the provider reports usage.
    input_tokens: Mapped[int | None]
    output_tokens: Mapped[int | None]
    latency_ms: Mapped[int]
    ttft_ms: Mapped[int | None]

    input_preview: Mapped[str | None]
    output_preview: Mapped[str | None]
    extra: Mapped[dict[str, Any]] = mapped_column(JSONB, server_default="{}")

    started_at: Mapped[datetime]
    received_at: Mapped[datetime] = mapped_column(server_default=func.now())

    __table_args__ = (
        CheckConstraint(
            "status IN ('success', 'error', 'cancelled')",
            name="inference_logs_status_check",
        ),
        Index("inference_logs_started_at_idx", "started_at"),
        Index("inference_logs_app_started_at_idx", "app", "started_at"),
        Index("inference_logs_run_id_idx", "run_id"),
        Index("inference_logs_conversation_id_idx", "conversation_id"),
    )