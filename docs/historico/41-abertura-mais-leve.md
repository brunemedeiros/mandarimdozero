# 41. Abertura mais leve (2026-11-28)

Pedido da dona: investigar como baixar menos na abertura (o site no ar ficava pronto em ~12,5 s no "4G lento" do Chrome; quase
todo o tempo é download, ~1,7 MB comprimido em ~220 arquivos). Levantamento só de leitura (subagente) com 5 etapas, do menor risco
para o maior; ~37% do peso dos scripts eram comentários e espaços. Juntar tudo num pacote único foi descartado (o GitHub já entrega
vários arquivos ao mesmo tempo; cada publicação faria baixar tudo de novo; `document.currentScript` em 3 arquivos; testes leem os
arquivos um a um).

| Etapa | O que | Ganho (simulado) | Risco | Situação |
|---|---|---|---|---|
| 1 | Importar/exportar do Anki (jszip, sql.js) só quando usado | ~0,2 s | baixo | feita (2026-11-28, junto com a 2) |
| 2 | Cópia publicada sem comentários e espaços (.js e .css) | ~3 s | baixo a médio | aprovada (2026-11-28) |
| 3 | Painéis Admin/Professora só ao abrir a aba (ficam `teacher-flashcards`, `teacher-invites`, `review-bank-student`) | ~0,9 s | médio | aguarda a dona |
| 4 | Conjugação, Ditados e Desafios (fr) e Hanzi Writer (zh) só na aba; antes resolver `courses/fr-pt-BR/layer.js` (lê dados da Conjugação ao carregar) e `HANZI_WRITER_SUPPORTED` | ~0,7 s | médio | aguarda a dona |
| 5 | Catálogo de textos por área (aluna x painel); no site em inglês, o pt-BR sem travar a abertura | 0,15 a 0,45 s | médio | aguarda a dona |

## Etapa 2: cópia publicada limpa

`scripts/minificar-publicacao.js` roda SÓ na publicação (`.github/workflows/deploy-pages.yml`, passo "Limpa a cópia que vai ao
ar", depois do `__BUILD_ID__` e antes da CSP), com `esbuild@0.24.2` instalado na hora: tira comentários e espaços dos .js e .css,
sem trocar nomes (`minifyWhitespace` apenas). Ficam de fora `shared/vendor`, `service-worker.js`, tests, docs, scripts, supabase.
Se um arquivo não puder ser lido, o passo falha e nada é publicado. O repositório continua com os comentários. A CSP não muda (o
código solto das páginas não é mexido). Erros no ar continuam com os nomes das funções; o número da linha passa a ser de um
arquivo compacto.

Medido (2026-11-28): 219 arquivos, 5.517 KB -> 3.657 KB em disco; abertura comprimida fr 1.739 -> 1.201 KB e zh 1.568 -> 1.075 KB
(-31%); simulação HTTP/2 com 150 ms e 1,6 Mbps: fr 9,6 -> 6,5 s, zh 8,5 -> 5,7 s, 0 erros de página nos dois.

Testes: `tests/publicacao-limpa/test_minificar.js` 4/4 (todos os arquivos passam; nenhum nome de função/variável/classe muda;
seletores de CSS iguais; precisa de `NODE_PATH` com o esbuild). 27 testes de navegador rodados na cópia normal e na limpa, iguais
dos dois lados (csp 12, missoes-animadas 57, login-obrigatorio 127/168/69, animacoes 40, pwa-cache 21/48/14, consentimento 77,
amigos 210, amigos-dupla 255, deck-browser 208, janelas-topo 276, xp 10, i18n 24/20/16, desafios-modulo 75, ditado 64, conjugacao
81, janelas-revisao 40, mural 325, painel-professora 895, checkpoint-zh 26, modo-foco 19); única diferença: `tests/e4/test_core_carregado.js`
conta funções por início de linha no código-fonte (não se aplica à cópia limpa; o site não quebrou).

## Etapa 1: Anki sob demanda (junto com a 2, pedido da dona)

`jszip` e `sql-wasm` saíram do `<head>` de fr e zh (e da lista "busque já", recalculada pelo `csp-atualizar.js`). Só vêm na primeira
importação/exportação: `carregarBibliotecasAnki()` em `shared/anki-parser.js` (uma vez só; sem internet a promessa falha, quem chama
mostra o erro de sempre e a próxima tentativa tenta de novo), chamada em `shared/anki-import-ui.js` e `shared/anki-export.js` antes do
`initSqlJs`. O service worker não listava esses arquivos. Teste novo `tests/publicacao-limpa/test_anki_sob_demanda.js` 14/14 (fr e
zh: abertura sem os dois arquivos; depois da 1ª importação existem; baixados uma vez; sem internet falha e tenta de novo). Anki:
k2f 34/34, 52/52, 32/32; anki-destino 38/38 e 30/30; i18n sem português 6/6; csp 12/12; core carregado 59/59.

Achado: no navegador o jszip tira 1 número do sorteio ao carregar (polyfill de `setImmediate`); sem ele na abertura, o embaralhamento
das opções muda. `tests/paridade-sites/test_atalhos.js` passou a recomeçar a semente depois de abrir a página, igual nas duas árvores
(92/92; antes 26/92). Demais paridades iguais: quase iguais 2770/2770, Desafios 2333/2333, Ditados 828/828, voz 34/34, Conjugação
344/344, módulos 90/90, motor dos Desafios 49/49, CSS 5/5; `test_gramatica_cenario.js` 44/46 igual à `main` (já falhava).

## Etapas 1 e 2 juntas (medido em 2026-11-28)

Abertura comprimida contra a `main`: fr 1.739 -> 1.157 KB (-33%), zh 1.568 -> 1.031 KB (-34%). Simulação HTTP/2 com 150 ms e
1,6 Mbps: fr 9,6 -> 5,9 s, zh 8,5 -> 5,2 s, 0 erros de página. Depois de publicar: medir no ar com o 4G lento do Chrome (antes: 12,5 s).

## No ar (PR #562, mesclado em 2026-11-29)

Publicação conferida: código no ar sem comentários e a abertura sem jszip/sql.js. Medida no site de verdade com o "4G lento" do Chrome
(150 ms, 1,6 Mbps, CPU 4x, Pixel 7, 3 vezes, mediana da página pronta): fr 12,5 -> 10,4 s (-17%), zh 12,5 -> 9,7 s (-22%). O ganho
no ar é menor que o da simulação HTTP/2 (-38%): a medida do Chrome põe 150 ms em CADA um dos ~220 pedidos e o HTML de cada página
(~95 KB comprimidos, com o CSS escrito dentro) não foi limpo. No ar, depois de publicar: `tests/missoes-animadas/` 57/57 e
`tests/publicacao-limpa/test_anki_sob_demanda.js` 14/14 apontados para app.profbrune.com.br; 0 erros de página e 0 bloqueios da CSP.
Próximas etapas (3 a 5) e o CSS de dentro do HTML (`docs/css-comum/plano.md`) continuam esperando a dona.
