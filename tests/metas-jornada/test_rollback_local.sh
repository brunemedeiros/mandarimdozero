#!/bin/bash
# 186: o rollback remove SÓ os objetos da feature e a 186 pode ser aplicada de novo (Postgres LOCAL).
# Compara o esquema public (tabelas, funções, regras de acesso, permissões) de um banco montado até a 185 com o de um
# banco com a 186 depois do rollback. Uso: bash tests/metas-jornada/test_rollback_local.sh
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT="$HERE/../.."; MIG="$ROOT/shared/supabase_migrations"
P="psql -h /tmp/pg -p 54329 -U pguser -q -X -At -v ON_ERROR_STOP=1"
monta(){ bash "$ROOT/tests/fase-identity/build_db.sh" "$1" >/dev/null 2>&1
  for f in $(ls "$MIG" | sort | grep -E '^(0(59|6[1-9]|7[0-9]|8[0-9]|9[0-9])|1[0-7][0-9]|18[0-5])_' | grep -v rollback); do
    psql -h /tmp/pg -p 54329 -U pguser -q -v ON_ERROR_STOP=0 "$1" -f "$MIG/$f" >/dev/null 2>&1 || true; done; }
# Foto do esquema: cada lista em ordem fixa (string_agg com ORDER BY da própria expressão).
FOTO="select md5(concat_ws('#',
  (select string_agg(x, ',' order by x) from (select c.relname||':'||c.relkind::text x from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public') t),
  (select string_agg(x, ',' order by x) from (select p.proname||'('||pg_get_function_identity_arguments(p.oid)||')'||md5(p.prosrc)||coalesce(array_to_string(p.proacl,';'),'') x from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public') t),
  (select string_agg(x, ',' order by x) from (select tablename||'.'||policyname||':'||coalesce(qual,'')||coalesce(with_check,'') x from pg_policies where schemaname='public') t),
  (select string_agg(x, ',' order by x) from (select table_name||':'||grantee||':'||privilege_type x from information_schema.role_table_grants where table_schema='public') t)))"
OBJ="select (select count(*) from pg_class where relname in ('daily_goal_days','goal_week_celebrations'))||'/'||(select count(*) from pg_proc where proname in ('record_daily_goal','claim_goal_week'))||'/'||(select count(*) from pg_policies where tablename in ('daily_goal_days','goal_week_celebrations'))"
monta metas185; monta metasrb
A=$($P metas185 -c "$FOTO")
$P metasrb -f "$MIG/186_daily_goal_days.sql" >/dev/null 2>&1; C1=$($P metasrb -c "$OBJ")
$P metasrb -f "$MIG/186_daily_goal_days_rollback.sql" >/dev/null; C2=$($P metasrb -c "$OBJ"); B=$($P metasrb -c "$FOTO")
$P metasrb -f "$MIG/186_daily_goal_days.sql" >/dev/null 2>&1; C3=$($P metasrb -c "$OBJ")
echo "objetos (tabelas/funções/regras): com 186=$C1  depois do rollback=$C2  reaplicada=$C3"
echo "esquema até 185 = esquema depois do rollback: $( [ "$A" = "$B" ] && echo sim || echo NÃO )"
ok=0; f=0
[ "$C1" = "2/2/2" ] && ok=$((ok+1)) || f=$((f+1))
[ "$C2" = "0/0/0" ] && ok=$((ok+1)) || f=$((f+1))
[ "$A" = "$B" ] && ok=$((ok+1)) || f=$((f+1))
[ "$C3" = "2/2/2" ] && ok=$((ok+1)) || f=$((f+1))
echo "RESULTADO 186-rollback passou=$ok falhou=$f"
[ $f = 0 ]
