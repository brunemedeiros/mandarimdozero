#!/bin/bash
source "$(dirname "$0")/../avisa-falha.sh"  # termina com erro se a saída tiver FALHA (tests/avisa-falha.sh)
# 171 e 178 (ficha do aluno: resumo das aulas): Postgres LOCAL (nunca produção) com todas as migrations do repositório, 171 aplicada 2 vezes.
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT="$HERE/../.."; MIG="$ROOT/shared/supabase_migrations"
bash "$ROOT/tests/banco-local.sh" >/dev/null
DB=ficha171; P="psql -h /tmp/pg -p 54329 -U pguser -q"
$P postgres -c "drop database if exists $DB" -c "create database $DB" >/dev/null 2>&1
$P $DB -f "$ROOT/tests/fase-identity/stub_auth_storage.sql" >/dev/null 2>&1
$P $DB -c "create or replace function storage.foldername(name text) returns text[] language sql immutable as \$\$ select string_to_array(name, '/') \$\$" >/dev/null 2>&1
for f in $(ls "$MIG" | sort | grep -E '^[01][0-9][0-9][a-z]?_' | grep -v -E '^(171|178)_'); do $P $DB -f "$MIG/$f" >/dev/null 2>&1 || true; done
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/171_teacher_student_classes_summary.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/171_teacher_student_classes_summary.sql" >/dev/null
echo "171 aplicada (duas vezes)"
OUT=$($P $DB -At -f "$HERE/test_171.sql" 2>&1 | grep -v '^\s*$')
echo "$OUT"
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/178_ficha_aulas_banco_e_feitas.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/178_ficha_aulas_banco_e_feitas.sql" >/dev/null
echo "178 aplicada (duas vezes)"
OUT2=$($P $DB -At -f "$HERE/test_178.sql" 2>&1 | grep -v '^\s*$')
echo "$OUT2"
OUT="$OUT
$OUT2"
echo "$OUT" | grep -q FALHA && exit 1
echo "$OUT" | grep -qE 'ERROR|ERRO' && exit 1
exit 0
