#!/bin/bash
# 186: concorrência REAL entre conexões no Postgres LOCAL (docs/metas-jornada-plano.md, 12.2: B10, B11, B12).
# Monta o banco (migrations até 185 + 186), cria 1 conta de teste, roda as conexões em paralelo e apaga a conta no fim.
# Uso: bash tests/metas-jornada/test_trava_local.sh [banco]   (padrão: metas186; recria o banco se ele não tiver a 186)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT="$HERE/../.."; MIG="$ROOT/shared/supabase_migrations"
DB=${1:-metas186}
P="psql -h /tmp/pg -p 54329 -U pguser -q -X -At -v ON_ERROR_STOP=1"
bash "$ROOT/tests/banco-local.sh" >/dev/null
if ! $P "$DB" -c "select 1 from pg_proc where proname='record_daily_goal'" 2>/dev/null | grep -q 1; then
  bash "$ROOT/tests/fase-identity/build_db.sh" "$DB" >/dev/null 2>&1
  for f in $(ls "$MIG" | sort | grep -E '^(0(59|6[1-9]|7[0-9]|8[0-9]|9[0-9])|1[0-7][0-9]|18[0-5])_' | grep -v rollback); do
    psql -h /tmp/pg -p 54329 -U pguser -q -v ON_ERROR_STOP=0 "$DB" -f "$MIG/$f" >/dev/null 2>&1 || true; done
  $P "$DB" -f "$MIG/186_daily_goal_days.sql" >/dev/null
fi
U=00000000-0000-4000-a000-0000000000c3
$P "$DB" -c "delete from auth.users where id='$U'; insert into auth.users(id,email) values ('$U','zz-metas-trava@example.invalid')" >/dev/null
COMO="set role authenticated; select set_config('request.jwt.claim.sub','$U',false);"
ok=0; falhou=0; falhas=""
conta(){ if [ "$1" = 1 ]; then ok=$((ok+1)); else falhou=$((falhou+1)); falhas="$falhas $2"; fi; }
agora(){ date +%s.%N; }

# B10: A grava "a" e segura a transação 3 s; B grava "b" no mesmo dia durante a espera -> B espera A; final [a, b].
( $P "$DB" -c "begin; $COMO select (public.record_daily_goal('frances', current_date, array['T1/a'], false, 2::smallint)).goal; select pg_sleep(3); commit;" >/dev/null ) &
PA=$!
sleep 0.5
T0=$(agora)
$P "$DB" -c "$COMO select (public.record_daily_goal('frances', current_date, array['T1/b'], false, 1::smallint)).goal" >/dev/null
T1=$(agora); wait $PA
ESPERA=$(echo "$T1 - $T0" | bc)
FINAL=$($P "$DB" -c "select lesson_keys::text || '|' || goal from public.daily_goal_days where user_id='$U' and day=current_date and course_key='frances'")
echo "B10: B esperou ${ESPERA}s; final $FINAL"
conta $( [ "$(echo "$ESPERA >= 2.4" | bc)" = 1 ] && [ "$FINAL" = "{T1/a,T1/b}|2" ] && echo 1 || echo 0 ) "B10(espera=$ESPERA,final=$FINAL)"

# B11: A reserva a semana e segura 3 s; B reserva a mesma semana durante a espera -> A true, B false.
SEG="(current_date - extract(isodow from current_date)::int + 1)"
( $P "$DB" -c "begin; $COMO select public.claim_goal_week('frances', $SEG); select pg_sleep(3); commit;" > /tmp/pg-b11-a.txt ) &
PA=$!; sleep 0.5
RB=$($P "$DB" -c "$COMO select public.claim_goal_week('frances', $SEG)" | tail -1)
wait $PA; RA=$(grep -E '^(t|f)$' /tmp/pg-b11-a.txt | head -1); rm -f /tmp/pg-b11-a.txt
echo "B11: A=$RA B=$RB"
conta $( [ "$RA" = t ] && [ "$RB" = f ] && echo 1 || echo 0 ) "B11(A=$RA,B=$RB)"

# B12: 200 chamadas por 20 conexões ao mesmo tempo; 2 dias x 20 lições = 40 lições distintas, cada uma 5 vezes.
$P "$DB" -c "delete from public.daily_goal_days where user_id='$U'" >/dev/null
seq 0 199 | xargs -P 20 -I{} sh -c "n={}; l=\$(( n % 40 )); d=\$(( l / 20 )); $P $DB -c \"$COMO select 1 from public.record_daily_goal('frances', current_date - \$d, array['T2/l'||lpad('\$l',2,'0')], (\$n % 7 = 0), 1::smallint)\" >/dev/null"
TOTAL=$($P "$DB" -c "select coalesce(sum(cardinality(lesson_keys)),0) || '|' || count(*) || '|' || (select count(distinct k) from public.daily_goal_days, unnest(lesson_keys) k where user_id='$U') || '|' || (case when bool_or(review_done) then 't' else 'f' end) from public.daily_goal_days where user_id='$U'")
echo "B12: total|dias|distintas|revisão = $TOTAL"
conta $( [ "$TOTAL" = "40|2|40|t" ] && echo 1 || echo 0 ) "B12($TOTAL)"

$P "$DB" -c "delete from auth.users where id='$U'" >/dev/null
RES=$($P "$DB" -c "select (select count(*) from public.daily_goal_days where user_id='$U') + (select count(*) from public.goal_week_celebrations where user_id='$U')")
echo "resíduo: $RES linhas"
[ "$RES" = 0 ] || { falhou=$((falhou+1)); falhas="$falhas residuo"; }
echo "RESULTADO 186-trava passou=$ok falhou=$falhou$( [ $falhou -gt 0 ] && echo " FALHAS:$falhas" )"
[ $falhou = 0 ]
