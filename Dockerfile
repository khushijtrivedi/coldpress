FROM node:24-slim AS base
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates openssl tini \
  && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm@11
WORKDIR /app

# Packages are downloaded in their own layer, so code changes don't download them again.
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch

COPY . .
RUN pnpm install --frozen-lockfile && pnpm db:generate

ENTRYPOINT ["tini", "--"]

FROM base AS web
ARG NEXT_PUBLIC_CONTACT_EMAIL
ENV API_URL=http://api:4000 INGESTION_URL=http://ingestion:4001
WORKDIR /app/apps/web
RUN node_modules/.bin/next build && chown -R node .next
USER node
EXPOSE 3000
CMD ["node_modules/.bin/next", "start"]

# Last, so hosts that build without a target get this one.
# One image for the API, ingestion, worker and migrations. Only the command differs.
FROM base AS backend
USER node