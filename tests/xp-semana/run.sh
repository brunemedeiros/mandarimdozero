#!/usr/bin/env bash
source "$(dirname "$0")/../avisa-falha.sh"  # termina com erro se a saída tiver FALHA (tests/avisa-falha.sh)
# XP da semana no topo + janelinha + avisos de XP fora das telas de conclusão.
set -e
cd "$(dirname "$0")/../.."
node tests/xp-semana/test_calculo.js
node tests/xp-semana/test_playwright.js
