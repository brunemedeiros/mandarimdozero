#!/bin/bash
source "$(dirname "$0")/../avisa-falha.sh"  # termina com erro se a saída tiver FALHA (tests/avisa-falha.sh)
# Regressão do Design System do painel (Fase 1): escopo, tokens, contraste e navegador.
# Uso: bash tests/painel-ds/run.sh   (SHOT_DIR=/tmp/painel-shots para salvar screenshots)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
for t in test_escopo test_tokens test_contraste test_playwright test_alinhamento test_ui test_balao test_balao_do_menu; do
  echo "== $t"; node "$HERE/$t.js"
done
