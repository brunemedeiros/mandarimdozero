# 41. Abertura mais leve (2026-11-28)

Pedido da dona: investigar como baixar menos na abertura (o site no ar ficava pronto em ~12,5 s no "4G lento" do Chrome; quase
todo o tempo é download, ~1,7 MB comprimido em ~220 arquivos). Levantamento só de leitura (subagente) com 5 etapas, do menor risco
para o maior; ~37% do peso dos scripts eram comentários e espaços. Juntar tudo num pacote único foi descartado (o GitHub já entrega
vários arquivos ao mesmo tempo; cada publicação faria baixar tudo de novo; `document.currentScript` em 3 arquivos; testes leem os
arquivos um a um).

| Etapa | O que | Ganho (simulado) | Risco | Situação |
|---|---|---|---|---|
| 1 | Importar/exportar do Anki (jszip, sql.js) só quando usado | ~0,2 s | baixo | aguarda a dona |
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
