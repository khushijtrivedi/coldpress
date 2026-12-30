# Coldpress

Lightweight inference logging for LLM apps.

Coldpress records every LLM call an app makes: the model, tokens, latency and errors. It comes with a chatbot to try it on, but any app can send logs to it.

> **Status:** in progress

## Progress

- [x] Project setup
- [x] Database tables
- [ ] Chatbot with streaming, list, resume and cancel
- [ ] SDK that captures LLM calls automatically
- [ ] Ingestion API, queue and worker
- [ ] PII redaction
- [ ] Dashboard
- [ ] One-command Docker setup
- [ ] Kubernetes

## Project structure

| Folder | What it does | Tables |
| --- | --- | --- |
| `apps/web` | Next.js: chat UI, chat backend and dashboard | `conversations`, `messages` |
| `services/ingestion` | Python: receives and saves logs | `inference_logs` |

Both use one Postgres database, split into a `chat` schema and a `logs` schema. Each app keeps its own data, and Coldpress stores only the logs.

## Setup

You need Node.js 22+, pnpm, uv and Docker.

1. Install packages:

```bash
pnpm install
uv sync --directory services/ingestion
```

2. Create `apps/web/.env`:

```
DATABASE_URL="postgresql://coldpress:coldpress@localhost:5433/coldpress?schema=chat"
```

3. Create `services/ingestion/.env`:

```
DATABASE_URL=postgresql+psycopg://coldpress:coldpress@localhost:5433/coldpress
```

4. Start Postgres and Redis, then create the tables:

```bash
pnpm infra:up
pnpm db:migrate
pnpm logs:migrate
```

5. Run each app in its own terminal:

```bash
pnpm dev:web        # http://localhost:3000
pnpm dev:ingestion  # http://localhost:8000/docs
```
