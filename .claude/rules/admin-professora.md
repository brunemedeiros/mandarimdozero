---
paths:
  - "shared/admin-*.js"
  - "shared/student-metrics.js"
  - "shared/teacher-*.js"
  - "shared/support-materials-view.js"
  - "shared/friends.js"
  - "shared/leaderboard.js"
  - "shared/notification*.js"
---

# Painel de Admin, professora/alunos, social

Histórico: `docs/historico/02-*`, `03-*`, `11-*`.

- Dois painéis: **Admin** (`#view-admin-badges`: Visão Geral, Analytics, Notificações, Reports, Planos, Privacidade; a aba Badges saiu em 2026-11-24 e a Visão Geral, Central de Controle, abre primeiro; sem Tags, que se editam no cartão/Deck) gate
  `isAdminUser()` + Admin Mode; **Professora** (`#view-teacher-panel`, `shared/teacher-panel.js`: Alunos | Cartões | Mural | Aulas | Materiais desde
  2026-11-10; o Mural não tem mais a aba Pessoas desde 2026-11-30: Início + menu Turmas | Alunos; Aulas tem as abas internas Aulas | Calendário | Para conferir (N), com Notion e Google Agenda em
  Para conferir; atalho da ficha do aluno marca `ADMIN_CLASS_LOGS_STATE.fromFicha` e abre só as aulas dele) gate `isTeacherUser()` (papel, `shared/permissions.js` + RPC `my_permissions`), nunca o Admin Mode.
- Papéis/permissões vêm do banco (075/076: `account_roles`, `role_permissions`); a tela só esconde, quem barra é RLS/RPC.
  Dar/tirar plano só pelas RPCs `admin_grant_role`/`admin_revoke_role` (UPDATE direto em `profiles.plan_tier` falha).
- Aba **Alunos** (Design System novo): quadro geral com situação (Em dia 0 a 3 dias, Atenção 4 a 6, Parado 7+) e ficha em página própria; peças HTML em `shared/teacher-students-ui.js`, dados e eventos em `shared/admin-students.js`. Vincular direto (janela) é só da admin; a professora convida pela seção "Convidar aluno" (`shared/teacher-invites.js`, DS: busca, link, pendentes; confirmações pelo `PainelUI.confirmar`). Ficha tem o bloco "Aulas" (171, RPC `teacher_student_classes_summary`: aulas feitas, presença, homework, próxima aula, Meet e caderno; aula de turma só desde a entrada da aluna; histórico 44) e Decks do aluno em árvore; `fetchStudentPanelData`/`renderStudentPanelHTML` alimentam o Analytics do perfil público. Remover vínculo usa `PainelUI.confirmar` e arquiva a ficha. Cadastro de alunos (173, `shared/teacher-roster.js`): abas Com conta | Ainda sem conta | Ex-alunos, "+ Novo aluno", link de convite por ficha (`teacher_card_invite_link`, uso único, liga a conta à ficha ao aceitar) e "Editar ficha"; o Banco de Revisão não cadastra mais aluno. Testes: `tests/painel-alunos/`, `tests/k10/`.
- Aba **Aulas** (aba do painel; `ADMIN_CLASS_LOGS_STATE.scope` ficou sem uso desde que saiu do Mural): `shared/admin-class-logs.js` (calendário, Presença, Notion, link de agenda); "Para quem" (Alunos + Turmas; fechada com os nomes quando já há alguém escolhido), Nova aula e Aulas registradas em caixas do Design System iguais à do Notion (`shared/aulas-painel.css`, 2026-11-09/10). Ex-aluna (sem vínculo ativo, com vínculo antigo, Banco ou aula registrada: `_teacher_had_student`, 133) entra só no histórico, sem aviso no Mural, pelo Notion e pelo Google Agenda; ex-aluno sem conta = aluno do Banco arquivado (aula com `bank_student_id`, 138, só pelo Google Agenda). Aulas registradas (todos) e Calendário mostram as aulas de ex-alunos com "(ex-aluno)". A versão antiga da branch `claude/aulas-design-system` ficou superada.
- Aba **Cartões** (Design System novo): abas Criar cartão / Cartões criados; com a permissão `review_bank` a aba se chama "Banco de Revisão", abre no Banco (visual antigo) e tem as pílulas Alunos | Visão geral | Manual de anotações | Cartões avulsos (`#admin-cards-subnav`, `TEACHER_PANEL_STATE.cardsSub` 'bank'/'cards', 2026-12-10); a tela de cartões é a pílula "Cartões avulsos". HTML em `shared/teacher-cards-ui.js`, dados e eventos em `shared/admin-flashcards.js` (ganchos `data-*` preservados; testes fase-g/h/i usam `tests/painel-cartoes/helpers.js`). Testes: `tests/painel-cartoes/`.
- Aba **Material de apoio** (Design System novo): lista por mês de envio + formulário ao lado; envio a várias pessoas = 1 linha por aluno, agrupadas na tela (`tmtGroupMaterials`); editar/apagar vale para o envio todo; editar não troca o arquivo; link só vira href se for http(s) (também na vista da aluna). HTML em `shared/teacher-materials-ui.js`, dados e eventos em `shared/admin-support-materials.js`. Testes: `tests/painel-materiais/`.
- **Visão Geral** (Central de Controle, só admin; `docs/central-de-controle-plano.md`): peças `shared/admin-overview-ui.js`, dados `shared/admin-overview.js`, CSS `shared/admin-overview.css`; números do banco pelas RPCs da 146 (`admin_overview_stats`/`admin_overview_reviews`, dia em São Paulo, admin e professora fora das contas); a Situação reaproveita `studentLoadRows`/`tsuRowData` da aba Alunos (nunca refazer em SQL). Bloco Engajamento com seletor "7 dias | 4 semanas" (o 7 dias vem da 146; o de 4 semanas, 4 faixas 0/1-5/6-13/14+, vem da RPC `admin_overview_engagement_4w` da 172, buscada só ao escolher). Caixa "Precisa de você" e luzes das rotinas (Fase 2, RPC `admin_attention_summary` da 160): busca à parte e independente dos filtros, falha = caixa some; o servidor manda só códigos (a tela traduz); atalhos só gravam o estado da aba de destino (`TEACHER_PANEL_STATE`, `ADMIN_CLASS_LOGS_STATE.view`, `ADMIN_REPORTS_STATE.statusFilter='open_unanswered'`) e trocam de aba. Rotina nova agendada no pg_cron aparece sozinha pelo nome; para ganhar nome traduzido e registro próprio, entra no mapa da 160. Testes: `tests/central-de-controle/`.
  "Escrever lembrete" (162/163, Edge Function `admin-send-reminder`, `shared/admin-reminder*.js`, página `sair-lembretes/`): botão só em Nenhum e Parado de Meus alunos; Português desde a 175 (2026-12-10: texto A, sem cartões da professora, fica desativado com `no_cards`; C sem "lição" em `REM_DRAFTS.en.bySite.pt`); rascunhos A/B/C no idioma do site da ALUNA (não passam por t()); quem decide se pode é `admin_reminder_claim` (trava, 1 por 7 dias, 15 por dia, e-mail `reengajamento` ligado); e-mail da aluna nunca vai à tela. Testes: `tests/lembrete-professora/`.
- **Painel de Admin** (Design System novo, 6 abas): navegação em `shared/admin-panel.js`; cada aba tem peças de HTML `shared/admin-<aba>-ui.js` (dado -> string, testadas em Node) e controlador `shared/admin-<aba>.js` (dados, eventos delegados). Analytics ainda divide cálculos em `admin-analytics-calc.js`. Janelas são `<dialog class="p-dialogo">` montadas pela tela (nada de modais no index.html); apagar/tirar acesso/enviar e-mail usam `PainelUI.confirmar`. Admin Mode só no botão 🔒 do topo. Manter `data-admin-section`, `#view-admin-badges` e `isAdminUser` (testes antigos). Testes: `tests/painel-admin/` (harness com banco em memória). Analytics busca em páginas de 1000 (teto 50000 eventos, 10000 técnicos) e Reports tem teto de 200: os dois avisam na tela quando cortam.
- **Código dos painéis só ao abrir** (dona, 2026-12-12; Etapa 3 da abertura mais leve): os arquivos do Painel da professora e do Admin
  NÃO ficam no `index.html`; `shared/painel-carregador.js` baixa a lista `ARQUIVOS_PAINEL` (na ordem) só para professora/admin. Arquivo novo
  de painel entra nessa lista (nunca no `index.html`); peça que a aluna também usa fica num arquivo que continua no `index.html`
  (ex.: `shared/cartao-tipos.js`). Tela de painel chamada de fora do painel espera `quandoPainelPronto()`/`comPainel()`/`garantirPainel()`;
  teste que chama função do painel faz `await page.evaluate(() => garantirPainel())` ANTES de trocar funções por versões falsas. Guarda: `tests/i18n-painel/`.
- Visual dos painéis: classe `.panel-view` (seletor `.deck-topbar`, títulos `.panel-h`/`.section-label` sem caixa-alta).
- Vínculo professora↔aluno é por idioma (`teacher_students`, `status='active'`); remover vínculo nunca apaga progresso.
- Leitura de progresso de outra conta só por RPC `security definer` com checagem de vínculo (059, 070).
- Um aluno tem no máximo 1 professora ativa por idioma (índice único parcial da 077). Professora convida (busca ou
  link, `shared/teacher-invites.js`) e o aluno aceita; só a admin vincula direto; o aluno não sai sozinho.
- Badge de aluno é por professora (`badge_catalog.teacher_id`) e acompanha o vínculo ativo pelo trigger da 077:
  nunca dar/tirar esse badge pelo cliente.
- Telas com seleção de alunos: seleção pode ficar vazia, filtro por idioma ativo, busca por nome/@usuário.
- Notificações: categorias em `notification_rules`; novas categorias precisam decidir se aparecem na matriz de
  Configurações > Notificações.
- Sino da professora (108, `shared/teacher-panel.js`): aviso sobre aluno = `notifications.audience='teacher'` (gatilho: categoria
  `supervisao` ou aba `teacher-mural`/`teacher-panel`), de qualquer idioma; o sino do topo filtra `audience<>'teacher'`.
  Aviso novo para a professora: frase nova também em `_teacher_notice_params` + chave `panel.tbell.ev.*`. Doc: `docs/historico/20-*`.
- Banco de Revisão (`shared/review-bank*.js`, permissão `review_bank` do plano Professora, migrations 081 a 086): aluno do Banco
  (`review_bank_students`) existe com ou sem conta; só `linked_student_id` (conta com vínculo ativo, mesmo idioma) gera cartão em
  "Cartões da professora". Aprovar = RPC `approve_review_bank_item` (atômica, 1 cartão por item); cortar arquiva, nunca apaga.
  Item sensível ou com "Para conferir" nunca vira cartão sozinho. Doc: `docs/historico/15-auditoria-banco-revisao.md`.
- Mural (087, `shared/mural.js`): turmas (`classrooms`) e murais individuais; tabelas sem policy, tudo por RPC `mural_*`.
  Estilo Classroom (121, CSS em `shared/mural-classroom.css`): sem abas desde 2026-11-30 (pílula Início com resumos e um cartão por turma/aluno individual; menu único Turmas | Alunos; no mural da turma, caixas Pessoas (menu de múltipla escolha), Link da turma e Apagar; nome pelo ✏️ da capa; teste `tests/mural/`), capa (cor/foto só a
  professora, `mural_set_cover`), avisos automáticos `kind` lesson/material (texto lido ao vivo por `_mural_ref`, sem editar).
  Aluno só vê com vínculo ativo; recado "só para um aluno" exige o aluno na turma. Anexos no bucket privado `mural`
  (`<professora>/<autor>/<arquivo>`), lidos por link assinado; apagar post devolve os caminhos e o app limpa o Storage.
- Ranking da turma (124, `shared/leaderboard.js`): aba Turma só para quem está numa turma (vínculo ativo) ou é a professora dela;
  RPCs `classroom_ranking_rooms`/`classroom_leaderboard` (XP da semana no idioma da turma; professora vê sem entrar). Teste: `tests/ranking-turma/`.
- Aulas (094, `shared/teacher-class-logs.js`, `admin-class-logs.js`): Presença = rótulo da professora (`class_attendance_labels`,
  9 cores do Notion, seletor no próprio campo como no Notion, sem seção separada; arquivar em vez de apagar), Competências = lista fixa `CLASS_LOG_SKILLS`. Aula de turma = 1 linha com
  `classroom_id` e sem aluno; turma com aula registrada não se apaga (FK restrict). Aluno lê por `get_my_class_log_entries`.
- Calendário (101): horário opcional + duração + `time_zone` de quem registrou; mostrar sempre no fuso de quem vê
  (`classLogViewerSlot`). Grade do mês comum a professora e aluno: `classCalendarHTML` em `shared/teacher-class-logs.js`.
  Duração = seletor 30 min a 5h (`CLASS_LOG_DURATIONS`). Link de agenda (103): `class_calendar_feed` + Edge Function
  `class-calendar-feed` (verify_jwt false; senha de 16 caracteres, 107); o feed nunca leva Anotações nem Observações.
  Endereço bonito `agenda.profbrune.com.br/<senha>` via Netlify (`infra/agenda-netlify`), ligado por `CALENDAR_FEED_HOST`.
- Google Agenda → site (117, `shared/google-calendar.js`, Edge Function `google-calendar`): só LÊ o Google, nunca escreve.
  Reconhece o aluno pelos "nomes na agenda" do Banco, e-mail do convidado ou regra aprendida; aula do Google tem horário travado
  no site (`google_event_ref`). Ida e volta é decisão futura da autora; não escrever no Google sem ela pedir.
- Notion -> site (128, `shared/notion-sync.js`, Edge Function `notion-sync`): só LÊ o Notion. Linha casa com a aula do mesmo aluno/turma e
  dia (ou cria); de antes da ligação fica "para aprovar" (aprovar não gera aviso: `app.mural_skip`). Plano: `docs/notion/plano-conectar-notion.md`.
- Ligar Google Agenda/Notion (156): a volta do login só guarda uma pendência; o site confirma com a sessão logada (ação `confirm`,
  mesma conta, 15 min, uso único). Nunca voltar a gravar a ligação direto no `callback`. Teste: `tests/oauth-confirmar/run.sh`.
- Rotina automática do Banco (`supabase/functions/review-bank-agent`, migrations 089, 090 e 097 a 100): a tarefa da madrugada só INSERE itens/recaps de alunos
  com `agent_managed = true` e gera cartões pelo mesmo motor do site; `engine.generated.mjs` é GERADO (`node scripts/build-review-bank-agent.js`,
  nunca editar à mão). Mudou `shared/review-bank*.js` ou o motor de cartões: regerar, rodar `tests/banco-revisao/test_agent_core.js`, novo deploy.
  Doc: `docs/historico/18-rotina-automatica-banco.md`.
