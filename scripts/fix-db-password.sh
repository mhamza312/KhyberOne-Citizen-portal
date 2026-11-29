#!/usr/bin/env bash
# Safely aligns the password of the existing Postgres role with POSTGRES_PASSWORD in .env.
# Use when the pgdata volume was created with an older password ("password authentication failed").
# Does NOT delete the volume or any data. Connects via the container's local unix socket (trust auth).
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env ] || ./scripts/setup-env.sh
set -a; . ./.env; set +a
docker compose up -d postgres
until docker compose exec -T postgres pg_isready -U "$POSTGRES_USER" -d postgres >/dev/null 2>&1; do sleep 2; done
PW_ESC=${POSTGRES_PASSWORD//\'/\'\'}
docker compose exec -T postgres psql -U "$POSTGRES_USER" -d postgres -v ON_ERROR_STOP=1 \
  -c "ALTER ROLE \"$POSTGRES_USER\" WITH PASSWORD '$PW_ESC';"
echo "Password synced. Now run: docker compose up -d --build"
