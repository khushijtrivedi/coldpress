# Coldpress

A chatbot, and a small system that logs every AI call it makes.

**Live demo:** (https://coldpress-eight.vercel.app/) (the free server sleeps when unused, so the first load can take about a minute)

**Architecture notes:** [docs/architecture.md](docs/architecture.md)

![Chat](docs/images/chat.png)

| A reply streaming in                                  | A cancelled chat                               |
| ----------------------------------------------------- | ---------------------------------------------- |
| ![Reply streaming in](docs/images/chat-streaming.png) | ![Cancelled chat](docs/images/chat-cancel.png) |

![Dashboard](docs/images/dashboard.png)

The dashboard stays locked until you enter the access code:

![Locked dashboard](docs/images/dashboard-lock.png)

## What it does

- **Chatbot:** multi-turn chat with streaming replies. You can list, resume, stop and cancel conversations.
- **Two providers:** Gemini and Groq (GPT-OSS 120B).
- **SDK:** one `init()` call logs every AI call automatically: model, provider, latency, time to first token, tokens, status, errors, conversation ID and short previews.
- **Ingestion:** a separate service checks the logs and puts them in a queue. A worker saves them.
- **Redaction:** emails, phone numbers, cards, Aadhaar, PAN and API keys are removed from previews before they leave the app.
- **Dashboard:** calls, errors, latency (p50 and p95) and tokens. It opens with an access code and never shows what people typed.

## How it fits together

```mermaid
flowchart LR
  Browser --> Web[Website]
  Web --> API[Chat API + SDK]
  Web -->|dashboard| Ingestion
  API --> AI[Gemini / Groq]
  API -->|chats| DB[(Postgres)]
  API -->|logs, in batches| Ingestion[Ingestion API]
  Ingestion --> Queue[(Redis Stream)]
  Queue --> Worker
  Worker -->|logs| DB
  DB -->|stats| Ingestion
```

| Folder           | What is in it                                    |
| ---------------- | ------------------------------------------------ |
| `apps/web`       | Next.js website: chat and dashboard              |
| `apps/api`       | Chat API (Hono)                                  |
| `apps/ingestion` | Ingestion API, worker and dashboard stats        |
| `apps/live`      | Runs the backend as one server, for free hosting |
| `packages/sdk`   | The logging SDK                                  |
| `packages/db`    | Prisma schema and migrations                     |
| `deploy/k8s`     | Kubernetes files                                 |

## Run it

You need Docker and two free API keys: [Gemini](https://aistudio.google.com) and [Groq](https://console.groq.com).

```bash
cp .env.example .env   # add your keys
docker compose up --build
```

Open http://localhost:3000. The dashboard is at `/dashboard`, and the local code is `local` unless you change it in `.env`.

### On Kubernetes

Needs `k3d` and `kubectl`, and the same `.env` file.

```bash
pnpm k8s:up     # http://localhost:8080
pnpm k8s:down
```

<details>
<summary>Run it for development</summary>

Needs Node 24+ and pnpm 11. Create these files:

```bash
# packages/db/.env
DATABASE_URL=postgresql://coldpress:coldpress@localhost:5433/coldpress

# apps/api/.env
DATABASE_URL=postgresql://coldpress:coldpress@localhost:5433/coldpress
GEMINI_API_KEY=
GROQ_API_KEY=
COLDPRESS_URL=http://localhost:4001/logs
COLDPRESS_API_KEY=local-key

# apps/ingestion/.env
DATABASE_URL=postgresql://coldpress:coldpress@localhost:5433/coldpress
REDIS_URL=redis://localhost:6380
INGESTION_API_KEY=local-key
DASHBOARD_CODE=local
```

```bash
pnpm install
pnpm infra:up
pnpm db:generate
pnpm db:migrate
pnpm dev:backend
pnpm dev:web      # in a second terminal
```

</details>

## Using the SDK

```ts
import { init, withContext } from "@coldpress/sdk";

init({
  app: "chatbot",
  url: process.env.COLDPRESS_URL,
  apiKey: process.env.COLDPRESS_API_KEY,
});

// Optional: connect calls to a conversation.
await withContext({ flow: "chat-reply", conversationId }, () => askTheModel());
```

It watches `fetch`, so the code that calls the model doesn't change. Load it before any AI library, because some of them keep their own copy of `fetch`.

## Schema decisions

| Table            | What it stores                                         |
| ---------------- | ------------------------------------------------------ |
| `conversations`  | Title, status and the visitor who owns it              |
| `messages`       | Each message, its status and the message it replies to |
| `inference_logs` | One row for each AI call                               |

- **Logs have no foreign key to chats.** Other apps can send logs too, and a log should still be saved if its chat is missing. `conversation_id` is plain text for the same reason.
- **The SDK creates the log ID.** If a log is sent twice, it is saved only once.
- **`run_id` groups the calls behind one reply.** In this chatbot it is the ID of the reply, so a log can be traced to the exact message.
- **Token counts can be empty.** Empty means the provider didn't tell us, which is different from zero.
- **Indexes match the reads:** a visitor's chats by date, a chat's messages, and logs by time, app, run and conversation.

## Tradeoffs

- **No login.** A private cookie decides which chats are yours. It is quick to try, but clearing cookies loses your chats.
- **Redis adds one more thing to run**, but logs can wait there when the database is slow or down.
- **Logs can be lost, chats come first.** The SDK retries for a few seconds and then drops the logs. It never slows down or breaks the chat.
- **Redaction uses patterns.** Names and addresses are not caught. The chat messages themselves are stored as typed, because the chat needs them.
- **Stats are calculated on every load.** This is simple and fine for this size, but not for millions of logs.
- **The live demo runs the backend as one server**, because that is what free hosting allows. Docker Compose and Kubernetes run each part separately.

## What I would improve with more time

- Automated tests, starting with redaction, stopped replies and retries
- Real accounts, and a separate key for each app that sends logs
- Limit wrong attempts at the dashboard code
- Cost per call, and alerts when errors go up
- Delete or archive old logs, and pre-calculate stats
- A screen to view and retry failed logs
- Publish the SDK to npm and use it in my other app
