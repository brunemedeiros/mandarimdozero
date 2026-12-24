#!/bin/bash
# 186: as permissões finais das 2 tabelas e 2 funções ficam IGUAIS nos dois bancos (Postgres LOCAL; pedido da dona, 2026-12-24).
# A produção e o Staging têm regras padrão diferentes para funções novas (lidas ao vivo em 2026-12-24, só leitura):
#   produção: funções novas do postgres já nascem com execução para anon, authenticated e service_role;
#   Staging:  funções novas do postgres nascem só com o dono.
# As de tabelas são iguais nos dois (anon, authenticated e service_role com tudo). Este teste monta um banco com cada regra,
# aplica a 186 e compara com as permissões lidas no Staging depois da aplicação de 2026-12-24 (versão 20261224023724).
# Uso: bash tests/metas-jornada/test_permissoes_local.sh [arquivo-da-186]   (padrão: o arquivo atual)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT="$HERE/../.."; MIG="$ROOT/shared/supabase_migrations"
F186=${1:-$MIG/186_daily_goal_days.sql}
H="-h /tmp/pg -p 54329 -U pguser"
P="psql $H -q -X -At -v ON_ERROR_STOP=1"
bash "$ROOT/tests/banco-local.sh" >/dev/null
BASE=metasperm
if ! $P "$BASE" -c "select 1 from pg_proc where proname='restart_course'" 2>/dev/null | grep -q 1; then
  bash "$ROOT/tests/fase-identity/build_db.sh" "$BASE" >/dev/null 2>&1
  for f in $(ls "$MIG" | sort | grep -E '^(0(59|6[1-9]|7[0-9]|8[0-9]|9[0-9])|1[0-7][0-9]|18[0-5])_' | grep -v rollback); do
    psql $H -q -v ON_ERROR_STOP=0 "$BASE" -f "$MIG/$f" >/dev/null 2>&1 || true; done
fi
# Lidas no Staging depois da 186 (o dono lá é postgres; aqui é pguser, trocado na comparação). O "m" (MAINTAIN) só existe no
# Postgres 17 (Staging e produção); o Postgres local é 16, então a comparação ignora o "m" dos dois lados.
ESPERADO_FN='{postgres=X/postgres,authenticated=X/postgres}'
ESPERADO_TB='{postgres=arwdDxtm/postgres,authenticated=rxtm/postgres,service_role=arwdDxtm/postgres}'
ESPERADO_TB=${ESPERADO_TB//m\//\/}
FOTO="select string_agg(k||'='||replace(v,'pguser','postgres'), ' ' order by k) from (
  select p.proname::text k, p.proacl::text v from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in ('record_daily_goal','claim_goal_week')
  union all select c.relname::text, replace(c.relacl::text,'m/','/') from pg_class c where c.relnamespace='public'::regnamespace and c.relname in ('daily_goal_days','goal_week_celebrations')) t"
ESPERADO="claim_goal_week=$ESPERADO_FN daily_goal_days=$ESPERADO_TB goal_week_celebrations=$ESPERADO_TB record_daily_goal=$ESPERADO_FN"
ok=0; falhou=0
roda(){ # $1 = nome, $2 = regras padrão extras de funções
  local DB="metasperm_$1"
  dropdb $H --if-exists "$DB" >/dev/null 2>&1; createdb $H -T "$BASE" "$DB"
  $P "$DB" -c "alter default privileges for role pguser in schema public grant all on tables to anon, authenticated, service_role; $2" >/dev/null
  $P "$DB" -f "$F186" >/dev/null
  local R; R=$($P "$DB" -c "$FOTO")
  if [ "$R" = "$ESPERADO" ]; then ok=$((ok+1)); echo "  $1: igual ao Staging"; else falhou=$((falhou+1)); echo "  $1: DIFERENTE do Staging -> $R"; fi
  dropdb $H "$DB" >/dev/null 2>&1
}
# O banco local já nasce com a regra da produção para funções; o modo Staging tira essa regra (função nova só com o dono).
roda staging "alter default privileges for role pguser in schema public revoke execute on functions from anon, authenticated, service_role;"
roda producao "alter default privileges for role pguser in schema public grant execute on functions to anon, authenticated, service_role;"
echo "RESULTADO 186-permissoes passou=$ok falhou=$falhou"
