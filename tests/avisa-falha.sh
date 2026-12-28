# Uso, na 2ª linha de todo tests/<tema>/run.sh (depois do #!/bin/bash):
#   source "$(dirname "$0")/../avisa-falha.sh"
# Por quê (bateria semanal de 2026-12-27): vários run.sh de banco imprimiam "FALHA|..." ou "RESULTADO 47/48" no meio
# do texto e mesmo assim terminavam com "deu certo" (código 0), então a bateria e quem roda à mão contavam "passou".
# Este arquivo guarda uma cópia de tudo o que o run.sh imprime e, no fim, se o run.sh ia terminar com 0 mas a saída tem
# sinal de falha, termina com 1 e diz qual linha foi. Sinais de falha:
#   - uma palavra FALHA ou FALHOU sozinha (ex.: "FALHA|C12 ...", "FALHOU nomes ligados", "FALHA ao aplicar 069");
#   - "RESULTADO ... N/M" com N diferente de M (ex.: "RESULTADO 47/48");
#   - "falhou=N" ou "falhas=N" com N maior que zero.
# "0 FALHAS" e "falhas=0" não contam. Guarda: node tests/avisa-falha/test_run_sh.js (todo run.sh precisa ter a linha).
_AF_LOG=$(mktemp)
exec 3>&1 4>&2
exec > >(tee -a "$_AF_LOG" >&3) 2>&1
_AF_TEE=$!
_af_fim(){
  local st=$?
  exec 1>&3 2>&4
  wait "$_AF_TEE" 2>/dev/null
  if [ "$st" = 0 ]; then
    local ruim
    ruim=$(grep -aE '(^|[^[:alnum:]_])(FALHA|FALHOU)([^[:alnum:]_]|$)' "$_AF_LOG" | head -5)
    [ -n "$ruim" ] || ruim=$(grep -aoE 'RESULTADO[^/]*[0-9]+/[0-9]+' "$_AF_LOG" | awk -F'[^0-9]+' '{n=$(NF-1); m=$NF; if (n != m) print}' | head -5)
    [ -n "$ruim" ] || ruim=$(grep -aE '(falhou|falhas)=[1-9]' "$_AF_LOG" | head -5)
    if [ -n "$ruim" ]; then
      echo "avisa-falha: a saída tem falha, então este teste termina com erro (código 1). Primeiras linhas:" >&2
      printf '%s\n' "$ruim" >&2
      st=1
    fi
  fi
  rm -f "$_AF_LOG"
  exit "$st"
}
trap _af_fim EXIT
