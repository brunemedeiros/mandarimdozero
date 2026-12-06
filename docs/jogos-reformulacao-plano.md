# Reformulação da lista dos Jogos da Conjugação (plano, 2026-11-06)

Pedido da autora: lista dos Jogos no padrão visual da lista de Expressões (Desafios), com ideias de organização da
lingua.com (painel de progresso, cartões com status, Premium no fim de cada grupo). Nada implementado ainda.

## Diagnóstico (resumo)

- Jogos: aba Conjugação > Jogos. Motor `shared/conj-games.js`, abas e trava em `shared/conjugacao.js:525-562`, dados em
  `fr/conj-games.js` (4 jogos: `etre-avoir`, `pc-auxiliaire`, `tu-vous` A1; `pc-imparfait` A2; 82 frases, 10 por partida).
  Lista plana, sem filtro, sem progresso salvo por jogo (só conta o dia da sequência), sem XP (decisão de 2026-10-26).
- Expressões: `shared/desafios-telas.js:448-628` + `shared/desafios.css`. Têm contador "X de Y concluídos", grupos por
  nível recolhíveis com anel, filtros Todas/Pendentes/Concluídas, busca, cartão estilo álbum (concluída com selo),
  progresso salvo em `STATE.completedChallenges`, "🔁 Revisar erros" com revisão espaçada.

## Decisões da autora (2026-11-06)

1. Lugar: os Jogos continuam SÓ dentro da Conjugação.
2. Sem destaque/"Comece por estes"; sem filtros de tema e de "novos". Filtro só Todos / Pendentes / Concluídos.
3. Topo: "X de Y jogos concluídos" com a barra das Expressões + total de acertos. Sem XP. Salvo na conta.
4. Grupos por nível, recolhíveis, com anel (peça das Expressões). Cartão: título (francês em azul), frase curta, selo de
   nível, etiqueta de tema. Só o concluído ganha selo (como nas Expressões); o pendente fica com o visual de pendente,
   sem texto "Não jogado".
5. Grátis: 1 jogo por nível (A1 `etre-avoir`, A2 `pc-imparfait`). Os outros são Premium e ficam no fim de cada grupo, com
   o convite "⭐ Premium: mais N jogos · Fale com a Prof. Brune" (abre `premium-games-modal`). Regra 7 continua: cadeado
   só com o bloqueio ligado. Plano futuro: criar jogos para ter sempre 1 grátis em cada nível.
6. "Assinar" de verdade só depois do paywall: pendência 12 em `docs/historico/14-pendencias-pos-paywall-e-decks.md`.
   **Ajuste 2026-11-11 (pedido da autora)**: a resposta dos Jogos (escolha e escrita) usa o painel da trilha e das
   Expressões (`correct-feedback` / `wrong-feedback`): ✅ e frase variada no acerto, "Não foi dessa vez" no erro, caixas
   "Sua resposta", "Resposta" e "Por que ...?", "Continuar" verde ou vermelho na largura toda; no painel verde os rótulos
   são verdes. "Corrigir" na largura toda também no computador. Chaves `games.wrong` e `games.answerWas` apagadas.
   Paridade da Conjugação: o painel #cg-feedback vira só "FB:ok/no" nas duas árvores (nós movidos, não recriados).
   **Ajuste 2026-11-11 (2ª rodada, crítica com a skill frontend-design a pedido da autora)**: mantida a casca do painel da
   trilha; por dentro saíram as caixas "Sua resposta" e "Resposta" (repetiam a frase preenchida, os botões e o campo) e a
   caixa dentro de caixa. Erro: só a linha "Resposta: X"; "quase": o desenho letra a letra. A REGRA vira o destaque
   (17px, sem caixa, desenho da linha do tempo ao lado quando existe), com a explicação logo abaixo. O "Continuar" fica
   visível sem rolar no celular.
7. **Feita (2026-11-11, aguarda a autora ver)**: só "Corrija o erro" (decisão da autora; "Traduza" fica para jogos de
   tradução). 16 frases aprovadas (4 por jogo, campo `fix` em fr/conj-games.js; "avoir tort" trocado por "avoir raison"
   a pedido da autora; rascunho e revisão em `docs/jogos-corrija-o-erro-rascunho.md`). No fim da partida: 2 frases
   prontas na Curta, 4 na Completa, com a frase inteira e a forma errada no lugar (sem marcar qual), aviso "Agora
   encontre o erro...", rótulo "Escreva a forma certa". Depois delas (ideia da autora, 2026-11-11): as frases que a
   aluna errou na parte de ESCOLHA, com a opção que ela marcou no lugar e o aviso "Agora as frases que você errou nesta
   partida" (entram quando a escolha termina; "Não sei" fica de fora, não há opção marcada; erros da parte escrita ficam
   de fora por decisão a confirmar). Frase pronta não entra no progresso; a frase corrigida conta como a última
   resposta. Testes: jogos-progresso 134/134.
   **Ajustes 2026-11-11 (3ª rodada, autora)**: botões da tela do jogo "Partida curta" / "Partida completa" (sem número).
   No "Corrija o erro" voltam TODOS os erros da partida: escolha (opção marcada), escrita (o que ela digitou) e "Não sei"
   (lacuna vazia). Resposta: de volta às CAIXAS da trilha (preferência da autora); no erro, comparação lado a lado
   "✕ Você marcou/escreveu" (riscado) x "✓ Forma certa" no lugar de "SUA RESPOSTA"/"RESPOSTA"; "quase" com o desenho
   letra a letra; caixa da regra + explicação. Símbolos ✕/✓ pelo CSS (no texto, o emoji-icons.js os trocaria). 136/136.
8. Resultado da partida mostra os erros com a opção "Revisar erros", no espírito do Banco de Revisão (formato a confirmar).
9. Jogos de vocabulário e de preposições não entram na Conjugação; se vierem, serão em Desafios (assunto separado).
10. Banco de dados: sem tabela nova e sem migration; o progresso vai dentro do `progress.data` que já existe.

## Decisões da autora (2026-11-06, 2ª rodada)

- Filtro: Todos / Pendentes / Concluídos.
- Do artifact de português entra TUDO nesta reformulação, menos os jogos de português: etapas na partida (Escolha,
  Escreva, Corrija o erro, Traduza), revisão escrevendo, rodada Completa x Curta, frase de exemplo no cartão, jogo de
  revisão do nível, cartões "em breve", desenhos novos e respostas alternativas. Objetivo: melhorar os jogos existentes,
  o visual, e já preparar jogos novos.

## Decisões da autora (2026-11-06, 3ª rodada)

- Concluído: todas as frases do jogo respondidas, somando as partidas (a próxima partida puxa primeiro as não vistas), e
  70% pela ÚLTIMA resposta de cada frase ("Não sei" = erro). Já é o que a etapa 1 calcula.
- "Revisar erros": as duas formas (na hora, no fim da partida, escrevendo a resposta; e guardado para voltar em outro dia,
  como nos Desafios).
- Sem desenhos novos de linha do tempo nos Jogos (o `pc-imparfait` mantém os 2 que já tem).
- Ordem das etapas: a da tabela abaixo.

## Jogos novos (a partir de `docs/i18n/curriculo/04-v1-lacunas-e-propostas-fr.md`, seção 2.2 e J6) -- lista APROVADA pela autora em 2026-11-07

Todos no formato atual (duas formas para a lacuna) + as etapas novas. Só verbos (vocabulário e preposições ficam para Desafios).
Grátis: 1 por nível. Cada jogo novo: ~20 frases em pt-BR e en, revisor-conteudo, aprovação da autora antes de publicar.

| Nível | id proposto | Jogo | Treina (item do currículo) | Grátis? |
|---|---|---|---|---|
| A1 | `present-futur-proche` | Agora ou depois? | présent x futur proche (G28) | Premium |
| A1 | `participe-passe` | Qual é o particípio? | particípio irregular x forma inventada (*pris* x *prendu*; G30) | Premium |
| A1 | `revisao-a1` | Revisão A1 | mistura dos jogos A1 (ideia do artifact) | Premium |
| A2 | `accord-etre` | Allé ou allée? | concordância do particípio com *être* (G31, A2) | Premium |
| A2 | `futur-conditionnel` | Futur ou conditionnel? | *j'aimerai* x *j'aimerais* (G39, G43) | Premium |
| A2 | `futur-simple-proche` | Futur simple ou futur proche? | G39 x G28 | Premium |
| A2 | `revisao-a2` | Revisão A2 | mistura dos jogos A2 | Premium |
| B1 | `indicatif-subjonctif` | Indicatif ou subjonctif? | *il faut que*, *je pense que* x *je ne pense pas que* | **Grátis** |
| B1 | `pqp-passe-compose` | Plus-que-parfait ou passé composé? | anterioridade no passado | Premium |
| B1 | `si-hypothese` | Se eu tivesse... (*si* + imparfait / conditionnel) | frases com *si* | Premium |

## Etapas (cada uma mostrada à autora antes da seguinte)

1. **Feita (2026-11-06, aguarda a autora ver)**: progresso de cada jogo salvo na conta, sem mudança visual.
   `STATE.conjGames` (fr/app.js) = `{ gameId: { items: { itemId: { ok, at } }, rounds } }`: última resposta de cada frase
   ("Não sei" = erro), dia, partidas terminadas; vai no `serializeState` e volta por `mergeConjGamesState`
   (shared/core/estado-salvar.js; vence o dia mais recente, nada é apagado). Funções em shared/conj-games.js:
   `recordConjGameAnswer`, `finishConjGameRound`, `conjGameStatus` (vistas, acertos, %, concluído com
   `CONJ_GAME_DONE_PCT = 70`), `conjGamesSummary` (painel do topo). Sair no meio guarda as respostas. Recomeçar o curso
   já zera (a RPC 123 só copia campos fixos) e agora lista "Jogos da Conjugação". Teste `tests/jogos-progresso/` 42/42.
2. **Feita (2026-11-07, aguarda a autora ver)**: lista no padrão das Expressões, desenhada em `renderList`
   (shared/conj-games.js) com as peças de shared/desafios.css (`.challenge-progress`, `.challenges-level-*`,
   `.challenge-card.expr-card`, `.expr-card-seal`, `.expr-reg`); o próprio do cartão de jogo em shared/conjugacao.css. Painel
   "X de Y jogos concluídos" + barra + acertos; grupos por nível recolhíveis com anel; cartão com título, frase de exemplo
   (`sample`) com as duas opções, apresentação em 2 linhas, tema (`theme`) e "⭐ Premium" só nos não grátis (`free`);
   concluído com selo "✓ Concluído · N%". `isConjGameLocked(g)` nunca trava jogo `free`. Site com Jogos precisa carregar
   shared/desafios.css (o fr carrega). Testes: jogos-progresso 60/60, conjugacao 82/82 (checks de Premium atualizados:
   pc-imparfait virou grátis), paridade da Conjugação 343/343 (conteúdo da lista fora da comparação nas duas árvores).
3. **Feita (2026-11-08, aguarda a autora ver)**: filtros Todos / Pendentes / Concluídos (`.challenges-filter-chip`);
   em cada nível, grátis primeiro, Premium depois e "em breve" no fim (`CONJ_GAMES_SOON` em fr/conj-games.js, via
   `gamesSoon` de fr/conj-config.js; cartão sem abrir; nível só com "em breve" fica sem anel e sem contador); convite
   "⭐ Premium: mais N jogos · Fale com a Prof. Brune" no fim do grupo SÓ quando o jogo trava de verdade (bloqueio ligado
   e sem a permissão, regra 7), abre `premium-games-modal`. Cartão refeito a pedido da autora (2026-11-08, como o
   artifact): título + uma frase do jogo com a lacuna e as duas opções entre parênteses ("avoir ou être"; no
   pc-imparfait o verbo, `sampleHint: 'verb'`), sem apresentação; embaixo tema e "⭐ Premium". Testes: jogos-progresso
   76/76, conjugacao 82/82 (conta só os cartões que abrem).
4. **Feita (2026-11-08, aguarda a autora ver)**: fim da partida com os erros (frase certa com a pista, "Você respondeu:"
   riscado, "Não sei" sem risco, tradução) e o botão "Revisar erros" (substitui "Praticar só os que errei"). A revisão é
   ESCRITA (`mode: 'type'` em shared/conj-games.js, `startReview`): dica "(verbo · opção a ou opção b)", campo, teclado de
   acentos (`frAccentPickerHTML`), Corrigir/Enter, "Não sei"; correção = `typedAnswerVerdictForExpected` (a da Revisão de
   cartões); "quase" (acento ou uma letra) conta como acerto e mostra o desenho letra a letra (`typedAttemptHTML`, só no
   quase). Revisão não conta partida (`rounds`). Erros de OUTROS dias (última resposta errada antes de hoje, jogo não
   trancado): cartão "🔁 Revisar erros (N)" no topo da lista (`dueEntries`), revisão misturando jogos; acertou sai, errou
   volta no dia seguinte. Chave `games.practiceMistakes` apagada (sem uso). Testes: jogos-progresso 96/96; paridade da
   Conjugação 343/343 (fim da partida neutralizado de propósito).
5. **Feita (2026-11-08, aguarda a autora ver)**: TELA DO JOGO antes da partida (pedido da autora, 2026-11-08, no lugar
   do botão que ficava em cima da 1ª frase): tocar no cartão abre `openIntro` (shared/conj-games.js) com título,
   apresentação (a que saiu do cartão), "N de M frases respondidas · X% de acerto" ou o selo de concluído, e "Escolha a
   partida": Curta (10 frases, "Começa pelas frases que você ainda não viu") x Completa (todas), com atalhos 1/2 e a
   última escolha marcada. Escolha lembrada NO APARELHO (`localStorage['conj-games-round']`, conveniência), padrão
   Curta; "Jogar de novo" vai direto no mesmo tamanho; jogo trancado abre a janela Premium antes da tela. A partida Curta
   puxa primeiro as frases nunca respondidas, depois as erradas por último e só então as certas (`pickRound`). Chaves
   `games.perRound` e `games.round.label` apagadas (sem uso). Testes: jogos-progresso 114/114; os testes que tocam no
   cartão passam pela tela do jogo (Curta).
   **Aprovada pela autora em 2026-11-10 (crítica com a skill frontend-design)**: na tela do jogo, mapa das frases
   (`.cg-intro-map`, um pedaço por frase: verde certa, vermelho errada, vazio não vista) com "N de M frases vistas, X%
   certas" e a regra "Para concluir: passar por todas e acertar pelo menos 70%"; botões com a ação ("Jogar 10 frases",
   "Jogar as N frases"); saiu o título "Escolha a partida". Mesmas cores e fonte do site. Commit próprio, fácil de desfazer.
6. **Feita (2026-11-10, aguarda a autora ver)**: opção (a) da autora, igual ao artifact. Em toda partida a 1ª metade das
   frases é de escolha e a 2ª é escrevendo (`S.stages`, shared/conj-games.js; Curta 5 + 5, Completa metade de cada,
   arredondando a escolha para cima). Na 1ª frase escrita, o aviso "Agora sem opções: escreva a resposta."
   (`games.type.intro`). Escrever usa a mesma tela do "Revisar erros" (campo, teclado de acentos, Corrigir/Enter,
   "quase" = acerto). Interruptor `CONJ_GAMES_TYPED_HALF` (ligado no site): os testes que só cobrem a escolha
   (conjugacao, jogos-padrao-trilha, paridade) o desligam; a metade escrita é testada em jogos-progresso (124/124).
7. Etapas "Corrija o erro" e "Traduza a frase inteira" (conteúdo novo, revisão e aprovação).
8. Jogos de revisão do nível e respostas alternativas. **Feita (2026-11-30, aguarda a autora ver)**. Decisões da autora
   (2026-11-30): o cartão "Revisão A1" (automático em todo nível com 2 jogos ou mais; hoje só o A1) mistura as frases e o
   "Corrija o erro" dos jogos do nível; fica TRANCADO até concluir todos os jogos do nível (cartão tracejado com "Conclua os
   3 jogos do A1 para abrir · N de 3 concluídos"); é Premium (trava com o bloqueio ligado); cada resposta conta no jogo de
   ORIGEM (sem progresso próprio, não conta partida). Curta 10 frases, Completa 20, equilibradas entre os jogos. Respostas
   alternativas: item com `typeOnly: true` nunca vai para a múltipla escolha; `alt: [{ f, note: { 'pt-BR', en } }]`: a
   forma escrita certinha vale como acerto, com o título "Também correto!", a nota e "A forma trabalhada aqui é X".
   P-065 (decisão da autora, 2026-12-03): **abriu uma vez, fica aberta**. Os erros feitos na Revisão continuam contando no
   jogo de origem (que pode voltar a "não concluído"), mas a Revisão não tranca de novo. Marca: `opened` (dia) em
   `STATE.conjGames['revisao-a1']`, mantida por `mergeConjGamesState`. Teste: `tests/jogos-revisao-nivel/` (66/66).
   Mecanismo pronto; conteúdo (frases com alternativa) só com a aprovação da autora: o revisor achou 1 caso e 1 frase para
   trocar (`docs/jogos-respostas-alternativas.md`). Código: `shared/conj-games.js` (`mixes`, `pickMix`, `findGame`, alt no
   `answerTyped`), título opcional no `painelRespostaHTML`. Teste: `tests/jogos-revisao-nivel/` 60/60.
