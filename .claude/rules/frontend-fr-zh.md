---
paths:
  - "fr/**"
  - "zh/**"
  - "pt/**"
  - "index.html"
  - "shared/*.js"
---

# Front-end fr/zh/pt (app.js, index.html, CSS)

- Lição, exercícios, diálogo, Revisão (cartões e Revisão rápida), voz, salvar/carregar, conquistas, trilha, configurações e a
  casca do app são **comuns** em `shared/core/` (`licao-base`, `licao-dialogo`, `licao-exercicios`, `trilha-licao`,
  `estado-salvar`, `revisao-cartoes`, `app-comum`, `voz`; família latina em `shared/core/familias/latina-licao.js`); o que muda
  por idioma vem de `LANG_HOOKS` (`<site>/lang-hooks.js`). Nunca copiar para um `app.js` (que só tem dados/configuração e o
  próprio do idioma: hanzi, pinyin, histórias no zh). Guarda: `tests/paridade-sites/test_quase_iguais.js` (paridade 5d).
  Desafios e Ditados só existem no fr (os motores são comuns, ver abaixo).
- **LANG_HOOKS**: contrato único em `shared/core/lang-hooks-contrato.js` (tipo, obrigatório, padrão neutro); gancho novo entra lá no mesmo PR, e
  padrão comum nunca é texto de um idioma. Guarda: `tests/paridade-sites/test_contrato_lang_hooks.js`. Idioma de Field/voz/nacionalidade vem do registro (`languages/registry.*`), nunca `'fr'` fixo.
- **Tokens de cor**: nomes iguais podem ter valores diferentes. Em fr, `--seal-red` é AZUL (#3498D6) e
  `--on-seal-red` é quase preto; em zh é vermelho e branco. Ler o `:root` do arquivo antes de usar. Texto sobre
  `--error-red`/`--jade` usa `--on-vivid`. Cor nova vira token definido nos 3 blocos de tema (`:root`,
  `@media (prefers-color-scheme: dark)` com `:root:not([data-theme="light"])`, e `:root[data-theme="dark"]`).
- Toda cor de fundo nova: screenshot Playwright em fr claro, fr escuro, zh claro, zh escuro, pt claro, pt escuro (skill `teste-navegador`).
- Alvos de toque >= 44px no celular (só em `@media`), sem rolagem horizontal em 375px (iPhone SE de 2022, a tela mais estreita testada).
- Texto vindo de usuário/autor: sempre `escapeHTML()` (escapa aspas; usado em atributos também).
- URL de mídia de cartão (imagem/áudio) no HTML: sempre `safeMediaUrl()`/`flashcardImageHTML()` (`shared/core/midia-segura.js`), nunca crua. Guarda: `tests/revisao-seguranca/`.
- Texto visível novo passa por `t()`/`shared/i18n` (ver `.claude/rules/i18n.md`); português não muda sem aprovação.
- `let`/`const` top-level de `<script>` são bindings léxicos: não redeclarar o mesmo nome em dois scripts da página
  (ex.: `CARD_TYPE_UI_META` só em `cartao-tipos.js`); `window.X` não enxerga `let X`.
- Nunca re-renderizar um formulário inteiro por mudança de seleção/digitação (apaga o que a pessoa digitou):
  atualizar só o pedaço dependente via DOM. Re-render completo só no carregamento e depois de salvar.
- `STATE.streak` só muda ao estudar: para exibir use `effectiveStreak()` (`shared/srs.js`).
- **Janela da sequência (🔥) só ao SAIR da tela de resultado** (decisão da autora, 2026-12-26, todos os sites): atividade que conta para a sequência
  chama `registerStudyToday()` e depois `maybeShowStreakCelebration()`; com uma tela de conclusão visível (`COMPLETION_SCREEN_SELECTOR`, `shared/toast.js`)
  a janela espera até nenhuma estar visível (botão da tela, ✕ ou menu); sem tela de conclusão, abre 500 ms depois. A trilha segue a Etapa 6
  (`showDeferredStreakCelebration` no Continuar/✕). Tela nova de resultado: entrar no `COMPLETION_SCREEN_SELECTOR` (ou `data-completion-screen`) e o
  botão de sair dela precisa tirá-la da tela. Todo estudo terminado conta (refazer também; Desafios e Ditados desde 2026-12-26; prévia da admin não).
  A comemoração não vista fica no aparelho (`localStorage` `pb-sequencia-pendente:<site>:<conta>`, só no mesmo dia) e volta ao abrir o site
  (`streakPendingRestore`). Guarda: `tests/janela-sequencia/`.
- Áudio: `speakFrench/speakChinese` = reprodução + `registerAudioPlay()` (analytics); `speakXAudioOnly`/
  `playAudioPreview` = só reprodução. Preview (`card.__isPreviewCard`) nunca conta analytics nem faz autoplay.
- Service Worker do PWA cacheia: ao testar, bloquear SW; ao publicar, a versão é atualizada pelo `pwa.js`. O aviso "Nova versão
  disponível" só aparece se a versão da página for diferente da do SW novo (o deploy grava o mesmo SHA em `shared/pwa.js` e nos
  `service-worker.js`; arquivo novo com `__BUILD_ID__` entra no `sed` do `deploy-pages.yml`). Guarda: `tests/pwa-cache/test_aviso_versao_playwright.js`.
- `service-worker.js` (fr, zh e o futuro pt): todos os sites moram no mesmo endereço, então cada SW só apaga caches com o próprio
  `CACHE_PREFIX`; a instalação busca de novo o que a versão anterior guardava (abre sem internet logo depois de publicar). No teste com
  SW ligado, nunca usar `route()` (desliga o cache HTTP do SW). O SW entrega à página com `Cache-Control: no-cache` (`paraAPagina`), senão
  recarregar a aba mistura `index.html` novo com scripts antigos. Guarda: `tests/pwa-cache/test_playwright.js`.
- **Por enquanto o site só funciona com internet** (decisão da autora, 2026-11-11): sem internet, abrir o site mostra a tela comum
  `shared/offline.html` (pré-cache de cada SW, `OFFLINE_URL`), em pt-BR ou en; nunca o app pela metade. Site novo põe `OFFLINE_URL` no SW.
  Internet cai com o site JÁ aberto (2026-11-13): aviso por cima `shared/sem-internet.js` + `.css` (site inerte, sem atalhos; some sozinho ao
  voltar, sem recarregar, e relê o progresso se `progressLoadedOk` ficou falso). Não depende do evento `offline` (o celular da autora não o
  dispara): `HEAD ./manifest.json` decide, conferido em pedido/áudio que falha, volta à aba e a cada 20 s. `sem-internet.js` carrega ANTES do
  `supabase-client.js` (embrulha `fetch`). Site novo liga os dois. Guarda: `tests/pwa-cache/test_aviso_sem_internet_playwright.js`.
- **Volta para a aba** (opção A da autora, 2026-11-14): o supabase-js avisa `SIGNED_IN` a cada volta; mesma conta já aberta nunca refaz o
  login nem reaplica a rota (`isSameLoadedAccount`/`onSameAccountSignedInAgain` em `shared/auth.js`), senão a lição recomeça. Guarda: `tests/volta-aba/`.
- Diálogo: palavras do vocabulário da unidade em COR + negrito (`.dlg-new`, `var(--seal-red-dark)`), nunca sublinhado
  (sublinhado = pontuação faltando/bloco no lugar errado). Transcrição (pinyin) também destacada (`.dlg-new-py`,
  alinhada por busca, `dlgHighlightPinyin`). zh: pinyin acima do hanzi. Idioma novo reutiliza essas classes.
- **Resposta com mais de uma forma** ("allemand / allemande", "un / une"): em QUALQUER exercício de digitar (hoje e os futuros) vale uma
  forma só, o texto inteiro (barra com ou sem espaço, vírgula) na ordem do cartão; ordem trocada, só espaço e a 2ª forma incompleta são erro.
  Use os helpers (fr: `FamiliaLatina` / `typedAnswerVerdictForExpected`; zh: `acceptedFormsTyped` + `typedVariants`), nunca
  `acceptedForms()` cru. Erro marcado em vermelho: `typedAttemptHTML` (comum, `shared/core/licao-feedback.js`; a forma de comparar de cada idioma vem de `LANG_HOOKS.typedAttemptForm`). O teclado de letras ganha uma fileira com letras que a resposta
  pede e ele não tem (`frAccentPickerHTML(resposta)`). Guarda: `tests/respostas-digitadas/`.
- **Áudio de apoio só com ícone** (decisão da autora, 2026-11-06, PR 443; vale para todos os sites e cursos): quando o áudio acompanha uma frase já na tela
  (exemplos das Expressões, caixa da resposta do Monte a frase, "Original" do Ouça e traduza, palavra certa da Acentuação), usar ícones redondos `.audio-btn`
  (🔊 cinza, o da Revisão e da Conjugação) + 🐢, ambos `audio-btn-md`, ao lado da frase (`audioIconsHTML` em `shared/desafios-telas.js`; CSS em `shared/desafios.css`).
  Botão com texto ("▶ Ouvir"/"🐢 Devagar") só onde o áudio é o exercício (botão principal do Ouça e traduza, Acentuação, Ditados) ou o cartão de cima do Monte a frase.
  O `.audio-btn` (base, `-lg`, `-md`, `.speaking`) mora em `shared/audio-btn.css` (ligado em `fr/index.html` e `zh/index.html` no mesmo ponto da cascata de antes; site novo só liga o arquivo).
- **Telas de exercício seguem o molde da trilha** (decisão da autora, 2026-10-23, vale para Jogos, Desafios, Revisão e futuros): o comando
  fica SEMPRE no idioma do site, em qualquer nível (rótulo pequeno `t('fr.exercise.whatMeans')`, nos Desafios `chT('ch.expr.whatMeans')` com o mesmo texto, acima do cartão com o item; nunca frase em
  francês vinda do conteúdo); saída pelo X com barra de progresso (não link "← Voltar"); ⚑ e pílula de Atalhos do teclado; respostas com
  badge numerado 1-4 e seleção digitando o número; "Não sei" abaixo das opções; feedback com Continuar. Auditoria e plano: `docs/historico/`.
- **Unidade de gramática** (`type:"grammar"`) e **exercício de cenário**: motor comum em `shared/core/gramatica-cenario.js` (CSS em
  `shared/gramatica-cenario.css`); o que muda por idioma vem de `LANG_HOOKS` (`grammarAnswerVerdict`, `scenarioOptionHTML`, `phraseAnswerHTML`...).
  Guarda: `tests/paridade-sites/test_gramatica_cenario*.js`.
- **Módulos e níveis** (Ponto de verificação do módulo e o pulo, Revisão do módulo, Teste de Nível, seletor de nível, trilha/Mapa por
  módulos, tela de módulo concluído): motor comum em `shared/core/modulos-niveis.js` (CSS em `shared/modulos-niveis.css`, depois do `<style>`),
  vale para todo site que declarar `MODULES`/`LEVEL_TESTS`; prova por idioma em `LANG_HOOKS.checkpointExam`/`checkpointScore`. Nunca copiar
  para um `app.js`. Guarda: `tests/paridade-sites/test_modulos_niveis*.js`.
- **Conjugação** (escolha, busca, prática, correção, teclado, resultado, abas Praticar | Jogos, selo dos Jogos, contadores das missões):
  motor comum em `shared/conjugacao.js` (CSS em `shared/conjugacao.css`, depois do `<style>`; jogos em `shared/conj-games.js`); o que é do
  idioma vai na config do site (`fr/conj-config.js`, `registerConjugation`). Nunca copiar para um `app.js`; o zh não carrega (não conjuga).
  Guarda: `tests/paridade-sites/test_conjugacao*.js`.
- **Ditados** (lista, linha "Revisão do A1" da trilha, player, correção, resultado, registro da tentativa): motor comum em
  `shared/ditados.js` (CSS em `shared/ditados.css`, depois do `<style>`); o que é do idioma (ditados, família latina, voz, teclado, mp3,
  abreviações, ganchos dos Desafios) vai em `fr/ditados-config.js` (`registerDictations`). Nunca copiar para um `app.js`; o zh não
  carrega (decisão da dona pendente). Guarda: `tests/paridade-sites/test_ditados*.js`. Player no molde da lição (etapa D, 2026-11-04): modo foco,
  cabeçalho, comando `dict.cmd` e barra do topo (área `dictation` em `shared/activity-focus.js`; 50% escrevendo, 100% no resultado).
- **Desafios** (catálogo, Free x Premium, textos `chT`, revisão espaçada, correção de cada tipo, telas do aluno, linha "Desafios do Módulo N"
  da trilha, admin e importação): motor comum em `shared/desafios.js`, `shared/desafios-telas.js` e `shared/desafios-admin.js` (CSS em
  `shared/desafios.css`, logo depois do `<style>`); o que é do idioma (família da Acentuação, teclado, tabela, textos que citam o idioma) vai em
  `fr/desafios-config.js` (`registerChallenges`). Nunca copiar para um `app.js`; o zh não carrega (decisão da dona pendente).
  Guarda: `tests/paridade-sites/test_desafios*.js`.
  **Expressões em passos** (palpite, resposta, "Veja em frases" com "Quando usar", "Monte a frase", "Sua vez" com XP só na 1ª conclusão, final): `exprShowOptions`...
  `exprShowFinal` em `shared/desafios-telas.js`; barra do topo em todos os tipos (`data-lesson-bar`, `shared/activity-focus.js`; Ouça e traduza,
  Acentuação e Complete a frase pela etapa D, `chStepRender`/`chStepAnswered`: comando `ch.cmd.*`, pergunta 50% e devolutiva 100%, "Não sei" revela e
  conta como erro, "Continuar →" verde no acerto, foco no próximo botão; teste `tests/desafios-etapa-d/`); texto novo = chave em `CHALLENGE_I18N`
  (pt-BR e en). Os testes `tests/paridade-sites/test_desafios*.js` e `test_conjugacao*.js` comparam "antes x depois" do refactor: mudança de propósito
  entra na lista de neutralizações do teste (com data e motivo), nunca apagando a comparação. Testes: `tests/desafios-expressoes-passos/`.
  Dados opcionais de cada expressão: `example/secondExample.{pt,mark}` (tradução e trecho exato do francês a destacar), `literal.{pt,note}` (tradução literal e nota de origem); no site em outro idioma vêm do overlay (`docs/i18n/challenges-en.json`: `example`, `secondExample`, `literal`, `literalNote`) e nunca entram em `CHALLENGE_SITE_LANG_FIELDS` (sem o campo, a parte some; o desafio não). Teste: `tests/desafios-exemplos-traducao/`. Gravar SQL no navegador troca `\n` por `\r\n`: usar `chr(10)` (`docs/i18n/lote-exemplos-expressoes/gerar.py`) e conferir por hash.
- **Campo novo no estado salvo** (`STATE`/`progress.data`, nos `app.js` ou em `shared/`): no mesmo PR, rodar os testes "antes x depois" de
  `tests/paridade-sites/` e neutralizar o campo neles (pedido da autora, 2026-12-12; passo a passo em `.claude/rules/testes.md`;
  guarda rápida: `node tests/paridade-sites/test_campos_estado.js`).
- **Lembrete de revisão do rodapé** (`maybeShowReviewReminder`, `shared/core/revisao-decks.js`): o dia só é gravado depois de o banner ficar visível uns segundos ou ser clicado/dispensado
  (`markReviewReminderSeen`); em lição (`lesson-focus`) nem aparece nem gasta o dia; reavalia ao voltar para a aba e ao sair da lição. Guarda: `tests/lembrete-revisao/`.
- **Teclado na Revisão da aluna** (decisão da autora, 2026-11-05; `wireReviewKeyboard`, `shared/core/revisao-cartoes.js`; CSS `shared/revisao-teclado.css`): Espaço/Enter mostram a resposta do cartão Normal;
  1 a 4 pela POSIÇÃO do botão (4 notas: Errei, Difícil, Bom, Fácil; digitar com acerto em cheio: 1 Bom, 2 Fácil; múltipla escolha: opções); Enter aciona o "Continuar"; Espaço/Enter nunca avaliam; só números (sem setas nem `h`);
  tecla segurada e os 300 ms de cada cartão novo são ignorados; Preview e tela escondida nunca respondem. Cartão de Revisão novo chama `wireReviewKeyboard` no fim do renderer. Guarda: `tests/teclado-revisao/`.
- **Lista do que a página pode carregar (CSP)** (auditoria de segurança, 2026-11-25): `index.html`, `fr/index.html` e `zh/index.html` têm um
  `<meta http-equiv="Content-Security-Policy">` gerado por `scripts/csp-atualizar.js`. Mudou um `<script>` SEM `src` numa dessas páginas: rode
  `node scripts/csp-atualizar.js` e faça commit (a publicação também roda, mas o teste `tests/csp/` falha até lá). Endereço externo novo (script,
  fetch, áudio): entra no script, nunca à mão no `<meta>`. Teste que simula Supabase/mídia usa o endereço real do projeto, não um inventado. Nada de
  `onclick=`/`onerror=` em HTML montado por JS (a lista bloqueia). Página nova: `shared/anti-moldura.js` no começo do `<head>`.
- **Botão desativado** (decisão da autora, 2026-11-27): cinza sólido `var(--disabled-fill)` + texto `var(--on-disabled-fill)`, nunca
  transparência. Botão que só depende de marcar uma caixinha fica LIGADO e, ao tocar, explica o que falta e marca a caixinha em vermelho;
  ação sem volta (Excluir conta, Recomeçar) fica desativada com uma linha `.btn-motivo` embaixo. Texto de erro: `--error-red-text`. `docs/historico/40-*`.
- **Menus de abas** (autora, 2026-12-24, opção B; padrão de TODO menu de abas desde 2026-12-29): o destaque desliza e o conteúdo desliza junto por uma peça única
  de `shared/movimento.js`, por delegação, nos menus de `MOV_ABAS_MENUS` (`.deck-topbar`, `.leaderboard-tabs`, `.conj-modes`, `.p-abas`, `.rb-tabs`, `.rb-modes`,
  `.side-ranking-tabs`, `.cfg-abas`, `.trail-view-toggle`, `.gcal-tabs`, `.aov-janela` e qualquer menu com `data-abas`; aba escolhida = `.is-active`, `.active`,
  `aria-selected`, `aria-current` ou `aria-pressed`). Menu novo de abas usa uma dessas classes ou `data-abas` e nunca anima a troca por conta própria. Botões que só
  filtram ou escolhem sem trocar a vista (velocidade do ditado, `.p-seg`, filtros dos Desafios e do Banco, "Eu falo...") ficam em `MOV_DESTAQUE_SO` (só o destaque);
  se um menu cair nas duas listas, `MOV_ABAS_MENUS` vale. Barra de baixo e abas do topo (`MOV_TELA_MENUS`): o destaque e a TELA deslizam. Menu lateral fica de
  fora (outra conversa decide). Guarda: `tests/animacoes/test_mural_cartoes_abas.js` e `tests/animacoes/test_some_sobe_tela_troca.js`; peça e GIF no guia do Design System (Movimento).
- **Passar para a próxima pergunta = "some e sobe"** (autora, 2026-12-29; lição, Ponto de verificação, Hanzi, Revisão rápida): `movSomeGuardar(tela, chave)` no começo
  do desenho e `movSomeChegar(tela, chave, partes)` no fim (`shared/movimento.js`). Quem avança a fila antes de desenhar não precisa fazer nada: a chave do desenho de
  antes fica no elemento (`data-mov-some`). Exercício novo que passa de pergunta usa essas duas, nunca animação própria. Revisão rápida: 0,7 s depois do acerto, 1,2 s
  depois do erro (`SPEED_PAUSA_*`).
- **Troca de curso pela bandeira** (autora, 2026-12-29): tela na cor do curso de destino com frase curta no idioma do site de destino (`courses.switching`),
  `shared/troca-curso.js` + `.css`, ligados logo depois do `anti-moldura.js` em cada `index.html` (precisa estar antes do resto, para cobrir a página nova antes
  do 1º desenho). Site novo liga os dois e ganha a cor em `--troca-curso-<curso>` e no mapa `CORES` do JS.
- **Animação de filtro (CSS `filter`)** nunca passa por `filter:none` num `@keyframes`: use a função neutra (`grayscale(0)`, `saturate(1)`) e dê o filtro em todos
  os quadros, inclusive 0% e 100%. `none -> grayscale(1)` derruba a página no WebKit (o motor do Safari), achado em 2026-12-29 no coração da Revisão rápida.
  Guarda: `tests/animacoes/test_filtro_webkit.js` (a parte do WebKit com `MOTOR=webkit`).
- Enter dentro de campo de resposta pertence ao campo (não aciona o atalho global de "Continuar").
- Todo botão que avança depois da resposta precisa de `id` e de entrar em `findEnterAdvanceTarget` (`shared/core/licao-base.js`), senão o Enter para ali;
  campo travado depois de responder: `blur()` antes de `disabled = true`. Guarda: `tests/teclado-licao/` (2026-12-26).
- Ícones: emoji escrito no texto vira desenho do Fluent por `shared/emoji-icons.js`. Emoji novo precisa entrar no MAP de lá
  e ter o SVG em `shared/icons/fluent/` (senão aparece o emoji do aparelho). Ícone de menu = `<img class="tab-icon" ...>`.
- **Erro e Continuar** (decisão da autora, 2026-11-15, todos os sites): "errado" usa `--error-red`/`--error-red-text`, nunca a cor da
  marca; Continuar do acerto/erro com `--success-fill`/`--error-fill` (texto `--on-*-fill`) e degrau num tom mais escuro do próprio
  botão; rótulo do painel de erro em cinza. Celular: topo só com o logo. Guarda: `tests/paridade-sites/test_visual_licao_topo.js`.
- **Progresso, Meu Perfil, Amigos e Ranking (base)** (números e conquistas do Progresso, selo "+N", ranking de amigos, janela do perfil público):
  CSS em `shared/progresso-ranking.css`, ligado no meio do 3º `<style>` de cada site (etapa 3 do plano `docs/css-comum/plano.md`).
- **Lição** (diálogo em balões, selo de acertos seguidos e botões "Continuar" do acerto e do erro, imagem no cartão e editor de lacunas,
  exercícios com opções numeradas): CSS em `shared/licao-dialogo.css`, `shared/licao-acerto-erro.css`, `shared/cartao-imagem-lacunas.css` e
  `shared/licao-exercicios.css`, cada um ligado no ponto exato onde o trecho estava (1º e 2º `<style>`, etapa 6a). Regra nova dessas telas entra nesses arquivos.
- **Fim da lição, Missões do dia e Revisão** (chip dos Desafios, competências da unidade, vocabulário da lição; caixa "Missões do dia";
  resumo e modos da Revisão; cartão da Revisão, Observação e botões de nota): CSS em `shared/licao-fim.css`, `shared/missoes-do-dia.css`,
  `shared/revisao-modos.css` e `shared/revisao-cartao-notas.css`, cada um ligado no ponto exato onde o trecho estava (3º `<style>`, etapa 6c).
- **Topo, menu e lateral** (barra do topo, contadores da sequência e do XP, bandeiras e abas, barra de baixo do celular, menu lateral com as caixas
  da direita, tela de Entrar, botão e menu do usuário, sino, Reportar): CSS em `shared/topo.css`, `shared/abas-bandeiras.css`, `shared/menu-lateral-barra.css`,
  `shared/entrar-botao-usuario.css` e `shared/menu-sino-reportar.css`, ligados no ponto exato onde cada trecho estava (1º `<style>`, etapa 6b-1).
- **Trilha em lista e mapa** (bloco da unidade, alternador Trilha/Mapa, quadrinhos do mapa e bordas da Revisão, Ponto de verificação e história, janelinha do quadrinho,
  linhas das lições da unidade): CSS em `shared/trilha-unidade.css` e `shared/trilha-mapa.css`, ligados no ponto exato onde estavam (4º `<style>`, etapa 6b-2).
- **Botões e Revisão vazia** (`.btn` principal/secundário/dourado/pequeno, botão de contato do Premium, barra de progresso e "nada para revisar" da Revisão)
  e **jogo Combinar** (cartas que viram, escolha de tamanho): CSS em `shared/botoes-revisao.css` e `shared/jogo-combinar.css`, ligados no ponto exato
  onde estavam (etapa 7). Guarda `tests/css-comum/test_sem_repeticao.js`: trecho de CSS igual de 30+ linhas no fr e no zh não pode voltar (vai para `shared/`).
- **Meta de estudo e comemorações** (tela da sequência, Plano de estudo, assistente da meta, lembrete de revisão, aviso de nova versão; toast de XP,
  conquista nova, confete, chama da sequência): CSS em `shared/meta-de-estudo.css` e `shared/comemoracoes.css`, ligados no meio do 4º `<style>` (etapa 5).
- **Perfil, conta e Admin antigo** (perfil público, janelas Editar perfil e Reportar, Preferências, Configurações, preferências de notificação,
  Badges/Reports/Analytics do Admin antigo): CSS em `shared/perfil-conta-admin.css`, ligado logo depois de `progresso-ranking.css` (etapa 4).
- **Perfil, Configurações e painéis** (acabamento do Perfil, Configurações no Design System, painéis da Professora e do Aluno, Mural, convite):
  CSS em `shared/paineis-config.css`, ligado logo antes do 4º `<style>` de cada site (etapa 2b do plano `docs/css-comum/plano.md`).
- **Revisão e Decks** (total de hoje, faixa da professora, navegador de Decks, janelas da Revisão): CSS em `shared/revisao-decks.css`, ligado no meio do
  3º `<style>` de cada site (etapa 2a do plano `docs/css-comum/plano.md`); nunca copiar regra dessas telas para um `index.html`.
- **Telas com "cara de jogo"** (Perfil, Progresso, Conquistas com níveis, Ranking, Amigos, lista do sino): CSS em `shared/telas-jogo.css`, ligado logo
  depois do 3º `<style>` de cada site (etapa 1 do plano `docs/css-comum/plano.md`); nunca copiar regra dessas telas para um `index.html`.
- **Paridade**: CSS de classe usada por `shared/` vai para um `.css` de `shared/` (não colar nos `index.html`; ver `onde-fica-cada-coisa.md`) no mesmo PR;
  `tests/paridade-sites/test_css_compartilhado.js` descobre os sites sozinho e barra a falta. Recurso só do fr: ver a
  classificação (A idioma, B pendência da autora, C esquecido) em `docs/auditoria-paridade-fr-zh.md` antes de dar por pronto.
