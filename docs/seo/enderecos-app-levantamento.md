# Endereços do app x páginas de venda: levantamento dos caminhos A, B e C

Levantamento só de leitura, 2026-12-19 (branch `claude/determined-wright-17mnv8`, commit `01b21144`). Nada foi mudado no código. Onde está escrito
"não conferido", a informação não foi verificada no código nem ao vivo.

## Decisões da dona depois do levantamento (2026-12-21 a 2026-12-24)

- **C (endereço único do app) é o objetivo**, mas não para agora. Agora fica A (item 3 da seção 4).
- **Rotas do app em inglês** (item 4 da seção 4, aceito em 2026-12-24): a trilha escreve `#/timeline` e a Conjugação `#/conjugation`;
  os nomes antigos (nada depois do `#`, `#/conjugaison`) continuam abrindo a mesma tela. Só o endereço mudou: o nome interno das abas
  (`path`, `conjugaison`) é o mesmo, então o GA4 (que conta `/fr/<aba interna>`), o progresso e os relatórios não mudam. Código em
  `shared/router.js` (`ROUTE_URL_NAMES`), guarda `tests/rotas-ingles/`.
- **Em aberto:** endereço das páginas de venda. A dona perguntou por que não `/pt/aprender-frances` + `/en/learn-french` (padrão Busuu:
  prefixo = língua de quem lê). Hoje `/pt/` é o app do curso de português; ver a resposta e a escolha dela antes de criar essas páginas.

Pergunta da dona: onde ficam as páginas de venda de cada curso (para o Google) e se o app de estudo muda de endereço.

- **A.** `/fr/`, `/zh/` e `/pt/` continuam sendo o app; as páginas de venda ganham endereço próprio (ex.: `/aprender-frances/`, `/en/learn-french/`).
- **B.** `/fr/` vira a página de venda para quem não está logado; quem está logado vai para `/fr/#/timeline`.
- **C.** Um endereço só para o app (ex.: `/estudar/`, como o `/dashboard` do Busuu e o `/learn` do Duolingo), com o idioma escolhido dentro do app.

## 1. Fatos que decidem a comparação

1. **O `#` não cria outra página.** `/fr/`, `/fr/#/review` e `/fr/#/timeline` são o MESMO arquivo, `fr/index.html`. O servidor
   (GitHub Pages) e o Google nunca recebem o que vem depois do `#` (`shared/router.js:8-11`). Então, no caminho B, a página de venda
   e o app teriam que morar no mesmo arquivo. Quem decide o que aparece é a sessão (logado ou não), e não o `#/timeline`.
2. **O arquivo do app é pesado.** `fr/index.html` tem 220 KB e carrega 151 scripts (4,0 MB) e 0,7 MB de CSS. Comprimidos, são
   **~1,4 MB**, sem contar imagens e áudio. No zh, 139 scripts (3,3 MB); no pt, 141 (3,4 MB). São scripts comuns, no fim do `<body>`
   (`fr/index.html:3111-3211`), e todos são baixados em qualquer visita. A página inicial da raiz tem 120 KB e 16 scripts.
3. **Hoje, quem abre `/fr/` sem login é mandado para a raiz.** `goToNeutralGate()` faz `location.replace('../')` (`shared/auth.js:157-163`,
   chamada nas linhas 126, 148 e 472). Isso já está registrado em `docs/seo/plano-app.md`, seção 4.
4. **Sem login, o app já abre 4 coisas, e elas precisam continuar abrindo:** `#/deck/<id>` (Deck público), `#/user/<nome>` (perfil público),
   `?convite=` (convite da professora) e `?turma=` (link da turma), em `shared/auth.js:111-124`. Também chegam ao app: `?amigo=`
   (`shared/friends.js:57`, convite de amigo e QR code), `#import=` (`shared/my-flashcards.js:1060`), `?notif_tab=` (push,
   `fr/service-worker.js:171`) e `?level_test_offer=1` (`index.html:851`). Esses links já foram enviados e impressos; vão continuar
   chegando a `/fr/` para sempre.
5. **O login acontece só na raiz.** `signInWithOAuth` e `resetPasswordForEmail` aparecem só em `index.html` (linhas 1093, 1231 e 1461),
   com `redirectTo: cleanRedirectURL()` (`shared/supabase-client.js:22-24` = origem + caminho da página do login, ou seja, `/`). Os
   e-mails do Supabase Auth apontam para a raiz (`https://app.profbrune.com.br/?entrar=`, `?nova-senha=`, `?trocar-email=`, `?confirmar=`
   em `docs/email/supabase/`). **Conclusão:** mudar o endereço do APP não mexe no login, nos e-mails do Auth nem na lista de
   Redirect URLs. Só a mudança já decidida para `/entrar/` (plano-app, seção 7) mexe nisso. A lista de Redirect URLs que está no painel
   do Supabase hoje: **não conferido** (não dá para ler pelas ferramentas desta sessão).
6. **O banco não guarda endereço de site.** Nenhuma migration SQL do repositório tem `app.profbrune.com.br/fr`, `/zh/` ou `/pt/`.
   Os avisos guardam só o nome da aba (`notifications.action_tab`, ex.: `shared/supabase_migrations/073_friends_and_friend_ranking.sql:108`),
   e o push manda só `actionTab` (`supabase/functions/push-dispatch/index.ts:52`). Nenhuma mudança de endereço exige migration.
7. **Endereços de curso escritos no servidor** (mudam só com novo deploy da função):
   - `supabase/functions/admin-send-reminder/core.mjs:34-37`: botão do lembrete da professora = `APP_URL + site + '/?utm_...'`.
   - `supabase/functions/report-reply-send/email.ts:25` e `:84`: `COURSE_PATH` = `/fr/`, `/zh/`, `/pt/`.
   - `supabase/functions/class-calendar-feed/index.ts:41` e `:90`: link da aula no feed da agenda = `SITE_PATH`.
   - Os outros e-mails mandam para a raiz: `notification-cron/email-brand.mjs:37`, `teacher-cards-digest/core.mjs:11-12`.
   - E-mails já enviados com `/fr/...` ficam nas caixas de entrada: o endereço antigo precisa continuar funcionando.
8. **Onde o front monta endereço de curso:**
   - `index.html:851`: `goToLanguageApp` usa `target.path` do registro.
   - `languages/registry.json`: campo `path` (`fr/`, `zh/`, `pt/`); `languages/registry-api.js:41` e `:54` (`folderOf`, `folderMap`).
   - `shared/language-switcher.js:127`: ``location.href = `../${newLangId}/` ``.
   - `shared/my-courses.js:62` e `:141`: `'../' + l.path`.
   - `shared/public-deck.js:47` e `:55`: `../<pasta>/#/deck/<id>`.
   - `shared/mural.js:791-793` e `shared/teacher-invites.js:282-285`: tiram a pasta do caminho atual e montam `<pasta>/?convite=` e `?turma=`.
   - `shared/friends.js:57`: link de amigo = caminho atual + `?amigo=`.
   - `shared/auth.js:162`, `shared/router.js:291`, `shared/public-deck.js:343` e `shared/public-profile.js:241`: `'../'` para ir ao login.
   - `shared/consent.js:320` e `:327`: o GA4 conta as telas como `/fr/<aba>` e tira o curso do caminho (`/^\/([a-z]{2})\//`).
   - Precedente: em 2026-09-08 (commit `ca5990b6`) o app já mudou de `/languages/fr/` para `/fr/`. O endereço antigo virou um
     `meta refresh` (`languages/fr/index.html`) que continua no ar.
9. **PWA instalado.** Cada site tem `manifest.json` com `start_url "./"` e `scope "./"`: o escopo é `/fr/`, `/zh/` e `/pt/`. São 3 apps
   separados no celular, cada um com nome, cor e ícone (Francês azul, Chinês vermelho, Portuguese verde, com `lang` pt-BR ou en). O
   service worker é registrado por `shared/pwa.js:41` (`register('service-worker.js')`, escopo da pasta). Ele busca primeiro na
   internet (`fr/service-worker.js:104-118`), então uma página nova no mesmo endereço chega a quem já instalou o app. O push fica preso à
   inscrição do service worker daquela pasta: são 2 aparelhos inscritos, os dois da dona (contagem de 2026-12-10 no `CLAUDE.md`).
   O número no ícone (`clearAppIconCount`) também depende do app instalado. **Não conferido:** quantas alunas instalaram o app (o GA4
   do site não separa "aberto como app").
   - Achado de passagem, só pela leitura do código: o clique no push procura uma aba cujo endereço contenha `/fr/index.html`
     (`fr/service-worker.js:166`), mas `shared/router.js:42-47` tira o `index.html` da barra. Então a aba já aberta talvez nunca seja
     encontrada, e o clique abre uma aba nova. Não testado.
10. **Roteador.** `routeToHash` devolve `''` para a trilha (`shared/router.js:53`), e `hashToRoute` trata "sem nada" como trilha
    (`:88`). O nome interno da aba é `path` (`data-tab="path"`). Um `#/timeline` pede 2 linhas: a trilha passa a escrever `#/timeline`,
    e `timeline` é lido como `path`. Sem isso, `switchTab('timeline')` não acha a tela, porque `#view-timeline` não existe e o GA4
    também ignora (`consent.js:326`). O `''` continua aceito para os links antigos. Detalhe: as rotas de hoje não são todas em inglês.
    `#/conjugaison` é francês e `#/hanzi` é chinês. Para padronizar (`#/conjugation`), é preciso aceitar o nome antigo nos links já salvos.
11. **O `/pt/` não tem trilha** (só Revisão e cartões da professora; trilha "Em breve"). Num redirecionamento para `#/timeline`, quem
    estuda português cairia numa tela vazia: no `/pt/`, o destino seria `#/review`.
12. **SEO já decidido** (`docs/seo/plano-app.md`): D1 põe `/fr/`, `/zh/` e `/pt/` no `sitemap.xml` (linhas 5 a 7), com canonical em cada
    um (`fr/index.html:162`, `zh/index.html:150`, `pt/index.html:153`). Seção 7: `/` em português, `/en/` em inglês e login em `/entrar/`.
    Seção 5: para aparecer em "aprender francês online", seria preciso uma página aberta por curso. Também está decidido
    (`docs/i18n/arquitetura-multi-idioma-cursos.md` D-02 e `docs/i18n/decisao-cursos-por-par.md`, regra 2) que **os endereços
    dos cursos são `/fr`, `/zh`, `/pt`** (e, no futuro, `/it`, `/es`, `/ja`). O caminho C contraria a D-02, e o B muda o sentido dela.
13. **Colisão de nomes.** No plano da página inicial, `/en/` quer dizer "site em inglês". Já `/pt/` hoje quer dizer "curso de português",
    e não "site em português" (no Busuu, `/pt` é o site em português; ver `docs/seo/auditoria-concorrentes-paginas-iniciais.md:30`).
    Enquanto o app morar em `/pt/`, nunca dá para usar `/pt/` como prefixo de idioma do site.
14. **Os três `index.html` ainda são bem diferentes.** `diff fr/index.html zh/index.html` dá 1.444 linhas diferentes, e os scripts
    mudam por idioma (Conjugação, Ditados e Desafios só no fr; hanzi e histórias só no zh). O `pt/index.html` é gerado a partir do fr
    (`scripts/gerar-pt-index.py`). Cada `app.js` e `content.js` declara variáveis globais (`APP_KEY`, `UNITS`...). Por isso,
    trocar de curso já recarrega a página (`shared/my-courses.js:62`, `shared/language-switcher.js:127`), e continuaria recarregando no C.
15. **Guardas que citam as pastas.** `tests/seo/test_robots_sitemap.js:62`; `tests/publicacao/test_pacote_site.js:45`, `:78` e `:96`;
    `.github/workflows/deploy-pages.yml:51` (o `sed` do `__BUILD_ID__` em `fr/`, `zh/` e `pt/service-worker.js`) e `:88` (peças essenciais);
    `scripts/csp-atualizar.js:25-29`. No total, 60 arquivos de teste, em 41 pastas, têm o caminho `fr/`, `zh/` ou `pt/` escrito.

## 2. Comparação

| | **A. Venda em endereço próprio** | **B. `/fr/` = venda sem login; logado em `/fr/#/timeline`** | **C. App num endereço só (`/estudar/`)** |
|---|---|---|---|
| O que muda | 5 páginas novas e leves: `/aprender-frances/` e `/aprender-chines/` (pt-BR); `/en/learn-french/`, `/en/learn-chinese/` e `/en/learn-portuguese/` (en; o curso de português só existe para quem fala inglês). Mais hreflang, `sitemap.xml`, `tests/seo/` e a lista do deploy. O app não muda. | O texto de venda entra em cada `index.html` do app (no pt, pelo gerador); `goToNeutralGate()` passa a mostrar a venda em vez de redirecionar, com exceção para os 8 tipos de link do fato 4; uma conferência rápida da sessão no `<head>` evita mostrar a venda por um instante a quem está logado; `#/timeline` no roteador (e `#/review` no pt); versão em inglês em OUTRO endereço (`/en/fr/` ou `/en/learn-french/`). | Um só `index.html`, que carrega os scripts do curso escolhido; um manifest e um service worker (escopo `/estudar/`); `/fr/`, `/zh/` e `/pt/` viram páginas que repassam para `/estudar/` sem perder `?convite`, `?turma`, `?amigo`, `#/deck`, `#/user`, `#import`, `?notif_tab` e `?level_test_offer`; os ~10 pontos do fato 8; 3 Edge Functions e novos deploys (fato 7); CSP, deploy, gerador do pt; GA4 deixa de separar o curso pelo caminho. |
| Risco para as alunas atuais | Nenhum. | Médio. Todas passam a entrar pela página que também é vitrine: se a conferência da sessão falhar ou demorar, aparece a venda; um erro nas exceções quebra convite, turma, Deck público ou perfil. App instalado continua funcionando (mesmo endereço). | Alto. O app instalado abre `/fr/`, que repassa para fora do escopo dele: no Android aparece a barra de endereço por cima do app; no iPhone o comportamento **não foi conferido** (o app da tela inicial tem armazenamento separado do Safari). O push e o número no ícone ficam presos ao service worker antigo. Na prática, pedir às alunas para reinstalar e manter `/fr/service-worker.js` vivo por um tempo. Some o ícone próprio de cada curso no celular (vira um app só). |
| Efeito no Google | Bom e limpo. Página leve, um idioma por endereço, texto direto no HTML. O `/fr/` sai do sitemap (contraria a D1, que a dona decide) ou continua lá sem prejuízo. | Lê o texto de venda se ele estiver no HTML de partida. Mas a página carrega ~1,4 MB (comprimido) e 151 scripts de um app que o visitante não usa: venda lenta no celular, e velocidade conta no Google. O `#/timeline` não aparece para o Google (fato 1). A versão em inglês precisa de outro endereço de qualquer forma, porque `/fr/` só pode ter um idioma. | Neutro para a venda (o app não aparece no Google de qualquer jeito). Libera `/fr/`, `/zh/` e `/pt/` para virarem páginas de venda depois, mas mudar de novo o endereço de uma página já indexada custa (GitHub Pages não tem redirecionamento de servidor, só `meta refresh` e canonical). |
| Tamanho estimado | 2 PRs: (1) as 5 páginas com prévia, (2) sitemap, hreflang e testes. Grátis. | 3 a 4 PRs (venda nos 3 index; sessão e exceções; roteador; inglês), com muitos testes de entrada (`tests/login-obrigatorio/`, `tests/pwa-cache/`, `tests/seo/`). | 8 a 12 PRs, e só faz sentido DEPOIS que os 3 `index.html` ficarem quase iguais (plano `docs/css-comum/` e E4). Precisa de levantamento próprio e aprovação por etapa. |
| Fecha a porta de alguma coisa? | Não. Combina com C mais tarde. | Prende venda e app no mesmo arquivo; para separar depois, é preciso desfazer. | É o destino final; não fecha nada. |

Variante de B que resolve o peso (**B2**): `/fr/` vira uma página de venda leve, e o app muda para `/fr/estudar/`. Como fica dentro do
escopo `/fr/`, o app instalado continua funcionando. O custo, porém, é quase o de C feito três vezes: todos os caminhos relativos do app
mudam (`../shared/` vira `../../shared/` em ~150 linhas por site) e é preciso repassar os links antigos. Se for para mexer tanto, C é melhor.

## 3. Recomendação

**Fazer A agora, deixar C para depois e não fazer B.**

- **Por que não B:** a ideia parte de que `#/timeline` separa a página de venda do app, mas o `#` não chega ao servidor nem ao Google.
  Venda e app ficariam no mesmo arquivo pesado, e a venda carregaria o app inteiro (1,4 MB comprimido). A versão em inglês precisaria de
  outro endereço do mesmo jeito. E a porta de entrada de TODAS as alunas logadas passa a depender de uma conferência de sessão com
  exceções (convite, turma, amigo, Deck, perfil).
- **Por que A:** risco zero para quem já estuda, página leve e com um idioma por endereço (o que o Google quer), 2 PRs. Combina com o que já
  está decidido para a página inicial: `/` (pt), `/en/` e `/entrar/`. Os cartões de curso da vitrine apontam para as páginas de venda.
- **Por que C depois, e não agora:** é o modelo de Busuu e Duolingo, e a dona prefere ele. Só que hoje custa caro: são 3 `index.html`
  diferentes, apps instalados com escopo por pasta e links já espalhados. Fica barato quando o código dos sites estiver juntado (plano em
  andamento). Antes de C, medir de novo a diferença entre os `index.html` e perguntar às alunas quem instalou o app.
- **Em etapas, sem fechar a porta de C:**
  1. A agora. Os endereços de venda já devem ser os definitivos, que sobrevivem a C, para o Google nunca ter que reaprender o endereço
     da venda.
  2. Se a dona quiser um endereço legível para a trilha já, `#/timeline` (ou `#/path`, o nome interno, que não pede tradução) custa
     2 linhas em `shared/router.js` e um teste. É só estética: não muda nada no Google nem na venda.
  3. C quando a junção do código terminar. Os `/fr/`, `/zh/` e `/pt/` viram páginas que repassam (para o app se a pessoa estiver logada;
     para a venda, se não), como já foi feito com `/languages/fr/` em 2026-09.

## 4. O que só a dona pode decidir

1. **Endereço das páginas de venda**: em português (`/aprender-frances/`) ou em inglês também no site em português (`/learn-french/`)?
   No Google, um endereço na língua da página ajuda um pouco. A padronização em inglês vale para as rotas do app. O que ela quis dizer com
   "tirar as urls em português" precisa ser confirmado: hoje são em português `/aulas/`, `/sobre.html`, `/sair-cartoes/`, `/sair-lembretes/`,
   `/contrato/`, `/ajuda/`, `/teste-de-nivelamento-fr/`, `/teste-de-nivelamento-pt/` e o futuro `/entrar/`. Os de "sair" estão em e-mails já
   enviados, e a `sobre.html` é a página pública do app do Google Agenda (verificação do Google). Renomear qualquer um deles pede repasse do
   endereço antigo.
2. **Tirar `/fr/`, `/zh/` e `/pt/` do sitemap** quando as páginas de venda existirem (muda a decisão D1 de 2026-12-12).
3. **C (endereço único) continua sendo o objetivo?** Se sim, a D-02 ("URLs `/fr`, `/zh`, `/pt`") passa a valer só para os endereços
   antigos que repassam, e o app vira um só no celular, sem ícone e cor por curso. Isso é decisão de marca.
4. **Nome da rota da trilha**, se for criada agora: `#/timeline` (pedido dela), `#/path` (nome interno) ou `#/learn` (Duolingo). E
   se `#/conjugaison` deve virar `#/conjugation`.
5. **Página de venda do curso em teste (Beta):** o francês e o chinês para quem fala inglês estão em `beta`, e o português ainda não tem
   trilha. A página de venda em inglês desses cursos sai agora, ou só a do português?
6. **Grátis x Premium:** as páginas de venda são abertas e grátis. Vão citar o Premium (hoje desligado, sem checkout) ou só "conta grátis",
   como a vitrine?
7. **Janela de novidades:** quem está logado não vê as páginas de venda. Proposta: nenhuma janela em A. Em C, sim, porque o endereço e o
   app instalado mudam para as alunas.

## Não conferido

- Lista de Redirect URLs do Supabase Auth (Staging e produção) no painel.
- Quantas alunas têm o app instalado, e em qual celular.
- Como o iPhone se comporta quando um app da tela inicial navega para fora do escopo.
- Se o clique no push encontra a aba já aberta (fato 9).
- Padrões de endereço do Busuu e do Duolingo além do que está em `docs/seo/auditoria-concorrentes-paginas-iniciais.md`.
- Se o artifact "Banco de Revisão" tem link para `app.profbrune.com.br/pt/` (fica fora do repositório).
