#!/bin/bash
source "$(dirname "$0")/../avisa-falha.sh"  # termina com erro se a saída tiver FALHA (tests/avisa-falha.sh)
# 166 (links da aula) -- Postgres LOCAL: banco com as migrations até 165 (as que dependem de cron/vault falham e são puladas) + 165 duas vezes.
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT="$HERE/../.."; MIG="$ROOT/shared/supabase_migrations"
P="psql -h /tmp/pg -p 54329 -U pguser -q -v ON_ERROR_STOP=1"
bash "$ROOT/tests/fase-identity/build_db.sh" links165 >/dev/null 2>&1
$P links165 -c "create or replace function storage.foldername(name text) returns text[] language sql immutable as \$\$ select string_to_array(name, '/') \$\$" >/dev/null 2>&1 || true
for f in $(ls "$MIG" | sort | grep -E '^(0(59|6[1-9]|7[0-9]|8[0-9]|9[0-9])|1[0-5][0-9]|16[0-5])'); do $P links165 -f "$MIG/$f" >/dev/null 2>&1 || true; done
$P links165 -f "$MIG/166_class_links_meet_notebook.sql" >/dev/null 2>&1; $P links165 -f "$MIG/166_class_links_meet_notebook.sql" >/dev/null 2>&1
$P links165 -f "$MIG/167_teacher_class_links_cover.sql" >/dev/null 2>&1
$P links165 -f "$MIG/176_my_class_links_active_link.sql" >/dev/null 2>&1; $P links165 -f "$MIG/176_my_class_links_active_link.sql" >/dev/null 2>&1
echo "166 aplicada duas vezes"
psql -h /tmp/pg -p 54329 -U pguser links165 -q -At -f "$HERE/test_166.sql" 2>&1 | grep -v '^\s*$'
