#!/bin/bash
source "$(dirname "$0")/../avisa-falha.sh"  # termina com erro se a saída tiver FALHA (tests/avisa-falha.sh)
# 185 (estudo antes de trazer) -- Postgres LOCAL (nunca produção): mesma base do teste da 112 + 112, 127, 143, 166, 168 e a 184 (duas vezes, idempotente).
# Cluster em /tmp/pg:54329 (ver tests/perfil-privado/run.sh).
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT="$HERE/../.."; MIG="$ROOT/shared/supabase_migrations"
DB=rbbrought185
P="psql -h /tmp/pg -p 54329 -U pguser -q -v ON_ERROR_STOP=1"
bash "$ROOT/tests/fase-identity/build_db.sh" $DB >/dev/null 2>&1
$P $DB -c "create or replace function storage.foldername(name text) returns text[] language sql immutable as \$\$ select string_to_array(name, '/') \$\$" >/dev/null
$P $DB -c "do \$\$ begin if not exists (select 1 from pg_policies where policyname='support_materials_owner_insert') then create policy support_materials_owner_insert on storage.objects for insert to authenticated with check (true); end if; end \$\$" >/dev/null
for f in $(ls "$MIG" | sort | grep -E '^0(59|6[1-9]|7[0-9]|8[0-9]|90|94|95|96)_'); do
  $P $DB -f "$MIG/$f" >/dev/null 2>&1 || { echo "FALHA ao aplicar $f"; $P $DB -f "$MIG/$f" 2>&1 | tail -3; exit 1; }
done
$P $DB -f "$MIG/112_review_bank_shared_schedule.sql" >/dev/null
$P $DB -f "$MIG/127_bank_home_correction.sql" >/dev/null
$P $DB -f "$MIG/127_bank_home_correction.sql" >/dev/null
$P $DB -f "$MIG/143_review_bank_typed_text.sql" >/dev/null
$P $DB -f "$MIG/143_review_bank_typed_text.sql" >/dev/null
$P $DB -f "$MIG/166_my_bank_item_keys.sql" >/dev/null
$P $DB -f "$MIG/166_my_bank_item_keys.sql" >/dev/null
$P $DB -f "$MIG/168_my_bank_card_class_state.sql" >/dev/null
$P $DB -f "$MIG/168_my_bank_card_class_state.sql" >/dev/null
$P $DB -f "$MIG/185_bank_brought_progress.sql" >/dev/null
$P $DB -f "$MIG/185_bank_brought_progress.sql" >/dev/null
echo "migrations aplicadas (base + 185 duas vezes)"
psql -h /tmp/pg -p 54329 -U pguser $DB -q -At -f "$HERE/test_185.sql" 2>&1 | grep -v '^\s*$'
