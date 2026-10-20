#!/usr/bin/env bash
# Runs the migrations + SQL tests against a throwaway Postgres container.
set -euo pipefail
cd "$(dirname "$0")/.."
name=swapmatch-sqltest
docker rm -f "$name" >/dev/null 2>&1 || true
docker run -d --name "$name" -e POSTGRES_PASSWORD=pw postgres:16 >/dev/null
trap 'docker rm -f "$name" >/dev/null' EXIT
until docker exec "$name" pg_isready -U postgres >/dev/null 2>&1; do sleep 1; done
sleep 1
psql() { docker exec -i "$name" psql -U postgres -v ON_ERROR_STOP=1 -q "$@"; }
psql < tests/auth_shim.sql
for f in migrations/*.sql; do psql < "$f"; done
psql < tests/matching_test.sql
