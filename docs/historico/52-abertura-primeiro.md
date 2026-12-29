# 52. Abertura primeiro: o logo aparece desde o primeiro instante (2026-12-29)

Pedido da dona ("faça o conserto da abertura num PR separado"): ao abrir um site pela primeira vez (ex.: trocar de curso, do /fr/
para o /zh/), a tela de abertura com o logo animado só aparecia uns 2,5 s depois no celular; antes disso a tela ficava vazia (ou
parada na página anterior). Vale para fr, zh e pt. Só visual/desempenho: sem janela de novidades; tudo grátis.

## Causa

- O navegador não desenha nada enquanto o CSS do `<head>` não chega, e eram ~56 arquivos de CSS. Eles só começavam a baixar depois
  do `supabase-js` (script que trava a leitura da página) porque a política de segurança por `<meta>` (CSP) desliga a busca
  antecipada do navegador, e a lista "busque já" (`scripts/csp-atualizar.js`) só tinha scripts.
- No Safari (WebKit, o navegador de todas as alunas que usam celular) havia mais um motivo: ele só mostra uma página nova quando ela
  tem texto ou imagem; o logo é desenho (SVG) e não conta. Medido: no WebKit a abertura NUNCA aparecia antes do site abrir.

## O que mudou

- `shared/abertura.css` (novo, comum aos sites): todo o CSS da tela de abertura, com cores próprias iguais ao `:root` de cada site
  (padrão = fr/pt; `data-paleta="zh"` no `#login-screen` do zh), claro e escuro (o tema salvo já é aplicado no `<head>` antes), e o
  "reduzir movimento". As regras saíram dos `index.html` (e o `<style>` que ficava dentro da marcação do logo).
- `fr/index.html` e `zh/index.html` (o pt é gerado do fr): o `<head>` termina logo depois do tema salvo e do `abertura.css`; a marcação
  de `#login-screen` é a 1ª coisa do `<body>`; o resto do `<head>` de antes (supabase-js, fontes e todo o CSS) vem logo depois, na
  mesma ordem. A ordem dos scripts não mudou.
- Uma imagem vazia e invisível (`.ab-sinal`, `data:` SVG de 64x64) dentro da abertura faz o Safari desenhar a página na hora.
- `scripts/csp-atualizar.js`: a lista "busque já" agora tem o CSS (`as="style"`) e segue a ordem da página (anti-moldura, CSS da
  abertura, supabase-js, CSS da página, scripts). Sem isso o ensaio piorava (7 a 14 s), porque cada CSS só era descoberto na hora.
- `shared/abertura-estilos.js` (novo, logo depois do CSS da página): estilo que um script põe no `<head>` durante o uso
  (`emoji-icons.js`, `my-courses.js`) ficaria antes do CSS da página; ele leva esses estilos para depois, como era. Conferido:
  as ~5.970 regras de cada site ficam na mesma ordem de antes (fora as da abertura).
- `scripts/gerar-pt-index.py`: o `pt/tema.css` entra na marca `<!-- /CSS da página -->` (antes era no `</head>`).

Arquivo ligado ou inline deu o mesmo tempo (0,41 s nos dois, no ensaio), por isso ficou o arquivo comum (sem repetir CSS no fr e no zh).
Testado também: o anti-moldura depois da abertura ganharia ~0,1 s, mas ele fica no começo do `<head>` (regra de segurança).

## Medido (Playwright, servidor HTTP/2 com gzip e cache de 10 min como o GitHub Pages, celular 375 px, rede 120 ms e 6 Mbit/s; mediana de 5)

| | Chromium 1ª visita: logo / site aberto | Chromium com cache | WebKit 1ª visita: logo / site aberto | WebKit com cache |
|---|---|---|---|---|
| fr antes | 2,65 s / 2,83 s | 0,08 / 0,15 s | nunca / 2,82 s | nunca / 0,81 s |
| fr depois | **0,31 s** / 2,71 s | 0,10 / 0,19 s | **0,78 s** / 2,79 s | (abre direto) / 0,39 s |
| zh antes | 2,42 s / 2,54 s | 0,08 / 0,15 s | nunca / 2,47 s | nunca / 0,76 s |
| zh depois | **0,30 s** / 2,41 s | 0,07 / 0,19 s | **0,82 s** / 2,45 s | 0,29 / 0,38 s |

No WebKit a rede lenta é feita pelo próprio servidor (não há CDP), dividindo a banda por igual entre os arquivos: o número absoluto
não se compara com o do Chromium, só o antes x depois. Medidor (fora do repositório): servidor `http2` + `--host-resolver-rules`
(o `page.route` desliga o cache do navegador e piora as medições).

## Guarda

`bash tests/abertura/run.sh`: `test_ordem.js` (ordem do `<head>`/`<body>`, sem CSS antes da abertura, lista "busque já", cores iguais às
do site) e `test_primeiro_desenho_playwright.js` (com o CSS da página segurado, a abertura já está desenhada, na cor certa no claro, no
escuro e no tema salvo; logo parado com "reduzir movimento"; o 1º quadro é igual pixel a pixel à abertura com todo o CSS, a 375 px e no
computador; estilo de script vai para depois do CSS; e, se o WebKit estiver instalado, o Safari desenha com o supabase-js ainda chegando).
Regra curta em `.claude/rules/frontend-fr-zh.md` ("Abertura primeiro").
