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
- De propósito sem animação: sidebar, pulso no nó atual do mapa, acordeões, troca de tema.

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
- **Pendente**: o cartão da Revisão da aluna (opções 1 "vira ao mostrar", 2 "gira ao dar a nota" e 3 "as duas", na seção 4 da
  prévia) espera a escolha da autora.
- **Testes** (2026-12-12): novo `tests/animacoes/test_luz_cascata_numeros.js` 57/57 (fr, zh, pt); `tests/banco-revisao/test_playwright.js`
  984/984 (3 checagens novas do Modo aula: surgir ao mostrar, giro ao dar a nota, próximo entra girando); animações 48/48 e 2/2;
  faixa da professora 121/121; desafios-conclusao 29/29; boas-vindas 190/190; cores-marca 136/136; CSP 12/12; pt-sem-trilha 62/62;
  publicação 39/39; teclado da Revisão 106/106; janelas do topo 311/311; lembrete 26/26; painel-ds 288/288, 194/194 e 4/4;
  menus suspensos 113/113; paridade: quase iguais 2770/2770, atalhos 92/92, voz 34/34, lição 43/43 e 16/16, gramática 46/46 e 54/54,
  CSS 7/7 e 25/25, idioma 10/10, motores 45/45, 49/49 e 41/41. Falhas que já existiam ANTES desta mudança (mesmo número no commit
  `20b1ce0`, sem as animações): Conjugação 12, Desafios 647, Ditados 23, módulos e níveis 5 (comparações "antes x depois" antigas).
