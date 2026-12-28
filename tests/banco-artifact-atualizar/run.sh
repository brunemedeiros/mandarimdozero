#!/bin/bash
source "$(dirname "$0")/../avisa-falha.sh"  # termina com erro se a saída tiver FALHA (tests/avisa-falha.sh)
# Ensaio do scripts/banco-artifact-atualizar.py (Etapa 4a do /pt) num Postgres LOCAL (nunca produção), com dados inventados.
# Rodar: bash tests/banco-artifact-atualizar/run.sh
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT="$HERE/../.."; MIG="$ROOT/shared/supabase_migrations"
DB=rbartifact
P="psql -h /tmp/pg -p 54329 -U pguser -q -v ON_ERROR_STOP=1"
bash "$ROOT/tests/fase-identity/build_db.sh" $DB >/dev/null 2>&1
$P $DB -c "create or replace function storage.foldername(name text) returns text[] language sql immutable as \$\$ select string_to_array(name, '/') \$\$" >/dev/null
$P $DB -c "do \$\$ begin if not exists (select 1 from pg_policies where policyname='support_materials_owner_insert') then create policy support_materials_owner_insert on storage.objects for insert to authenticated with check (true); end if; end \$\$" >/dev/null
for f in $(ls "$MIG" | sort | grep -E '^0(59|6[1-9]|7[0-9]|8[0-9]|90|94|95|96)_'); do
  $P $DB -f "$MIG/$f" >/dev/null 2>&1 || { echo "FALHA ao aplicar $f"; exit 1; }
done
for f in 112_review_bank_shared_schedule 143_review_bank_typed_text; do $P $DB -f "$MIG/$f.sql" >/dev/null; done
TMP=$(mktemp -d)
$P $DB -f "$HERE/fixture.sql" >/dev/null
python3 "$HERE/fixture_arquivo.py" > "$TMP/arquivo.json"
printf 'beto\tag-so-site-parecido\nbeto\tag-casa\n' > "$TMP/cortes.tsv"  # ag-casa casa com o artifact: não pode ser cortado
python3 "$ROOT/scripts/banco-artifact-atualizar.py" --arquivo "$TMP/arquivo.json" --professora 97000000-0000-0000-0000-0000000000a1 --cortar "$TMP/cortes.tsv" > "$TMP/saida.sql"
$P $DB -At -f "$TMP/saida.sql" > "$TMP/r1.txt"
$P $DB -At -f "$TMP/saida.sql" > "$TMP/r2.txt"
cat "$TMP/r1.txt" | sed 's/^/  1a rodada: /'
cat "$TMP/r2.txt" | sed 's/^/  2a rodada: /'
$P $DB -At -f "$HERE/verificar.sql" | grep -v '^\s*$'
# aluno com conta vinculada: o script recusa
$P $DB -c "update review_bank_students set linked_student_id = '97000000-0000-0000-0000-0000000000b1' where import_key = 'ana'" >/dev/null
if $P $DB -At -f "$TMP/saida.sql" > /dev/null 2> "$TMP/err.txt"; then echo "FALHA|aluno vinculado deveria travar"; else grep -q 'conta vinculada' "$TMP/err.txt" && echo "ok|aluno com conta vinculada: o script para sem gravar nada" || { echo "FALHA|erro inesperado"; cat "$TMP/err.txt"; }; fi
rm -rf "$TMP"
