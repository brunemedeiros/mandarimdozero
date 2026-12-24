# Casca única para todos os sites: auditoria (2026-12-24, só leitura)

Pedido da dona: "como seria uma casca única para todos os sites (fr, zh, pt e futuros), em vez de o fr ser a fonte e os outros
cópias? Prós e contras." Nada de código foi mudado. Base: `main` em `e3a552ac`. Liga com a seção "Site de origem e sites gerados"
da E8 em `docs/i18n/arquitetura-multi-idioma-cursos.md`.

## Em palavras simples

- A "casca" é a página de cada site: abas, menus, telas e a lista de arquivos que ela carrega. Hoje há 3: francês, chinês e português.
- O português é uma cópia automática do francês. O chinês é uma cópia feita à mão. Quase todo conserto é feito duas vezes:
  no último mês, de 55 mudanças na página do francês, 53 também mexeram na do chinês.
- As três páginas já são muito parecidas: nas telas que os três têm, francês e chinês são cerca de 92% iguais. O que muda é
  pouco e conhecido: título e textos de divulgação, cor, as telas próprias (Conjugação, Desafios e Ditados no francês; Hanzi,
  histórias, busca e Manual no chinês) e uma parte do visual próprio do chinês (hanzi e pinyin).
- Proposta: um "molde" neutro, que não é de nenhum idioma, mais uma ficha curta por site dizendo o que ele tem. Um programa
  monta as três páginas a partir disso, como já faz hoje com a do português. Aí nenhum site é "a origem" dos outros.
- Para a aluna não muda nada: o endereço, a tela e o que é grátis ou Premium continuam iguais.
- Como provar: no primeiro passo, o programa precisa montar páginas IDÊNTICAS, letra por letra, às de hoje. Se for idêntica,
  a tela não tem como mudar. As capturas de tela que já existem servem de segunda prova.
- Recomendação: fazer, em passos pequenos (um PR cada), começando depois das festas e antes de o português ganhar a trilha e
  bem antes de um 4º idioma. Montar a página no navegador (opção B) não é recomendado.
- Ponto de atenção: depois disso, ninguém (nem outras conversas) edita mais a página do francês à mão; edita o molde ou a
  ficha do site. A verificação obrigatória dos PRs avisa quem esquecer.

## 1. Medição (números reais, `main` em `e3a552ac`)

Contagem em linhas não vazias, sem comentários quando indicado. Scripts de medição rodados a partir do próprio repositório
(o mesmo corte que `scripts/gerar-pt-index.py` usa para tirar telas).

### 1.1 Tamanho das cascas

| | `fr/index.html` | `zh/index.html` | `pt/index.html` (gerado do fr) |
|---|---|---|---|
| Linhas / bytes | 2.662 / 180,6 KB | 2.817 / 192,0 KB | 2.440 / 166,4 KB |
| CSS escrito na página (linhas, blocos `<style>`) | 1.035 em 20 blocos | 1.314 em 22 blocos | 1.033 em 20 blocos |
| CSS sem comentários | 689 | 946 | 687 |
| HTML das telas (sem CSS, JS e comentários) | 994 | 903 | 804 |
| `<script src>` / CSS ligados | 152 / 59 | 141 / 56 | 142 / 57 |
| Telas (`view-*`) | 15 | 13 | 11 |
| Código JS solto na página | 1 bloco de 9 linhas (tema antes do 1º desenho), igual nos 3 | igual | igual |

### 1.2 O que difere entre fr e zh

- **HTML das telas comuns** (tirando as telas exclusivas: Conjugação, Desafios, Ditados e a janela de importar Desafios no fr;
  Hanzi e as janelas de busca, traço e Manual no zh): fr 859 linhas, zh 833. Diferem em **19 trechos** (66 linhas só no fr,
  40 só no zh), ou seja, cerca de 92% igual. Os 19 trechos são: a aba própria nos 4 menus (topo, barra de baixo, lateral, "Mais"),
  as pílulas do topo do zh (pinyin, busca), o cabeçalho da trilha (seletor de nível no fr x "Nível 1 · HSK 1" fixo no zh),
  botão "Manual da unidade" e pinyin na lição (zh), área das histórias (zh), 2 textos de Configurações, nome no topo, rodapé do
  perfil público e 3 janelas só do fr (seletor de nível, Premium dos Desafios, Premium dos Jogos).
- **Cabeçalho**: 14 linhas de texto (título, descrição, cartões de rede social, endereço canônico, cor do navegador, nome no
  celular). São valores, não estrutura.
- **CSS próprio** (sem comentários): 151 linhas só no fr e 467 só no zh. Das 467 do zh, pelo menos 189 são de recursos que só o
  chinês tem (hanzi, histórias, busca, radicais, Manual, traço, pinyin). O resto (cerca de 280 no zh e 150 no fr) são as mesmas
  peças escritas de jeitos diferentes (ordenar frase, gramática, combinar, unidade, mapa de calor, cor da marca). O plano do CSS
  comum já registrou essas sobras (`docs/historico/49-css-comum-concluido.md`: ~375 linhas em trechos de 5 a 28 linhas).
- **Arquivos carregados**: 193 em comum; **189 na mesma ordem**. 3 trocas de ordem: `botoes-revisao.css` x `jogo-combinar.css`,
  `portugues-variantes.js` e `audio-manifest.js`. Só no fr: 15 scripts e 3 CSS (Conjugação, Desafios, Ditados, comparador de
  tradução, família latina, camada do curso fr). Só no zh: 4 scripts (dados de hanzi, Hanzi Writer, histórias, camada do curso zh).
- **Lista de segurança (CSP)**: idêntica, exceto 2 endereços a mais no zh (o Hanzi Writer, em `cdn.jsdelivr.net`). O pt é igual ao fr.

### 1.3 O que difere entre fr e pt

O pt é o fr com cortes e trocas (`scripts/gerar-pt-index.py`, 144 linhas): sem Conjugação, Desafios, Ditados e Metas, só inglês,
cor verde (`pt/tema.css`, 22 linhas), 16 textos de cabeçalho trocados, 12 scripts e 3 CSS a menos, 2 scripts a mais. CSS próprio:
941 de 944 linhas iguais ao fr.

### 1.4 Os `app.js` (fora da casca, mas a pergunta passa por eles)

| | Linhas (com comentários) | Linhas de código | Funções | Comum com o fr |
|---|---|---|---|---|
| `fr/app.js` | 701 | 300 | 4 | |
| `zh/app.js` | 2.370 | 1.612 | 74 (hanzi, pinyin, histórias, busca, Manual) | 183 linhas iguais, 0 funções |
| `pt/app.js` | 608 | 250 | 0 | 219 linhas iguais: é uma **cópia à mão** do fr |

O que era comum já foi para `shared/core/` e `shared/core/familias/` (11.733 linhas), com os ganchos `LANG_HOOKS`
(`fr/lang-hooks.js` 219 linhas, `zh` 177, `pt` 133). No JS, o "molde neutro + o que é de cada idioma" já existe; falta na casca.

### 1.5 Outras peças por site

- Service worker: 177 a 180 linhas cada; fr x pt diferem em 9 linhas, fr x zh em 13 (nome do cache e lista de arquivos).
- `scripts/csp-atualizar.js` já tem uma lista por página (só o zh com extras).
- O registro de idiomas já é gerado de uma ficha: `languages/registry.json` vira `languages/registry.js` por `scripts/build-registry.js`.
  É o mesmo padrão proposto abaixo, já usado no projeto.

### 1.6 Quanto isso pesa no dia a dia

- Desde 2026-11-24: **55 commits** mexeram em `fr/index.html`; **53** deles também em `zh/index.html`. Desde 2026-12-10: 22 commits
  em cada um dos três.
- **67 arquivos** de `tests/` e `scripts/` leem os `index.html` diretamente (15 em `tests/paridade-sites/`). Qualquer desenho que
  faça os `index.html` deixarem de existir como arquivo quebra esses 67.

## 2. Três desenhos possíveis

### A) Molde neutro + ficha por site, gerado no repositório (recomendado)

**Como funciona.** Um arquivo `shared/casca/molde.html` com tudo o que é comum, com marcas de dois tipos:
`<!-- @valor:titulo -->` (texto que muda) e `<!-- @se:conjugacao --> ... <!-- @fim -->` (peça que só alguns sites têm).
Cada site tem uma ficha (`<idioma>/casca.json`, ou um campo novo em `languages/registry.json`) com: textos do cabeçalho, cor,
quais recursos liga (conjugacao, desafios, ditados, metas, modulos-niveis, hanzi, historias, busca, manual), scripts e CSS a mais,
e os pedaços de HTML/CSS que só ele tem, em arquivos próprios (ex.: `zh/casca/hanzi.html`, `zh/casca/proprio.css`). Um script
(`scripts/gerar-cascas.js`) escreve `fr/index.html`, `zh/index.html` e `pt/index.html`, que continuam no repositório como hoje.
`--check` na verificação obrigatória `campos-estado`, como o do pt. Substitui `scripts/gerar-pt-index.py`.

- **Para a aluna:** nada. Os arquivos publicados são os mesmos (no 1º passo, idênticos byte a byte).
- **O que quebra:** nada do lado do site. CSP, endereço canônico, SEO, service worker, endereços `/fr` `/zh` `/pt` e a limpeza na
  publicação não mudam, porque os `index.html` continuam existindo e iguais. Os 67 testes continuam lendo os mesmos arquivos.
  Muda o jeito de trabalhar: `fr/index.html` e `zh/index.html` passam a ser GERADOS (aviso no topo, como o pt já tem).
- **Risco:** baixo na tela (prova byte a byte); médio no processo (outras conversas com branch aberta que editam `fr/index.html` à mão
  vão bater no `--check`; o conserto é passar a edição para o molde, e o erro aponta isso).
- **Tamanho:** G no total, mas dividido em passos P e M (seção 4).
- **O que ganha:** nenhum site é origem de outro. Tela nova vai no molde com `@se:` e a pergunta "vale para quem?" vira uma linha
  explícita na ficha de cada site, em vez de herança escondida. Site novo = ficha nova + pedaços próprios, sem tocar no fr.

### B) Página única montada no navegador

**Como funciona.** Os `index.html` viram "casquinhas" que, ao abrir, buscam o molde e montam as telas com JavaScript conforme o idioma.

- **Para a aluna:** muda, para pior: a página chega vazia e só aparece depois de buscar e montar o molde (tela em branco a mais,
  sobretudo no celular com internet ruim).
- **O que quebra:** a ordem de carregamento dos 140 a 150 scripts (scripts inseridos por JS não esperam uns pelos outros sem cuidado
  extra); a lista "busque já" (`preload`) e a CSP por `<meta>` precisam ser refeitas; o WhatsApp e o Google leem o cabeçalho sem
  rodar JS, então título, cartão de compartilhar e canônico ainda precisariam ficar fixos em cada página; o service worker precisa
  guardar o molde; os 67 testes que leem o HTML deixam de ver as telas.
- **Risco:** alto. **Tamanho:** GG.
- **Opinião:** é fazer no navegador da aluna, toda vez, um trabalho que só precisa ser feito uma vez no repositório. Não recomendo.

### C) Manter o fr como fonte e gerar também o zh

**Como funciona.** Estender a ideia do `gerar-pt-index.py` ao zh: o zh vira "fr com cortes, trocas e acréscimos".

- **Para a aluna:** nada. **O que quebra:** nada no site.
- **Risco:** médio. O gerador do zh precisaria de muitos acréscimos (as telas e janelas do Hanzi, 467 linhas de CSS, 19 trechos), e
  cada um procura um pedaço exato do fr: mudança no fr para o gerador do zh com frequência. O zh, que é de outra família, vira filho
  do francês: é o contrário do que a E8 decidiu ("sem corrente", "origem cada vez mais vazia") e aumenta o peso do fr, que foi
  exatamente a preocupação da dona.
- **Tamanho:** M. **Opinião:** é mais barato que A, mas piora o problema que motivou a pergunta. Não recomendo.

### Comparação

| | A) Molde + ficha | B) Monta no navegador | C) fr gera o zh |
|---|---|---|---|
| Muda algo para a aluna | Não | Sim (página demora mais) | Não |
| Algum site é origem dos outros | Não | Não | Sim, o fr de todos |
| CSP, SEO, service worker, endereços | Iguais | Refazer | Iguais |
| 67 testes que leem o HTML | Iguais | Quebram | Iguais |
| Prova de "nada mudou" | Byte a byte + capturas | Só capturas | Byte a byte (zh) + capturas |
| Risco | Baixo (tela), médio (processo) | Alto | Médio |
| Tamanho | G, em passos P/M | GG | M |

## 3. Como provar que nada mudou na tela

1. **Idêntico byte a byte** (prova principal do desenho A e C): no passo em que um site passa a sair do molde, o script precisa
   escrever o mesmo arquivo de hoje. `git diff --exit-code fr/index.html zh/index.html pt/index.html` vazio = nada muda, por
   construção. Só depois disso se limpa o molde, cada limpeza num PR com a prova 2.
2. **Ordem do CSS**: `tests/css-comum/test_cascata.js` (mesmo resultado das regras) e `tests/css-comum/test_sem_repeticao.js`.
3. **Capturas antes x depois**: `node tests/css-comum/capturas.js <antes> <depois>` e `node tests/e4/comparar-capturas.js`
   (abas, janelas, 3 larguras, claro e escuro); lição e Revisão passo a passo: `tests/paridade-sites/capturas_quase_iguais.js`.
   O pt ainda não abre pelo harness das lições: para ele valem a prova 1 e `tests/pt-sem-trilha/test_playwright.js`.
4. **Paridade e o resto**: `tests/paridade-sites/` (inclui `test_css_compartilhado.js`), `tests/csp/`, `tests/seo/`,
   `tests/publicacao/`, `tests/pwa-cache/`, `tests/pt-sem-trilha/`.

## 4. Fazer agora x esperar

**A favor de fazer logo:**
- O custo nunca vai ser menor: hoje são 2 formatos (fr e zh) e 1 filho (pt), e a casca está no menor tamanho que já teve (o plano
  do CSS comum acabou em 2026-12-22). Cada site novo antes do molde é mais um a desmontar depois.
- O imposto já é pago todo dia: 53 de 55 mudanças no fr repetidas no zh em um mês.
- O pt vai ganhar a trilha (piloto da E5/E6). Os cortes do gerador do pt vão mudar de qualquer jeito; melhor que mudem num molde
  com recursos ligados por site do que em mais remendos sobre o fr.
- As ferramentas de prova já existem (capturas, cascata, `--check`).

**A favor de esperar:**
- Não há 4º idioma marcado; nada quebra se esperar.
- Muitas conversas mexem nos `index.html` em paralelo; a troca pede um combinado novo ("não editar `fr/index.html` à mão"), e
  branches antigas vão bater no `--check` na primeira vez.
- Fim de dezembro e começo de janeiro: melhor não trocar o jeito de trabalhar no meio das férias das alunas e dos PRs em andamento.

**Recomendação: desenho A, começando em janeiro, um PR por passo, cada um com a prova byte a byte. Concluído antes do piloto da
trilha do pt e de qualquer 4º idioma.** Passos:

| Passo | O que faz | Tamanho | Prova |
|---|---|---|---|
| 0 | Igualar as 3 trocas de ordem entre fr e zh (2 CSS, 2 scripts), para o molde ter uma ordem só | P | cascata + capturas fr e zh |
| 1 | Molde + `scripts/gerar-cascas.js` que reproduz `fr/index.html` e `pt/index.html` idênticos; aposenta o `gerar-pt-index.py`; `--check` no `campos-estado`; o fr deixa de ser fonte e passa a ser gerado como o pt | M | byte a byte |
| 2 | O zh sai do mesmo molde, idêntico: os 19 trechos viram `@se:`/`@valor:`, Hanzi e janelas do zh viram pedaços em `zh/casca/` | M | byte a byte |
| 3 | Regras: linha no `CLAUDE.md` (processo), `.claude/rules/frontend-fr-zh.md`, seção da E8 atualizada; aviso "GERADO" no topo dos 3 | P | |
| 4 (opcional) | Levar o CSS próprio de cada página para `<idioma>/proprio.css` e o service worker/`csp-atualizar.js` para lerem a mesma ficha | M | cascata + capturas |
| Depois | `pt/app.js` é cópia à mão do `fr/app.js` (219 de 250 linhas iguais): o mesmo raciocínio vale ali, mas é outra fase | M | |

Para um idioma novo depois disso: ficha nova + pedaços próprios + rodar o gerador. Nada do fr é tocado.

## 5. Grátis x Premium

Não muda nada. A casca única é só um jeito diferente de montar os mesmos arquivos. As mesmas telas, travas e janelas
de Premium (Desafios, Jogos da Conjugação) continuam nos mesmos sites, do mesmo jeito. Sem janela de novidades: nada visível muda.

## 6. O que fica para a dona decidir

1. Aprovar o desenho A (ou pedir outro).
2. Quando começar (recomendação: janeiro, antes do piloto da trilha do pt).
3. Se o passo 4 (CSS próprio em arquivo separado) entra ou fica para depois.

## Decisão da autora (2026-12-24)

Desenho A aprovado, começando em janeiro de 2027, um PR por passo com a prova letra por letra. Passos 0 a 3; o passo 4 (CSS próprio em arquivo de cada site) fica para depois. Até lá nada muda no jeito de trabalhar.
