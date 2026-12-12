# Desafio de Palavras (jogo inspirado no Wordle): auditoria e decisões

Data da auditoria: 2026-12-11. Decisões da autora: 2026-12-12. Estado: **auditoria fechada, plano aprovado; Fase 1 (léxico)
aguarda a autorização da autora.**

A auditoria foi só leitura, feita por 5 subagentes em paralelo e conferida no código pela sessão principal. A contagem de
palavras foi refeita por um script independente e bateu. Nada foi alterado no site nem no banco.

Parte 1 = decisões e plano (o que vale). Parte 2 = relatório completo da auditoria (as evidências).

---

# PARTE 1. Decisões e plano

## 1.1 Decisões da autora (2026-12-12)

| Tema | Decisão |
|---|---|
| Modos | "Já estudei", "Todo o conteúdo" e "Palavra do dia". Não existe "Unidade em andamento". |
| Onde fica | Menu Revisão, ao lado do Combinar (sem mexer no Combinar; nada dentro das unidades). |
| Idiomas | francês e português do Brasil; chinês não. |
| Comprimento | **4 e 5 letras**, como duas opções de tamanho, por enquanto (tamanho fixo dentro de cada partida). |
| Itens com barra | "français / française" vira **dois itens**. |
| œ | "sœur" = **soeur, 5 letras**. |
| Acento na digitação | não é obrigatório (ÉTÉ aceita ETE); o fim da partida mostra a grafia correta. |
| Tentativas | **letras livres**, sem exigir palavra de dicionário ("o foco é construir o idioma, não só avaliar o que já se sabe"). |
| Dicas | 1 definição, 2 tradução, 3 frase de exemplo, 4 em diante letras da esquerda para a direita (pulando as já certas). Revelar letra não gasta tentativa. Cada dica usada é registrada. |
| Definição | na **língua do site** (pt-BR ou en), nunca no idioma estudado. **Não pode faltar**: as dicas têm que ser uniformes. |
| Tradução | da **palavra solta** (sœur → "irmã" / "sister"), por par de idiomas. |
| Frase de exemplo | aparece com a palavra trocada por **_____**; palavra sem frase ganha uma frase nova. |
| Transparentes | avaliadas **por par de idiomas** ("dormir" é transparente para quem fala português, não para quem fala inglês). No par em que é transparente, a palavra **continua no jogo, sem a dica de tradução**. |
| Unidade pulada pelo teste | **conta** no "Já estudei" (quem pulou provavelmente conhece as palavras). |
| Áudio da palavra solta | gerar agora para quem não tem; palavra nova já entra com áudio ou com pedido de geração. |
| Grátis x Premium | **Palavra do dia grátis**. "Já estudei" e "Todo o conteúdo" **Premium**, lançados com **selo ⭐ e sem trava** (padrão dos Jogos da Conjugação). **Alunas com vínculo têm acesso.** |
| Compartilhar | público: só os quadradinhos coloridos, sem a palavra. **Enviar à professora**: imagem com a grade completa + resposta + estatísticas, pelo **menu de compartilhar do celular** (WhatsApp, e-mail...). Prévias antes. |
| Dia de estudo | **conta** (sequência 🔥 e engajamento da Central). |
| Quem vê as estatísticas | a admin (Visão Geral) e **professoras sem admin na ficha dos próprios alunos**. Não aluno: só nos números gerais. |
| XP e FSRS | o jogo não toca no FSRS nem no progresso da trilha; sem XP nesta versão. |

**Proposta a confirmar na prévia (Fase 2):** nos transparentes, a dica 2 continua existindo, mas mostra "Essa palavra é
parecida com uma palavra do português" (ou do inglês, conforme o par) em vez da tradução. Ajuda sem entregar a resposta e
mantém a sequência das dicas igual para todas as palavras.

## 1.2 O léxico de palavras (peça nova, base deste e dos futuros jogos)

**O que é.** A lista de palavras soltas (o que aparece no dicionário e o que o Wordle usa), **gerada a partir da trilha**
por um script e guardada no código, com todos os dados pedagógicos. Futuros jogos (forca, caça-palavras...) usam a mesma
lista sem refazer a busca.

**Regras de extração** (a "regra relaxada" da auditoria, com os ajustes da autora):
- palavra solta, ou palavra que sobra sozinha depois de tirar o artigo (le, la, les, l', un, une);
- item com barra vira dois ("français / française" → français, française);
- "(de)" sai ("un kilo (de)" → kilo); verbo pronominal perde o pronome ("se lever" → lever, "s'appeler" → appeler);
- ficam de fora: hífen, expressões com espaço e nomes próprios (France, Brésil);
- comparação sem acento e com œ = oe.

**Dois eixos, igual ao resto do site:**
- **Idioma estudado** (`fr/lexico.js`, gerado): grafia correta, forma de comparar, número de letras, itens da trilha de
  onde veio (chaves `k`; uma palavra pode vir de várias unidades), frase de exemplo em francês, áudio da palavra solta.
- **Par de idiomas** (camada de cada curso, no mesmo molde das traduções de hoje): tradução da palavra solta, definição na
  língua do site, marca "transparente neste par", tradução da frase. Idioma de site novo só acrescenta a sua camada.

**Identidade.** O identificador é a **própria palavra em francês** (sœur), não a posição na trilha: quando a trilha for
refeita, a palavra que continua existindo mantém as estatísticas de todo mundo.

**Atualização natural.** O script compara a trilha com o léxico: palavra nova entra **pendente** (sem definição, tradução,
frase ou áudio); palavra removida sai do sorteio mas fica arquivada (estatísticas preservadas); palavra editada atualiza o
vínculo com a chave `k`. Um teste (no molde de `tests/curriculo-ids/`) **bloqueia o PR** se a trilha mudou e o léxico não
foi gerado de novo, ou se uma palavra publicada está sem algum dado obrigatório.

**Pedido de preenchimento.** Skill nova `.claude/skills/lexico-palavras/`: lista os pendentes (falando pela palavra, nunca
só pelo código), escreve tradução e definição em pt-BR e en no mesmo lote ("conteúdo nasce traduzido"), cria frase para
quem não tem, marca os transparentes por par, gera o áudio (skill `audio-tts`) e passa pelo agente `revisor-conteudo`, com
nível de confiança reportado.

## 1.3 Regra final do "Já estudei"

Uma palavra entra se **algum** item da trilha de onde ela vem foi apresentado ao aluno **neste curso** (fr para quem fala
português e fr para quem fala inglês são progressos separados). Sinais:
1. **Data de primeira apresentação**: campo novo no progresso de cada cartão da trilha (em `STUDY_PROGRESS_FIELDS`, para
   sobreviver sozinho a fusões e aposentadorias de chave), gravado quando o cartão de apresentação aparece, com salvamento
   logo em seguida.
2. Para o histórico de antes dessa mudança: lição concluída, acerto ou "Já sei" (`reps > 0`), unidade concluída (inclusive
   pulada pelo teste).

## 1.4 Arquitetura do jogo

```
Motor (shared/core/desafio-palavras*.js + shared/desafio-palavras.css)
   tabuleiro, teclado na tela, verde/amarelo/cinza, dicas, cronômetro, partida, compartilhar, imagem
        │ pede palavras por um contrato único
        ▼
Provedor por idioma (gancho em LANG_HOOKS)  →  lê o LÉXICO do idioma + camada do par
   fr: léxico gerado da trilha   pt: quando a trilha pt existir   zh: sem provedor = jogo não aparece
```

Reaproveitar: normalização de `shared/core/familias/`, áudio de `shared/core/voz.js`, barra do modo foco
(`shared/activity-focus.js`), tela de conclusão (`shared/core/conclusao.js`), molde de compartilhar de
`friendsInviteAction` (`shared/friends.js`). A imagem para a professora é desenhada no navegador (canvas), sem biblioteca
nova; no computador, onde o menu de compartilhar nem sempre existe, o botão baixa a imagem.

Cuidados: o jogo avisa o ouvinte global de teclas (`wireLessonKeyboardShortcuts`, `shared/core/app-comum.js`) que a tela é
dele ("r" repete áudio e Enter clica "Continuar" em qualquer tela); amarelo e cinza ganham tokens novos com contraste nos
dois temas e um sinal além da cor (daltonismo); `pt/index.html` é gerado do fr; paridade classificada como "família latina"
(zh fora) em `docs/auditoria-paridade-fr-zh.md`; `tests/deck-browser/test_playwright.js` espera hoje exatamente 3 cartões
no menu.

## 1.5 Estatísticas

Tabela do banco, uma linha por partida (quem, idioma, modo, tamanho, palavra, venceu, tentativas, tempo, dicas em ordem,
data). A Palavra do dia fica limitada a 1 por pessoa, idioma e dia pelo próprio banco. Um evento curto em `usage_events`
coloca a partida na Atividade da ficha. Migration nova inclui a partida em `_is_study_event` (dia de estudo).
Telas: Visão Geral (admin; filtros Todos / Somente alunos / Não alunos = `all` / `mine` / `others`) e bloco novo na ficha
do aluno (admin e professora com vínculo ativo). Visual feito com a skill Dashboard Design, com prévia.

## 1.6 Ordem de trabalho (cada fase só com o OK da autora)

1. ~~Salvar este relatório~~ (feito).
2. **Fase 1, léxico**: script de geração + `fr/lexico.js` + camadas pt-BR/en + teste guardião + skill `lexico-palavras`;
   primeira carga para a autora revisar (definições, traduções soltas, 3 frases novas, transparentes por par, áudios).
3. **Fase 2, prévias**: tabuleiro, teclado, cores, as 4 dicas (com a variação dos transparentes), tela final, grade de
   quadradinhos e imagem para a professora.
4. **Fase 3, jogo**: motor + provedor fr + "Já estudei" e "Todo o conteúdo" (4 e 5 letras), selo ⭐ sem trava, permissão
   em Admin > Planos (alunas ligadas), compartilhar, pt gerado de novo, testes em `tests/desafio-palavras/`, janela de
   novidades e artigo da Ajuda (pt-BR e en).
5. **Fase 4**: gravação da "primeira apresentação" no progresso da trilha.
6. **Fase 5**: tabela de partidas (Staging → produção) + dia de estudo + Visão Geral + ficha.
7. **Fase 6**: Palavra do dia (grátis).
8. **Fase 7**: provedor português, quando a trilha pt existir.

A Palavra do dia (o modo grátis) fica por último porque depende de lista externa e de servidor; como os modos Premium
saem sem trava, ninguém fica sem jogar no meio do caminho.

## 1.7 Verificação prevista

- Léxico: teste guardião; contagem por comprimento igual à desta auditoria.
- Motor: cores com letras repetidas; ÉTÉ = ETE e soeur = sœur; revelar letras pulando as certas; frase com _____; dica 2
  dos transparentes.
- Playwright: iPhone SE, iPhone 16 Pro Max e computador; fr e pt × claro e escuro; no zh o cartão não aparece.
- Regressão: `deck-browser`, `revisao-proposta-a`, `paridade-sites`, `pt-sem-trilha`, `cores-marca`, `csp`, `pwa-cache`,
  `curriculo-ids`.

---

# PARTE 2. Relatório da auditoria (2026-12-11)

## A. Arquitetura encontrada

| Peça | Onde está |
|---|---|
| Vocabulário da trilha fr | `fr/content.js`, `UNITS[].vocab = {k, f}` (só chave e francês). Não há array global de vocabulário. |
| Tradução pt-BR | `courses/fr-pt-BR/layer.js` (`units[id].vocab`, lista paralela por posição), aplicada por `shared/course-layer.js` |
| Tradução en | `fr/content.en.js`, carregado sob demanda por `shared/content-i18n.js` |
| Palavra → lição → unidade | `lessons[].vocabIdx` (posição em `unit.vocab`); `lessonIndexForVocabIdx` (`shared/core/exercicios-licao.js`) |
| Id do cartão | `u{k}` (reverso `u{k}-b`), `studyItemCardId` em `shared/study-trail-model.js` |
| Trilha refeita | chaves `k` congeladas; `fr/curriculum-changes.js` (`STUDY_KEY_MERGES`, `STUDY_RETIRED_KEYS`, hoje vazios); `applyStudyKeyChanges`; livro-razão `fr/published_ids.json` + `tests/curriculo-ids/` |
| Áudio | `fr/audio-manifest.js` (texto literal → mp3), tocado por `shared/core/voz.js` |
| Progresso | tabela `progress` (`data` jsonb), um bloco por curso (`frances`, `frances@en`), gravado por `saveState` (`shared/auth.js`); nada de progresso no localStorage |
| Menu Revisão | `renderReviewModeSelect` (`shared/core/revisao-decks.js`): cartões `mode-card-speed`, `mode-card-hard`, `mode-card-match` |
| Abrir modo | `openReviewSession` (`shared/core/quase-iguais-simples.js`); rota `#/review/<modo>` com lista fechada em `shared/router.js` |
| Combinar | `renderMatchSizePicker`, `startMatchGame` (`exercicios-licao.js`), `onMatchTileClick` (`quase-iguais-textos.js`, com tela final própria), `renderMatchGame` (`quase-iguais-chaves.js`) |
| Diferenças por idioma | `LANG_HOOKS` (`fr/lang-hooks.js`, `pt/lang-hooks.js`, contrato em `shared/core/lang-hooks-contrato.js`); `familiaLatina` existe no fr e no pt, não no zh |
| Site pt | `pt/index.html` gerado do fr por `scripts/gerar-pt-index.py` (remove só Conjugação, Desafios, Ditados e Metas); `pt/content.js` com `UNITS = []` |
| Eventos | `trackEvent` (`shared/analytics.js`) → `usage_events` (insert do dono, leitura só admin); espelho GA4 por lista fechada (`shared/consent.js`) |
| Central (Visão Geral) | `shared/admin-overview.js` / `admin-overview-ui.js`; RPCs `admin_overview_stats`, `admin_overview_engagement_4w` etc. (só `is_admin()`); filtros `p_scope` (`mine`/`others`/`all`), `p_language`, `p_days` |
| Ficha do aluno | `shared/teacher-students-ui.js`; Atividade pela RPC `get_teacher_student_overview` (exige vínculo ativo); rótulos em `STUDENT_PANEL_ACTIVITY_NAMES` (`shared/admin-students.js`, lista fechada) |
| Perfis | aluno = vínculo ativo em `teacher_students`; ficha sem conta em `review_bank_students`; papéis em `account_roles`/`role_permissions`; `is_admin()` no banco |
| Premium | `permission_catalog` + `role_permissions` (Admin > Planos); `planCan()` no cliente; padrão `conj_games` (migration 116) com `CONJ_GAMES_PAYWALL_ENABLED = false` |

## B. Inventário quantitativo do francês

Trilha: 30 unidades, **todas A1** (A2 existe em `LEVELS`, sem unidades: "Em breve"); 20 unidades com vocabulário e 10 de
gramática; **204 itens** de vocabulário (19 unidades com 10 itens, A1-10 com 14). Nenhum item retirado.

Classificação dos 204 itens: palavra isolada 61; artigo + 1 palavra 87; artigo + expressão 12; masculino/feminino com
barra 10; só hífen 4; expressão sem artigo 30. Repetidos exatos: manger (A1-5, A1-6), hier (A1-7, A1-20), français /
française e brésilien / brésilienne (A1-2, A1-9).

Normalização usada: minúsculas, sem acento (ç → c), œ → oe, só letras a-z.

**Piscina usada (palavra solta, ou solta depois de tirar o artigo):**

| Letras | Ocorrências | Únicas | Repetidas | Com acento/ç | Com œ | Só por tirar artigo |
|---|---|---|---|---|---|---|
| 3 | 12 | 12 | 0 | 2 | 0 | n/d |
| 4 | 36 | 35 | 1 (hier) | 9 | 1 (œuf) | 20 |
| 5 | 35 | 35 | 0 | 5 | 1 (sœur) | 21 |
| 6 | 27 | 26 | 1 (manger) | 4 | 0 | 15 |
| 7 | 23 | 23 | 0 | 4 | 0 | 17 |
| 8+ | 13 | 13 | 0 | 5 | 0 | n/d |

Sem tirar o artigo, sobram só 15 / 14 / 11 / 6 palavras de 4 / 5 / 6 / 7 letras.

Fora do vocabulário ensinado, frases, diálogos e exemplos da trilha têm mais palavras únicas que não são item de
vocabulário (4 letras: 65; 5: 66; 6: 53; 7: 39), com verbos conjugados e nomes próprios. Não entram no jogo.

Listas (✱ = entrou por tirar o artigo):
- **4 letras (35):** être, pays✱, zéro, deux, père✱, mère✱, fils✱, mari✱, pain✱, café✱, lait✱, midi✱, soir✱, hier, mois✱,
  date✱, gare✱, près, loin, robe✱, cher, cent, œuf✱, vélo✱, tête✱, main✱, pied✱, bleu, vert, noir, joli, sous, lire,
  film✱, déjà.
- **5 letras (35):** salut, merci, trois, vingt, avoir, frère✱, sœur✱, fille✱, femme✱, pomme✱, boire, heure✱, matin✱,
  lundi, mardi, place✱, musée✱, pâtes✱, sucre✱, litre✱, hiver✱, train✱, métro✱, arrêt✱, rouge, jaune, blanc, grand,
  petit, salon✱, porte✱, table✱, lampe✱, sport✱, jouer.
- **6 letras (26):** pardon, France✱, Brésil✱, manger, dormir, minuit, demain, taille✱, trente, viande✱, poulet✱, salade✱,
  gramme✱, soleil✱, billet✱, ventre✱, malade, fièvre✱, gentil, maison✱, chaise✱, canapé✱, devant, cinéma✱, danser, sortir.
- **7 letras (23):** bonjour, bonsoir, combien, famille✱, parents✱, fromage✱, poisson✱, semaine✱, janvier, hôpital✱,
  magasin✱, légumes✱, dessert✱, automne✱, voiture✱, prendre, station✱, médecin✱, chambre✱, cuisine✱, fenêtre✱, musique✱,
  chanter.

Quase elegíveis (aproveitados pela regra do léxico): kilo (de "un kilo (de)"), lever (de "se lever"), appeler, sentir,
anglais e italien (dos itens com barra, 7 letras).

## C. Distribuição por unidade (palavras únicas novas; acumulado 4/5/6/7 na ordem da trilha)

| Unidade | 4 | 5 | 6 | 7 | Acumulado |
|---|---|---|---|---|---|
| A1-1 | 0 | 2 | 1 | 2 | 0/2/1/2 |
| A1-2 | 2 | 0 | 2 | 0 | 2/2/3/2 |
| A1-3 | 2 | 3 | 0 | 1 | 4/5/3/3 |
| A1-4 | 4 | 4 | 0 | 2 | 8/9/3/5 |
| A1-5 | 3 | 2 | 1 | 2 | 11/11/4/7 |
| A1-6 | 2 | 2 | 2 | 0 | 13/13/6/7 |
| A1-7 | 3 | 2 | 1 | 2 | 16/15/7/9 |
| A1-8 | 3 | 2 | 0 | 1 | 19/17/7/10 |
| A1-9 | 0 | 0 | 0 | 0 | 19/17/7/10 |
| A1-10 | 3 | 0 | 2 | 1 | 22/17/9/11 |
| A1-11 | 1 | 2 | 3 | 2 | 23/19/12/13 |
| A1-12 | 0 | 1 | 1 | 0 | 23/20/13/13 |
| A1-13 | 0 | 1 | 1 | 1 | 23/21/14/14 |
| A1-14 | 1 | 3 | 1 | 3 | 24/24/15/17 |
| A1-15 | 3 | 0 | 3 | 1 | 27/24/18/18 |
| A1-16 | 4 | 5 | 1 | 0 | 31/29/19/18 |
| A1-17 | 0 | 2 | 1 | 3 | 31/31/20/21 |
| A1-18 | 1 | 2 | 3 | 0 | 32/33/23/21 |
| A1-19 | 2 | 2 | 3 | 2 | 34/35/26/23 |
| A1-20 | 1 | 0 | 0 | 0 | 35/35/26/23 |

| Comprimento | ≥10 a partir de | ≥20 a partir de | ≥30 a partir de |
|---|---|---|---|
| 4 | A1-5 | A1-10 | A1-16 |
| 5 | A1-5 | A1-12 | A1-17 |
| 6 | A1-11 | A1-17 | nunca (máx. 26) |
| 7 | A1-8 | A1-17 | nunca (máx. 23) |

## D. Qualidade pedagógica (palavras de 4 a 7 letras)

| Dado | Situação |
|---|---|
| Tradução pt-BR e en | 100%, mas do item inteiro ("a irmã", "grande / alto"), não da palavra solta. |
| Definição | **não existe** campo de definição na trilha. |
| Frase de exemplo | 116 de 119 têm frase da trilha com a palavra (sem frase: être, près, bleu). Algumas frases têm o marcador `{nome}`. |
| Áudio | 119 de 119 têm mp3 do item com artigo ("la sœur"); da palavra solta, só 46. |

Palavras que pedem cuidado: nomes próprios (France, Brésil); transparentes para quem fala português (zéro, dormir, café,
métro, cinéma, gentil, légumes) e quase iguais (pays, date, musée, hôpital, salade, litre, porte, film); só no plural
(pâtes, légumes, parents); œ (sœur, œuf).

Achados das dicas: a frase de exemplo e, nas palavras transparentes, a tradução entregam a resposta (resolvido pelas
decisões da Parte 1).

Também: as opções erradas da múltipla escolha da lição saem de todo o `unit.vocab` (`buildVocabWordExercise`), então
palavras de lições ainda não feitas podem aparecer na tela como opção antes de serem ensinadas.

## E. Registro do que o aluno já viu

- A apresentação da palavra (`renderBlockIntroCard`, `shared/core/trilha-licao.js`) só marca `acq.introduced[idx] = true`
  na memória da página; não há salvamento nesse momento e a marca se perde ao recarregar.
- Gravado no servidor: lição concluída (`unitProgress[id].lessonIdx`, marca `released` no cartão), acerto ou "Já sei"
  (`reps > 0`, `firstLearnedDate`, salvo a cada exercício), erros por posição (`lessonMisses`, apagado ao concluir a
  unidade), unidade concluída (`completed`, `completedVia: 'lessons' | 'skip_test'`).
- Todos os cartões da trilha nascem ao carregar a página com `reps: 0`: a existência do cartão não prova nada.
- Critério do Combinar (`isCardLessonCompleted`): cartão `released`, ou unidade concluída (inclusive pulada), ou lição da
  palavra já concluída; a lição em andamento não conta.
- `unitSeenContent` / `unitSeenContentNow` (`trilha-licao.js`, hoje só usado no zh) já juntam lição concluída + evidência
  (`reps > 0`) + apresentação da sessão atual.
- O "já vi" é por curso (bloco `frances` ≠ `frances@en`).
- Para sobreviver à trilha refeita: guardar pela chave `k` (ou pela palavra, como decidido no léxico), nunca pela posição.

## F. Português

Registro `pt`: `appKey: "portugues"`, só curso `en` (beta), `modules: []`; `pt/content.js` com `UNITS = []`;
`pt/lang-hooks.js` copia os ganchos do fr, com `familiaLatina: FamiliaLatinaIdiomas.pt`, e não tem gancho de vocabulário.
Hoje o pt só tem cartões da professora e cartões próprios (sem chave `k` nem lição). Nenhuma auditoria de vocabulário pt
foi feita (não existe trilha).

## G. XP, Central e perfis

- XP (`.claude/rules/xp.md`): Revisão 0/2/4/8; trilha 1-2 por exercício e 4 por lição; Desafios só na 1ª conclusão;
  Missões +30 por dia. O Combinar dá `addXP(2)` por par (número solto, sem proteção contra repetição, e não está descrito
  em `xp.md`); Jogos da Conjugação não dão XP. Gravação: `STATE.xp` no progresso + `weekly_xp` (leitura pública). Servidor
  (migration 152): teto de 8.000 por semana e idioma e alerta "XP fora do normal"; não valida por atividade.
- Missão `matchGame1` (fr, zh, pt) lê `STATE.daily.matchGamesPlayed`; cópia da lógica no `notification-cron`.
- Visão Geral: só admin; `_is_study_event` (146/172) é a lista do que conta como dia de estudo (recriar por migration
  nova para incluir o jogo).
- Ficha do aluno: Atividade vem de `usage_events` filtrado pela RPC da 173 (tipos `lesson_start`, `lesson_complete` etc.;
  `meta` reduzido a algumas chaves).

## H. Combinar, menu e compartilhamento

- Fluxo do Combinar: cartão do menu → `openReviewSession('match')` → escolha de 5/8/10 pares → `startMatchGame`
  (`trackEvent('lesson_start','match_game')`) → ao fim: `registerStudyToday`, `registerDailyMatchGame`,
  `trackEvent('lesson_complete','match_game',{pairs})`, recorde de tempo, `saveState`.
- Pool do Combinar: `eligibleReviewPool()` (herda os filtros de origem e tag da Revisão), `projectStudyWordsToA`,
  `hasPlainFrontBack`; mínimo 10 palavras.
- Modo novo precisa: entrar na rota (`shared/router.js`), ter ramo próprio em `openReviewSession`, container próprio,
  entrar em `COMPLETION_SCREEN_SELECTOR` (`shared/toast.js`), em `STUDENT_PANEL_ACTIVITY_NAMES` e nos rótulos do analytics.
- Teclado: não existe teclado virtual de letras; existe o seletor de acentos (`frAccentPickerHTML`,
  `shared/core/familias/latina-licao.js`), acessório de um campo de texto.
- Cores: `--success-fill` (verde com branco) serve para o "certo"; não há token de amarelo nem de cinza para fundo com letra
  (`--grade-fill-hard` com branco tem 2,6:1; `--medal-gold` é de medalha; `--disabled-fill` é de botão desativado).
- Teste de nivelamento: `teste-de-nivelamento-fr/` e `-pt/` são só moldura (iframe) de um Google Apps Script; o envio à
  professora acontece lá, fora do repositório. Nada reaproveitável.
- Compartilhar no site: `friendsInviteAction` (`shared/friends.js`: `navigator.share`, depois copiar, depois prompt); links
  de WhatsApp (`wa.me`) em `mural.js`, `teacher-invites.js`, `teacher-roster.js`.
- Testes que seguram o menu: `tests/deck-browser/test_playwright.js` (3 cartões), `tests/revisao-proposta-a/`, `tests/k2f/`,
  `tests/k2i/`, `tests/k2j/`, `tests/combinar-audio/`, `tests/paridade-sites/`, `tests/pt-sem-trilha/`.

## I. Fontes para a Palavra do dia (pesquisa na internet, 2026-12-11)

Nada aqui é aconselhamento jurídico; conferir a licença no arquivo baixado antes de importar.

| Idioma | Fonte | Licença | Observação |
|---|---|---|---|
| fr | Lexique (lexique.org) | CC BY-SA 4.0 (confirmada para o 4.x; o 3.83 só por terceiros) | frequência, lema, classe gramatical; sem definição |
| fr / pt | Wiktionary (Wiktextract, kaikki.org) | CC BY-SA 4.0 | única fonte grátis de definições; pede crédito com link e licença igual no texto adaptado |
| fr / pt | Tatoeba | CC BY 2.0 FR (parte CC0) | frases de exemplo com tradução |
| pt | `fserb/pt-br` (lista do autor do Termo) | MIT | 145 mil palavras com frequência; sem classe gramatical |
| pt | VERO (LibreOffice pt_BR) | LGPL / MPL | lista ortográfica grande e suja; exige curadoria |
| evitar | OpenSubtitles (hermitdave), `ptbr-wordlist`, Linguateca, listas dos clones (Le Mot, Sutom, Termo, Letreco) | direitos incertos ou sem licença | não usar |

O Wordle original (New York Times) só existe em inglês; a lista dele tem direitos autorais e não deve ser copiada.

Arquivo derivado de fonte CC BY-SA (lista filtrada) publicado no repositório público: licenciar o arquivo em CC BY-SA 4.0,
com `LICENSE`/`ATTRIBUTION` ao lado e o que foi alterado.
