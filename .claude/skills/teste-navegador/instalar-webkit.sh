#!/usr/bin/env bash
# Instala o WebKit do Playwright (o motor do Safari) numa pasta separada, sem tocar no Chromium de /opt/pw-browsers.
# A sessão é temporária: rodar de novo em cada conversa nova (leva uns 5 minutos na primeira vez).
# Uso:   bash .claude/skills/teste-navegador/instalar-webkit.sh [pasta]
# Saída: a última linha é "WEBKIT OK <pasta>" ou "WEBKIT INDISPONIVEL: <motivo>" (código de saída 2).
# Depois: PLAYWRIGHT_BROWSERS_PATH=<pasta> NODE_PATH=/opt/node-tools/node_modules node <teste>.
set -u
DEST="${1:-${TMPDIR:-/tmp}/pw-webkit}"
PW_MODULES="${PW_MODULES:-/opt/node-tools/node_modules}"
falha(){ echo "WEBKIT INDISPONIVEL: $1"; exit 2; }

[ "$DEST" = "/opt/pw-browsers" ] && falha "não instalar na pasta do Chromium (/opt/pw-browsers)"
command -v npx >/dev/null || falha "npx não encontrado"
mkdir -p "$DEST" || falha "não foi possível criar $DEST"

# 1) Baixa só o WebKit, na pasta separada.
PLAYWRIGHT_BROWSERS_PATH="$DEST" npx --no-install playwright install webkit >"$DEST/instalar.log" 2>&1
if ! ls -d "$DEST"/webkit-* >/dev/null 2>&1; then falha "download do WebKit não terminou (ver $DEST/instalar.log)"; fi

# 2) Prova de vida: abre uma página em branco imitando um iPhone. É ela que diz se faltam bibliotecas do sistema.
#    (Antes, o passo das bibliotecas perguntava ao download "deu certo?"; com o WebKit já baixado ele sempre dizia que sim
#    e as bibliotecas nunca eram instaladas: o WebKit não abria. Achado em 2026-12-29, docs/historico/52-*.)
prova(){
  PLAYWRIGHT_BROWSERS_PATH="$DEST" NODE_PATH="$PW_MODULES" node -e "
const { webkit, devices } = require('playwright');
(async () => { const b = await webkit.launch(); const c = await b.newContext({ ...devices['iPhone SE (3rd gen)'] });
  const p = await c.newPage(); await p.setContent('<p>ok</p>'); await b.close(); })()
  .catch(e => { console.error(e.message); process.exit(1); });" >"$DEST/prova.log" 2>&1
}

# 3) Não abriu: instala as bibliotecas do sistema (precisa de root e do apt) e tenta de novo.
if ! prova; then
  npx --no-install playwright install-deps webkit >"$DEST/deps.log" 2>&1 || falha "faltam bibliotecas do sistema e o install-deps falhou (ver $DEST/deps.log)"
  prova || falha "o WebKit não abriu nem depois de instalar as bibliotecas (ver $DEST/prova.log e $DEST/deps.log)"
fi

echo "WEBKIT OK $DEST"
