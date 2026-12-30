# 38. Animações do site (2026-11-25)

Pedido da dona (2026-11-25): melhorar as animações, só com princípios gerais de boas práticas (quando animar, duração, curva,
feedback, acessibilidade) e **código original**. Nada de texto, tabela, receita ou código de material de terceiros entra no repositório.
Vale para fr, zh e o futuro pt. Tudo grátis (é o jeito de o site responder ao aluno, não um recurso). Nenhum texto novo.

## Critério
Quantas vezes o aluno vê aquilo: o que se repete muito na sessão (responder, virar cartão, trocar de aba) é curto e discreto e nunca
atrasa um clique; festa só nos momentos raros (conquista, fim de unidade). Tempos e curvas nomeados em `shared/movimento.css` (`--mov-*`).

## Primeira leva (branch `claude/jolly-shannon-jlhg70`)
Números = itens da lista entregue à dona.
1. **Menos movimento**: uma regra para o site inteiro (`shared/movimento.css`); tudo termina na hora no mesmo estado final; a rodinha de
   carregar continua girando devagar (antes parava e parecia travada).
2. Efeito de passar o mouse só com mouse de verdade (`@media (hover:hover) and (pointer:fine)`): opções de Verdadeiro ou Falso,
   Complete, blocos do Monte a frase e o 🔊 (`shared/audio-btn.css`).
3. `transition: all` trocado pela lista do que muda (fr/zh `index.html`, `desafios.css`, `modulos-niveis.css`, `gramatica-cenario.css`).
6. Aperto nas opções de resposta (`:active` com escala .97 ou .98).
7. Tremidinha do erro também na múltipla escolha da Revisão, no jogo de velocidade e nos Desafios.
8. Entrada igual da questão nova: cartão da Revisão, Ponto de verificação/Teste de Nível e gramática (`.gram-exercise`), jogos da Conjugação, resultado do Ditado.
9. Revisão: ao mostrar a resposta, só a parte nova aparece (`movimentoCartaoRevisao`, `shared/core/revisao-cartoes.js`).
10. Pares: o par certo encolhe e some. Monte a frase: o bloco voa de volta ao ser tirado da frase (`shared/core/licao-exercicios.js`).
11. Pop do ícone em todas as telas de conclusão (`conclusaoHTML`: `pop` ligado por padrão; `pop:false` desliga).
12. Janela da sequência entra com esmaecer e subidinha.
15. ✓ da missão do dia concluída entra carimbado.
18. A rodinha de carregar só aparece depois de 0,3 s.
19. Troca de aba mais curta e sem deslizar.

## Segunda leva (aprovada pela dona em 2026-11-25, mesma branch)
5. Na lição da trilha, o aviso "+N XP" virou um "+N" pequeno (pílula verde) acima do fim da barra, que sobe e some em 0,9 s
   (`xpPertoDaBarra`, `shared/toast.js`; chamado por `addXP`). Fora da lição, com a barra fora da tela ou com "menos movimento": o aviso de sempre.
13. Conquista no ÚLTIMO nível da trilha (`tier: 'max'`): anel dourado (`--medal-gold`) passa 2 vezes e confete pequeno sai do ícone
    (`confeteDoIcone`, `shared/core/estado-trilha-desafios.js`). Os outros níveis continuam como antes. Escolha da dona: só no último.
14. Unidade recém-liberada: carimbo no ícone e halo, na lista e no Mapa, uma vez só; a tela rola até ela (`UNIDADE_RECEM_LIBERADA`,
    `marcarUnidadeLiberada` em `shared/core/trilha-licao.js`; `shared/trail-map.js`). Fica só na memória da página (nada gravado no progresso).
16/17. Janelas, menus e gavetas: entrada só com CSS; saída por uma cópia só de desenho (`.mov-fantasma`: sem id, inert, aria-hidden, sem clique)
    posta por `shared/janelas-movimento.js` no lugar da janela, que fecha de verdade na hora. Nenhum código de abrir/fechar mudou.
    Painel (janela nativa `<dialog>`): só a entrada.
12 (pedido novo da dona): na janela da sequência a chama balança de leve sem parar enquanto ela está no ar, e os dias estudados da semana
    se preenchem um a um (o de hoje por último, com carimbo e anel). Com "menos movimento", parados e prontos.

## Testes novos e ajustados
- Novo: `tests/animacoes/test_playwright.js` (40/40): menos movimento, +N, conquista no último nível, carimbo uma vez só, cópia das janelas.
- Ajustados (mudança de propósito, com data e motivo no próprio teste): `tests/paridade-sites/test_quase_iguais.js` e `quase-iguais-harness.js`
  (classe de movimento; par certo que some em 0,2 s), `test_desafios_css.js` (transition nomeada e regras do movimento.css), `tests/cores-marca/test_verde.js`
  e `tests/janelas-revisao/test_playwright.js` (medem depois de terminar a animação de entrada).
- `tests/css-comum/test_cascata.js` falha de propósito até a branch entrar na `main` (compara o CSS com o da `main`).

## Não feito
- 4 (barras de progresso por escala em vez de largura): 6 pontos do código e testes, sem ganho visível. Recomendação: deixar.
- De propósito sem animação: sidebar, pulso no nó atual do mapa, acordeões, troca de tema. Exceção aprovada em 2026-12-28: o + / − dos grupos da tabela de Decks (ver a leva de 2026-12-28 no fim).

Prévia (privada): https://claude.ai/artifact/VWz2PXPd3Z1VVaGu2muVYw

## Missões do dia animadas (2026-11-27)

Pedido da dona: na tela das Missões do dia (depois de "Unidade concluída!") as barras apareciam já cheias, sem dizer o que a lição
mudou. Prévia aprovada (velocidade média, selo sem número). Ao abrir a lição, `missionsProgressSnapshot()` guarda quanto cada missão
tinha (`STEP_STATE.missionsAtStart`, `shared/core/trilha-licao.js`); a tela (`renderDailyChallengesScreen`,
`shared/core/estado-trilha-desafios.js`) desenha a barra nesse valor e `animateDailyChallenges` enche só as que mudaram, uma depois da
outra (0,4 s de espera, 0,7 s por barra, 0,455 s entre elas), contando o número junto; a completada agora ganha borda verde, o selo
"✓ Concluída!" (`trail.dailyMissions.doneNow`, en "✓ Done!") no lugar do "1/1" e um pulinho no ícone. A foto é usada uma vez só
(voltar à tela mostra o final). Menos movimento: tudo já no final. CSS em `shared/movimento.css`. Tudo grátis; fr, zh e pt.
Testes: `tests/missoes-animadas/test_playwright.js` 29/29 (fr e zh; capturas claro/escuro conferidas); paridade "quase iguais"
2770/2770 (harness neutraliza a tela das Missões: barra no valor final e sem o selo nos dois lados); i18n 2333/2333; xp 10/10, 19/19,
10/10, 9/9; xp-semana cálculo 15/15 (o de navegador dá timeout também na `main`); animações 40/40.

### Card "Missões do dia" da Trilha (2026-11-28)

Pedido da dona: animar o card das Missões da Trilha do mesmo jeito. Como o card é redesenhado toda vez que a aluna volta à Trilha,
ele anima quando a missão ANDOU desde a última vez que o card apareceu (valores guardados na aba, `sessionStorage` `dcs-seen`, com a
data do dia); a 1ª vez na sessão não anima; a tela do fim da lição grava o que mostrou, então o card não repete; recolhido ou com
menos movimento, já no final. Completada agora: borda verde, "✓ Concluída!" no lugar do número e pulinho no ícone; na volta seguinte,
verde com o número. Mesma função `animateDailyChallenges` (agora recebe os seletores), CSS em `shared/movimento.css`. Testes:
`tests/missoes-animadas/` 49/49 (20 novos do card); paridade 2770/2770 (harness neutraliza também o card); amigos 210/210, amigos em
dupla 255/255; atalhos 92/92; animações 40/40; xp 10/10; i18n 2333/2334 (a 1 falha é de outra sessão, igual sem esta mudança).

### Ajustes da revisão diária no #540 (2026-11-28)

1. A foto das Missões tirada ao abrir a lição agora é limpa ao sair da lição (`setLessonFocusMode(false)`,
   `shared/core/exercicios-licao.js`) e guarda a data do dia (`{ date, values }`): lição abandonada ou que passou da meia-noite
   não anima com valores velhos. 2. Leitor de tela: ao completar uma missão, uma região invisível `role="status"`
   `aria-live="polite"` (`.dc-live`, `dcAnnounce`) lê "Missão concluída: <nome>" (`trail.dailyMissions.doneNowAria`, en
   "Mission complete: {label}"); vale na tela do fim da lição e no card da Trilha. Testes: `tests/missoes-animadas/` 57/57 (8 novos);
   paridade 2770/2770; atalhos 92/92; i18n 2333/2334 (a 1 falha é de outra sessão).

## P-021 da revisão diária (consertado em 2026-12-03)
A cópia de desenho de uma janela que fechou (`.mov-fantasma`, 0,17 s) tinha as mesmas classes da janela e contava como "janela aberta"
para quem pergunta pela classe: travava os atalhos do teclado da lição (1 a 4, Enter) e podia atrasar o aviso de idade e a escolha do @.
Agora toda pergunta dessas ignora a cópia (`:not(.mov-fantasma)`: `anyAppModalOpen`, amigos, aviso de idade, escolha do @, recomeçar curso,
menu de notificações; o `deck-browser.js` já fazia desde 27/11). Guardas: `tests/animacoes/test_fantasma_nao_conta.js` (varre o código e
barra pergunta nova que esqueça a cópia) e a checagem no navegador em `tests/animacoes/test_playwright.js` (44/44; sem o conserto, falha).
P-022 (rolagem automática até a unidade recém-liberada): decisão da dona em 2026-12-04, a tela só rola se a unidade nova estiver fora da vista; se já aparece inteira, não se mexe (`marcarUnidadeLiberada`, `shared/core/trilha-licao.js`). Teste no navegador em `tests/animacoes/test_playwright.js` (48/48; sem o conserto, a checagem "já na tela" falha).

## Terceira leva: luz na borda, cascata, giro do Modo aula e números que contam (2026-12-12)

Pedido da autora (2026-12-10): escolher 3 animações do Eye Candy ou do React Bits (ficha "sites de animação" do Jardim) que combinem
com o Design System. O Eye Candy (eyecannndy.com) é uma biblioteca de técnicas de filmagem em GIF, sem código: serve para Reels, não
para o site. O React Bits (reactbits.dev) tem licença "MIT + Commons Clause", que proíbe redistribuir os componentes (o repositório é
público) e é só React. Decisão da autora: **recriar com código nosso** (nada do React Bits entrou no repositório, só a ideia).
Prévia aprovada: https://claude.ai/artifact/TZhAoXcoPkCAoBHGZtwfuR. **Sem janela de novidades** desta vez, por decisão da autora
("é só visual, sem mudar funcionalidade"). Tudo grátis. Vale para fr, zh e pt (tudo em `shared/`).

- **Luz na borda** (ideia: Star Border): uma luz dá uma volta pela borda do botão da faixa "N cartões da sua professora para hoje",
  no Estudo e na Revisão. Uma volta só, **uma vez por dia por aparelho** (chave `mov-luz-professora` no `localStorage`, data local,
  a mesma para as duas faixas), começando quando o botão aparece na tela. `movLuzDoDia` em `shared/movimento.js`, chamada em
  `buildClassReviewBanner` (`shared/core/revisao-decks.js`).
- **Cascata** (ideia: Animated List): na 1ª abertura de Estudo, Revisão, Progresso e dos painéis da Professora e do Aluno na visita,
  os blocos sobem um depois do outro (45 ms entre eles, até 10). Nas trocas seguintes fica o esmaecer curto de 2026-11-25. Painel que
  ainda carrega: anima no instante em que o conteúdo chega (até 1,5 s). Bloco com animação própria fica de fora.
  `movCascataAba`, chamada no fim de `switchTab` (`shared/tabs.js`).
- **Modo aula, giro ao dar a nota** (ideia: Flip Card; a autora corrigiu de "virar ao mostrar a resposta" para "virar ao dar a nota
  apenas"): "Mostrar resposta" só faz a resposta e os botões surgirem; Errei/Difícil/Bom/Fácil (e o motivo do Errei) fazem o cartão
  girar para fora (190 ms, durante a gravação) e o próximo entrar girando do outro lado (260 ms). Pular não gira (não é nota).
  `rbcGiroSai` e `RBC.anim` em `shared/review-bank-class.js`.
- **Números que contam** (ideia: Count Up): números das telas de fim (`.lesson-complete-stats .lc-stat-value`: Revisão, lição,
  Desafios, Conjugação, Ditado) e o placar do Modo aula (`.rb-score`) contam de 0 até o valor em 0,9 s. Só o desenho conta (contador
  de CSS com `@property`); o texto da página já é o valor final, para o leitor de tela e os testes. Milhar e decimal ficam parados.
- Menos movimento no aparelho: nada disso anima (e a luz não gasta o dia).
- **Design System**: seção "Movimento" no `shared/painel/guia-de-estilo.html` (tempos e curvas, e as 4 com "Ver de novo").
- O cartão da Revisão da aluna, que estava pendente, foi decidido e feito na 4ª leva (abaixo).
- **Testes** (2026-12-12): novo `tests/animacoes/test_luz_cascata_numeros.js` 57/57 (fr, zh, pt); `tests/banco-revisao/test_playwright.js`
  984/984 (3 checagens novas do Modo aula: surgir ao mostrar, giro ao dar a nota, próximo entra girando); animações 48/48 e 2/2;
  faixa da professora 121/121; desafios-conclusao 29/29; boas-vindas 190/190; cores-marca 136/136; CSP 12/12; pt-sem-trilha 62/62;
  publicação 39/39; teclado da Revisão 106/106; janelas do topo 311/311; lembrete 26/26; painel-ds 288/288, 194/194 e 4/4;
  menus suspensos 113/113; paridade: quase iguais 2770/2770, atalhos 92/92, voz 34/34, lição 43/43 e 16/16, gramática 46/46 e 54/54,
  CSS 7/7 e 25/25, idioma 10/10, motores 45/45, 49/49 e 41/41. Falhas que já existiam ANTES desta mudança (mesmo número no commit
  `20b1ce0`, sem as animações): Conjugação 12, Desafios 647, Ditados 23, módulos e níveis 5 (comparações "antes x depois" antigas).

## Quarta leva: cartão que vira, troca da pilha e mais lugares (2026-12-12, "Aprovo tudo")

Decisões da autora na prévia (artifact "Prévia das animações novas", seções 4 e 6): **opção 1** no cartão de virar da Revisão da aluna
(o foco passa para a tradução no verso); a troca de cartão depois da nota é uma **mistura da B com a C** ("ela sai da pilha deslizando
para o lado"), igual em todos os tipos de cartão; e tudo da seção 6. Sem janela de novidades (mudança só visual, `.claude/rules/novidades.md`).
Grátis x Premium: tudo grátis (é só o desenho; nada muda no que cada plano tem).

- **Cartão de virar** (`renderNormalCard`, `shared/core/revisao-cartoes.js`): tocar, Espaço ou Enter giram o cartão. O verso entra na
  página **na hora** (teclado, leitor de tela e testes não esperam nada); só o desenho gira: `movVirarGuardar` tira uma cópia da frente
  antes de desenhar o verso e `movVirarChegar` põe a cópia por cima girando para fora (190 ms), enquanto o verso espera de lado e chega
  com a outra meia volta (260 ms). No verso (classe `virado`), a tradução cresce (30 px; 25 px no celular) e o francês/português da
  frente fica com 20 px; o hanzi não muda. (Primeira tentativa: girar e só então desenhar o verso; quebrou 5 testes que esperam o verso
  no mesmo instante do toque, por isso a cópia por cima.)
- **Troca da pilha** (`movPilhaGuardar`/`movPilhaChegar`): a cópia do cartão que acabou desliza para a esquerda girando 6° e some
  (300 ms; fica inteira até 70% para os textos não se misturarem) e o novo cresce no lugar (360 ms). Na Revisão da aluna depois de
  toda nota (`gradeCurrentCard`, `shared/core/revisao-decks.js`: virar, digitar, lacuna e múltipla escolha), nos passos das
  Expressões (`exprRender`, `shared/desafios-telas.js`) e nas frases dos Jogos da Conjugação (`next`/`pilhaChega`, `shared/conj-games.js`;
  a entrada própria do `.cg-stage` é desligada nessa troca). A cópia é `inert`, `aria-hidden`, sem `id`, e fica junto do cartão novo.
  Teste que conta peças logo depois da troca deve excluir `[inert] *` (ajustado em `tests/k2d/test_playwright.js`).
  Ficou de fora a borda de "pilha" desenhada embaixo do cartão (só existia na prévia), para não mudar o visual parado dos 3 sites.
- **Números que contam, mais lugares**: janelas ⭐ XP e 🔥 do topo (`.tpop-num`, `.tpop-line-value`), Visão Geral do Admin
  (`[data-aov="numeros"] .p-indicador-valor`) e os números do Progresso ao abrir a página (`movContarAba`). Número com milhar
  ("1.776") agora conta também: o desenho anda por `requestAnimationFrame` com o mesmo separador (`movContarMilhar`); decimal continua parado.
- **Cascata, mais lugares**: Ranking e Amigos (página inteira), a grade de Conquistas (Progresso) e a tabela de Decks (Revisão), só na 1ª abertura.
- **Luz na borda**: no "Ativar avisos" do convite ao terminar a lição (`shared/push-convite.js`, chave `mov-luz-avisos`). A 2ª candidata
  da prévia ("Sua sequência termina hoje / Continuar") não existe como faixa no site; o lugar mais parecido, "Continue de onde parou",
  divide a tela do Estudo com a faixa da professora, que já tem luz (regra: uma luz por tela). Aguarda a autora.
- **Design System**: seção Movimento com 2 peças novas (cartão que vira, cartão que sai da pilha) e um **GIF animado** de cada
  animação (`shared/painel/movimento-gifs/*.gif`, com o quadro final em `.png` para quem pediu menos movimento), para outros artifacts
  e sites. Gravador: `node scripts/movimento-gifs.js` (quadro a quadro com tempo virtual; precisa do ffmpeg); rodar de novo quando
  uma animação ou demonstração mudar.

Regressão da 4ª leva (2026-12-12, subagente `regressao` + rodada própria): Desafios (13 pastas), Jogos (3), Conjugação 84/84,
push-convite 62/62, janelas-topo 35/35 + 276/276, xp-semana 15/15 + 242/242, central-de-controle (todas verdes), perfil-progresso
88/88, 144/144, 24/24, janelas-revisao 40/40, csp 12/12, publicação 39/39. Paridade: `test_quase_iguais.js` 2770/2770 depois de
ensinar o teste a ignorar as classes `virado`/`mov-vira-chega`/`mov-pilha-chega`/`mov-pilha-palco` e a cópia (fantasma) no harness.
Pré-existentes (iguais no commit b4bc7065): test_conjugacao 12, test_desafios 647, test_ditados 23, test_modulos_niveis 5 e
`tests/desafios-etapa-d` travado (a janela da sequência 🔥 cobre o "Sair"; pendência à parte).

## Quinta leva: Perfil que se monta ao abrir (2026-12-12, "Carimbo nas conquistas novas, sem segunda luz")

Prévia aprovada: artifact "Prévia: animações do Perfil". Tudo grátis. Mudança só visual: sem janela de novidades.

- `movPerfilAbrir(wrap)` (`shared/movimento.js`), chamado no fim de `renderProfileBody` (`shared/profile.js`); CSS no fim de `shared/movimento.css`.
- Na 1ª abertura do Perfil na visita: "Dias seguidos" e "XP acumulado" contam (o número é embrulhado em `.pp-campo-n` e passa por
  `movEmbrulharNumero`), a barra "Rumo ao próximo nível" enche (`mov-encher`), os carimbos dos idiomas caem (`mov-carimbo-cai`, com
  `scale`/`rotate` soltos porque o `.pp-carimbo` já é inclinado por `transform`, e uma onda de tinta) e as conquistas sobem uma depois da
  outra com o anel enchendo (`mov-selo-sobe`, `mov-anel`).
- Conquista nova ou nível novo desde a última vez que o Perfil foi visto neste aparelho: cai como carimbo (`mov-selo-novo`) com a etiqueta
  "Nova!"/"New!" (`profile.badgeNew`, pt-BR e en), a cada abertura. Lista de vistas no `localStorage` (`mov-selos-vistos:<site>:<conta>`,
  nível pelo número do rótulo, então trocar o idioma do site não faz parecer novo). Na 1ª vez de todas no aparelho nada conta como novo.
  Decisão da autora: só o carimbo; a luz na borda das conquistas e a segunda luz ("Sua sequência termina hoje") ficaram de fora.
- O selo que cai começa 1,7x maior: `#profile-content{ overflow-x:clip }` evita rolagem lateral de um instante no celular (achado no teste: 19 a 28 px).
- Guia do Design System: peça "Perfil que se monta ao abrir", com `perfil.gif`/`perfil.png` gravados por `scripts/movimento-gifs.js`.
- Teste novo `tests/animacoes/test_perfil.js` (fr, zh, pt): 44/44. Conferido em fr/zh/pt × claro/escuro × iPhone SE, iPhone 16 Pro Max e computador: sem rolagem lateral e sem erro.
- Regressão da 5ª leva: animacoes (2/2, 60/60, 44/44, 48/48, 39/39), selos 152/152, conquistas 76 + 66, perfil-editar 48/48, perfil-faltando 7,
  perfil-privado 24/24, perfil-progresso 88 + 144 + 24, push-convite 90/90, painel-ds (escopo 9, tokens 88, contraste 131, playwright 194,
  alinhamento 4, painel-ui 288), `test_quase_iguais` 2770/2770. i18n: `test_i18n_unit` 2337/2343 e `test_playwright` 203/209, as mesmas
  falhas da `main` (tags do painel de Revisão, bloco CSS de Amigos, modais em inglês); `profile.badgeNew` entrou na lista de textos novos.

## Sexta leva: três durações com nome (2026-12-15)

Pedido da autora: "Crie no Design System três durações com nome: toque (160 ms), revelar (250 ms para itens pequenos, até 700 ms para
tela cheia) e cena (1,2 s). Depois aplique no app." Respostas dela às dúvidas: janelas e gavetas em 300 ms; "cena" criada sem mexer nas
comemorações aprovadas (luz 1,9 s, encurtada para 1,2 s na sétima leva; contagem 0,9 s, Perfil, janela da sequência); menus (150 x 250 ms) e cartões (aprovados x 250 ms) em
prévia antes de decidir (artifact "Durações com nome: prévias e onde mudou"). Tudo grátis. Mudança só de tempo: sem janela de novidades.

- Tokens em `shared/movimento.css`: `--mov-toque` 160ms (era 120), `--mov-revelar` 250ms, `--mov-revelar-janela` 300ms,
  `--mov-revelar-tela` 700ms (teto; nada usa ainda), `--mov-cena` 1200ms (nada usa ainda). Nomes antigos viram apelidos:
  `--mov-surgir` e `--mov-entrar` = revelar (eram 160 e 200), `--mov-janela` = revelar janela (era 240). `--mov-menu` continua 150 ms.
  Gaveta do celular (`mov-gaveta-in`) passou de 280 para a revelar janela.
- ~85 transições de 120 a 200 ms (cor, fundo, borda, sombra, opacidade, filtro, transform) nos `index.html` de fr e zh (pt regerado) e em
  `shared/*.css` viraram `var(--mov-toque, 160ms)` (a reserva serve para página que não carrega `movimento.css`). O balão das conquistas
  (`.badge-info-popover`) e o cartão ao passar o mouse do Painel (`.p-hover-corpo`) viraram `var(--mov-revelar, 250ms)`.
- Ficaram de propósito: aperto de botão abaixo de 120 ms (base 3D, `.btn` .08s, jogo rápido .1s), janelas fechando (150 a 200 ms),
  barras de progresso (largura), o tremido do erro (.4s), a janelinha de novidades saindo (160 ms, o JS espera esse tempo) e as cenas aprovadas.
- Guia do Design System: peça "Três durações com nome: toque, revelar e cena" com demonstração e `duracoes.gif`/`duracoes.png`; a lista
  "Tempos e curvas" e o checklist de menus foram atualizados. Regra 5 de `.claude/rules/menus-suspensos.md`: janela e gaveta em 300 ms.
- Guarda: `tests/animacoes/test_duracoes.js` (valores dos tokens e nenhuma transição de toque com número solto) 7/7;
  `tests/novidades/test_playwright.js` passou a esperar 0.3s na janela.

Investigação do "Sair" coberto nos Desafios (`tests/desafios-etapa-d`, mesma data): não era o Sair dos Desafios, e sim o Sair da Revisão
no fim do mesmo teste. A janela da sequência abre 500 ms depois do fim da revisão (`maybeShowStreakCelebration`, de propósito); o teste a
escondia aos ~435 ms, ela abria logo depois e, em máquina carregada, cobria o ✕. Reproduzido com um atraso de 80 ms entre esconder e
clicar (mesmo erro "streak-modal-overlay intercepts pointer events"). A aluna não fica presa: a janela tem "Continuar" e fecha com Esc.
Conserto só no teste: espera a janela abrir e fecha pelo botão (pt-BR) ou Esc (en), conferindo que fechou. 612/612 (antes 596).
- Menus (resposta da autora à prévia, 2026-12-15): "Pra mim eles são absolutamente iguais". Ficam em 150 ms (`--mov-menu`), como já estavam.
- Cartões: a 1ª prévia tinha `perspective` no bloco em volta além da `perspective()` da animação (giro em 3D dobrado) e cartão pequeno, e a
  autora achou exagerado. Prévia refeita com as regras e funções copiadas de `shared/movimento.css`/`.js` e o cartão do tamanho da Revisão;
  decisão da autora (2026-12-15): "Menu A, Cartões A", ficam os tempos aprovados (190 + 260 ms e 300 / 360 ms). Lembrete: virar e pilha só chegam ao site quando o PR #680 for mesclado.

## 2026-12-16: Movimento e resposta no Banco de Revisão e na Revisão (pedido da Brune; prévia aprovada)

Prévia: `docs/movimento-banco-revisao-previa.html`. Tudo em `shared/` (vale para fr, zh e pt). Mudança só visual: sem janela de novidades.
- Cartões de listas (tabela de Decks da Revisão e itens do aluno no Banco) entram em cascata, 40 ms entre um e outro, só os 6 primeiros esperam, 240 ms, sobem 8 px, ease-out. Só na 1ª abertura da lista por visita (`movCascataCartoes`, `shared/movimento.js`; classe `.mov-cartao`).
- Botões (`.grade-btn`, `.rb-btn`, `.rb-big`, `.rb-fchip`, `.btn` da Revisão e do Banco): encolhem a 96% em 120 ms e voltam em 150 ms sem mola (propriedade `scale`; sai o `translateY(2px)` do aperto, a base escura de 3px continua).
- Menus e balõezinhos: 95% a 100% em 200 ms (ease-out); fecham em 150 ms (ease-in). Curvas novas: `--mov-ease-out`, `--mov-ease-in`.
- Giro do cartão do Modo aula: a Brune escolheu manter como estava (190 + 260 ms). Reduzir movimento: nada anima.
- Teste: `tests/animacoes/test_movimento_banco_revisao.js` (36/36).

## Décima primeira leva: Mural, Meus cartões, barra da lição e menus de abas (2026-12-24)

Prévias "Mural, Meus cartões, barra da lição e Aulas da professora" e "destaque que desliza nos menus de abas" (artifacts privados).
Decisões da autora: "Aprovo tudo com mural A" (recado novo mostrado de novo para a professora e para a aluna) e, para os menus, "Opção B,
nas seis famílias que você recomendou". Tudo grátis; só visual, sem janela de novidades. Vale para fr, zh e pt.

- **Mural** (`shared/mural.js`, mesma tela para professora e aluna): ao publicar, o recado novo desce no topo (`mov-item-novo`, REVELAR) e os
  que já estavam deslizam para dar lugar (FLIP); a lista antiga fica à vista até a nova chegar (sem o "Carregando" no meio). Abrir não anima.
- **Meus cartões** (`shared/my-flashcards.js`): o cartão criado desce no topo com o fundo tingido da marca que desbota numa CENA
  (`mov-item-novo-luz`), os outros deslizam e o número de "Ativos" pula (`movPularNumero`). As linhas ganharam `data-own-id`.
- **Barra da lição** (só a do topo da lição, `#step-progress-fill`): ao chegar a 100% de menos, depois de encher, brilho e pulinho uma vez
  (`mov-barra-cheia`, CENA); já cheia, não repete. As barras dos Desafios, Ditados e Revisão (`shared/activity-focus.js`) ficaram de fora.
- **Menus de abas** (peça única por delegação em `shared/movimento.js`, nenhum menu chama nada): o destaque (pílula ou sublinhado) desliza
  da aba antiga até a escolhida em `--mov-revelar-janela`; o conteúdo antigo sai para o lado oposto (cópia de desenho, 0,15 s, 24 px) e o novo
  entra do lado da aba (0,3 s, 64 px). Famílias: `.deck-topbar` (Aulas da professora e da aluna, painéis Admin, Professora e Aluno, subabas de
  Cartões), `.leaderboard-tabs` (Perfil, Progresso, Metas, Amigos, Ranking), `.conj-modes`, `.p-abas` (Analytics), `.rb-tabs` (Banco) e
  `.side-ranking-tabs`. Fora: barra de baixo e abas do topo, menu lateral, "Mais", bandeiras e a barra da Revisão (botões de ação).
  A peça acha o menu à vista pela mesma classe e o mesmo `aria-label` (menu redesenhado, que some e volta depois da rede, ou outro na tela
  nova do Perfil); sem a cópia quando o lugar antigo sumiu ou a troca demorou (Perfil, Ranking). As Aulas da aluna deixaram o `movDeslizar`
  próprio da troca Lista | Calendário (o mês e o dia continuam).
- Guia do Design System: quatro peças com demonstração e GIF (`abas`, `mural`, `meus-cartoes`, `barra-licao`) e `aulas.gif` regravado (agora
  com a peça comum). O gravador (`scripts/movimento-gifs.js`) passou a pausar no zero também o que nasce no quadro seguinte ao clique.
- A cópia do conteúdo que sai é só desenho: cada elemento leva o estilo já calculado e perde classe, id, `data-*` e `aria-*` (sem isso, a
  regressão achou dois ⋯ iguais no Banco nos 0,15 s da saída). O que entra de lado fica recortado no próprio quadro do conteúdo
  (`overflow-x: clip`, folga de 8 px), não na página: antes, o painel da professora e o Analytics mediam a página 48 a 56 px mais larga
  que a tela durante a troca.
- Guarda: `tests/animacoes/test_mural_cartoes_abas.js` (novo; Mural da professora e da aluna, Meus cartões, barra, sete casos de menu, nada
  sobra depois da troca, cópia sem classe nem marcação, página sem ficar mais larga durante a troca, "menos movimento", fr, zh e pt em 375,
  430 e 1280 px): 202/202. `tests/animacoes/test_tres_telas.js` atualizado
  (as verificações da troca Lista | Calendário agora conferem a peça comum: destaque, cópia que sai e calendário que entra): 185/185.
- **Publicado pelo PR #747** (2026-12-24): `campos-estado` verde, publicação do GitHub verde e site ao vivo conferido (`shared/movimento.js`
  com `movDestaqueDeslizar`, `movCopiaDesenhada` e `movVigiarBarraDaLicao`; `shared/movimento.css` com `mov-barra-cheia` e `mov-destaque-menu`;
  `mural.js` e `my-flashcards.js` novos; GIFs `abas` e `barra-licao` no ar). Regressão antes de mesclar: painel-professora 943/943,
  analytics 174/174, banco-revisao 1110/1110, os 12 testes de `tests/animacoes/` verdes.

## Décima leva: cadastro, Aulas da aluna e sugestões de amigos (2026-12-19)

Prévia "animação no cadastro, nas Aulas e nas sugestões de amigos" (artifact privado, telas de verdade capturadas). Decisão da autora:
"Aprovo a prévia toda, menos a troca de submenu (Lista para Calendário) que deveria ser um deslize"; a prévia foi corrigida (B2 virou
deslize lateral de 64 px) e, na C2, o aviso de cima "Pedido enviado!" continua junto com o botão verde ("mantém"). Tudo grátis; só visual,
sem janela de novidades. Vale para fr, zh e pt (o cadastro fica na página de entrada, comum a todos).

- **Cadastro** (`index.html` da raiz, que passou a carregar `shared/movimento.css` e `shared/movimento.js`):
  troca de passo do cadastro e do "Seu plano" (`gateAnimaPasso`, chamada por `showOnly`): a barra anda do passo de antes até o novo e o
  conteúdo entra pela direita (seguir) ou pela esquerda (Voltar); o topo fica parado. O @ conferido: quando o resultado MUDA, o ✅/❌ carimba,
  a frase desce, as sugestões sobem em fila e o livre ganha uma luz verde curta (nunca a cada letra). Caixinha da idade sem marcar: luz
  vermelha curta e o aviso desce. Sem tremidinha em nenhum.
- **Aulas da aluna** (`shared/teacher-panel.js`): cascata na chegada (1ª vez da visita); Lista | Calendário desliza na ordem das abas
  (`--mov-deslize-aba`, 64 px, em `--mov-revelar-janela`); mês na direção da seta (28 px); dia tocado pula e as aulas dele descem.
- **Sugestões de amigos** (`shared/friends.js`): cascata na chegada; "Adicionar" vira "✓ Pedido enviado!" verde, fica `--mov-mostrar-enviado`
  (0,8 s) e o cartão sai da fileira (`movSairDaFila`: some em 0,15 s e o vão fecha em 0,3 s); o ✕ faz o mesmo. Só então a tela é redesenhada.
- Peças novas em `shared/movimento.js`: `movClasseUmaVez`, `movClassePorUmTempo`, `movDeslizar`, `movSairDaFila`; CSS na seção
  "Cadastro, Aulas da aluna e sugestões de amigos" de `shared/movimento.css` (tokens `--mov-deslize-aba`, `--mov-deslize-curto`,
  `--mov-mostrar-enviado`). Quem pediu menos movimento não vê nenhuma.
- Guia do Design System: cinco peças com demonstração e GIF (`cadastro-passo`, `cadastro-arroba`, `cadastro-idade`, `aulas`,
  `sugestoes-amigos` em `shared/painel/movimento-gifs/`).
- Guarda: `tests/animacoes/test_tres_telas.js` (cadastro em 375, 430 e 1280 px; Aulas e sugestões em fr, zh e pt; "menos movimento";
  sem rolagem de lado): 180/180.
- **Publicado pelo PR #726** (2026-12-21): a publicação terminou verde e o site ao vivo foi conferido (cadastro no tamanho de celular: a barra
  anda e o passo 2 entra pela direita, sem erro; `movimento.js` publicado com as peças novas; GIFs no ar).
- **P-188** (revisão diária, 2026-12-21): tocar numa opção já desativada (questão reaberta) acendia de novo a luz do acerto. O vigia de cliques
  de `shared/movimento.js` agora ignora opção com `.disabled`, `disabled` ou `aria-disabled="true"`; o acerto normal continua animando (a lição
  só desativa as opções depois do clique). Guarda: 2 verificações novas em `tests/animacoes/test_sete_lugares.js` (151/151).
- Gaveta de compartilhar (`shared/compartilhar.css`, de outra conversa): o fechamento usava `150ms` solto e deixava `tests/animacoes/test_duracoes.js`
  vermelho na `main`; passou a `var(--mov-menu-fecha, 150ms)` (mesmo tempo). 9/9; `tests/compartilhar/` 104/104.

## Nona leva: mais sete lugares (2026-12-17)

Prévia "Prévia: mais 7 lugares para animação" (artifact privado, telas de verdade do site com dados inventados, Hoje x Proposta, câmera lenta,
claro/escuro). Decisão da autora: "Implemente as 7 e grave os GIFs no Design System." Tudo grátis; só visual, sem janela de novidades.
Tudo em `shared/` (fr, zh e pt; Ditado e Expressões existem só no fr). Desenho em `shared/movimento.css`, quando tocar em `shared/movimento.js`.

1. **Meta do dia batida** (`movMetaDoDia`, chamada por `renderDailyGoalChip` em `shared/wizard.js`): a barra de lições enche de onde estava
   (`--mov-de`, guardado no próprio quadro a cada desenho antes de a meta fechar), o 🎯 e o "2/2" pulam, o ✓ carimba e uma luz verde passa
   pela borda (CENA). Uma vez por dia neste aparelho (chave `mov-meta-batida` no localStorage) e só quando o quadro aparece na tela (a meta
   costuma fechar dentro da lição, com o quadro escondido).
2. **Missão em dupla cumprida** (`movDuplaCumprida`, chamada por `friendsRefreshDuoMissionCard` em `shared/friends.js`): a bolinha de hoje
   acende com um estalo, o "4/4" pula, luz dourada no cartão e "Missão cumprida!" sobe. Uma vez por missão (chave `mov-dupla-cumprida`
   guarda o id da missão). Vale também para a missão de XP (luz e "Missão cumprida!").
3. **Figurinha nova no álbum de Expressões** (`movFigurinhaNova`, chamada pelo "Concluir" de `wireChallengeCompleteButton` em
   `shared/desafios-telas.js`, só na 1ª conclusão de uma Expressão): só a figurinha que acabou de ser colada pula, o selo carimba, o sentido
   aparece e uma luz dourada passa em volta.
4. **Resultado do Ditado**: as palavras aparecem uma depois da outra (`--mov-palavra-passo` 18 ms, só as 30 primeiras esperam) e a nota
   carimba depois de uma CENA. A ordem (`--mov-i`) é posta pelo vigia de `movimento.js` (`movPalavrasEm`) em todo `.dictation-result-text`
   que entra na página; `shared/ditados.js` não mudou.
5. **Lição, acertou a alternativa** (desde o P-182, só na hora do clique; ver abaixo): a certa pula (1,04x) e solta luz verde em `.exercise-option`, `.tf-option` e
   `.cloze-option`, só quando a aluna ACERTOU (sem opção `.incorrect` e sem a dica do "Não sei" na mesma questão). Errou ou pediu a resposta:
   a certa só fica verde, como antes.
6. **Revisão rápida** (`movPlacarRapido`, chamada por `renderSpeedReview` em `shared/core/licao-base.js`): na questão seguinte, o placar pula
   quando somou e o coração que acabou de se perder incha e apaga. Compara com a questão anterior da mesma sessão; a 1ª fica parada.
7. **"Quase lá!" do Ponto de verificação** (`renderModuleCompleteScreen`, `shared/core/modulos-niveis.js`): ganhou `tier-bounce` e `tier-pop`,
   o mesmo quique das outras telas de fim (`shared/comemoracoes.css`). Sem confete. A comparação "antes x depois" de
   `tests/paridade-sites/test_modulos_niveis.js` neutraliza essas duas classes (com data e motivo).

Peça comum nova: `movQuandoAparecer(el, classe, ms, chave, valor)` toca uma marca uma vez, só quando o elemento aparece na tela. Token novo:
`--mov-palavra-passo`. Guia do Design System: uma peça para cada lugar, com demonstração ao vivo e GIF (`shared/painel/movimento-gifs/`
`meta-do-dia`, `dupla`, `figurinha`, `ditado`, `acertou`, `revisao-rapida`, `quase-la`); o guia passou a carregar `shared/comemoracoes.css`
(quique e estouro do "Quase lá!"). Ficaram de fora (prévia): troca de passo no cadastro, cartão novo em "Meus cartões", recado no Mural,
foguinho dos amigos e a barra da lição ao chegar a 100%. Guarda: `tests/animacoes/test_sete_lugares.js` (fr, zh e pt, iPhone SE, com
"menos movimento").

**Publicada** pelo PR #711 (2026-12-17; merge `7215f3f7`), junto com o conserto de dois testes que já falhavam na `main`
(`tests/paridade-sites/test_desafios_css.js` sem `garantirPainel`; `tests/amigos-dupla/test_playwright.js` medindo 44 px com
`getBoundingClientRect`). Publicação do site verde e conferida no ar (código novo e os 7 GIFs em app.profbrune.com.br).

### Revisão diária de 2026-12-17 (P-164, P-165, P-178, P-179, P-182)

- **P-182** (acerto tocava de novo): a luz da alternativa certa vinha só do CSS (`.correct` sem `.incorrect`) e tocava outra vez quando uma
  tela já respondida voltava a aparecer. Agora a classe `.mov-acertou` é posta por `movAcertouAgora` (`shared/movimento.js`, um vigia de
  cliques na fase de captura, vale também para as teclas 1 a 4) logo depois do clique que acertou e sai no fim da cena; uma vez por opção.
- **P-164** (privacidade): a marca das conquistas vistas (`mov-selos-vistos:<site>:<conta>`) leva só o número da conta, nunca o e-mail; as
  marcas antigas com e-mail são apagadas ao abrir o site (`movSelosLimparEmail`). Textos de privacidade (decisão da autora, 2026-12-19:
  animação não é funcionalidade e não se explica na Ajuda): só a página de cookies cita, numa linha genérica, "Lembretes do que você já
  viu (avisos, novidades e conquistas)" (pt-BR e en, 19/12/2026); a Política e o rascunho do Painel não falam disso e nada vai ao advogado.
- **P-165**: `movSelosNovos` não grava a lista vazia (Perfil aberto antes de o progresso chegar fazia todas as conquistas parecerem novas).
- **P-178**: sem conta, o sino zera e esquece o último número mostrado; a 1ª contagem depois do login não balança o sino.
- **P-179**: "Marcar todos como lidos" redesenha a lista sem a cascata (`renderNotificationDropdown({ semCascata: true })`).

Guardas: `tests/animacoes/test_sete_lugares.js` (acerto só no clique, tela que some e volta, questão reaberta), `test_perfil.js` (chave sem
e-mail, lista vazia, limpeza das marcas antigas) e `test_cinco_lugares.js` (Marcar todos, 1ª contagem depois do login). GIF `acertou`
regravado (a demonstração do guia agora responde ao clique, como a lição).

## Oitava leva: cinco lugares novos (2026-12-16)

Prévia "6 lugares novos para animação" (artifact privado, telas copiadas do site com nomes inventados, Hoje x Proposta). Decisão da autora:
"Implemente todos menos o Painel e numero 2 sem tremidinha". Tudo grátis; só visual, sem janela de novidades. Tudo em `shared/` (fr, zh e pt).

1. **Ranking, você subiu** (`movRankingSubiu`, chamada por `animateOwnRowRankChange` em `shared/leaderboard.js`): a sua linha começa no lugar
   antigo e desliza até o novo, quem foi passado desce um degrau e o número da posição muda a cada pessoa passada (medalha no pódio). Uma
   CENA (300 ms de espera + 900 ms). No máximo 4 degraus de deslize (subida maior que 4 posições: o número sai da posição antiga, pula para 4 acima da nova e conta o resto). Desceu: o deslize simples
   que já existia. Correção da prévia: a coluna "Hoje" mostrava a linha parada, mas o site já tinha esse deslize simples só da sua linha, no ranking Geral.
2. **"Você escreveu"** (`.painel-resposta .pr-sua .typed-attempt` e o erro da lição `.wrong-feedback .typed-attempt`): varrido da esquerda para
   a direita (máscara, REVELAR 250 ms depois de 160 ms). Sem tremer (decisão da autora). A lista "O que foi digitado ao errar" do Banco fica parada.
   Na prévia era letra a letra; no site virou um varrido com a mesma duração, que dá o mesmo efeito sem reescrever o texto em pedaços.
3. **Ponto de verificação / Teste de Nível aprovado** (`renderModuleCompleteScreen`, `shared/core/modulos-niveis.js` numera as linhas com `--mov-i`):
   as linhas de "Agora você já sabe" sobem e cada ✓ carimba (300 ms), 80 ms depois do anterior, a partir de 450 ms. A nota já contava e o
   troféu já carimbava antes.
4. **Cutucar** (`friendsNudge`, `shared/friends.js`): o botão afunda no toque (`movAperto`, TOQUE); "Cutucado" entra com um pulinho e a
   mãozinha (`.friend-nudged-mao`) acena por 0,5 s (`--mov-aceno`).
5. **Sino** (`renderNotificationBellBadge` e `renderNotificationDropdown`, `shared/notifications.js`): quando o número SOBE com o site aberto, ele
   pula e o sino balança (0,6 s, `--mov-balanco`); a primeira contagem ao entrar não anima. Ao abrir, o grupo e os avisos entram como os cartões
   de uma lista (`movCascataItens`, a mesma peça `.mov-cartao` da leva "Movimento e resposta").

Tokens novos no `:root` de `shared/movimento.css`: `--mov-check-inicio`, `--mov-check-passo`, `--mov-aceno`, `--mov-balanco`. Guia do Design System:
uma peça para cada lugar, com demonstração ao vivo ("Ver de novo") e GIF gravado (`shared/painel/movimento-gifs/ranking`, `voce-escreveu`,
`ponto-verificacao`, `cutucar` e `sino`, pedido da autora: "grave gifs"). O sino do site passou a ser achado pela classe `.notifications-pill`
(a mesma nos 3 sites), para a demonstração do guia usar a mesma regra. O gravador (`scripts/movimento-gifs.js`) ganhou `SO=nome,nome` (grava
só alguns), começa do zero cada animação que nasce no meio da gravação e espera todos os GIFs da página carregarem antes de medir (sem isso o
quadro saía deslocado). Guarda: `tests/animacoes/test_cinco_lugares.js` (fr, zh e pt, com "menos movimento").

**Troféu sem rolagem de lado** (mesmo dia, prévia "Troféu do Ponto de verificação: hoje x consertado", artifact privado; aprovada pela autora):
o carimbo do 🏆 da tela de aprovado (`iconStampIn`, começa em 2,4x) aumentava uma faixa da largura da tela inteira, e no computador a página ficava
256 px mais larga que a janela por um instante (no Windows, barra de rolagem de lado piscando; no celular, 0 px). Conserto: `.module-complete-icon`
só da largura do troféu (`width: fit-content`, centralizada) em `shared/modulos-niveis.css`; a tela final ficou igual pixel por pixel. O ✅ do fim de
lição (`iconPopIn`, 1,25x) não passa da borda e ficou como estava. Guarda: `tests/animacoes/test_trofeu_sem_rolagem.js` (fr, zh e pt, computador e
iPhone SE; 30/30, e 21/30 com o CSS antigo).

## Sétima leva: luz na borda em 1,2 s (2026-12-15)

Prévia lado a lado "luz e Perfil, hoje x 1,2 s" (artifact privado, código de verdade do site, medido na página: luz 1,85 s x 1,20 s;
Perfil 2,10 s x 1,15 s). Decisão da autora: "Encurte a luz para 1,2 s e mantenha o Perfil como está." Tudo grátis; só visual, sem janela.

- `.btn.mov-luz::after` (`shared/movimento.css`): 150 ms de espera + `calc(var(--mov-cena) - 150ms)` de volta (antes 350 ms + 1,5 s).
  `MOV_LUZ_MS` (`shared/movimento.js`, quando a marca sai) de 1900 para 1300. Vale para a faixa da professora e o "Ativar avisos".
- Perfil, números que contam e janela da sequência continuam como estavam (cenas aprovadas).
- Guia do Design System: a luz saiu da lista de exceções e a peça "Luz na borda" diz que dura uma cena; `luz.gif` regravado (1,25 s).
- Guarda: `tests/animacoes/test_duracoes.js` confere que a luz termina junto com `--mov-cena` e que `MOV_LUZ_MS` fica entre 1200 e 1500
  (9/9); `tests/animacoes/test_luz_cascata_numeros.js` confere no navegador 0,15 s + 1,05 s em fr, zh e pt (63/63).

## 2026-12-17: o ⋯ fecha animado (150 ms, voltando ao botão)

Conferido no Design System ("Movimento e resposta", regra 8 e tabela): menu e balãozinho nascem do botão a 95%, entram em ease-out (`--motion-duration-md`, 200 ms), saem em ease-in em `--motion-duration-md-out` (150 ms) e "ao fechar, voltam para ele".
O ⋯ (`details`) fechava na hora porque o navegador esconde o conteúdo no mesmo instante. Agora `MenusSuspensos.fechar` (`shared/menus.js`) põe `.mov-fechando` (animação `mov-menu-out`, `shared/movimento.css`) e só tira o `open` depois de `--mov-menu-fecha`; vale para toque no botão, fora, Esc e item escolhido (`shared/deck-browser.js`). Testes: `tests/animacoes/test_movimento_banco_revisao.js` (40/40); `tests/deck-browser` (esperam o fim da saída) e `tests/menus-suspensos` (o "Mais" lateral abre em 200 ms desde o PR 704; o teste ainda esperava 150) atualizados.

## 2026-12-28: balão com mola nos painéis ("Vincular aluno")

A autora aprovou a prévia (`docs/alunos-cadastro/previa-vincular-popover.html`): "Vincular aluno" deixa de ser janela no meio da tela e abre num balão preso ao botão,
com o movimento do Popover da animate-ui (mola de rigidez 400 e amortecimento 29, 80% a 100%, 440 ms; código nosso, em CSS `linear()`). Só a admin vê esse botão; sem
janela de novidades, a pedido dela. Contraria a regra "sem mola em menu" de 2026-12-16: vale só para os painéis da Professora e do Admin.
Peça `.p-balao-form` (`p-balao` já era a bolha de conversa), `PainelUI.fecharBalao()`; respeita as barras fixas, vira para cima quando falta espaço e a lista de contas
nunca fica atrás da barra de baixo. O bloco em volta vira a referência de posição (`position:relative`), porque a animação de entrada da tela mudava a referência no meio.
Testes: `tests/painel-ds/test_balao.js` (Chromium e WebKit) e `tests/painel-alunos/test_playwright.js`. Do Design System da autora entram direto só movimento e balão;
aparência (vidro, pontinha, folha no celular, cores) é opção: mostrar ao lado de outras duas antes de aplicar.

## 2026-12-28: grupo A dos balões (menus de ações e de escolher pessoas dos painéis)

Escolhas da autora: aparência 2 (fundo cheio com pontinha), celular 2 (folha que sobe de baixo), "+ Novo aluno" 1 (balão, na próxima leva). Sem janela de novidades.
A peça é uma só (`shared/painel/painel-ui.js`, `details.p-menu` e `details.p-popover`, menos o calendário): ao abrir, a lista vai para a camada de cima do navegador
(Popover API), então a tabela de Cartões não a corta e a folha passa por cima da barra de baixo. No computador, mola de 80% a 100% e pontinha no meio do botão; até 600 px,
folha em 300 ms, com puxador (arrastar, tocar fora ou "Fechar"). Se a altura não basta, encolhe só a lista de nomes. "Vincular aluno" ganhou a pontinha e a folha.
Navegador sem Popover API abre como antes. Testes: `tests/painel-ds/test_balao.js` (Chromium; WebKit com `PLAYWRIGHT_BROWSERS_PATH`) e as suítes de cada painel.

## 2026-12-28: grupo B, 1ª leva ("+ Novo aluno", "Editar", "Editar ficha" e "Convidar")

Prévia aprovada pela autora, com "Cancelar limpa". Código real visto e aprovado por ela em 2026-12-28. As quatro janelas viraram balão preso ao botão (folha no celular); "Salvar e convidar" troca o conteúdo do mesmo
balão pelo link. Tocar fora, Esc ou puxar a folha guarda um rascunho por ficha, só do que mudou, até recarregar a página; Cancelar e Salvar apagam. O Cancelar do
"Vincular aluno" passou a limpar também. Continua janela só a ficha aberta pelo atalho do Banco sem botão na tela (turma). Gravações no banco iguais.
Peça comum: `PainelUI.abrirBalao/balaoAberto/acertarBalao`, `p-balao-form--largo` + `p-balao-corpo` (só o miolo rola, com esmaecido e linha quando há mais), janela por cima não fecha o balão,
balão segue o botão quando a lista é redesenhada. A marca @prof.brune do canto some enquanto um balão está aberto (passava por cima do botão de salvar).
Testes: `tests/painel-alunos/test_ficha_em_balao.js` (`MOTOR=webkit` para o motor do Safari) e `test_roster_playwright.js`.

## 2026-12-28: Decks, Conjugação e Ditados (as 9 da prévia aprovadas)

Prévia "animação em Decks, Conjugação e Ditados" (artifact privado, código de verdade do site, com GIFs). Decisão da autora: "Aprovo todas as 9",
inclusive a exceção do + / − dos Decks à regra "acordeões sem animação". Tudo grátis; só visual, sem janela de novidades nem artigo.

- **D1, abrir um Deck e voltar**: o Deck entra da direita e a tabela volta pela esquerda (64 px, 0,3 s, como Lista | Calendário); o título e a barra
  de cima ficam parados. Recortado no próprio quadro (`movDeslizarNoQuadro`), para a página nunca ficar mais larga que a tela.
- **D2, + / − de um grupo**: o sinal gira (`mov-gira-abre`/`mov-gira-fecha`), os subdecks descem em cascata (`.mov-cartao`) e as linhas que já estavam
  deslizam até o lugar novo; ao fechar, as linhas de baixo sobem deslizando. Diferença da prévia: as linhas que somem não esmaecem, porque a tabela
  é desenhada de novo na hora (o estado muda no mesmo instante, para teclado e leitor de tela) e esconder com atraso deixaria linhas "fantasmas".
  `movDecksGrupo` em `shared/movimento.js`.
- **D3, Deck novo**: a linha dele desce no lugar com a luz da marca (`mov-item-novo-luz`, a mesma de "Meus cartões") e as outras deslizam.
- **C1, verbo escolhido**: o chip cai com um carimbo (`mov-chip-novo`, o mesmo `mov-check-carimbo` do ✓).
- **C2, Verificar**: cada campo corrigido aparece um depois do outro (`--mov-correcao-passo`, 70 ms), o ✓/✕ carimba e a forma certa desce. Sem tremidinha.
  `movConjCorrigiu`.
- **C3, verbo seguinte/anterior**: o verbo e a grade entram do lado para onde a pessoa foi; no último verbo, o resultado abre normal.
- **T1, lista de ditados**: cartões em cascata na 1ª visita (`movCascataPrimeiraVez('ditados', ...)`).
- **T2, tocando**: três barrinhas no botão Pausar (`movEqualizador`, escondidas do leitor de tela, `--mov-eq` 0,9 s) e a barra de progresso anda lisa
  (`.mov-tocando` no player). Pausar e terminar tiram as duas.
- **T3, velocidade**: só o destaque desliza, pela peça dos menus de abas, numa família nova `MOV_DESTAQUE_SO` (`.dictation-speed-controls`): botões
  de escolha que não trocam conteúdo.
- `movListaAntes`/`movListaDepois` aceitam uma função como chave (as linhas de Decks usam `data-deck-row`, e a linha "+ Criar Deck" vira `criar`).
- "Menos movimento" desliga tudo. Tokens novos no `:root` de `shared/movimento.css`: `--mov-correcao-passo`, `--mov-eq`.
- Testes: `tests/animacoes/test_decks_conj_ditados.js` (novo, 205/205 no Chromium e no WebKit; iPhone SE, 16 Pro Max e computador, Decks no fr e no zh,
  "menos movimento", sem rolagem de lado). `tests/paridade-sites/test_ditados.js` passou a tirar as barrinhas do botão nos dois lados (807/807).
- Guia do Design System (Movimento): três peças novas com demonstração ao vivo e GIF (`shared/painel/movimento-gifs/decks`, `conjugacao` e
  `ditados-player`, gravados por `scripts/movimento-gifs.js`); a peça "Menus de abas" cita `MOV_DESTAQUE_SO`. Design System da marca (artifact,
  `project/movimento-e-resposta.md`): linha nova na tabela "Durações e curvas" para botões de escolha que não trocam conteúdo.
- `tests/paridade-sites/test_ditados_motor.js` travava 30 s no ✕ do player (a janela do 🔥 abria por cima desde 2026-12-26): começa com o dia já contado,
  como `test_conjugacao_motor.js` (41/41).


## 2026-12-29: Lição, Desafios, Conjugação e Metas (1B, 1D, 2A, 2B, 3A, 3C, 4A, 4B e 4C)

Prévia "animação na Lição, Desafios, Conjugação e Metas" (artifact privado, código de verdade do site, várias opções por tela, com GIFs).
Decisão da autora: "1B, 1D, 2A, 2B, 3A, 3C, 4A, B e C". Tudo grátis; só visual, sem janela de novidades nem artigo.

- **1B, próxima palavra da lição**: o cartão sai como a pilha da Revisão (`movPilhaGuardar`/`movPilhaChegar`) e o novo cresce no lugar; a frase de exemplo
  sobe logo depois (`--mov-frase-espera`, 0,12 s) e a bolinha da palavra nova carimba. A 1ª palavra chega parada. `movLicaoPalavraSai` (em `app-comum.js`,
  antes do `renderStep()`) e `movLicaoPalavraChega` (em `renderBlockIntroCard`, `trilha-licao.js`). Vale no fr, zh e pt.
- **1D, "Já sei?"**: só o botão carimba ao virar "✓ Já sei" (`mov-ja-sei`, `--mov-carimbo` 0,36 s); desmarcar não anima. `wireKnowButtons`.
- **2A e 2B, Desafios**: categorias em cascata na 1ª vez da visita (`movDesafiosCategorias`, chave `desafios:categorias`); abrir uma categoria entra pela
  direita e "Voltar às categorias" pela esquerda, recortado no quadro (`movDesafiosDeslizar`).
- **3A, busca de verbos**: a lista nasce do campo, 95% a 100% em 0,2 s (regra dos menus suspensos), só quando estava fechada. Fechar continua na hora
  (é uma lista de sugestões que some ao escolher ou sair do campo). Classe genérica `.mov-lista-abre`.
- **3C, marcar um tempo**: a caixinha carimba (`input.mov-caixa-marca`) e o "≈ N formas para preencher" conta do número anterior até o novo
  (`movContarDeAte`, `--mov-conta-total` 0,6 s) e fica na cor da marca por um instante (`.mov-numero-acende`, `--mov-total-acende` 0,9 s). O texto já é o
  valor final (leitor de tela e testes). Desmarcar conta para baixo, sem carimbo.
- **4A, 4B e 4C, Metas**: ao abrir a aba, o anel enche e o número conta (`@property --pct`, `--mov-metas-enche` 0,9 s), os dias estudados carimbam um de cada
  vez (`--mov-metas-passo` 0,11 s) e a barra de "Meta de hoje" enche (`--mov-metas-barra` 0,7 s) com o ícone de cada etapa feita carimbando; tudo começa
  0,15 s depois (`--mov-metas-espera`). `movMetasPedir()` em `renderGoalsView` e `movMetasDesenhou(corpo)` no fim de `renderStudyPlanCard` (`shared/wizard.js`):
  redesenhar sem pedido (tocar num dia) fica parado.
- "Menos movimento" desliga tudo. Tokens novos no `:root` de `shared/movimento.css`: `--mov-carimbo`, `--mov-frase-espera`, `--mov-conta-total`,
  `--mov-total-acende`, `--mov-metas-enche`, `--mov-metas-barra`, `--mov-metas-passo`, `--mov-metas-espera`.
- Testes: `tests/animacoes/test_licao_desafios_conj_metas.js` (novo, 199/199 no Chromium e no WebKit; iPhone SE, 16 Pro Max e computador; lição no fr e no zh,
  Metas no fr e no zh, "menos movimento", sem rolagem de lado, redesenho parado).
- Guia do Design System (Movimento): quatro peças novas com demonstração ao vivo e GIF (`shared/painel/movimento-gifs/licao-palavra`, `desafios`,
  `conjugacao-busca` e `metas`, gravados por `scripts/movimento-gifs.js`). Design System da marca (artifact, `project/movimento-e-resposta.md`): seção nova
  "Exemplos no site (GIFs)" com os quatro GIFs (grupo de imagens `movimento-site`) e três linhas na tabela "Durações e curvas".

## 2026-12-29: "Some e sobe", barra de baixo, todos os menus de abas, troca de curso, perfil da colega e recado

Prévia 2 "animações com o fluxo de verdade" (artifact privado: lição com acerto, erro e Continuar; Ponto de verificação; Hanzi; Revisão rápida; barra
de baixo; bandeiras). Decisões da autora: "some e sobe" na lição, Ponto de verificação e Hanzi; "aceito" na Revisão rápida (1,2 s no erro); barra de baixo
"opção B, destaque e tela deslizam, como deve ser nos demais menus que deslizam"; troca de curso com a "tela na cor do curso" e "as frases curtas: Indo para
o chinês… / Switching to Chinese…"; perfil da colega 2A; Configurações 3A; recado 4A; "Inclua todos os menus da lista: os que trocam conteúdo no padrão
completo, os filtros só com o destaque. Abas do topo seguem a barra. Corrija os dois Design Systems." Menu lateral fica de fora (outra conversa decide).
Tudo grátis; só visual, sem janela de novidades nem artigo. O conserto da tela de abertura vai num PR separado.

- **"Some e sobe"** (lição `renderExerciseStep`, Ponto de verificação `renderCheckpointQuizStep`, Hanzi `renderHanziStudyStep` no zh, Revisão rápida
  `renderSpeedReview`): `movSomeGuardar`/`movSomeChegar` (`shared/movimento.js`, seção 4b). A pergunta respondida esmaece no lugar e o painel desce
  36 px; as partes da nova sobem uma depois da outra. Achado ao testar: quem chama já avançou a fila quando desenha, então a chave de antes passou a ficar
  no próprio elemento (`data-mov-some`). Cópia sem `id` nem `name` (`movCopiaSemNome`: uma opção marcada copiada desmarcava a de verdade).
- **Revisão rápida**: pergunta seguinte 0,7 s depois do acerto e 1,2 s depois do erro (`SPEED_PAUSA.acerto`, `SPEED_PAUSA.erro`).
- **Barra de baixo e abas do topo** (`MOV_TELA_MENUS`): o destaque desliza (`MOV_DESTAQUE_SO`) e a tela inteira desliza (sai 0,2 s, entra 0,3 s, 64 px).
  Achado: recortar no `<html>` ainda deixava 48 px de rolagem de lado no celular; o recorte passou para o quadro das telas.
- **Menus de abas, padrão de todos**: famílias novas em `MOV_ABAS_MENUS` (`.cfg-abas`, `.trail-view-toggle`, `.gcal-tabs`, `.aov-janela`, `.rb-modes`,
  `[data-abas]`, posto em Alunos, Notion e no `.p-seg` que troca a vista); filtros só com o destaque em `MOV_DESTAQUE_SO` (`.p-seg`,
  `.challenges-filter-chips`, `.rb-toolbar`, `.rb-seg`, `.gate-speak`). `MOV_ABAS_MENUS` vale primeiro.
- **Troca de curso** (`shared/troca-curso.js` + `.css`, ligados logo depois do `anti-moldura.js`; chamado em `switchCourse`, `shared/my-courses.js`):
  tela na cor do curso de destino, bandeira, frase `courses.switching` no idioma do site de destino e barrinha; passa de uma página para a outra pelo
  `sessionStorage` e aparece na página nova antes do 1º desenho (~145 ms, sem piscar). Frase numa linha e lugar da barra reservado: nada pula.
- **Perfil da colega** (`movPerfilColegaAbrir`, no fim de `renderPublicProfileInto`) e **recado da Prof. Brune** (`movRecado`, cartão A e bloco B).
- **Conserto achado no WebKit (já estava na `main` desde 2026-12-17)**: o coração perdido da Revisão rápida animava `filter: none -> grayscale(1)` e isso
  derrubava a página inteira no WebKit (motor do Safari) logo depois de uma resposta errada. Agora anima de `grayscale(0)`; a bolinha dos dias de Metas
  passou de `none` para `saturate(1)` pela mesma regra (lá não caía). Mesma aparência. Regra em `.claude/rules/frontend-fr-zh.md`; guarda
  `tests/animacoes/test_filtro_webkit.js` (16/16 com WebKit; na `main` dá 8 falhas).
- Tokens novos no `:root` de `shared/movimento.css`: `--mov-some-sai`, `--mov-some-desce`, `--mov-sobe`, `--mov-sobe-de`, `--mov-sobe-espera`, `--mov-sobe-passo`,
  `--mov-some-curva`, `--mov-tela-sai`, `--mov-tela-passo`, `--mov-tela-espera`, `--mov-recado-foto`, `--mov-recado-espera`, `--mov-recado-passo`.
- Testes: `tests/animacoes/test_some_sobe_tela_troca.js` (novo, 138/138 no Chromium e no WebKit; iPhone SE, 16 Pro Max e computador; fr, zh e pt;
  "menos movimento"; sem rolagem de lado).
- Guia do Design System (Movimento): quatro peças novas com demonstração e GIF (`some-e-sobe`, `barra-de-baixo`, `troca-de-curso`, `recado`); "Abas",
  "Seletor em pílulas", "Menus de abas" e "Perfil" dizem o padrão novo. Design System da marca: regra 30 corrigida (o conteúdo da aba também desliza),
  5 linhas na tabela "Durações e curvas", "Ao trocar" das Abas em "Peças das telas" e os GIFs.
