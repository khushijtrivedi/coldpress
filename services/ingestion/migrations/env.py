from logging.config import fileConfig

from alembic import context
from sqlalchemy import create_engine, text

from app.config import settings
from app.models import Base

SCHEMA = "logs"

if context.config.config_file_name is not None:
    fileConfig(context.config.config_file_name)


def only_logs_schema(name, type_, parent_names):
    # Prisma owns the "chat" schema, so Alembic must never touch it.
    return name == SCHEMA if type_ == "schema" else True


def run_migrations() -> None:
    engine = create_engine(settings.database_url)

    with engine.begin() as connection:
        connection.execute(text(f"CREATE SCHEMA IF NOT EXISTS {SCHEMA}"))

        context.configure(
            connection=connection,
            target_metadata=Base.metadata,
            include_schemas=True,
            include_name=only_logs_schema,
            version_table_schema=SCHEMA,
        )
        with context.begin_transaction():
            context.run_migrations()


run_migrations()