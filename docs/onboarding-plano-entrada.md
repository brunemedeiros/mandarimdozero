# Plano de estudo na entrada (onboarding)

Origem: vídeo de @gabrielbuzzi sobre os 5 elementos de um onboarding (`docs/ideias-onboarding.md`). Decisões da autora em
2026-11-28 e 2026-12-04. Grátis x Premium: **tudo grátis**.

## O que a conta nova vê

Depois do cadastro e de "Você já sabe algo de francês?" (o chinês não tem essa pergunta), três telas novas em `index.html`:

1. **"O que mais te trava no {idioma}?"** (`gate-plan-blocker`): Não sei por onde começar, Esqueço o que aprendo, Travo na
   hora de falar, Falta tempo. Link "Pular" (segue sem plano, como era antes).
2. **"Quanto tempo por dia você quer estudar?"** (`gate-plan-time`): Uns 5 minutos (1 lição + revisão por dia), Uns 10
   minutos (2 lições + revisão), 15 minutos ou mais (3+ lições + revisão). "Pode mudar depois, em Perfil > Minhas metas."
3. **"Seu plano está pronto!"** (`gate-plan-ready`): meta do dia, uma frase que responde à trava e a 1ª lição. Botão
   "Começar a primeira lição" abre o curso já dentro da lição 1 (só se a pessoa ainda não começou nada; quem escolheu
   "Já sei o básico" vê antes a oferta do Teste de Nível).

Barra "Seu plano · N de 3" com Voltar nas telas 2 e 3. Inglês completo (nada em português). Alunas convidadas pela
professora também passam (o convite leva à entrada).

## Decisões da autora

- Pergunta em minutos, meta guardada em **lições** (decisão antiga do Plano de estudo, `shared/wizard.js`), e toda meta
  diária é **lição nova + revisão** (2026-12-04): uma lição leva menos de 5 minutos, a revisão completa o tempo.
- **Revisão feita no dia** (opção 2): pelo menos um cartão revisado hoje, ou nada para revisar hoje (mesma fila do
  "Estudar tudo (N)"). Conta nova sem cartões já tem a revisão marcada.
- **Curso sem trilha (o /pt) pula as telas.** Quando o pt ganhar trilha, basta pôr `firstLesson` nos cursos dele no
  registro: o plano aparece igual aos outros, sem outro ajuste.
- Minhas metas passa a dizer "1 lição + revisão por dia" (e 2, 3+).
- O botão da entrada continua azul em todos os cursos (a entrada é a mesma página para todos).

## Como funciona (código)

- `languages/registry.json`: `courses.<idioma do site>.firstLesson` (título da 1ª unidade naquele idioma do site). Sem ele o
  plano não aparece. O teste confere que é igual a `UNITS[0].title` do conteúdo.
- `index.html` (`askStudyPlanThenProceed`, chamado por `finishCoursePick`): guarda no aparelho `onboarding-plan`
  (`{appKey, goal, blocker, startLesson, at}`); "Pular" não guarda nada.
- `shared/wizard.js`: `applyOnboardingPlan` grava `studyGoal.dailyLessonsGoal` e `studyGoal.blocker` no curso certo, uma
  vez, sem trocar uma meta já escolhida; plano de outro curso fica no aparelho para ele; plano com mais de 3 dias é jogado
  fora. `renderDailyGoalChip` desenha a **Meta de hoje** com duas partes (📘 Lição N/M e 🔁 Revisão); `dailyReviewDoneForGoal`.
- `shared/auth.js` (`applyPendingOnboardingPlan`): chama o de cima depois do progresso lido e abre a 1ª lição.
- CSS das duas partes: `shared/meta-diaria.css` (ligado em fr, zh e pt).
- A trava (`studyGoal.blocker`) ainda só muda a frase da tela 3; fica guardada para uso futuro.

Teste: `node tests/onboarding-plano/test_playwright.js` (152 verificações com `SHOTS=`, entrada fr/zh x pt-BR/en x claro/escuro,
app, Meta de hoje, Minhas metas). O teste antigo da entrada (`tests/login-obrigatorio/test_entrada_idioma.js`) passou a pular o
plano no cadastro do chinês e na volta do Google.

## Janela de novidades (2026-12-09, pedido da autora)

- "Sua meta agora inclui a revisão" (`meta-licao-revisao-2026-12` em `shared/novidades.js`, para `todos`): desenho da Meta de hoje com
  as duas partes cheias. Só aparece para quem já tinha meta antes do plano da entrada (`studyGoal.blocker` vazio), com a Meta de hoje
  na tela, fora da lição e sem outra janela aberta; uma vez por pessoa. Chamada: `maybeShowGoalNovidade` em `shared/wizard.js`.
- Artigo da Central de Ajuda `meta-licao-revisao` (pt-BR e en, categoria Novidades), sem artigos relacionados (nenhum fala da meta).
- Teste: `tests/novidades/test_playwright.js` (seção 4b).
- Tela do tempo: "Pode mudar depois" virou uma linha solta (`.jp-dica`), sem caixa, para não parecer mais uma opção (pedido da autora).
  A mesma troca foi feita na tela "Qual idioma você quer aprender?" (Etapa 6), a pedido da autora (2026-12-10): a chave
  `gate.choose.footTitle` ficou sem uso no HTML.

## "Pular" fica gravado (2026-12-12, pedido da autora)

- Para o resumo das respostas separar quem pulou de quem ainda não chegou ao curso: "Pular" guarda no aparelho
  `{ appKey, skipped: true, startLesson: false }` e o app grava `studyGoal.blocker = 'skip'` ao abrir o curso (`applyOnboardingPlan`).
  Continua sem meta e sem abrir a 1ª lição. Não mexe em quem já tem meta ou resposta.
- Efeito colateral bom: quem pulou também não vê a janela "Sua meta agora inclui a revisão" (é conta nova).
- Contar no banco (só leitura): `progress.data -> <curso> -> 'studyGoal' ->> 'blocker'`: `start`, `forget`, `speak`, `time`, `skip`;
  vazio = conta antiga, cadastro de antes de 2026-12-12 que pulou, ou quem ainda não abriu o curso.
- Teste: `tests/onboarding-plano/test_playwright.js` (seção 2 e 5b).

## Revisão diária de 2026-12-17 (P-136 e P-143, 2026-12-22)

- P-136: a linha "Progresso de estudo" da Política (`shared/privacy-draft.js`) e da Ajuda (`ajuda/textos/politica.html`) passou a citar a
  meta do dia e as respostas do plano de estudo (tempo por dia e o que mais atrapalha). Decisão da autora: citar o dado (não parar de guardar).
  Só em pt-BR, porque a Política e a Ajuda só existem em pt-BR até o advogado fechar; levar para a versão em inglês quando ela voltar.
  Falta levar ao documento do advogado.
  **Em 2026-12-26 a autora tirou esse texto do PR da Jornada (#751), por escopo. A P-136 continua pendente e será tratada em PR próprio.**
- P-143: a janela "Sua meta agora inclui a revisão" passou a exigir conta criada antes de 2026-12-10 (`GOAL_NOVIDADE_CONTAS_ANTES_DE` em
  `shared/wizard.js`), além do `blocker` vazio. Teste: `tests/novidades/test_playwright.js`, seção 4b.
- P-138 (decisão da autora, 2026-12-22: "se não esbarra na sequência, pode fazer"): bolinhas da semana, cartão "hoje" e meta semanal da
  aba Metas passaram a pedir lição + revisão, como a "Meta de hoje". O círculo agora mostra "dias com a meta cumprida" (de 7). A revisão de
  cada dia fica no campo novo `dailyReviewLog` (por curso); dias anteriores ao 1º registro contam só as lições. A sequência (🔥) não muda
  (vem de `activityLog`/`lastStudyDay`). O lembrete (`zh.reminder.body`, usado por todos os sites) cita a revisão. Artigo da Ajuda
  `meta-licao-revisao` ganhou "Na aba Metas" e "E a sequência de dias?" (pt-BR e en). Prévia para a autora antes do PR.
- P-144 (aceito pela autora, 2026-12-22): o plano da entrada fica no aparelho (`localStorage`, 3 dias) só entre as telas e a abertura
  do curso, no mesmo aparelho, logo depois do login. Só se perde se o curso falhar ao abrir e a pessoa voltar por outro aparelho; aí ela
  entra sem meta, como quem pulou, sem perder estudo. Fica como está.
- Documento do advogado (aba Política de Privacidade) atualizado com o dado do plano de estudo em 2026-12-22.
