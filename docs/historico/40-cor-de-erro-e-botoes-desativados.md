# 40. Cor de erro legível e botões desativados em cinza (2026-11-27)

Origem: dois posts que a autora mandou sobre desenho de formulário (cor de erro que se lê; botão desativado
"apagado" que não diz o motivo). Prévia aprovada pela autora em 2026-11-27; publicado pelo PR #536
(publicação do GitHub verde, conferido no ar em app.profbrune.com.br no mesmo dia).

## Decisões da autora
- **Cor de erro em texto**: `var(--error-red-text)` (claro #B81F13, escuro #FF6B5C), nunca o `--error-red` puro, que no
  painel rosado do erro dava 3,6 a 4,1:1 (abaixo do mínimo de 4,5). O ✕ (ícone) continua no `--error-red` puro.
  Trocados 12 textos: `.wrong-feedback-header` (fr, zh), `.reorder-attempt-w.bad` (fr), `.deck-overview-danger` (fr, zh),
  `.uchoice-status.is-bad` (fr, zh), `.age-ack-note.err`, `.cg-verdict.no` (Conjugação), `.cloze-grammar-msg` (Desafios),
  `.dictation-sentence-flag` (Ditados), `.conj-x` (resposta riscada; o fundo rosado continua).
- **Botão desativado** = cinza sólido + texto cinza legível, nos dois temas, em vez de transparência. Tokens novos
  `--disabled-fill` / `--on-disabled-fill` nos 3 blocos de tema de `fr/index.html`, `zh/index.html` e `index.html`
  (texto sobre o cinza: 5,2 a 5,8:1). Aplicado em `.btn`, Excluir conta, tamanho do Combinar, confirmação de idade,
  Recomeçar o curso, Banco de Revisão (`.rb-btn`, notas da espiada) e botões do painel (Pico; ficam de fora os
  "sem caixa": ⋯ e as faixas da Visão Geral).
- **Cadastro e confirmação de idade**: o botão fica SEMPRE ligado; tocar sem a caixinha mostra
  "Marque a caixinha para continuar" (`gate.signup.ageAckRequired`, `ageAck.required`; en "Tick the box to continue.")
  e marca a caixinha em vermelho (`.cad-idade.is-invalid`, `.age-ack-label.is-invalid`, `aria-invalid`).
- **Recomeçar o curso e Excluir conta**: o botão continua desativado (ação sem volta), cinza, e uma linha embaixo diz o que falta
  (`.btn-motivo`; `restart.modal.hint`, `accountDelete.modal.hint`); a linha some quando o botão libera.
- Grátis x Premium: tudo grátis. Sem banco, Edge Function ou configuração.

## Testes (2026-11-27)
i18n 2333/2333, csp 12/12, paridade css 5/5, visual da lição 34/34 (expectativa do cabeçalho do erro trocada de propósito),
conta-excluir 20/20, login-obrigatorio 127/127, entrada bilíngue 166/166, janela de idade 42/42, painel-ds (tokens 88/88,
contraste 131/131, playwright 194/194), Conjugação 344/344, planos 105/105, consentimento 77/77, fase-f 50/50, jogos 224/224,
cores-marca (todas verdes).

## Conserto do teste do Recomeçar o curso (mesmo dia)
`tests/recomecar-curso/test_playwright.js` dava 3/4 já antes (também na `main`): a janela "Uma confirmação rápida"
(confirmação de idade, `shared/age-ack.js`) abria por cima da tela e cobria o botão "Recomeçar este curso", porque a conta
de teste nunca confirmou a idade. O teste agora dispensa essa janela na visita (`sessionStorage['age-ack-later']`) e espera
a transição de cor do botão (~0,2 s do Pico, do cinza ao vermelho) antes de medir. Resultado: 220/220.

## Cartões da Revisão e caixinhas do painel (2026-11-27, 2ª rodada)
Prévia vista pela autora; decisões:
- **Cartões da Revisão (Praticar)**: NADA de cinza ("não gostei de tudo cinza"); o cartão continua apagado como antes, mas o
  motivo vai no lugar da descrição e fica legível (só o ícone, o nome e o número ficam apagados): "Nenhum cartão para hoje"
  (`review.mode.speed.empty`), "Ainda não tem cartões difíceis" (`review.mode.hard.empty`; se alguma palavra já saiu da lista,
  continua "Já saíram da lista: N"), "Precisa de 10 palavras" (`review.mode.match.needWords`). Inglês: "No cards for today",
  "No hard words yet", "Needs {n} words".
- **Caixinhas e chavinhas do painel**: cinza só no que NÃO dá para clicar (pergunta da autora: "se é só liga/desliga, não precisa
  ser cinza"). Na tabela de Notificações: "Celular" num aviso que não vai ao celular, "E-mail" num aviso só por e-mail etc.; a
  marcada continua com o ✓, em cinza escuro. Chavinha fica cinza só no instante em que está salvando. As que ligam e desligam
  não mudaram. CSS em `shared/painel/painel-componentes.css`.
- Testes: i18n 2333/2333, painel-ds (88/88, 131/131, 194/194), revisao-proposta-a 60/60, quase iguais 2770/2770 (marcador
  novo para a descrição x motivo dos três modos, com data e motivo), push-convite 58/58, configuracoes 27/27, csp 12/12,
  recomecar-curso 220/220. `tests/k2f/` (falta o `sql.js` no ambiente) e `tests/deck-browser/` (tempo esgotado) já falhavam
  antes, igual na `main`.

## Testes de Decks e k2f consertados (2026-11-27, pedido da autora)
Os dois falhavam também na `main`, por mudanças posteriores a eles (nada de defeito para a aluna, salvo o item 4):
1. **k2f, bibliotecas**: os 3 testes de navegador buscavam sql.js e JSZip numa pasta temporária de uma sessão antiga
   (`/tmp/claude-0/k2f/node_modules`). Agora usam as cópias do próprio site em `shared/vendor/` (fixadas na auditoria).
2. **k2f, Revisão rápida**: desde 2026-11-13 as opções têm o número do atalho (1 a 4); o teste lia "olá 1" e errava a resposta.
   Lê o texto sem o `.kbd-hint`. O teste de unidade passou a carregar as funções do Combinar com áudio (2026-11-14).
3. **k2f, importação do Anki**: injetava a JSZip como código solto e buscava o `.wasm` em outro endereço; a lista de segurança
   da página (CSP, 2026-11-25) barra as duas coisas. Usa o que o site já carrega.
4. **Decks, Esc no Painel** (conserto no SITE, `shared/deck-browser.js`): a regra "Esc só fecha a janela de cima" contava a
   cópia de animação de saída (`.mov-fantasma`, 0,15 s, histórico 38) como janela aberta; quem reabrisse o Painel nesse
   instante não conseguia fechar com Esc. Agora o fantasma é ignorado.
5. **Decks, celular**: a largura da janela era medida durante a animação de entrada (cresce de 96% a 100%); mede `offsetWidth`.
Resultados: k2f 34/34, 52/52, 32/32, 58/58, 60/60; deck-browser 208/208; revisao-ajustes 48/48, janelas-revisao 40/40,
revisao-proposta-a 60/60, animações 40/40, quase iguais 2770/2770.

## Bateria completa de testes (2026-11-28) e defeito achado
Rodada com o subagente `regressao`: 331 arquivos, 315 passaram, 15 falharam, 1 pulado (precisa de Storage real).
- **Defeito real consertado** (`shared/core/quase-iguais-textos.js`, `answerSpeedQuestion`): desde o número do atalho nas opções
  (2026-11-13), a Revisão rápida comparava o texto do botão COM o número com a resposta; a opção certa nunca ficava verde e o acerto
  aparecia em VERMELHO. A nota (FSRS) sempre esteve certa (vem de `isCorrect`). Agora compara sem o `.kbd-hint`; `tests/revisao-seguranca`
  confere que o acerto fica verde e nunca vermelho (A1 14/14).
- Testes que as decisões de 2026-11-27 deixaram para trás, atualizados: cadastro e janela de idade (botão sempre ligado, aviso e caixinha
  vermelha; 168/168 e 44/44) e cascata de CSS dos Desafios (cor `--error-red-text` marcada como de propósito; 25/25).
- `tests/k2g`: comparava o HTML do cartão com as classes de animação (`mov-entrar`/`mov-revelar`, histórico 38); agora ignora (58/58).
- Ficaram para as conversas donas (lista para a autora): `tests/registro` (palavras de idioma fixas em `shared/admin-overview-ui.js`),
  `tests/i18n` (chave `notif.cat.cartoes_professora_semanal` fora da lista), `tests/pt-servidor` (cópia do e-mail no painel diferente de
  `shared/email-brand.mjs`), `tests/xp-semana` e `tests/desafios-etapa-d` (janela de idade/sequência cobre o botão), `tests/conjugacao`
  (`.cg-verdict` some depois do erro), `tests/checkpoint-zh` (pinyin em cima do hanzi), `test_ditados_motor` (ordem do CSS),
  `e4/test_lote5d_pinyin` (falta `wireReviewKeyboard` no teste) e `test_legacy_parity` (T8, conhecido).

## Investigações e testes restantes (2026-11-28, pedido da autora)
- **Conjugação**: não era defeito. Os atalhos 1/2 ignoram de propósito os 0,3 s iniciais de cada pergunta (tecla segurada); o teste
  apertava a tecla antes disso. Espera 350 ms (81/81).
- **Ponto de verificação do chinês**: o pinyin continua em cima do hanzi; desde o número do atalho os dois ficam centralizados, e o
  teste esperava alinhamento à esquerda (agora confere o centro). **Defeito achado junto, consertado**: no "Complete a frase"
  (`shared/core/licao-exercicios.js`, fr e zh) as opções erradas eram sorteadas sem conferir texto repetido; a mesma palavra
  ("有", "je") podia sair duas vezes, ou uma opção "errada" igual à certa só mudando a maiúscula. Agora não repete texto (sem
  diferença de maiúscula); o embaralhamento é o mesmo de antes (paridade 2770/2770) e só muda quando havia repetição.
  `tests/checkpoint-zh` confere que não há opção repetida (26/26).
- Testes consertados: `xp-semana` (janela de idade cobria o botão; 242/242), `desafios-etapa-d` (janela da sequência aparece
  conforme a hora; o teste a fecha; 596/596), `i18n` (texto do resumo semanal, PR #546), `registro` (Visão Geral e sino da
  professora pegam os idiomas do registro, sem mudar texto; central-de-controle 54/54 e 190/190, sino 280/280), `pt-servidor`
  (o robô de avisos roda com o `email-brand.mjs`; a cópia "para colar no painel" saiu do teste e ganhou aviso de OBSOLETA,
  porque desde a v39 a produção usa um atalho para o repositório; 53/53), `test_ditados_motor` (a lista "busque já" do topo
  confundia a ordem; 41/41), `e4/test_lote5d_pinyin` (12/12).
- Continuam falhando só os dois já conhecidos do site de português: `tests/registro` pela linha do Mural (T9) e
  `test_legacy_parity` (T8).

## P-035, cópia obsoleta apagada e bateria semanal (2026-11-28)
- **P-035** (revisão diária sobre o PR #551): o conserto da Revisão rápida usava `replace` do número do atalho, que apagava o 1º dígito
  igual da própria opção ("12 ans" com o atalho "1" virava "2 ans1" e a certa deixava de ficar verde). Agora `speedOptionText(btn)`
  (`shared/core/quase-iguais-textos.js`) junta o texto de todas as peças do botão menos a do atalho (vale também se o atalho não estiver
  no fim). `tests/revisao-seguranca` A1 confere "12 ans", atalho no começo e botão sem atalho (16/16).
- `docs/deploy/notification-cron-para-colar-no-painel.ts` apagado (obsoleto desde a v39; o git guarda o histórico). `scripts/gerar_mapa_cron.js`
  passa a reescrever só `supabase/functions/notification-cron/index.ts`; `tests/curriculo-ids` 26/26 e `tests/pt-servidor` 53/53.
- **Bateria semanal de testes**: tarefa agendada `trig_01DwzMF8pwB5srrdCMQ6UQC5`, domingos às 04h37 (Brasília), sessão nova a cada vez,
  aviso no celular; roda todos os testes da `main` pelo subagente `regressao`, roda de novo sozinho o que falhar, separa falha nova das
  conhecidas (T8 e T9) e manda um resumo simples com texto pronto para colar. Não conserta nada. Texto em `docs/rotina-bateria-semanal/tarefa.txt`
  (colar de novo na tarefa se mudar). Não precisa de conectores.

## PR #554 no ar e pontos da revisão diária (2026-11-28)
- **PR #554 publicado e conferido no ar** (Actions verde; `speedOptionText` no `shared/core/quase-iguais-textos.js` ao vivo): P-035
  ("12 ans" fica verde), cópia obsoleta do robô de avisos apagada e bateria semanal registrada. 1ª rodada da bateria: domingo 29/11, 04h37.
- **"Complete a frase" com menos de 4 opções** (revisão diária sobre o PR #552): hoje não acontece (fr tem 429 textos diferentes nas
  frases e zh 154; o sorteio completa com o curso inteiro), mas poderia num curso pequeno demais (começo do site de português). Agora,
  sem 3 opções erradas diferentes, essa pergunta não é montada (a lição segue com os outros exercícios); nunca aparece com menos de 4.
  Teste novo `tests/complete-a-frase/test_opcoes.js` (navegador; 2.400 perguntas reais no fr e 2.160 no zh, mais um curso de mentira
  com "Je"/"je"/"suis"): 6/6, e falha sem o conserto. Paridade 2770/2770.
- **Cópia antiga do robô de avisos fora do teste** (mesma revisão): resolvido pelo PR #554, que apagou o arquivo.
- **Cartão da Revisão desativado ainda parece ligado** (revisão diária sobre o PR #545): borda e sombra iguais às do cartão ligado.
  Prévia com 3 jeitos sem cinza (A como está, B borda tracejada sem sombra, C sem borda e fundo suave). **Decisão da autora (2026-11-28): A,
  fica como está** (só o conteúdo apagado e o motivo escrito); a revisão diária não deve voltar a apontar isso.
- **PR #558 publicado e conferido no ar** (2026-11-28; Actions verde; `if (distractors.length < 3) return null;` em
  `shared/core/licao-exercicios.js` ao vivo): "Complete a frase" nunca com menos de 4 opções. Para fr e zh nada muda hoje (opções
  de sobra); a proteção vale para o começo do site de português. Os cartões da Revisão ficaram como estão (opção A), sem código.

## P-038 (revisão diária, 2026-12-03)
- **Prévia do cartão de Revisão desativado**: já apresentada à autora em 2026-11-28 (3 jeitos sem cinza: A como está, B borda
  tracejada, C fundo suave); decisão dela: **A, fica como está** (só o conteúdo apagado e o motivo escrito; `fr/index.html` e
  `zh/index.html`, regra `.review-mode-card:disabled`). Nada a mudar.
- **`--disabled-fill` / `--on-disabled-fill` no guia de estilo** (`shared/painel/guia-de-estilo.html`): os dois tons entram na seção
  Cores (com os valores de cada curso e tema em `shared/painel/guia-paletas.css`, conferidos contra os `index.html` por
  `tests/painel-ds/test_tokens.js` 88/88) e a seção Botões explica a regra (cinza sólido, nunca transparência; botão de caixinha fica
  ligado e explica; ação sem volta desativada com o motivo embaixo; caixinha/chavinha cinza só quando não dá para clicar).
  `tests/painel-ds`: tokens 88/88, contraste 131/131, playwright 194/194 (conta de tons do guia passou de 15 para 17).
- **Publicado** (2026-12-03): PR #605 (registro da P-018 na `main`) e PR #606 (P-038) mesclados; publicação do GitHub verde e guia de
  estilo conferido no ar (`shared/painel/guia-paletas.css` com os 8 valores de `--disabled-fill`/`--on-disabled-fill` e a regra na seção
  Botões de `guia-de-estilo.html`). Telas das alunas sem mudança.

## Revisão rápida com um número só e botões sem nada para hoje (2026-12-04)
Origem: a autora clicou na Revisão rápida (cartão com "45 · 0 · 4"), recebeu 1 exercício e depois só a tela "Você está em dia".
Causa: o cartão copiava Novo/Aprendendo/Revisar da tabela de Decks (decisão de 2026-10-29, PR #415), que soma os dois sentidos,
"Na frase", lacuna e digitar; o jogo só usa palavra (projeção A) de frente e verso ou múltipla escolha. Decisões da autora:
- **Revisão rápida**: um número só, o da fila do jogo (`speedReviewTodayCount`, `shared/core/exercicios-licao.js`). Com 0, o cartão
  fica desativado e SEM texto de motivo (o 0 já explica; muda a decisão de 2026-11-27 só para este cartão). Com recorde, o recorde
  continua na descrição, em negrito no cartão desativado (aprovado como está). `review.mode.speed.empty` deixou de ser usado.
  "Palavras difíceis" e "Combinar" continuam com o motivo escrito.
- **Deck > "Estudar agora"** (`shared/deck-browser.js`): Deck com cartões mas nada para hoje = botão desativado + linha "Nada para
  hoje neste Deck" (`review.deck.nothingToday`; en "Nothing due today in this deck"). Conta = mesma fila de `startDeckReviewSession`.
- **Hanzi (zh) > "Revisar caracteres (N)"** (`zh/app.js`, `zh.hanzi.reviewAllN`): desativado com 0.
- Janela (pop-up) no lugar da tela "Você está em dia": recusada a favor de não deixar clicar; a tela fica só como rede de segurança.
- Grátis x Premium: tudo grátis. Sem banco nem Edge Function.
- Testes: deck-browser 212/212 (caso novo do Deck sem nada para hoje), quase iguais 2770/2770 (marcador datado para o número e o
  `disabled` do cartão), revisao-proposta-a 60/60, k2f 34/34, k7 40/40, i18n sem falha nova (19 já falhavam na `main`).
  `test_desafios_css` estourou o tempo antes e depois da mudança (não toca nos Desafios). Prévia vista: fr/zh, claro/escuro, celular.
- **Visual do cartão desativado: opção C** (autora, 2026-12-04, depois de ver A/B/C na tela inteira da Revisão, claro/escuro/celular;
  troca a decisão "A, fica como está" de 2026-11-28 e da P-038): sem sombra, sem borda e fundo suave `rgba(127,110,80,.08)`, também no
  passar do mouse. Regra `.review-mode-card:disabled` em `fr/index.html` e `zh/index.html`; `pt/index.html` regerado (estava atrás do
  fr por mudanças de outra conversa: novidades e Mural; `tests/pt-sem-trilha/test_gerador.js` voltou a passar, 1/1) e CSP atualizado.
  Testes: csp 12/12, revisao-proposta-a 60/60, quase iguais 2770/2770; conferido na tela em fr e zh, claro e escuro (0 erros de página).
- **Sem janela de novidades** (exceção aberta pela autora em 2026-12-04, regra de `.claude/rules/novidades.md`): conserto pequeno, o
  botão só deixa de prometer o que não tem; uma janela diria pouco à aluna.

## Botões que levavam a tela vazia: itens 1 a 6 e missão do dia nunca impossível (2026-12-04 a 2026-12-10)
Origem: depois da Revisão rápida, a autora pediu a lista de outros botões que levavam a uma tela vazia ou "em dia" e aprovou os
itens 1 a 6 num PR só (itens 7 a 10 ficaram para depois: categorias vazias dos Desafios, janela de volta "5 min", deck público
vazio, Manual da unidade do zh). Decisões:
1. **Missões do dia** (`shared/core/estado-trilha-desafios.js`): "Revise 15 cartões", "cartões atrasados", "Revisão rápida" e
   "Combinar" sem nada para fazer ficam desativadas (`dailyMissionHasTarget`; Combinar pela mesma regra do sorteio,
   `missionMatchGameFeasible`). **Nenhuma missão do dia pode ficar impossível** (autora, 2026-12-10, retomando uma decisão antiga):
   a troca da manhã (`resolveRevisaoMission`, desde 2026-09-16) já punha a missão segura quando faltavam cartões; agora, se a aluna
   revisa tudo por outro caminho durante o dia, a missão de Revisão ainda não cumprida vira a segura (fr Conjugação `conj1`, zh
   Caracteres `hanzi1`, pt ouvir áudios `listen10`), uma vez por dia (`swapImpossibleRevisaoMission`, marca
   `STATE.daily.missionSwapped`), gravada em `STATE.daily.missions` (o `notification-cron` lê dali, sem deploy). Sem aviso de
   troca (aprovado: a missão nova se explica sozinha). Cartão desativado: `.dcs-card:disabled{cursor:default}` em fr/zh.
2. **Mural > "Revisar"** (`shared/mural.js`): o botão do aviso da aula só aparece com cartão das aulas para hoje
   (`muralClassReviewDueNow`).
3. **Aluno, sub-abas vazias** (`shared/teacher-panel.js`, `applyStudentNavVisibility`): Registros de aula, Material e Revisão somem
   quando não têm nada; a aba ativa escondida volta para o Mural.
4. **Linha do A2 "Em breve"** na janela de níveis (`shared/core/modulos-niveis.js` + `shared/modulos-niveis.css`): desativada
   (nível sem módulos que não é o atual), no visual da opção C.
5. **Modo aula** (`shared/review-bank-class.js`, `shared/review-bank.js`, `shared/review-bank.css`): Récap, Última aula e Erros com
   o número de itens; modo com 0 desativado; abre no primeiro modo com itens; "Abrir modo aula" desativado se nenhum modo tem itens
   (no merge com a `main` ficou junto do novo link "Editar aluno em Alunos").
6. **Google Agenda > caixa de revisão** (`shared/google-calendar.js`): abas com 0 somem; a ativa cai na primeira com itens.
- Grátis x Premium: tudo grátis. Sem banco nem Edge Function. **Sem janela de novidades** (exceção da autora, 2026-12-10, como no
  PR #619). Prévia vista pela autora (itens 1 a 6 e antes x depois da troca da missão em fr/zh/pt).
- Testes: novo `tests/missoes-do-dia/test_troca_missao_impossivel.js` 27/27 (fr/zh/pt); Mural 688/688 (sem Revisar quando não há
  cartão para hoje, com Revisar quando há); módulos e níveis 91/91 (A2 desativado); missões animadas 61/61; lote 5e 10/10; quase
  iguais 2770/2770; painel-professora 913/913; banco-revisao playwright 930/930. Google Agenda não tem teste automático.

## Testes desatualizados da bateria semanal de 06/12 (2026-12-09, pedido da autora)
A bateria de 06/12 (`trig_01DwzMF8pwB5srrdCMQ6UQC5`) apontou 14 falhas; rerodadas em 09/12 na `main`:
- **Já resolvida por outra conversa:** `css-comum/test_cascata` (12/12, commit 3b856d92).
- **Consertadas aqui (só testes e scripts de apoio, nada do site nem do servidor):**
  - Site SEM trilha (`/pt`, lista de aulas vazia): `scripts/lib/sites.js` ganhou `siteHasTrail`/`discoverTrailSites`; `congelar_chaves`,
    `ids_publicados` e `gerar_mapa_cron` (que também quebravam) e os testes de `curriculo-ids` só olham sites com aulas; o `/pt` entra
    sozinho quando tiver aulas. `curriculo-ids` 38/38, 24/24, 26/26; os três `--conferir` voltam a funcionar.
  - Imitação de elemento sem `setAttribute` (menu "Mais", 2026-11-29): `curso-progresso` (47/47, 124/124), `i18n/test_ui_language_persistence`
    (39/39), `p1-memoria-por-idioma` (67/67).
  - Funções novas fora da lista carregada pelos testes: `classReviewCategory`/`classCardCategory` (categorias, 01/12) em
    `tests/fase-e/harness.js` e `fase-i` (67/67); `speedReviewPool` (contagem da Revisão rápida, 04/12) em `k2f/test_unit` (58/58).
  - `revisao-seguranca` A3: opção achada pelo texto sem o número do atalho (`speedOptionText`) e "Failed to fetch" (rede bloqueada de
    propósito no teste) fora dos erros de página: 26/26; pasta inteira verde.
  - `i18n`: textos aprovados anotados (`progImp.*` do Trazer meu progresso, `answerPanel.almost`; iguais em pt e en de propósito:
    `answerPanel.teacher`, `courseMenu.speak.en`, `courses.betaEn`, `courses.group.en`): 2337/2337.
  - Regressão: os 33 testes que usam o `harness` comum e os 5 que usam a lista de sites, todos verdes.
- **Deixadas falhando de propósito (não são teste desatualizado):**
  - `banco-revisao/test_agent_core` (49/50): a rotina automática do Banco roda uma cópia do código anterior ao português ligado (04/12).
    Consertar = regerar `engine.generated.mjs` e publicar de novo a função `review-bank-agent` (produção): fica com a conversa do
    `/pt` ou com autorização da autora.
  - `registro/test_registry` (89/90): "Escrever lembrete" da Visão Geral pula o português (decisão da autora em 2026-11-29: "até o site
    pt abrir") e os rascunhos só têm "francês/mandarim"; o site pt abriu em 04/12. Decisão pendente da autora (textos para o português).
- **Registro de idiomas no cadastro de alunos** (2026-12-10, pedido da autora): `shared/teacher-roster.js` (aba Alunos, 173) tinha os idiomas escritos à
  mão; agora vêm do registro (`rosterLangs`, `rosterDefaultLang` pela pasta "pt", `rosterRefLang` pela 1ª língua do site do curso). Resultado igual ao
  de antes (português primeiro e padrão; explicação em inglês no português e em português nos outros); idioma novo entra sozinho na lista.
  `tests/registro` 90/90 (sem falha), `painel-alunos` cadastro 67/67, Banco 954/954, paridade CSS 7/7, CSP 12/12.
  **Publicado** pelo PR #650 (2026-12-10): publicação do GitHub verde e conferido no ar (o `teacher-roster.js` ao vivo já tem
  `rosterLangs`). Grátis x Premium: nada muda (tela só da professora).
- **Motor da rotina da madrugada** (`review-bank-agent`, 2026-12-10): a produção está na **v19**, publicada por outra conversa, com o
  motor do commit `f475ecc` (igual ao `08b851ed`, já com o registro e o /pt). Depois disso a `main` ganhou o nome da 1ª lição de cada curso
  (`firstLesson`, da janela do plano de estudo) e o motor ficou 1 passo atrás (`test_agent_core` 49/50). Regerado nesta branch: 50/50.
  **Sem novo deploy**: a rotina não usa `firstLesson` (mesmo caso de 2026-11-03); a v19 segue valendo.
- **Publicado** pelo PR #633 (2026-12-10): publicação do GitHub verde; no ar, a missão "Revisão rápida" sem cartão virou a segura
  em fr ("Pratique conjugação 1 vez"), zh ("Estude 1 lição de Hanzi") e pt ("Play audio 10 times"), sem erro na página.

## Itens 7 a 10 e P-101 a P-103 (2026-12-10)
Aprovados pela autora como na prévia (antes x depois), sem janela de novidades (exceção, como nos PRs #619 e #633):
7. **Desafios (só fr)**: categoria sem desafio publicado para a aluna (`listedChallenges`, já filtra pelo idioma do site) fica
   desativada e apagada no visual da opção C (`shared/desafios-telas.js`, `shared/desafios.css`); antes abria "Nenhum desafio
   publicado ainda". Desativar (e não esconder) mostra que a categoria existe, como a linha do A2 "Em breve".
8. **Janela de volta** (60 dias parado; fr, zh, pt; `shared/recomecar-curso.js`): "Fazer uma revisão de 5 minutos" só aparece com
   cartão para hoje (mesma fila do widget Hoje da Revisão); antes levava à tela "em dia".
9. **Deck público** (`shared/public-deck.js`): "Ver cartões (0)" desativado com `notes_count` 0; "Importar para Meus Decks" fica
   ligado (deck só com subdecks ainda tem o que importar).
10. **Manual da unidade (só zh)**: desativado sem nada visto na unidade (`syncUnitManualButton` em `zh/app.js`, repinta ao abrir a
   unidade e a cada tela da lição). Na prática quase não acontece: a 1ª tela já apresenta uma palavra.
- **P-101**: "Revisar caracteres (N)" repinta ao trocar o idioma do site (`i18n:change`). **P-102**: saíram as chaves
  `review.mode.speed.empty` e `review.today.speedSplitAria` e o CSS `.speed-split` (fr, zh, pt). **P-103**: "Nada para hoje neste
  Deck" ligado ao botão por `aria-describedby`.
- Grátis x Premium: tudo grátis. Sem banco nem Edge Function.
- Testes: recomecar-curso 226/226 (revisão rápida só com cartão para hoje; a conta de teste do zh tem cartão, a do fr não),
  zh-manual 28/28 (botão desativado sem nada visto), desafios-modulo 75/75, desafios-progresso 23/23, desafios-revisar-erros 36/36,
  desafios-idioma-site 41/41, paridade dos Desafios 2333/2333, Deck público 158/158, deck-browser 212/212, quase iguais 2770/2770,
  missões do dia 27/27, i18n 2336/2336 e csp 12/12 (depois de mesclar a `main`); paridade dos Desafios 2329/2331 depois da `main`
  (as 2 falhas, contato do Premium com "Copiar e-mail", são iguais na `main`). Não rodados: `run.sh` do recomeço e do Deck público (precisam de
  Postgres local); `recomecar-curso/test_unit.js` já quebra igual na `main`.
- **Publicado** pelo PR #651 (2026-12-10). Depois, a conversa do CSS comum avisou que a paridade dos Desafios estava vermelha na
  `main`: `test_desafios_css.js` (8 falhas: as regras novas `.challenge-category-card:disabled` e o empate :hover × :disabled) e
  `test_desafios.js` (2 falhas do "Copiar e-mail" do Premium, de 2026-12-09). Os dois testes passaram a conhecer essas mudanças de
  propósito (o :disabled vem depois do :hover para o cartão apagado não subir): 25/25 e 2333/2333.

## Painel da professora e da admin: botões que levavam a tela vazia (2026-12-10)
Aprovados pela autora como na prévia (antes x depois), sem janela de novidades; ela aprovou também o filtro pular sozinho:
- **A. "Gerar Récap" / "Gerar de novo"** (Banco > aluno > Aulas): desativado sem item aprovado pronto (`rbSelectRecap` vazio), com o
  motivo no `title`; antes gravava um Récap vazio por cima do atual. `rbRecapMake` também recusa a lista vazia.
- **B. 🗂️ no Início do Mural**: só aparece na turma/aluno com ficha do Banco não arquivada neste idioma (`muralTeacherBankKeys`, uma
  consulta a `review_bank_students`; se a consulta falha, mostra como antes). Atalho sem ficha abre a Visão geral do Banco com o
  aviso, nunca a ficha de outra pessoa.
- **1. "Todos os itens"**: filtros com número (Pendentes N · Aprovados N · Cortados N · Todos N), filtro com 0 apagado; ao abrir
  outro aluno volta para Pendentes, e filtro que ficou com 0 pula para o primeiro com itens (aprovado pela autora); "Marcar todos os
  não sensíveis"/"Desmarcar" somem com a lista vazia.
- **2. Aba Desempenho**: escondida até haver resposta (`RB.reviewsBy`); aberta sem resposta, volta para Aulas.
- **3. Visão Geral > Precisa de você**: com 0 fica visível e desativado (a regra "zero fica apagado, não some"); "Itens do Banco
  para conferir" com 0 na semana continua clicável se houver itens no total.
- **4 e 5. Alunos**: "Só quem precisa de atenção" desativado sem ninguém em atenção (se estiver ligado, continua dá para desligar);
  "Ex-alunos (0)" desativado; "Ainda sem conta" sempre clicável (é onde se cadastra).
- **6. Banco > Visão geral sem aluno**: "Nenhum aluno no Banco ainda. Cadastre em Alunos."
- **7. Reports**: sem filtro e sem report, "Nenhum report ainda." (com filtro continua "com esse filtro").
- **8. Aulas sem aluno vinculado**: vazio com botão "Alunos", igual a Cartões e Material de apoio.
- **P-132** (revisão diária): a troca da missão de Revisão impossível só acontece depois de os cartões entrarem em `STATE.cards`
  (`CARDS_READY_FOR_MISSIONS`, ligado no fim do `loadStateAndRender`) e se nenhuma busca de cartões falhou; antes, um desenho cedo
  podia trocar a missão pelo dia todo. P-101, P-102 e P-103 já tinham sido publicados pelo PR #651.
- Grátis x Premium: não se aplica (painel da professora e da admin; missões são grátis). Sem banco nem Edge Function.
- Testes: Banco 954/954, painel da professora 913/913, Visão Geral 295/295 (navegador) e 94/94 (peças), Mural 712/712, Reports
  196/196, faixa da professora 121/121, Alunos 292/292 e cadastro 67/67, chaves do Banco 5/5, missões do dia 33/33, missões animadas
  61/61, i18n 2335/2341 (as 6 falhas, `review.panel.tag*` e "bloco CSS de Amigos", são iguais na `main`), CSP 12/12, gerador do pt
  1/1, pacote 39/39, cadastro 71/71, paridade do CSS dos Desafios 25/25. Paridade dos Desafios (cenas) 1686/2333 depois de mesclar a
  `main` de 2026-12-10: a `main` sozinha dá 1684/2333 (o estado salvo ganhou o campo `studyGoal.blocker` do Plano de estudo
  na entrada e o teste ainda não conhecia; corrigido pelo commit d6269d6d, ver a seção abaixo); as 2 a menos são o "Copiar e-mail" que este PR resolveu. Não rodados: `run.sh` (Postgres local).

## Paridade "antes x depois" vermelha na `main` 20b1ce0 (2026-12-12)
Quatro testes de `tests/paridade-sites/` falhavam na `main` sem nenhuma mudança local: Desafios 1686/2333, Ditados 784/807,
Conjugação 332/344, Módulos e níveis 86/91.
- **Causa única (mudança de propósito, não defeito):** o "Plano de estudo na entrada" (commit 3a001404, decisões da autora em
  2026-11-28 e 2026-12-04, `docs/onboarding-plano-entrada.md`, na `main` desde 2026-12-10) pôs no estado da aluna o campo novo
  `studyGoal.blocker` ("o que mais te trava", `null` para quem pulou ou já tinha conta). O estado salvo entra em quase toda cena dos
  quatro testes, então uma linha nova virou centenas de falhas. O registro acima chegou a culpar
  `dailyLessonsGoal`/`dailyLessonsLog` (frase corrigida em 2026-12-19): esses dois campos já existiam no commit de referência; a
  diferença era só o `blocker`.
- **Neutralização** (regra dos Desafios em `.claude/rules/frontend-fr-zh.md`): `tests/paridade-sites/plano-entrada-neutro.js`
  (`semBlocker`, com data e motivo) tira o campo dos dois lados no `norm` de cada um dos quatro testes; a comparação continua inteira.
- **Resultado:** Desafios 2333/2333, Ditados 807/807, Conjugação 344/344, Módulos e níveis 91/91; os outros 17 testes da pasta
  continuam verdes. Nada no site mudou.
- **Bateria semanal:** não estava cega. A tarefa (`docs/rotina-bateria-semanal/tarefa.txt`, passo 1) já manda baixar o histórico
  completo, e a rodada de 06/12 fez um clone completo e rodou estes testes (o de Ditados falhou no lote e passou sozinho). As falhas
  não apareceram porque o plano entrou na `main` em 10/12, depois dessa rodada; a próxima é domingo 13/12. A lista de falhas
  conhecidas (T8 e T9) não precisa mudar.
- **Guarda (2026-12-15, pedido da autora):** `tests/paridade-sites/test_campos_estado.js` abre o fr no commit de referência de cada um
  dos quatro testes e no código de agora e compara os campos do progresso salvo (`serializeState`). Campo novo ou removido que não
  esteja em `tests/paridade-sites/campos-novos-do-estado.js` (com data, motivo e a marca da neutralização em cada teste) faz o teste
  falhar com o nome do campo. Hoje a lista tem `conjGames` (Jogos da Conjugação, 2026-11-06) e `studyGoal.blocker`. Resultado: 29/29
  em ~5 s. Provas: um campo inventado em `studyGoal` deu 4 falhas, uma em cada teste; tirar a neutralização do `blocker` do
  `test_ditados` deu 1 falha. As duas mudanças de prova foram desfeitas. Limite: só vê os campos que existem logo ao abrir o site; os
  que nascem depois de uma ação continuam cobertos pelos quatro testes.
- **No GitHub (2026-12-15, pedido da autora):** `.github/workflows/guarda-campos-estado.yml` ("Guarda do progresso salvo") roda esse teste
  em todo PR, com o histórico completo e o Playwright 1.63.0 instalado numa pasta temporária (`NODE_PATH`). Se o teste falhar, o PR fica
  vermelho. Só lê o repositório (sem segredo, sem Supabase, nada publicado). A pasta `.github/` não vai para o site.
- **Trava na `main` (2026-12-15, ligada pela autora no GitHub):** a regra "proteger main" (Settings > Rules > Rulesets), que já
  impedia apagar a `main`, gravar por cima à força e mudar sem PR (0 aprovações), passou a exigir a verificação `campos-estado`
  (só do GitHub Actions; sem exigir o branch atualizado). Conferido pela API no mesmo dia. PR criado antes da verificação fica
  "blocked" até um novo envio ou "Update branch" (era o caso do PR 674). Se a verificação não terminar por problema do GitHub, só a
  autora desliga a regra (Enforcement status); regra para as conversas no `CLAUDE.md` (Processo).

## Bateria semanal: mais tempo para a paridade de Desafios (2026-12-24, pedido da autora)

- Na rodada de 20/12, `tests/paridade-sites/test_desafios.js` (2.333 conferências) e `test_desafios_css.js` estouraram os 300 s no lote
  (código 124, rodando 4 de cada vez) e passaram sozinhos com 600 s, aparecendo como "instáveis" sem defeito nenhum.
- Mudança: esses dois já rodam no lote com `timeout 600` (`docs/rotina-bateria-semanal/tarefa.txt`, passo 2), e a tarefa agendada
  `trig_01DwzMF8pwB5srrdCMQ6UQC5` recebeu o mesmo texto no mesmo dia. Custo: alguns minutos a mais na rodada. A autora pediu só o de
  Desafios; o `test_desafios_css.js` entrou junto porque estourou pelo mesmo motivo na mesma rodada.

## Bateria semanal de 2026-12-27: 4 testes desatualizados consertados e falha escondida passa a aparecer (2026-12-28, pedido da autora)

- Rodada de 27/12: 387 arquivos, 381 passaram, 4 falharam (todos testes desatualizados, nada no site), 2 pulados; os dois de paridade de
  Desafios passaram de primeira no lote com os 600 s.
- Consertos (só nos testes):
  - `tests/planos-permissoes/test_playwright.js`: o cartão do jogo é `.cg-game-card` desde a reforma da lista de jogos (novembro); 105/105.
  - `tests/recomecar-curso/test_unit.js`: a página simulada ganhou `setAttribute` (o menu "Mais" marca `aria-expanded` desde 29/11); 30/30.
  - `tests/k8/run.sh` e `tests/perfil-privado/run.sh`: aplicam a `169_public_note_native_portugues` antes do `test_media_independence`
    (que cobra o resultado dela desde 04/12); 48/48 nos dois.
- Proteções novas:
  - `tests/avisa-falha.sh`, ligado na 2ª linha dos 36 `tests/*/run.sh`: se a saída tem `FALHA`/`FALHOU`, `RESULTADO N/M` com N diferente
    de M ou `falhou=N`, o run.sh termina com erro. Antes, `k8` e `perfil-privado` mostravam a falha no meio do texto e terminavam "certo".
    Prova: o `k8` sem a 169 terminou com 1 e o aviso mostrou a linha. Os 36 rodados com o aviso ligado: todos verdes, nenhum alarme falso.
  - `tests/banco-local.sh`: o banco de teste nasce em `C.UTF-8` (em `C`, `lower('É')` não muda e os testes de Deck público acusavam 8
    falhas que não existem: `k8` passou de 64/72 para 72/72). Um banco antigo em `C` é recriado sozinho.
  - Guarda `node tests/avisa-falha/test_run_sh.js` (12/12): todo run.sh liga o aviso e o aviso se comporta como descrito.
- Mesmo dia, pedido da autora: a guarda `tests/avisa-falha/test_run_sh.js` virou o 4º passo da verificação obrigatória `campos-estado`
  (`.github/workflows/guarda-campos-estado.yml`, ~1 s), então um run.sh novo sem o aviso deixa o PR vermelho no mesmo dia, sem esperar o domingo.
- Mesmo dia, pedido da autora: T8 (`test_legacy_parity.js`, "portugues normal sem mídia") e T9 (`test_registry.js`, linha `mural.js`)
  saíram da lista de falhas conhecidas da bateria (passo 3 de `docs/rotina-bateria-semanal/tarefa.txt`): as duas passam desde 04/12
  (19/19 e 90/90 conferidos em 2026-12-28) e não apareceram em 20/12 nem em 27/12. A tarefa agendada recebeu o mesmo texto no mesmo dia;
  se voltarem a falhar, contam como falha nova.
