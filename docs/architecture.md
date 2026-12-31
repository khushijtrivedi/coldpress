# Architecture notes

## Ingestion flow

1. The chat API calls Gemini or Groq. The SDK passes the reply through right away and reads a copy.
2. When the call ends, the SDK builds one log, redacts the previews and adds it to a list in memory.
3. Every second it sends the waiting logs to `POST /logs`, up to 50 at a time.
4. The ingestion API checks the key and each log. Good logs go into a Redis Stream and it answers `202`. One bad log doesn't reject the others.
5. The worker reads up to 100 logs, saves them to Postgres, and only then removes them from the queue.

A log normally reaches the database one or two seconds after the call ends.

## Logging strategy

- **Automatic.** The SDK replaces the global `fetch` and only looks at calls to known AI providers. Adding a provider means adding one small reader.
- **Never in the way.** Replies are not held back, and an error in the logging code is caught so it can't break the chat.
- **Context without passing it around.** `withContext` uses Node's `AsyncLocalStorage`, so every AI call inside it gets the conversation and run ID.
- **Three results.** `success`, `error` and `cancelled`. When a user presses stop, it doesn't count as an error.
- **Two speeds.** Total latency, and time to first token, which is what the user feels.
- **Private by default.** Previews are redacted first and then cut to 200 characters, so half an email can't slip through. The dashboard doesn't show previews at all.

## Scaling

Each part does one job and can grow separately. The Kubernetes setup runs two copies of the chat and ingestion APIs.

- **More traffic:** add copies of the APIs. They keep no user data in memory.
- **More logs:** add workers. Redis gives each log to one worker, so they share the work.
- **Sudden spikes:** the queue holds about 100,000 logs. Past that, the oldest are dropped.
- **What breaks first:** Postgres, from writes and from the dashboard reading raw logs. I would split the logs table by date, pre-calculate the stats, and later move logs to a database made for analytics, like ClickHouse.

## What happens when something fails

| Failure                | Result                                                                                    |
| ---------------------- | ----------------------------------------------------------------------------------------- |
| Gemini or Groq fails   | The user sees an error, and the call is logged as `error`                                 |
| User stops a reply     | The partial reply is saved, and both reply and log are `cancelled`                        |
| Ingestion is down      | The SDK retries 3 times, then drops those logs. Chat keeps working                        |
| Redis is down          | Ingestion answers `503`, so the SDK retries                                               |
| Postgres is down       | Queued logs wait in Redis and are saved when it is back. Chat needs Postgres, so it stops |
| The worker crashes     | Its unfinished logs are picked up again after 30 seconds                                  |
| A log is sent twice    | It is saved once, because the ID is the same                                              |
| One log can't be saved | It moves to a separate failed list, and the others are saved                              |
| The API crashes        | Logs still in its memory are lost, usually about one second of them                       |

## Assumptions

- Losing a few logs is acceptable. Slowing down or breaking the chat is not.
- The model gets the last 20 saved messages plus the new one, to keep context short and calls cheap.
- The demo is public and uses free AI keys, so each visitor can send 20 messages an hour, and everyone together 300 a day.
- On the live demo, the free Redis doesn't save to disk, so a restart can lose logs that are still waiting. In Docker Compose and Kubernetes, Redis has its own storage.
