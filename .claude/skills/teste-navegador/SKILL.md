---
name: teste-navegador
description: Testar fr/zh/pt no navegador real com Playwright neste sandbox (boot sem Supabase real, login simulado, screenshots claro/escuro em iPhone SE, iPhone 16 Pro Max e computador) e fazer a validação visual obrigatória dos 6 cenários. Use antes de dar como pronta qualquer mudança de UI ou de fluxo no app.
---

# Teste no navegador (Playwright)

Modelos prontos: `tests/deck-browser/test_playwright.js`, `tests/fase-f/test_playwright.js`.

- Chromium já instalado (`PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`); nunca `playwright install`.
- Servir o repo estático (servidor local tratando caminho terminado em `/` como `index.html`; o router tira `/index.html`).
- CDN do Supabase é bloqueado: stubar `window.supabase.createClient()` antes do app. `ERR_TUNNEL_CONNECTION_FAILED` é esperado.
- `browser.newContext({ serviceWorkers: 'block' })` (o SW do PWA intercepta fetch).
- Login simulado: atribuir `CURRENT_USER = {...}` SEM `window.` (é `let` top-level). Monkey-patch só de funções de rede.
- Microfone: `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream` + permissão `microphone`.
- Usar cliques/digitação reais; esperar re-render (nó antigo some depois de clique).
- Validação visual obrigatória para cor/layout novo: fr claro, fr escuro, zh claro, zh escuro, pt claro, pt escuro
  (o `/pt` é beta, gerado do fr por `scripts/gerar-pt-index.py`, cor em `pt/tema.css`).
  Olhar os screenshots de verdade, não só o assert.
- **3 telas em toda mudança visual** (decisão da dona, 2026-12-09), testadas por conta própria, sem ela pedir:
  `devices['iPhone SE (3rd gen)']` (375 px), `devices['iPhone 16 Pro Max']` (440 px) e computador
  (`devices['Desktop Chrome']`, 1280 px). Só mostrar as capturas à dona quando algo cortar, sumir ou ficar
  diferente entre as 3; se tudo estiver certo, basta uma linha no relatório ("3 telas: ok"), sem imagens.
- O Chromium não reproduz o que é só do Safari do iPhone (barra de endereço, recorte da câmera, zoom em campo
  com letra menor que 16 px, teclado cobrindo botão, áudio). Se a mudança mexer nisso, avisar a dona para
  conferir no iPhone real.
- Relatar: N/N checks por idioma, pageerrors (deve ser 0) e erros de console fora do esperado.
