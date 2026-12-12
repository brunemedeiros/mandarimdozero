#!/bin/bash
# P-120 (181): duas leituras do mesmo evento em agendas diferentes AO MESMO TEMPO (rotina + "Sincronizar agora") criam uma aula só.
# Usa o banco local de tests/aulas-presenca/run.sh (rode aquele antes). Cria e apaga os próprios dados (ids 182...).
HERE="$(cd "$(dirname "$0")" && pwd)"; Q="psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At"
$Q -f "$HERE/limpar.sql" >/dev/null 2>&1; $Q -f "$HERE/setup.sql" >/dev/null 2>&1
($Q -v cal=a@x -v sl=3 -f "$HERE/ler.sql" >/dev/null 2>&1 &); sleep 0.8
$Q -v cal=b@x -v sl=0 -f "$HERE/ler.sql" >/dev/null 2>&1; sleep 3
n=$($Q -c "select count(*) from teacher_class_logs where teacher_id='18200000-0000-0000-0000-0000000000a1'")
$Q -f "$HERE/limpar.sql" >/dev/null 2>&1
if [ "$n" = "1" ]; then echo "1/1 verificações (181 concorrência): duas leituras ao mesmo tempo = 1 aula"; else echo "FALHOU 181 concorrência: $n aulas"; exit 1; fi
