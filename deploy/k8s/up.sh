#!/usr/bin/env bash
# Runs Coldpress on a local k3s cluster at http://localhost:8080. Safe to run again.
set -euo pipefail
cd "$(dirname "$0")/../.."

if [ ! -f .env ]; then
  echo "Create .env first: copy .env.example and add your API keys."
  exit 1
fi

# Always use our own cluster, never another one you are connected to.
kube() { kubectl --context k3d-coldpress "$@"; }

if ! k3d cluster get coldpress >/dev/null 2>&1; then
  k3d cluster create coldpress --port "8080:80@loadbalancer" --wait
fi

echo "Building images..."
BUILDX_NO_DEFAULT_ATTESTATIONS=1 docker compose build
k3d image import coldpress-backend coldpress-web --cluster coldpress

echo "Starting databases..."
kube apply -f deploy/k8s/config.yaml -f deploy/k8s/databases.yaml
kube create secret generic coldpress-keys -n coldpress --dry-run=client -o yaml \
  --from-env-file=<(tr -d '"' < .env) | kube apply -f -
kube rollout status statefulset/postgres statefulset/redis -n coldpress --timeout 180s

echo "Running migrations..."
kube delete job migrate -n coldpress --ignore-not-found
kube apply -f deploy/k8s/migrate.yaml
kube wait --for=condition=complete job/migrate -n coldpress --timeout 180s

echo "Starting the app..."
kube apply -f deploy/k8s/backend.yaml -f deploy/k8s/web.yaml
kube rollout restart deployment -n coldpress
kube rollout status deployment/api deployment/ingestion deployment/worker deployment/web \
  -n coldpress --timeout 180s

echo "Ready: http://localhost:8080"