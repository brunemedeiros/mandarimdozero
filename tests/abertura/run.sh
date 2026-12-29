#!/bin/bash
source "$(dirname "$0")/../avisa-falha.sh"  # termina com erro se a saída tiver FALHA (tests/avisa-falha.sh)
# Abertura primeiro (2026-12-29): a tela de abertura é a primeira coisa desenhada em fr, zh e pt.
# Uso: bash tests/abertura/run.sh   (parte do Safari só roda se o WebKit do Playwright estiver instalado)
HERE=$(cd "$(dirname "$0")" && pwd)
st=0
node "$HERE/test_ordem.js" || st=1
node "$HERE/test_primeiro_desenho_playwright.js" || st=1
exit $st
