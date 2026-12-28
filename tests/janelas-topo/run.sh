#!/usr/bin/env bash
source "$(dirname "$0")/../avisa-falha.sh"  # termina com erro se a saída tiver FALHA (tests/avisa-falha.sh)
# Janelas do topo (sequência e XP da semana): contas e navegador.
set -e
cd "$(dirname "$0")/../.."
node tests/janelas-topo/test_calculo.js
node tests/janelas-topo/test_playwright.js
