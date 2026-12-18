#!/usr/bin/env bash
# Runs the schema + RLS tests against a throwaway local Postgres.
# Usage: supabase/tests/run.sh   (needs Postgres 15+ binaries on PATH or PG_BIN)
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
PG_BIN="${PG_BIN:-$(dirname "$(command -v initdb 2>/dev/null || echo /usr/lib/postgresql/16/bin/initdb)")}"
data="$(mktemp -d)"
run() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$*"; else bash -c "$*"; fi; }
[ "$(id -u)" = 0 ] && chown postgres "$data"
run "$PG_BIN/initdb -D $data -U postgres -A trust >/dev/null"
run "$PG_BIN/pg_ctl -D $data -o '-p 54329 -k /tmp' -l $data/log start >/dev/null"
trap 'run "$PG_BIN/pg_ctl -D $data stop -m fast >/dev/null"; rm -rf "$data"' EXIT
sleep 1
psql_() { psql -h /tmp -p 54329 -U postgres -v ON_ERROR_STOP=1 -q "$@"; }
psql_ -c "create database journal_test"
psql_ -d journal_test -f "$here/00_supabase_stub.sql"
for m in "$here"/../migrations/*.sql; do psql_ -d journal_test -f "$m"; done
psql_ -d journal_test -f "$here/10_rls.sql"
