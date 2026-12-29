---
name: teste-navegador
description: Testar fr/zh/pt no navegador real com Playwright neste sandbox (boot sem Supabase real, login simulado, screenshots claro/escuro em iPhone SE, iPhone 16 Pro Max e computador, no Chromium e no WebKit, o motor do Safari) e fazer a validação visual obrigatória dos 6 cenários. Use antes de dar como pronta qualquer mudança de UI ou de fluxo no app.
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
- Relatar: N/N checks por idioma, pageerrors (deve ser 0) e erros de console fora do esperado.

## WebKit (motor do Safari): verificação adicional (decisão da dona, 2026-12-26)

Toda mudança visual roda no **Chromium e no WebKit**. O WebKit não substitui o Chromium: é uma etapa a mais.

- **Instalar quando necessário** (a sessão é temporária, então o WebKit some quando a conversa acaba):
  `bash .claude/skills/teste-navegador/instalar-webkit.sh <pasta-temporária>`. O script instala numa pasta
  separada, nunca em `/opt/pw-browsers` (onde está o Chromium, que continua sendo o padrão), abre uma página de prova
  e, se ela não abrir, instala as bibliotecas do sistema e tenta de novo (2026-12-29: antes ele pulava as bibliotecas
  quando o WebKit já estava baixado). A última linha diz `WEBKIT OK <pasta>` ou `WEBKIT INDISPONIVEL: <motivo>`.
- **Rodar**: os testes importam `{ chromium }`. Fazer uma cópia temporária ao lado do original trocando
  `{ chromium }` por `{ webkit: chromium }` (por exemplo `wk_<teste>.js`, na mesma pasta, para os caminhos
  relativos continuarem valendo) e rodar com `PLAYWRIGHT_BROWSERS_PATH=<pasta> NODE_PATH=/opt/node-tools/node_modules`.
  Apagar a cópia no fim; ela não vai para o repositório.
- **Comparar as capturas nos mesmos tamanhos de tela** (iPhone SE, iPhone 16 Pro Max e computador): Chromium x
  WebKit em cada tamanho, além das 3 telas entre si. A regra de mostrar à dona continua a mesma: imagens só quando
  houver diferença; se tudo estiver igual, uma linha no relatório ("3 telas: ok no Chromium e no WebKit").
- **Falha do roteiro de teste não é falha do produto.** Exemplo real: `ctx.newCDPSession` só existe no Chromium e
  quebra no WebKit. Nesse caso, trocar o trecho na cópia temporária por um equivalente que funcione nos dois
  motores (ou pular só aquela verificação) e dizer no relatório o que foi trocado e por quê.
- **Não mudar o código do produto para contornar** uma falha de infraestrutura ou de teste sem antes investigar a
  causa. Se a falha for de verdade no WebKit, relatar com a captura e propor a correção à dona.
- **Registrar quando o WebKit não estiver disponível**: se o script terminar em `WEBKIT INDISPONIVEL`, rodar só no
  Chromium e escrever no relatório "WebKit: indisponível (<motivo>)". Nunca dar o teste como feito no WebKit sem ter rodado.
- **É uma simulação do motor do Safari, não um iPhone real.** Dizer isso no relatório. O WebKit pega diferenças de
  desenho da página e de JavaScript, mas não reproduz a barra de endereço do Safari, o recorte da câmera, o teclado
  cobrindo botão, o zoom em campo com letra menor que 16 px nem o áudio. Se a mudança mexer nisso, avisar a dona
  que falta conferir num iPhone real.
- **Sem merge, push ou deploy sem autorização explícita da dona**, mesmo com tudo verde nos dois motores.
