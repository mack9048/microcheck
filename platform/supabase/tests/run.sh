#!/usr/bin/env bash
# Runs the migrations, seed and workflow test against a throwaway local Postgres 16.
set -euo pipefail
cd "$(dirname "$0")/../.."
PGBIN=${PGBIN:-/usr/lib/postgresql/16/bin}
DIR=$(mktemp -d); PORT=${PGPORT_TEST:-54329}
chmod 777 "$DIR"
RUN() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$*"; else bash -c "$*"; fi; }
RUN "$PGBIN/initdb -D $DIR/data -A trust -U postgres >/dev/null"
RUN "$PGBIN/pg_ctl -D $DIR/data -o '-p $PORT -k $DIR' -l $DIR/log start >/dev/null"
trap 'RUN "$PGBIN/pg_ctl -D $DIR/data stop -m fast >/dev/null"; rm -rf "$DIR"' EXIT
P="psql -h $DIR -p $PORT -U postgres -d postgres -v ON_ERROR_STOP=1 -q"
$P -f supabase/tests/supabase_stub.sql
for f in supabase/migrations/*.sql; do case "$f" in *storage*) continue;; esac; $P -f "$f"; done
$P -f supabase/seed.sql
$P -t -A -f supabase/tests/workflow_test.sql 2>&1 | sed 's/^psql:[^ ]* NOTICE:  /  /' | grep -v '^$'
