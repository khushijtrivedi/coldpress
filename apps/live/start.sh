#!/bin/sh
# Runs from the repo root: updates the database, then starts the server.
set -e
(cd packages/db && node_modules/.bin/prisma migrate deploy)

cd apps/live
export COLDPRESS_URL="http://localhost:${PORT:-4000}/logs"
export COLDPRESS_API_KEY="$INGESTION_API_KEY"
exec node --import tsx --import @coldpress/api/instrument src/index.ts