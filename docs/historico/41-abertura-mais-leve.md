# 41. Abertura mais leve (2026-11-28; ENCERRADA pela dona em 2026-12-17)

Pedido da dona: investigar como baixar menos na abertura (o site no ar ficava pronto em ~12,5 s no "4G lento" do Chrome; quase
todo o tempo é download, ~1,7 MB comprimido em ~220 arquivos). Levantamento só de leitura (subagente) com 5 etapas, do menor risco
para o maior; ~37% do peso dos scripts eram comentários e espaços. Juntar tudo num pacote único foi descartado (o GitHub já entrega
vários arquivos ao mesmo tempo; cada publicação faria baixar tudo de novo; `document.currentScript` em 3 arquivos; testes leem os
arquivos um a um).

| Etapa | O que | Ganho (simulado) | Risco | Situação |
|---|---|---|---|---|
| 1 | Importar/exportar do Anki (jszip, sql.js) só quando usado | ~0,2 s | baixo | feita (2026-11-28, junto com a 2) |
| 2 | Cópia publicada sem comentários e espaços (.js e .css) | ~3 s | baixo a médio | aprovada (2026-11-28) |
| 3 | Painéis Admin/Professora só ao abrir a aba | medido: -1,1 s no 4G lento (fr, zh e pt; -13 a -15%) | médio | NO AR (PR #681, 2026-12-14, conferido no site publicado: 166/166); 3b (Desafios da admin, fr): -0,07 s, NO AR (PR #706, 2026-12-16, conferido no site publicado: 185/185) |
| 4 | Conjugação (fr) e Hanzi Writer (zh) só na hora do uso; Ditados e Desafios ficaram fora (a lição e a trilha usam) | fr ~54 KB (~0,3 s, estimado); zh ~0 s no 4G lento, mas o zh deixa de esperar o jsdelivr | médio | zh feito e NÃO publicado (dona, 2026-12-10); fr não feito (fica de fora com o encerramento) |
| 5 | Catálogo de textos por área (aluna x painel); no site em inglês, o pt-BR sem travar a abertura | parte B: -27 KB por aluna, tempo de abertura igual no 4G lento | médio | parte B NO AR (PR #675, 2026-12-12, conferido no site publicado); parte A pendente até o /pt abrir (fora do encerramento: volta junto com a abertura do /pt) |
| 6 | Parte só da professora dos arquivos que a aluna ainda baixa | medido: -0,03 s (fr, zh e pt) | médio a alto | NÃO feita: não vale o risco (dona, 2026-12-17) |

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

## Etapa 3 adiada (decisão da dona, 2026-11-30): mapa já conferido, para quem retomar

Levantamento só de leitura (subagente, `main` em `296d111a`): 30 arquivos podem sair da abertura, ~145 KB comprimidos na cópia
publicada (~19% dos scripts da aluna). A dona achou que não compensa agora (ganho estimado 0,5 a 0,8 s; ~20 testes a ajustar;
1ª abertura do painel mais lenta para professora/admin).

- **Saem (30):** admin-badges-ui, admin-badges, student-metrics, teacher-students-ui, admin-students, admin-plans-ui, admin-premium,
  privacy-draft, teacher-cards-ui, admin-flashcards, admin-class-logs, google-calendar, notion-sync, teacher-materials-ui,
  admin-support-materials, review-bank-model, review-bank, review-bank-class, review-bank-import, painel/painel-ui,
  admin-analytics-calc, admin-analytics-ui, admin-analytics, admin-overview-ui, admin-overview, admin-panel, admin-notifications-ui,
  admin-notifications, admin-reports-ui, admin-reports (todos em `shared/`). `desafios-admin.js` (só fr, 9 KB) fica para a Etapa 4.
- **Ficam (a aluna usa):** roles, permissions, analytics-metrics, review-bank-student, review-request, teacher-flashcards,
  teacher-class-logs ("Minhas aulas"), teacher-support-materials, support-materials-view, teacher-panel, teacher-invites, mural.
- **Quebraria sem ajuste:** (1) `tabHandlers` de `fr/app.js:516` e `zh/app.js:1575` citam `renderAdminPanelView` ao carregar;
  (2) `shared/my-flashcards.js` ("Adicionar cartão" da aluna) usa `FLASHCARD_DIRECTION_LANGUAGE_LABELS` (admin-students.js) e
  `CARD_TYPE_UI_META`, `cardTypeUIMetaForEntitlement`, `openFlashcardResetConfirm` (admin-flashcards.js:228-280): mover (não copiar)
  para um arquivo que fica; (3) `switchTeacherPanelSection` (teacher-panel.js:51-71) e `public-profile.js:389` precisam esperar o carregamento.
- **Como fazer:** carregador único com uma promessa, `s.async = false` (mantém a ordem), refeito se falhar; ponto de entrada nos
  `tabHandlers` ('admin-badges', 'teacher-panel') e em `renderTeacherPanelView`; rodar `scripts/csp-atualizar.js` (senão a lista
  "busque já" continua baixando tudo). Riscos: sem internet ao abrir o painel; volta do Google Agenda/Notion (`?gcal=`/`?notion=`
  lidos só quando o painel carrega); 1ª abertura do painel mais lenta.
- **Testes a ajustar:** painel-professora, painel-alunos, painel-cartoes, painel-materiais, painel-admin (analytics, notifications,
  planos, reports), central-de-controle, banco-revisao, banco-revisao-resposta-digitada, fase-g/h/i/k6, k10, mural, recomecar-curso;
  conferir sino-professora, menu-mais, cores-marca, consentimento, csp, e4, oauth-confirmar.
## Revisão diária de 2026-11-30 (P-047, P-048, P-049)

- **P-047** (#557): a região do leitor de tela das Missões (`.dc-live`, "Missão concluída: ...") nascia já com o texto, e leitor de
  tela costuma não anunciar isso. Agora `dcLiveRegion` cria a região vazia no começo da animação (quando alguma missão vai ser
  concluída) e o texto entra depois; se ela ainda não existia (menos movimento), o texto entra 150 ms depois de criá-la.
- **P-048** (#557): a memória do card da Trilha (`dcs-seen`, `sessionStorage`) não separava conta nem curso; fr e zh ficam no mesmo
  endereço, então um curso animava com os valores do outro. A chave agora é `dcs-seen:<curso>:<conta>` (`dcsSeenKey()`).
- **P-049** (#562): o `npm install esbuild` da publicação não conferia o pacote. Agora `scripts/publicacao/package.json` +
  `package-lock.json` (26 impressões digitais `integrity`) e `npm ci --prefix scripts/publicacao`, que recusa pacote diferente. Se o
  npm estiver fora do ar, a instalação falha sem parar a publicação: o site vai ao ar sem a limpeza (com comentários) e fica um aviso no
  registro. Simulado: com a instalação, código limpo; sem ela, pacote completo com comentários; nos dois, nada interno no pacote.
- Testes: `tests/missoes-animadas/` 61/61 (região começa vazia; memória por conta e curso); paridade quase iguais 2770/2770;
  `tests/publicacao/test_pacote_site.js` 39/39.

## Etapa 4 (2026-12-09)

Levantamento: Ditados (`shared/ditados.js`) e Desafios (`shared/desafios.js`, `desafios-telas.js`) NÃO podem sair da abertura: a lição
usa o corretor dos Ditados (`shared/core/familias/latina.js`), a trilha usa a linha "Desafios do Módulo" e o salvar/carregar usa os dois
(`estado-salvar.js`). Sobram: Conjugação do fr (`fr/conjugation-data.js` 30 KB, `fr/conj-games.js` 13,8 KB, `shared/conj-games.js` 9 KB,
`fr/conj-config.js` 1,3 KB, comprimidos e limpos; o `shared/conjugacao.js` fica, porque tem os contadores das missões do dia; a camada
`courses/fr-pt-BR/layer.js` aplica as traduções dos verbos ao abrir e teria de ser reaplicada depois) e o Hanzi Writer do zh (10,5 KB).
`desafios-admin.js` (9 KB, só a admin) seria Etapa 3. A dona pediu o mandarim primeiro.

**zh, Hanzi Writer (feito, testado e NÃO publicado: a dona preferiu deixar como está, 2026-12-10; o código ficou no commit `798eeb50` da branch `claude/fervent-ptolemy-zm7fox` e foi desfeito no commit seguinte; para retomar, `git cherry-pick 798eeb50` e conferir os testes de novo)**: saiu do `<head>`; `carregarHanziWriter()` em `zh/app.js` busca do jsdelivr com o mesmo lacre (SRI) na 1ª vez que
a aluna toca em ✍️ ou chega ao passo "Escrever" da lição de hanzi (o passo "Ver" já pede antes, para o "Escrever" abrir pronto). Enquanto
chega: "Carregando a ordem dos traços..." (`loading.strokes`, pt-BR e en). Sem internet: os avisos de sempre (`zh.stroke.loadFailed`;
no "Escrever", `zh.hanzi.writerNotLoaded` com Continuar) e a próxima vez tenta de novo. CSP sem mudança (o endereço já estava liberado em
`scripts/csp-atualizar.js`). Medido (servidor local, 5 vezes, mediana): no 4G lento do Chrome a abertura não muda (25,80 x 25,78 s: a
biblioteca chegava em paralelo e é pequena); com o jsdelivr demorando 8 s, a abertura do zh caía de 8,3 s para 0,35 s (antes o `<script>`
de outro servidor no `<head>` segurava a página toda). Ganho real: o zh não depende mais de um servidor de fora para abrir.
Testes: `tests/abertura-hanzi/test_playwright.js` 24/24 (novo); csp 12/12, publicacao 39/39, quase iguais 2770/2770, selos 152/152,
xp zh 9/9, checkpoint-zh 26/26, pwa-cache 21/21, anki 14/14, core 61/61, sem português no en 6/6; i18n 2340/2359 com as mesmas 19
falhas da `main` (chaves de outras conversas).

Decisão da dona (2026-12-10): não publicar o zh; o francês (Conjugação) também não foi feito. Etapa 4 encerrada sem ir ao ar.

## Etapa 5, parte B: textos dos painéis em arquivo separado (2026-12-12)

Pedido da dona ("Sim, faça isso", 2026-12-12), com a regra e o teste para a separação continuar sozinha nas próximas mudanças, e
mostrar antes x depois antes de publicar. A parte A (site em inglês sem esperar o pt-BR) ficou PENDENTE para quando o /pt abrir para
os alunos (hoje só 5 contas usam o site em inglês).

- **O que mudou**: as 1.564 chaves usadas SÓ pelos arquivos do Painel da professora e do Painel de Admin saíram de `shared/i18n/pt-BR.js`
  e `en.js` para `shared/i18n/pt-BR-painel.js` e `en-painel.js` (`window.I18N_CATALOG_PAINEL`). Nenhum texto mudou: catálogo de antes =
  aluna + painel, chave por chave (5.047 chaves nos dois idiomas, conferido por comparação dos valores). A aluna nunca baixa o arquivo do painel.
- **Quem decide onde mora cada chave**: `scripts/i18n-painel.js` (lista `ARQUIVOS_PAINEL`). Chave vai para o painel só quando TODOS os
  arquivos que a usam estão na lista; na dúvida fica com a aluna. Ficaram FORA da lista, porque a aluna também vê textos deles:
  `admin-flashcards.js` (editor de Meus cartões), `admin-students.js` (rótulos de Meus cartões), `teacher-class-logs.js` (Minhas aulas e
  calendário da aluna), `desafios-admin.js` (janela montada ao abrir os Desafios), `teacher-panel.js`, `mural.js` e `teacher-invites.js`.
  Chave nova: rode `node scripts/i18n-painel.js --gravar` (o teste avisa se esquecer). Regra em `.claude/rules/i18n.md`.
- **Quando o arquivo do painel chega**: `ensurePanelI18n()` (`shared/i18n/i18n.js`), chamado quando a conta é de professora/admin
  (`applyRoleNavUI`, `shared/permissions.js`). As seções dos dois painéis (`switchTeacherPanelSection`, `switchAdminPanelSection`) e a
  janela "📊" do perfil público esperam os textos antes de montar (vale a última seção pedida). O aparelho que já abriu um painel fica
  marcado (`localStorage['i18n-painel']`) e baixa o arquivo logo na abertura, em paralelo. Trocar o idioma do site com o painel aberto
  baixa o arquivo do painel do idioma novo. Sem internet, a seção pedida abre assim mesmo uma vez (com as chaves no lugar dos textos, sem
  ficar tentando em volta) e a próxima troca de seção tenta baixar de novo.
- **Testes novos**: `tests/i18n-painel/test_playwright.js` (aluna em fr, zh e pt passa por todas as abas sem baixar o painel e sem pedir
  nenhum texto dele; professora e admin veem todas as seções sem chave crua; aparelho marcado) e `tests/i18n-painel/test_unit.js` (carregador,
  inglês, sem internet). Prova de que o teste pega erro: mover textos da trilha e de Amigos para o arquivo do painel fez 49 verificações falharem.
- **Testes ajustados** (leem os dois arquivos ou carregam o painel antes, como no aparelho da professora): `tests/i18n/test_i18n_unit.js`,
  `tests/i18n/vm-t.js`, `tests/i18n/scan_pt_literais.js`, `tests/k10/test_playwright.js`, `tests/oauth-confirmar/test_oauth_confirm.mjs`,
  `tests/banco-revisao/test_i18n_keys.js`, `tests/banco-revisao-resposta-digitada/test_etapa3_playwright.js` (monta o Banco direto, sem o Painel).
- **Revisão independente** (agente revisor, 2026-12-12): nada grave; nenhum caminho deixa a aluna ver chave crua. Consertados: depois de uma
  falha de internet o painel tentava nunca mais (agora tenta na próxima seção), `scripts/i18n-lint.js` passou a ler os arquivos do painel
  (28 problemas, igual à `main`), a aba clicada fica marcada enquanto os textos chegam e erro de tela do painel volta a aparecer no console.
- **Medido (antes x depois)**: `pt-BR.js` comprimido 91,1 KB -> 63,7 KB (-27,3 KB, -30%); `en.js` 86,3 -> 60,1 KB; arquivos do painel 28,5 KB (pt-BR)
  e 27,2 KB (en), só para professora/admin. Abertura como aluna no "4G lento" (servidor local com gzip, Pixel 7, mediana de 7): fr 10,46 x 10,47 s,
  zh 9,68 x 9,69 s; sem diferença mensurável (o catálogo chega em paralelo com ~200 arquivos). O ganho é de dados baixados na 1ª visita e,
  sobretudo, para o futuro: texto novo de painel não pesa mais para a aluna.

**No ar (PR #675, mesclado em 2026-12-12)**: publicação do GitHub verde e site conferido. Os arquivos `pt-BR-painel.js` e `en-painel.js`
respondem; o `pt-BR.js` publicado não tem mais os textos do painel; visitante em fr, zh e pt não baixa o arquivo do painel. O teste
`tests/i18n-painel/test_playwright.js` aceita `BASE=https://app.profbrune.com.br` e faz as mesmas visitas no site publicado (cópia limpa),
com a rede do Supabase falsa: 109/109 em 2026-12-12, já com o Banco de Revisão, o Mural e a aba Privacidade (antes o teste não passava por eles).

## Etapa 3: código dos painéis só ao abrir (2026-12-12; publicada pelo PR #681 em 2026-12-14)

Pedido da dona: "Faça a Etapa 3 e me mostre o antes e depois, sem publicar". Antes de codar, ensaio no site publicado sem os arquivos
do painel (fr 8,5 -> 7,2 s, zh 7,7 -> 6,4 s; a 1ª medida dava um erro ao abrir e foi refeita), mais que os 0,5 a 0,8 s estimados em
novembro: aqui não é só texto, é código que o celular da aluna baixava e executava sem nunca abrir um painel.

- **Saíram do `index.html` (32)**: a lista de novembro + `teacher-roster`, `admin-reminder-ui`, `admin-reminder` (nasceram depois);
  ficam `review-bank-model` (a aluna usa `rbItemFsrsCard` no estudo dos cartões da professora) e `desafios-admin` (só fr; chamado pela tela
  dos Desafios, pode sair numa próxima vez). Lista única em `shared/painel-arquivos.js` (lida pela página e pelos service workers).
- **Carregador** `shared/painel-carregador.js`: `garantirPainel()`, `painelPronto()`, `quandoPainelPronto()`, `comPainel()`; injeta na ordem
  (`async = false`), nunca o mesmo arquivo duas vezes, busca de novo só o que falhou, limite de 20 s, aviso `painel.loadFailed` (pt-BR e en)
  sem internet. Pontos de entrada: aba do Admin (`tabHandlers` dos 3 `app.js`), `switchTeacherPanelSection`, janela "📊" do perfil público,
  `applyRoleNavUI` (professora/admin já baixa ao entrar). Aparelho onde a última conta foi professora/admin baixa logo depois de a página
  montar; a marca sai quando entra conta sem papel e ao sair da conta.
- **Movido para `shared/cartao-tipos.js`** (a aluna usa no "Adicionar cartão"): `CARD_TYPE_UI_META`, `cardTypeUIMetaForEntitlement`,
  `openFlashcardResetConfirm` e `FLASHCARD_DIRECTION_LANGUAGE_LABELS`, sem mudar nada.
- **Volta do Google Agenda/Notion**: o carregador tira `?gcal=`/`?notion=` (e o `c` do `confirmar`) do endereço ao abrir, como antes (A5),
  guarda só esses parâmetros em `window.__OAUTH_HREF`, e `google-calendar.js`/`notion-sync.js` leem e apagam ao chegar.
- **Service workers** (fr, zh, pt): a publicação nova não busca de novo os arquivos do painel guardados no cache antigo (antes desta
  etapa toda aluna os tinha; sem isso, continuariam passando de versão em versão).
- **Revisão independente** (agente revisor): nada grave; consertados o service worker, a marca do aparelho, o limite de tempo, um pedido
  só na aba do Admin (e só se a aba continuar aberta), a volta do Google sem guardar o endereço inteiro e sem tirar outro `c`.
  Ficaram anotados: no 1º minuto depois de publicar, sem service worker e com o cache do navegador (10 min), pode haver mistura de versão
  antiga e nova; e o recarregamento do `pwa.js` logo na volta do Google perde a confirmação (já era assim antes).
- **Medido (antes x depois)**, cópia publicada (limpa e comprimida), 4G lento, Pixel 7, mediana de 7: fr 8,43 -> 7,33 s; zh 7,72 -> 6,57 s;
  pt 7,84 -> 6,72 s (-1,1 s nos três). Scripts na abertura: fr 180 -> 151 (842 -> 691 KB comprimidos), zh 167 -> 138 (727 -> 576 KB).
  Custo: professora/admin num aparelho novo espera ~1,4 s a mais na 1ª abertura do painel (4G lento); depois o aparelho já baixa na abertura.
- **Testes**: `tests/i18n-painel/test_playwright.js` 166/166 (aluna em fr/zh/pt não baixa nenhum arquivo do painel; professora e admin em
  todas as seções; aparelho marcado; marca sai para a aluna; cada arquivo uma vez só), `tests/oauth-confirmar` 73/73, `tests/pwa-cache` 23/23
  (com prova de que o teste novo falha sem o conserto). Ajustados para esperar o painel: painel-alunos (harness, vale para painel-admin e
  central-de-controle), banco-revisao-resposta-digitada etapa3, recomecar-curso, painel-ds, registro. Bateria completa (~350 arquivos de
  teste) comparada com a `main`: nenhuma falha nova (fase-k6 14/28 e recomecar-curso/test_unit falham igual na `main`; desafios-etapa-d e
  ditados falharam uma vez rodando em paralelo e passaram sozinhos).
- **Publicação** (2026-12-14, a pedido da dona, depois de ver as capturas do painel com dados inventados): PR #681 mesclado, "Deploy to
  GitHub Pages" verde, `index.html` no ar sem os arquivos do painel e `tests/i18n-painel` com `BASE=https://app.profbrune.com.br`: 166/166.
  No mesmo PR: 4 textos das abas do Banco de Revisão ("Alunos", "Visão geral", "Manual de anotações", "Cartões avulsos") voltaram para o
  catálogo comum, porque os botões ficam no `index.html` (no /pt a professora via `rb.tabStudents` cru; erro vindo da `main` do mesmo dia).

## Etapa 3b: Desafios da admin só ao abrir (2026-12-14, feita na branch)

Pedido da dona: "Tire o arquivo dos Desafios da admin na próxima etapa, medindo antes e depois".
- `shared/desafios-admin.js` (41 KB limpo, 9 KB comprimido; só o fr) saiu do `fr/index.html`. Fica na lista `ARQUIVOS_SOB_DEMANDA` de
  `shared/painel-arquivos.js` e chega por `garantirDesafiosAdmin()` (`shared/desafios.js`, usando `carregarArquivoAvulso` de
  `shared/painel-carregador.js`) quando os Desafios abrem para a admin. A barra "Importar JSON / Revisar pendentes" aparece quando ele chega.
  A janela de importação, quando o site não a tem, entra junto (o fr tem no HTML). Os service workers também não buscam ele de novo.
- **Medido**: cópia publicada (limpa e comprimida), 4G lento, Pixel 7, mediana de 9, fr 7,31 -> 7,24 s (-0,07 s, cerca de 1%).
- **Revisão independente**: nada grave nem médio. Ficou anotado (leve): sem internet, a barra da admin só não aparece (sem aviso), e volta
  quando a tela de Desafios é aberta de novo.
- **Testes**: `tests/i18n-painel` 174/174 (aluna abre os Desafios sem baixar o arquivo; admin vê a barra, baixa uma vez só e "Importar JSON"
  abre a janela). Ajustados para pedir o arquivo antes de usar: `desafios-album`, `desafios-cloze`, `paridade-sites/test_desafios`,
  `paridade-sites/test_desafios_motor` (com a prova de que a janela de importação só entra para a admin).

## Revisão diária: P-166, P-167, P-168 (2026-12-16, publicadas com a 3b pelo PR #706)

- **P-166** (`shared/mural.js`): os atalhos do Mural para Aulas e Revisão, e o que abre a ficha, mexiam em `RB`, `ADMIN_CLASS_LOGS_STATE`
  e na lista de alunos antes de o código do painel chegar (o clique se perdia). Agora passam por `muralComPainel()`, que espera
  `garantirPainel()` quando o painel ainda não está pronto.
- **P-167** (`shared/painel-carregador.js`, `shared/teacher-panel.js`): ao abrir o Admin ou o painel da professora enquanto o código baixa,
  aparece "Carregando..." no lugar do painel (`indicadorPainel`, peças `.p-carregando`/`.p-spinner` do Design System); depois de 20 s o
  aviso vira a frase de falha que já existia (`painel.loadFailed`). O pedido não é mais abandonado: se o código chegar depois dos 20 s,
  o painel abre sozinho, desde que a pessoa ainda esteja naquela aba. Nenhum texto novo em português (as duas frases já existiam).
- **P-168** (`shared/permissions.js`): falha passageira ao ler as permissões marcava a leitura como provisória e apagava a marca do aparelho;
  agora a marca só sai com leitura bem-sucedida de uma conta que não é professora.
- Teste: `tests/i18n-painel/test_playwright.js` ganhou as partes 2c e 2d (aviso aparece e some, atalho do Mural espera, código que chega
  aos 23 s abre o Admin sozinho, marca mantida na falha): 185/185.

## Levantamento final: o que é só da professora e ainda chega para a aluna (2026-12-17)

Pedido da dona: "Faça o levantamento do que é só da professora e ainda vem na abertura, com o ganho medido, sem mudar código".
Nenhum código mudou.

**Idioma**: cada site baixa só o próprio (fr: Conjugação, Ditados, camada `courses/fr-pt-BR`; zh: hanzi e `courses/zh-pt-BR`; pt: nada do
fr nem do zh). Exceção pequena: o catálogo `shared/i18n/pt-BR.js` traz os textos das telas `fr.*` e `zh.*` dos dois sites (~8 KB de 67 KB
comprimidos), assunto da parte A da Etapa 5.

**Como foi medido**: (1) cobertura de código do Chrome (Playwright, JS e CSS) com a aluna em todas as abas dos 3 sites e com a professora
e a admin em todas as seções; (2) conferência função por função de quem chama cada pedaço; (3) duas cópias do site já minificadas como
na publicação, uma igual à `main` e outra sem a parte só da professora (funções trocadas por `function x(){}` e 4 CSS esvaziados),
medidas no "4G lento" (150 ms, 1,6 Mbps, CPU 4x, mediana de 9, script `medir-gz.js` da Etapa 3).

**O que é só da professora** (minificado e comprimido, total ~21 KB):

| Arquivo | Parte só da professora | Peso |
|---|---|---|
| `shared/mural.js` | Início da professora, capa, renomear, Meet, Pessoas, link da turma, atalhos para a ficha | ~36% (6,6 KB) |
| `shared/teacher-panel.js` | Troca de seções do painel e o sino da professora | ~51% (4,6 KB) |
| `shared/teacher-invites.js` | Busca de aluno e envio do convite | ~51% (3,1 KB) |
| `shared/review-bank-model.js` | Estatísticas, Manual (markdown), duplicatas, mover, erros seguidos | ~36% (3,1 KB) |
| `shared/roles.js` | Vincular/desvincular aluno, mudar plano, buscar perfil | ~38% (1,6 KB) |
| `shared/teacher-class-logs.js` | Criar, editar e apagar aula; presença | ~31% (1,6 KB) |
| `shared/teacher-support-materials.js`, `shared/teacher-flashcards.js` | Enviar, editar e listar (o editor de cartões é comum com "Meus cartões") | 1,6 KB |
| `admin-overview.css`, `aulas-painel.css`, `notion-sync.css`, `teacher-roster.css` | Tudo | ~7 KB |
| HTML de `#view-teacher-panel` e `#view-admin-badges` | Tudo | ~1,3 KB |

Ficam para todos: o Design System (`shared/painel/*.css`), porque a aluna usa nos Decks e em "Meus cartões" (`deck-browser.js`,
`my-flashcards.js`); `review-bank.css` e `perfil-conta-admin.css` são em boa parte da professora/admin, mas misturados.

**Medido** (antes x depois, mediana de 9): fr 7,54 x 7,51 s; zh 6,80 x 6,77 s; pt 6,91 x 6,88 s, ou seja, **-0,03 s**. Separar exigiria
dividir em dois arquivos telas de uso diário (Mural, convites, Aulas, Banco). Decisão da dona (2026-12-17): não fazer; se um desses
arquivos for mexido por outro motivo, dá para aproveitar e separar a parte da professora.

## Encerramento (dona, 2026-12-17)

A "abertura mais leve" está encerrada. No ar: Etapas 1, 2, 3, 3b e 5 (parte B). Ficaram de fora de propósito: Etapa 4 (Hanzi Writer do zh
pronto no commit `798eeb50`, Conjugação do fr ~0,3 s) e Etapa 6 (parte só da professora, -0,03 s). Só a parte A da Etapa 5 (catálogo de
textos por site) volta à mesa, quando o /pt abrir.
