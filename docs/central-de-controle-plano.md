# Central de Controle (Visão Geral do Painel de Admin): plano

Pedido da autora em 2026-11-19, a partir de um anúncio do Instagram (perfil ro.guerreiro, imersão paga que ensina a fazer um app
no Lovable). O vídeo mostra a "Central de Controle" de um app de treino e alimentação. Este documento guarda o que se aproveita,
as decisões da autora e as fases. **Fases 1 e 2, o dia da semana, o lembrete escolhido pela professora e os consertos da revisão diária já estão no ar** (registro na seção 8; a Fase 3 e a Atividade recente ainda não).

## 1. O que o vídeo mostra (resumo)

- **Visão Geral**: seletor 7 / 30 / 90 dias; números (total de alunas, ativas, engajamento médio, novos cadastros); linha "Acessos ao
  longo do tempo" (acessos e alunas únicas por dia); linha "Novos cadastros" (contas por dia); rosca "Status das contas" (ativa,
  cancelada, expirada, pagamento pendente; clicar numa fatia filtra a lista); barras "Distribuição de engajamento" (Nenhum, Baixo,
  Médio, Alto, Altíssimo). A dona do vídeo diz que o gráfico de engajamento "é o ouro": a meta é levar quem está em Baixo para Alto.
- Outras telas: áreas de conteúdo com chave "Área habilitada no app" e "Novo módulo"; Desafios com datas e importação de PDF;
  Integrações com a Hotmart (compra libera o acesso; "modo teste").

## 2. O que se aproveita e o que não

| Ideia | Decisão |
|---|---|
| Visão Geral com período e gráficos | **Fase 1** |
| Distribuição de engajamento com clique que mostra quem está em cada faixa | **Fase 1** (a parte mais útil) |
| Status das contas | **Fase 1**, em dois blocos separados (ver 3.4) |
| "Precisa de você" e saúde das rotinas automáticas | **Fase 2** |
| Menu lateral único (Admin + Professora) | **Fase 3**, só depois de a autora usar a Visão Geral |
| Chave liga/desliga de cada área | Futuro (hoje são constantes no código, como `CHALLENGE_PAYWALL_ENABLED`) |
| Integração de pagamento (Hotmart/Stripe) | Futuro, junto da pendência do Stripe |
| Importar desafio de PDF | Não (Desafios seguem a skill `criar-desafios`) |
| Fazer no Lovable | Não (seria outro site, com outro login e o mesmo banco sem as proteções atuais) |

## 3. Decisões da autora (2026-11-24)

1. **Só para a admin.** A professora não vê. Grátis x Premium: tela só da admin, nada muda para os alunos.
2. **Tirar a aba Badges** do Painel de Admin ("não está sendo usada"). A Visão Geral passa a ser a primeira aba.
3. **Começar pela Fase 1.** Menu lateral só depois de usar a Visão Geral.
4. **Quem entra na conta**: seletor com as categorias juntas e separadas: **Todas as contas**, **Meus alunos** (vínculo ativo em
   `teacher_students`) e **Outras contas** (sem vínculo). Abre em Meus alunos.
5. **Engajamento** = dias com estudo nos últimos 7 dias: Nenhum = 0, Baixo = 1, Médio = 2 a 3, Alto = 4 a 5, Altíssimo = 6 a 7.
6. **Em Meus alunos, também um medidor de revisões feitas** (no período escolhido, total e por aluno).
7. **Status são duas coisas diferentes**:
   - **Situação** (Em dia 0 a 3 dias, Atenção 4 a 6, Parado 7+; a mesma regra da aba Alunos): útil já.
   - **Plano** (Grátis x Premium): importante no futuro. A autora **vai ter** cancelada, expirada e pagamento pendente quando houver
     venda; o bloco nasce preparado para receber esses estados sem refazer a tela.
8. **Badges: pode tirar** (confirmado em 2026-11-24, sabendo que "Pioneiro/a" não poderá mais ser dado à mão; os já dados ficam).
9. **"Dia com estudo" = só estudo de verdade** (lição, revisão, desafio, ditado, conjugação); abrir o site ou trocar de aba não conta.

## 4. Fase 0: levantamento (feito em 2026-11-24, só leitura)

Números da produção nesse dia: 40 contas, 15 alunos com vínculo ativo, 7 contas novas em 30 dias, 39 grátis e 1 Premium (o 1 Premium é a
própria admin: `plan_tier` espelha o papel; nenhum aluno é Premium). `usage_events` tem ~5.700 eventos desde 2026-09-07 (90 dias é leve).

- **Eventos**: tabela `usage_events` (`user_id, event_type, event_name, meta, created_at, session_id, language_app_key, device_type`).
  O Analytics baixa até 50 000 eventos para o navegador (páginas de 1000, `shared/admin-analytics.js:64-81`) e conta o dia em **UTC**
  (`analyticsDayKey`, `shared/admin-analytics-calc.js:144`): estudo às 22h de Brasília cai no dia seguinte.
- **Acessos por dia**: já calculados no Analytics (`activeByDay`, `admin-analytics-calc.js:376-392`).
- **Cadastros por dia**: não existe série; só o total (`fetchNewProfilesInWindow`, `admin-analytics.js:160-169`).
- **Situação Em dia/Atenção/Parado**: `tsuSituation` (`shared/teacher-students-ui.js:28-33`), a partir de `lastStudyDay` do progresso,
  lido pela RPC `get_teacher_student_overview` (070) **um aluno por vez** (até 5 em paralelo, `shared/admin-students.js:103-117`).
- **Revisões**: evento `review_answer` em `usage_events` (`trackReviewAnswer`, `shared/analytics.js:160-171`; origem no `meta.cardOrigin`)
  e, no Banco, `review_bank_reviews` (`via` aula/casa, `review_date`). A 070 agrega 7 e 30 dias para 1 aluno; não há contagem por dia.
- **Agregação no servidor para admin**: só existe `admin_public_deck_copy_stats` (079). Nada de contagem por dia.
- **Plano**: `profiles.plan_tier` ('free' | 'premium'), espelho de `account_roles` desde a 075 (professora e admin contam como premium).
- **Badges**: a aba só cria badges especiais e os dá à mão. Produção: "Turma da Prof. Brune" (15 contas, dado **automaticamente** pelo
  vínculo, trigger da 077: continua funcionando sem a aba), "Pioneiro/a" (2 contas, dado à mão) e "Embaixador/a" (ninguém).
  Tirar a aba **não apaga** nenhum badge já dado. `shared/admin-badges.js` continua carregado (tem `fetchAllProfiles`, usada pela aba Alunos).

## 5. Fase 1: aba "Visão Geral" (aprovada em 2026-11-24; revisada pelo revisor de planos no mesmo dia)

### 5.0 Correções da revisão (o que mudou em relação à primeira versão)
- Migration **146** (`146_admin_overview`). Escrita primeiro como 142 e depois 145: os dois números foram usados por outras conversas
  antes da publicação (`142_cards_digest_signing_key` em 2026-11-24 e `145_review_bank_merge_keep_history` em 2026-11-25). A 143 fica livre.
- **Situação não é refeita em SQL**: a regra da aba Alunos tem detalhes (bloco do curso, `_account.lastStudyDay`, data local, estado
  "Sem estudo") que divergiriam. A Visão Geral reaproveita `studentLoadRows` + `tsuRowData` (`shared/admin-students.js`), então o
  número bate com a aba Alunos por construção. São **4 estados**: Em dia, Atenção, Parado, Sem estudo.
- **Modo aula não marca "dia com estudo"**: o evento `review_answer` com `event_name='class_mode'` é gravado quando a aluna abre o
  site depois da aula (não é estudo dela naquele dia). Fica fora.
- **Revisões sem contar duas vezes**, em dois números separados (como o bloco "Desempenho (aula e casa)" do Banco):
  **Em casa** = `usage_events` `review_answer` sem `class_mode`; **Na aula** = `review_bank_reviews` com `via='aula'` e
  `source='modo_aula'`, ligada ao aluno pelo vínculo (ou membros da turma), dia por `created_at` em São Paulo. Nunca somar `via='casa'`
  (repete o "Em casa") nem linhas importadas.
- **Admin e professora ficam fora** de todas as contagens e do bloco Plano.
- O e-mail diário da 141 (`teacher-cards-digest`) usa outra regra de "parado" (qualquer evento). Registrado para não confundir.

### 5.1 Definições (fixas, testadas)
- **Dia com estudo** (função `_is_study_event`): `lesson_complete` de `vocab_lesson`, `unit_checkpoint`, `flashcard_review`,
  `speed_review`, `match_game`, `challenge`, `dictation`, `conjugation_session`, `conj_game`, `hanzi_lesson`, `hanzi_review`; e
  `review_answer` de `flashcard`, `speed_review`, `hanzi`. Fora: `tab_switch`, `lesson_start`, `technical_*`, `report_submitted`,
  `course_restart*`, `comeback_*`, `class_mode`. Só `actor_type` `user`/`student`. Dia no fuso America/Sao_Paulo.
- **Últimos 7 dias** = hoje + 6 dias anteriores (São Paulo). O engajamento usa SEMPRE os últimos 7 dias, qualquer que seja o período
  escolhido (a tela diz isso). **Engajamento médio** = média de dias com estudo. **Conta nova** (criada há menos de 7 dias) é marcada.
- **Ativas no período** = pelo menos 1 dia com estudo. **Acessos** = sessões distintas (`session_id`), como no Analytics.
- Visão Geral conta o dia em São Paulo; o Analytics ainda conta em UTC (nota na tela; alinhar o Analytics depois).
- **Idioma**: filtra os eventos; a conta entra se tiver evento, bloco de progresso ou vínculo nesse idioma; conta sem idioma só em
  "Todos". Alunos de português estudam pelo site fr (`usage_events.language_app_key` só tem `frances`/`mandarim`).

### 5.2 Banco (migration 146, Staging antes da produção; skill `migration-supabase`)
- `_is_study_event(type, name)` (imutável).
- `admin_overview_stats(p_days, p_scope, p_language)`: séries diárias com `generate_series` (dia vazio = 0; datas em texto
  `AAAA-MM-DD`), acessos, contas ativas, cadastros, faixas de engajamento com a lista de cada faixa (só `user_id`, nome, @ e números),
  contas por plano.
- `admin_overview_reviews(p_days, p_language)`: revisões Em casa e Na aula por aluno com vínculo.
- Padrão de segurança do projeto: `security definer`, `stable`, `set search_path = public`, checagem `public.is_admin()` com
  `raise exception 'not_authorized' using errcode = '42501'`, `revoke all ... from public, anon`, `grant execute ... to authenticated`,
  entradas validadas (`p_days` em 7/30/90, `p_scope` e `p_language` em lista fechada). Filtro de data com o fuso do lado da constante.
- Teste em Postgres local (padrão de `tests/banco-revisao-compartilhado/run.sh`): admin vê; não admin e anônimo recebem erro;
  `class_mode` não conta; `via='casa'` não soma; estudo às 22h de Brasília cai no dia certo.

### 5.3 Tela
- Peças `shared/admin-overview-ui.js` (dado -> HTML, teste em Node) e controlador `shared/admin-overview.js`, no Design System do
  painel. Gráficos em SVG feito à mão: `role="img"` com resumo, valores também em texto, barras clicáveis como `<button>`, cores só
  por tokens, poucos rótulos de eixo no celular. Datas montadas como `new Date(a, m-1, d)` (sem mudar de dia).
- Topo: período (7 / 30 / 90 dias), categoria (Meus alunos | Outras contas | Todas as contas), idioma.
- Números, linhas (acessos e cadastros por dia), barras de engajamento clicáveis (lista de quem está na faixa, com atalho para a ficha).
- Só em Meus alunos: Situação (4 estados, clicável) e Revisões (Em casa e Na aula, total e por aluno).
- Plano: por enquanto só números (hoje 0 Premium entre os alunos); o gráfico entra quando houver venda e os estados cancelada,
  expirada e pagamento pendente.
- Estados vazios: categoria sem contas, faixa vazia sem clique, série zerada, e falha da consulta mostra aviso (nunca "0").
- Textos em pt-BR e en (`t()`); fica em `shared/` e liga nos `index.html` de fr e zh.

### 5.4 Tirar a aba Badges
- Sai o botão `data-admin-section="badges"`; `ADMIN_PANEL_STATE`, a lista de seções e o "volta para" de `shared/admin-panel.js`
  passam a usar a Visão Geral; `is-active`/`aria-selected` vão para o botão novo (fr e zh).
- Ficam: `#view-admin-badges`, `data-tab="admin-badges"`, CSS `[data-active-tab="admin-badges"]`, `data-admin-section`, o script
  `admin-badges.js` (tem `fetchAllProfiles`, usada pela aba Alunos) e `test_badges_ui_unit.js`.
- `test_badges_playwright.js` é aposentado (a aba deixa de existir); listas de abas atualizadas nos outros testes; chaves
  `panel.tab.badges`/`admin.panel.tab.badges` conferidas no scan de i18n; cabeçalho de `admin-panel.js` e `.claude/rules/admin-professora.md` atualizados.

### 5.5 Testes e conferência
Node (peças), Postgres local (RPCs), Playwright da aba, regressão de `tests/painel-admin/`, `tests/painel-professora/` e
`tests/painel-alunos/`, capturas fr/zh × claro/escuro e celular. Na produção (com autorização), a Situação tem que bater 15/15 com a aba Alunos.

### 5.6 Respostas da autora (2026-11-24)
- **Desafios e Ditados x Situação**: por agora a tela só explica a diferença numa frase (engajamento conta Desafios e Ditados; a
  Situação usa o "último dia de estudo", que eles não atualizam). Corrigir os Desafios fica para depois, como tarefa separada.
- **"Meus alunos"** = vínculo ativo com a admin; ex-alunas ficam em "Outras contas". Confirmado.
- **Filtro "Português" fica visível.** Os alunos de português vão estudar pelo site de português quando ele existir; até lá o
  filtro mostra pouco ou nada, e a tela não esconde a opção.

## 6. Fase 2: "Precisa de você" e saúde das rotinas (aprovada e publicada em 2026-11-28)

### 6.1 Levantamento (2026-11-25, produção)
- Pendências: 12 reports abertos sem resposta (11 "novos"); 0 pedidos de alunas no Banco; 349 itens do Banco pendentes em fichas
  ativas (todos com nota "para conferir", 65 sensíveis, 338 há mais de 7 dias, 11 da última semana, 24 fichas); 8 aulas para
  conferir (5 do Notion em `approval`/`review`, 3 do Google em `review`/`cancelled` sem `skipped_at`); 0 convites vencidos.
- Rotinas (pg_cron, 8 jobs, todos "succeeded" em 7 dias): `rb-agent-nightly`, `rb-agent-sweep`, `gcal-sync`, `notion-sync`,
  `notification-cron-diario`, `teacher-cards-digest-diario`, `duo-pair-weekly`, `purge-course-restart-backups`.
  "succeeded" no pg_cron só prova que o pedido HTTP saiu; `net._http_response` guarda ~6 h e não diz a função.
- Registro próprio de cada rotina (resultado de verdade): Banco = `review_bank_agent_runs.ran_at` + `review_bank_agent_inbox`
  (`status='erro'`); Agenda = `google_calendar_connections.last_sync_at/last_error`; Notion = `notion_connections.last_sync_at/last_error`;
  e-mail de cartões = `teacher_cards_digest_log` (`status='error'`). Sem registro próprio: `notification-cron` (só rastro em
  `notification_events source='cron'`), `duo-pair-weekly` (`duo_pairing_runs`, fechada para o cliente) e `purge-course-restart-backups`.

### 6.2 Decisões da autora (2026-11-28)
1. Os 5 itens entram: reports, pedidos do Banco, itens do Banco, aulas para conferir e convites vencidos; **convites só aparecem quando houver**.
2. **Itens do Banco**: em destaque os que chegaram **nos últimos 7 dias**; o total pendente aparece pequeno ao lado.
3. **Reports**: conta os abertos **sem resposta** (`admin_reply_sent_at` vazio e status aberto).
4. **Rotinas sem registro próprio** começam com a luz "a ordem foi enviada" (pg_cron), com uma frase explicando; melhorar depois.

### 6.2b Correções da revisão do plano (2026-11-28)
- Migration **160** (159 já é `159_earned_badges_private_read`, de outra conversa). Conferir `schema_migrations` de novo antes de aplicar.
- **10 rotinas** ao vivo (entraram `oauth-pending-purge` e `purge-bank-typed-text`); limite de "atrasada" tirado do horário de cada job
  (`*/N` = 4N min; de hora em hora = 2 h; diária = 26 h; semanal = 8 dias). Job desligado = cinza. Job que não estiver no mapa entra pelo nome.
- Ordem da luz: desligada/não ligada > erro > atrasada > ok > sem informação. **Agenda**: o erro também grava `last_sync_at`, então
  `last_error` decide primeiro. **Notion**: sem ligação ou token vazio = "não ligado"; erro de reconexão = vermelho com "religar".
- **Banco em duas luzes**: "Leitura dos cadernos" (caixa de entrada da tarefa da madrugada, 1 por dia; erro nos últimos 7 dias ou parada
  há mais de 1 h = vermelho) e "Cartões da madrugada" (`review_bank_agent_runs`).
- **E-mail de cartões**: atrasada pelo cron (dia sem destinatário não grava nada); erro só na última rodada.
- **Origem da luz**: `own` (registro da própria rotina), `cron_sql` (o resultado do pg_cron é o resultado real), `cron_http` (só "a ordem foi
  enviada": hoje só os avisos diários).
- **Reports**: abertos = `novo`, `em_analise`, `confirmado`, `em_desenvolvimento`; sem resposta = `admin_reply_sent_at` vazio. Responder tira da
  contagem mesmo que continue aberto. A aba Reports ganha o filtro "Abertos sem resposta", e o atalho abre nele.
- **Itens do Banco** "da semana" = `created_at` dos últimos 7 dias (igual à mensagem da madrugada, 129); conta todas as fichas ativas da admin.
- O servidor devolve **códigos** (`reconnect`, `sync_failed`, `stuck`, `send_failed`, `disabled`, `not_connected`, `cron_failed`); a tela traduz
  (site em inglês sem português). Atalhos só gravam o estado e trocam de aba (sem corrida). Contagem `null` aparece "?", nunca "0".

### 6.3 Desenho
- **Banco (migration nova, só leitura, só admin)**: `admin_attention_summary()` devolve as 5 contagens e uma lista de rotinas
  `{key, last_run, state: ok|late|error|unknown, source: own|cron, detail}`. "Atrasada" pela frequência de cada rotina (15 min:
  mais de 1 h; de hora em hora: mais de 2 h; diária: mais de 26 h; semanal: mais de 8 dias). Leitura de `cron.*` só se o esquema existir
  (no Postgres local de teste não existe: a função não pode quebrar). Mesmo padrão de segurança da 146.
- **Tela**: caixa no topo da Visão Geral, ACIMA dos filtros e independente deles (busca à parte; falha = caixa some, nunca derruba a
  Visão Geral, como os blocos de XP e de motivos de saída). Cada item é um botão que leva à aba certa (Reports; Banco de Revisão;
  Aulas > Para conferir; Alunos). Sem nada pendente: linha curta "Tudo em dia ✓". Rotinas numa linha de luzes (verde, amarela,
  vermelha, cinza para "sem informação"), com a última vez em horário de Brasília e texto para leitor de tela (a cor nunca é a única pista).
- Textos em pt-BR e en; `shared/`, fr e zh. Grátis x Premium: só admin.

### 6.4 Luz dos avisos diários confiável (pedido da autora, 2026-11-28)
- Migration `161_notification_cron_runs`: tabela `notification_cron_runs` (só contagens, sem dado pessoal; só o service role grava; o site
  não lê) e `admin_attention_summary()` relida: a luz "Avisos e push diários" passa a usar a última rodada que TERMINOU bem; erro se a última
  rodada deu erro; "parada" se ficou começada há mais de 1 hora; "algumas contas deram erro" se terminou com erros por conta. Com a tabela
  vazia continua como antes ("só a ordem de envio").
- `notification-cron`: `cronRunStart`/`cronRunFinish` (marcas `>>> REGISTRO DA RODADA`); nunca derruba a rotina (sem a tabela, só não registra).
  Nunca grava a lista de erros (pode citar contas). Teste `tests/central-de-controle/test_cron_runs_unit.js`.
- A tabela ganha 1 linha por dia; sem limpeza por enquanto (cerca de 365 linhas por ano).
- **1ª rodada registrada conferida (2026-11-29, só leitura na produção)**: `notification_cron_runs` id 1, começou 22:00:05 UTC e terminou 22:00:24, `ok`, 44 contas lidas, 29 avisos, 0 erros; `cron.job_run_details` do `notification-cron-diario` = `succeeded`; luz `notifications` em `admin_attention_summary()` = `ok` com `source: own` (registro próprio). A v41 fica; não precisa voltar para a v40.

## 7. Fase 3: menu lateral único (depois de usar a Visão Geral)

Juntar Admin e Professora num menu lateral, como no vídeo. Só com prévia visual aprovada.

## 9. Comparação com o resumo do vídeo e próximas ideias (2026-11-29)

A autora colou um resumo automático do mesmo vídeo (catálogo de vídeos salvos). Comparação com o que já existe, para nenhuma
conversa refazer trabalho. **Não colar os pedidos 1 e 2 daquele resumo** (refariam a Fase 1 com outras regras).

| Ideia do resumo | Situação |
|---|---|
| Visão Geral com ativos, gráfico por dia e faixas de engajamento | Feita (Fase 1): 5 faixas, dias com estudo nos últimos 7 dias (decisão da autora), não 4 faixas em 4 semanas. Em 2026-12-07 a autora pediu também as 4 semanas, como opção do seletor "7 dias \| 4 semanas" (172; histórico 45) |
| Rosca de status das contas | Feita como Situação (Em dia/Atenção/Parado/Sem estudo) + Plano (Grátis x Premium) |
| Alertas e pendências | Feita (Fase 2: Precisa de você + luzes das rotinas) |
| Alunos sem revisar há 7 dias | Faixa "Nenhum" e Situação "Parado", com "Abrir ficha" |
| E-mail de lembrete para quem sumiu | Automático já existe ("sentimos sua falta" nos dias 9, 15, 20 e 30, `notification-cron`, visual Prof Brune); falta o lembrete escolhido pela professora (9.3) |
| Equipe e Permissões | Existe (075/076) |
| Atividade recente | Não existe na Visão Geral (só na ficha do aluno) — plano em 9.2 |
| Desafio mensal com datas | Não existe; é funcionalidade de aluno, projeto à parte (decidir grátis x Premium) |
| Dia da semana com mais estudo | **Feito em 2026-11-29** (9.1) |
| Webhook Hotmart / modo teste | Só quando houver venda (pendência do Stripe) |

### 9.1 Dia da semana com mais estudo (feito)
- Bloco "Em que dia da semana mais estudam" depois dos gráficos: média de pessoas que estudaram em cada dia da semana no período escolhido
  (dia de São Paulo), segunda a domingo, selo "mais estudo" no(s) dia(s) de maior média (empate = todos). Sem dado novo do banco: usa a
  série diária que a 146 já devolve (`aovWeekdayStats`/`aovWeekdayHTML` em `shared/admin-overview-ui.js`). Com 7 dias avisa que cada dia
  aparece uma vez.
- Produção, Meus alunos, 90 dias (2026-11-29): terça 1,38 por dia; quinta 1,08; sexta 1,00; segunda e quarta 0,92; sábado 0,77; domingo 0,58.
  Números pequenos (14 alunos): sinal fraco, olhar de novo com mais alunos. Os avisos diários saem às 19h de Brasília todos os dias.
  Todas as contas (sem admin/professora), 90 dias: terça 2,46; quinta 1,85; quarta 1,46; segunda e sexta 1,23; sábado 0,92; domingo 0,83.
  O bloco segue o filtro "Quem" da página (Meus alunos, Outras contas, Todas as contas).

### 9.2 Plano: Atividade recente (aguarda a autora)
- O quê: uma linha do tempo na Visão Geral com o que os seus alunos fizeram nos últimos 7 dias, **agrupada por aluno e por dia** para não
  virar ruído ("Ana: 2 lições e 34 cartões revisados · hoje"), mais marcos soltos (aceitou o convite, terminou um módulo, recomeçou o curso,
  mandou um report, conta nova).
- De onde: `usage_events` (lições, revisões, desafios, ditados, conjugação, recomeço), `teacher_students` (vínculo aceito), `profiles`
  (conta nova), `reports`. Migration nova só de leitura (`admin_overview_activity`), só admin, só "Meus alunos" no começo, até 50 linhas.
- Cada linha com "Abrir ficha". Sem texto do aluno (nunca o conteúdo do report, só "mandou um report").
- **Decisões da autora (2026-11-29)**: agrupado por aluno e por dia; seletor próprio **Meus alunos | Todos**; seletor de período próprio
  **7 dias | 15 dias | 1 mês** (no lugar de "só 7 dias"); fica logo depois do Precisa de você. Falta escolher os eventos (proposta acima).

### 9.3 Plano: lembrete escolhido pela professora (aprovado em 2026-11-29)

**Decisões da autora (2026-11-29)**: só e-mail; no máximo 1 por aluno por semana; quem desligou os e-mails não recebe; texto **B** para
aluno com cartões da professora, **A** para quem não tem. Nunca envio em massa; nada sai sem o clique em "Enviar".
Respostas da 2ª rodada (2026-11-29): Português sem botão até o site pt abrir; texto C para quem nunca estudou; "Parar de receber" com um clique (link assinado, desliga o e-mail de lembretes, que é o mesmo do "sentimos sua falta"); guardar só o assunto.
Respostas às perguntas (2026-11-29): botão do B leva à página inicial do curso; respostas da aluna chegam em `contato@` (responder-para);
botão só nas listas "Nenhum" e "Parado" (não em "Atenção").

**Dados reais (produção, 2026-11-29)**: 14 alunos com vínculo ativo; os 14 com o e-mail de "Lembretes para voltar" (categoria
`reengajamento`) ligado; 9 têm cartões da professora (`teacher_flashcards`), então 9 recebem o B e 5 o A.

**1. Onde aparece**: botão "Escrever lembrete" ao lado de cada aluno nas listas que se abrem da faixa "Nenhum" (engajamento) e da
Situação "Parado", só com o seletor em **Meus alunos** (conta sem vínculo nunca ganha o botão).

**2. A janela** (`<dialog class="p-dialogo">`, montada pela tela):
- topo: nome, idioma estudado, dias sem estudar, idioma do e-mail ("Vai em português" / "Vai em inglês") e qual texto (A ou B);
- assunto e mensagem editáveis, já preenchidos no idioma do site da aluna (`ui_lang`); o botão do e-mail não se edita;
- avisos (não travam, só informam): "Ela recebeu o automático 'sentimos sua falta' há N dias" (se foi nos últimos 3 dias);
- bloqueios (botão "Enviar" desativado com a linha `.btn-motivo` explicando): e-mail desligado em Configurações; lembrete manual já
  enviado nos últimos 7 dias (mostra a data e quando libera); conta sem e-mail;
- "Enviar" pede confirmação (`PainelUI.confirmar`) e mostra "Enviado ✓" com a data; o botão da lista vira "Lembrete enviado em DD/MM".

**3. Textos** (rascunhos aprovados; versão em inglês no mesmo PR, revisada pelo agente revisor-conteudo):
- **A** (sem cartões): assunto "{Nome}, passei para dar um oi 👋"; corpo "Oi, {Nome}! Vi que faz {N} dias que você não estuda {idioma}
  por aqui. Sem cobrança nenhuma, a vida acontece. Seu progresso está guardadinho, do jeitinho que você deixou. Que tal 5 minutinhos
  hoje? Uma revisão rápida já ajuda a não esquecer." Botão [Voltar a estudar].
- **B** (com cartões): assunto "{Nome}, sinto falta de você no {idioma}"; corpo "Oi, {Nome}! Faz {N} dias que você não aparece por aqui,
  e eu queria saber como você está. Separei uns cartões com o que vimos nas nossas aulas, eles estão te esperando na Revisão. Se a rotina
  apertou, tudo bem: até uma revisão de 5 minutos já faz diferença. Me conta se precisar de ajuda com alguma coisa." Botão [Revisar meus cartões] (era "Ver meus cartões"; trocado pela autora em 2026-11-30, igual ao e-mail de cartões novos).
- Assinatura dos dois: "Te espero lá! Brune, sua professora de idiomas" (foto, Instagram, endereço do site).

**4. Visual do e-mail**: moldura Prof Brune de `email-brand.mjs` (faixa roxa, título Anton, botão rosa, assinatura com foto), com um
tipo novo `recado` (etiqueta da faixa "RECADO DA PROFESSORA" / "A NOTE FROM YOUR TEACHER"). Botão leva a `app.profbrune.com.br/<site>/`
com UTM `utm_source=email&utm_medium=email&utm_campaign=lembrete_professora` (mesmo destino do "cartões novos"; a faixa "N cartões da
sua professora para hoje" já aparece ao entrar). Link direto para a Revisão fica como melhoria futura. Rodapé com "Parar de receber"
levando a Configurações > Notificações.

**5. Banco (migration `162_teacher_reminders`, número conferido livre em todas as branches)**:
- tabela `teacher_reminders` (id, teacher_id, student_id, language_app_key, variant 'A'/'B', status 'pending'/'sent'/'error',
  created_at, sent_at, resend_id); guarda só o registro, **não** o texto nem o e-mail; RLS ligada, nenhum acesso pelo site
  (só a função da admin e o service role);
- RPC `admin_reminder_context(p_student uuid, p_language text)` (security definer, `is_admin()` + vínculo ativo da admin):
  nome, `ui_lang`, dias sem estudar (mesma conta de "estudo de verdade" da 146), `has_teacher_cards`, `email_allowed`
  (`channels.reengajamento` contém 'email'), último "sentimos sua falta" automático, último lembrete manual, `can_send` e motivo;
- RPC `admin_reminders_recent(p_language)` para a lista mostrar "Lembrete enviado em DD/MM";
- a regra de 1 por semana é conferida no servidor (a tela só mostra).

**6. Edge Function nova `admin-send-reminder`** (`verify_jwt:true`, CORS, molde da `report-reply-send`):
- confere a admin com o token de quem chamou; relê o contexto no servidor (nunca confia no que a tela mandou sobre e-mail, idioma ou
  limite); o e-mail da aluna é lido no servidor (`auth.users`) e nunca vai para a tela;
- recebe só aluno, idioma, assunto e mensagem (limites de tamanho; texto escapado; sem HTML da tela);
- grava `pending`, envia pelo Resend (`nao-responda@`, responder-para `contato@`), marca `sent`/`error`; erro genérico para a tela;
- e-mail real só depois de deploy autorizado.

**7. Grátis x Premium**: ferramenta só da admin; para a aluna é um e-mail, igual para grátis e Premium.

**8. Testes**: SQL local (contexto, limite semanal, e-mail desligado, sem vínculo = recusado, sem login = `not_authorized`); Node das
peças da janela e do e-mail (A/B, pt e en, escapar texto, nada de português no inglês); Playwright (fr e zh, claro e escuro, celular
390 px, bloqueios e aviso); teste da função com Resend simulado; i18n.

**9. Ordem**: (1) migration e testes locais; (2) Staging; (3) tela + função + testes; (4) prévia do e-mail para a autora (A e B, pt e en);
(5) produção da 162 e deploy da função só com autorização; (6) primeiro envio real feito pela própria autora.

**Correções do revisor de planos (2026-11-29, aceitas)**:
- Limite seguro contra dois cliques: uma RPC única `admin_reminder_claim` (chamada com o token de quem clicou) faz `is_admin()`, confere o
  vínculo ativo, trava por aluna (`pg_advisory_xact_lock`), reconfere o limite e grava `pending` na mesma transação. Conta no limite:
  `pending`, `sent` e `unknown`; `error` não conta. `pending` com mais de 15 min vale como vencido. Limite = por aluna em qualquer idioma,
  7 x 24 h corridas (liberação mostrada em hora de Brasília). Teto extra: 15 lembretes por dia no total.
- Resend: erro claro = `error` (libera de novo); tempo esgotado = `unknown` (conta no limite, a tela diz "não deu para confirmar");
  cabeçalho `Idempotency-Key: teacher-reminder-<id>`; `reply_to` = `contato@`; remetente do secret `RESEND_FROM_EMAIL`; versão em texto puro.
- A tela nunca recebe o e-mail (a resposta é só `{ ok, status, sent_at }`, nada de `to`); nunca logar o endereço.
- Dias sem estudar = a MESMA conta da Situação (`lastStudyDay` do bloco do idioma, dia de Brasília), para o número da janela bater com o da lista.
- Texto B só quando a aluna tem cartão da professora visível para ela; senão A.
- Tudo da moldura (etiqueta, botão, assinatura, rodapé, nome do idioma) sai pelo `_ui_lang` lido no servidor; a janela avisa "Vai em inglês" e tem
  "Restaurar rascunho"; teste varre o e-mail em inglês atrás de português.
- Moldura: tipo novo `recado` e parágrafos (cada `\n\n` vira um `<p>`) num núcleo próprio da função (molde do `teacher-cards-digest`), sem mexer no
  `email-brand.mjs` do `notification-cron` (assim a v41 não muda). Assunto sem quebra de linha, até 120 caracteres; mensagem até 2.000.
- Tabela com `on delete cascade` nas duas contas (excluir conta não trava); RLS sem nenhuma policy; RPCs com revoke de public/anon.
- Janela mostra também a data da última aula (só aviso).
- Volta atrás: esconder o botão e apagar a função; a tabela e as funções saem pelo SQL Editor da autora (tem DROP).

**Fica para depois**: link direto para a Revisão dos cartões da professora; lembrete por push/aviso no site; estatística de quem voltou
depois do lembrete (dá para medir pelo UTM no GA4).

## 8. Registro de entregas

| Data | O quê | Onde |
|---|---|---|
| 2026-11-24 | Migration `146_admin_overview` (escrita como 142, depois 145) (4 funções só de leitura: `_is_study_event`, `_admin_overview_accounts` (interna, fechada), `admin_overview_stats`, `admin_overview_reviews`) | Postgres local: `tests/central-de-controle/run.sh` 29/29. **Staging**: versão `20261124023521` (gravada com o nome `142_admin_overview`) (grants conferidos; sem login = `not_authorized`). **Produção**: versão `20261125151828` (`146_admin_overview`, 2026-11-25, autorizada pela autora; grants conferidos; sem login = `not_authorized`; leitura real: 14 alunos, 8 estudaram em 30 dias). |
| 2026-11-24 | Tela da Visão Geral (`shared/admin-overview-ui.js` peças, `shared/admin-overview.js` dados e eventos, `shared/admin-overview.css`), ligada em `fr/index.html` e `zh/index.html`; aba Badges sai (botão), `admin-panel.js` abre na Visão Geral; textos `admin.overview.*` em pt-BR e en | `tests/central-de-controle/test_overview_ui_unit.js` 41/41; `test_overview_playwright.js` 155/155 (fr e zh, claro e escuro, celular 390 px). `tests/painel-admin/test_badges_playwright.js` aposentado. Publicada pelo PR #517 (2026-11-25). |
| 2026-11-28 | Migration `160_admin_attention_summary` (Fase 2: `admin_attention_summary`, `_aov_routine`, `_aov_cron_limit`; só leitura) | Postgres local `tests/central-de-controle/run.sh` 30/30 (com e sem pg_cron). **Staging**: `20261128203840` (lê o pg_cron de verdade; sem login = `not_authorized`). **Produção**: `20261128230245` (2026-11-28, autorizada pela autora; leitura real conferida contra as tabelas: 12 reports, 6 Notion, 4 Google; 11 rotinas verdes). |
| 2026-11-28 | Tela da Fase 2: caixa "Precisa de você" acima dos filtros (`aovAttentionHTML` em `shared/admin-overview-ui.js`; `adminOverviewLoadAttention`/`adminOverviewGo` em `shared/admin-overview.js`; CSS em `shared/admin-overview.css`), luzes com os selos do painel e ícone + texto; atalhos para Reports (filtro novo "Abertos sem resposta" em `shared/admin-reports*.js`), Banco de Revisão, Aulas > Para conferir e Alunos; textos `admin.overview.att.*` em pt-BR e en | `test_overview_ui_unit.js` 71/71; `test_overview_playwright.js` 230/230 (fr e zh, claro e escuro, celular); Reports 196/196; regressão de 20 suítes sem falha. Publicada pelo PR da Fase 2 (2026-11-28). |
| 2026-11-28 | Migration `161_notification_cron_runs` + registro da rodada no `notification-cron` | Postgres local 11/11 (e 29/29, 30/30); `test_cron_runs_unit.js` 11/11; 7 testes antigos da rotina verdes; peças 72/72. **Staging**: `20261128232642` (service role grava, site não lê). **Produção**: `20261129002213` (2026-11-29, autorizada). `notification-cron` v41 publicado pelo PR #566 (voltar atrás = commit `33be805`, v40). |
| 2026-11-29 | Dia da semana com mais estudo na Visão Geral (`aovWeekdayHTML`; sem migration) | Peças 79/79; navegador 235/235; textos 2333/2333. Publicado em 2026-11-29 (autorizado). |
| 2026-11-29 | Migration `162_teacher_reminders` (lembrete escolhido pela professora: tabela de registro, `_reminder_check`, `admin_reminder_context`, `admin_reminder_claim` com trava por aluna, `admin_reminders_recent`, `_teacher_reminder_unsubscribe`, chave `teacher_reminder_signing_key` no Vault) + `162b_teacher_reminders_purge` (limpeza de 12 meses, SQL Editor) | Postgres local: `tests/central-de-controle/run.sh` 37/37 + corrida 1/1 (e 29/29, 30/30, 11/11). **Staging**: 162 em `20261129032540` (RLS sem policy, grants conferidos, chave criada, sem login = `not_authorized`); 162b ainda não aplicada. Produção: pendente (só com autorização). |
| 2026-11-29 | Lembrete escolhido pela professora: Edge Function `admin-send-reminder` (`index.ts` + `core.mjs`; `verify_jwt:false`, o envio exige o token da admin e a RPC confere tudo; o "Parar de receber" vem por link assinado), janela "Escrever lembrete" na Visão Geral (`shared/admin-reminder-ui.js`, `shared/admin-reminder.js`, botão só em Nenhum e Parado, sem Português), página `sair-lembretes/`, parâmetro `paragraphs` em `brandEmailHtml` (e-mail de cartões igual ao de antes), migration `163_teacher_reminders_fixes` (revisão de segurança: pending conta no limite, trava do dia, assunto sem caracteres de controle) | Testes `tests/lembrete-professora/`: núcleo 52/52, função 43/43, peças 49/49, navegador 131/131 (fr e zh, claro e escuro, celular), página de sair 20/20; banco 37/37 + corrida 1/1; regressão de 33 suítes sem falha. Revisões: segurança (Opus, sem falha grave; 1, 2, 3, 4, 5, 6, 7, 9 e 12 corrigidos) e conteúdo (Opus, inglês mais natural; A e B em pt-BR sem mudança). **Staging**: 163 em `20261129185239`. Prévia: `docs/email/previas/lembrete-professora-previa.html`. Produção, deploy da função e PR: pendentes (só com autorização). |
| 2026-11-30 | Lembrete na produção (prévia aprovada pela autora; botão do B = "Revisar meus cartões") | **Produção**: `162_teacher_reminders` `20261130015321` e `163_teacher_reminders_fixes` `20261130015342` (RLS sem policy, grants conferidos, chave `teacher_reminder_signing_key` criada). `admin-send-reminder` **v1** (`verify_jwt:false`, shim no commit `1a305b24` da branch; re-fixar no commit mesclado). Conferido ao vivo sem enviar nada: OPTIONS 200, POST sem login 401, sair com assinatura errada 400, GET de link quebrado vai para `sair-lembretes/?l=pt`. Testes depois de mesclar a main: lembrete 52/43/49/131/20, Visão Geral 79/235, banco 37/37 + corrida 1/1. Tela: PR aberto. `162b` (limpeza de 12 meses) pendente no SQL Editor da autora. |
| 2026-11-30 | PR #580 mesclado (commit `d01cdd3d`); `admin-send-reminder` **v2** re-fixada no commit mesclado (mesmo código da v1; voltar atrás = commit `1a305b24`) | Conferido sem enviar nada: OPTIONS 200, POST sem login 401, sair com assinatura errada 400, GET de link quebrado vai para `sair-lembretes/?l=en`. 1º envio real: com a autora. |
| 2026-11-30 | P-009 (revisão diária): migration `164_admin_overview_mine_any_language`. "Meus alunos" = vínculo ativo comigo em qualquer idioma; o filtro de idioma só decide quem aparece (antes, com o filtro Francês, aluna vinculada só em português e com estudo no francês caía em "Outras contas"). Vale também para o bloco Revisões. A 160/161 ("Precisa de você") não repete a regra (o vínculo só entra na contagem de convites vencidos, sem idioma). | Postgres local `tests/central-de-controle/test_164.sql` 10/10 (com a regra antiga: 7/10, as 3 falhas são o caso da P-009); 146 29/29, 160 30/30, 161 11/11, 162 37/37 + corrida 1/1. **Staging**: `20261130032411`. Produção (leitura, antes de aplicar): mudam de categoria Barae H. e Evan E. no filtro Francês e Barae H. no Mandarim. **Produção**: `20261130032919` (2026-11-30, autorizada); conferido como admin (Francês: 14 meus e 20 outras, com Barae e Evan em Meus alunos; Mandarim: 1 e 7, com Barae). Decisão da autora: a Situação continua pelo vínculo do idioma do filtro (não mudou). |
| 2026-11-30 | P-045 e P-046 (revisão diária): textos da luz das rotinas. `some_failed` "algumas contas deram erro" vira "a rodada terminou com alguns erros" (en "the run finished with some errors"), porque o número também conta falhas que não são de conta (ranking, badge, ultrapassagens); `stuck` "uma leitura ficou parada" vira "uma rodada ficou parada" (vale para a leitura dos cadernos e para os avisos diários). A cor continua vermelha no erro parcial. Sem migration. | Peças 80/80, navegador 235/235, banco 29/30/11/10/37/1; i18n 2336/2339 (as 3 falhas já existem na `main`: `answerPanel.teacher`, `answerPanel.almost`, `painel.busca.vazio`, de outras conversas). |
| 2026-12-01 | `162b_teacher_reminders_purge` aplicada pela autora na produção (SQL Editor; conferido: função `teacher_reminders_purge`, cron `purge-teacher-reminders` 06:41 UTC ativo, sem acesso pelo site). P-051 já resolvida no #580 (página diz "Lembretes para voltar"). P-052: limitação anotada na página de sair (endereço da função sempre o da produção). P-053: na lista, só `sent` é "Lembrete enviado em"; `pending`/`unknown` = "Envio sem confirmação em" (chave `admin.overview.rem.list.unconfirmed`). P-054: texto aprovado pela autora na Política da Central de Ajuda (`ajuda/textos/politica.html`), no rascunho do Painel (`shared/privacy-draft.js`) e no documento do advogado (item Notificações + linha "Registro dos lembretes da professora", 12 meses). | Lembrete 51/52/43/20/131; Visão Geral 80/80; painel-professora 913/913; Ajuda 534 checagens sem falha; i18n 2335/2339 (as 4 falhas são as mesmas da `main`, de outras conversas). |
| 2026-12-03 | P-004, P-010, P-011, P-012, P-013, P-014 (revisão diária). Migration `170_admin_overview_class_reviews_fix` (escrita como 167; o número 167 já era de outra conversa, `167_teacher_class_links_cover`) ("Na aula": revisão de turma só a partir da entrada da aluna, `since` de `_rb_recipients`; revisão individual de antes de a ficha ter conta conta para `linked_student_id`). P-010: nota na tela para idioma do filtro SEM site aberto no registro (`admin.overview.note.noSite`, com o nome do idioma; o site pt já abriu, então hoje não aparece; ajuste da autora em 2026-12-04). P-012: conferido na produção (só leitura): "Alunos" = 14 contas, Situação = 14 vínculos, 14 contas distintas (nenhuma aluna com 2 idiomas hoje); Situação e aba Alunos usam a mesma `studentLoadRows`/`tsuRowData`, então batem por construção. P-013: frase "Nada foi implementado ainda" trocada. P-014: rodapé diz só "UTC". | Postgres local `test_170.sql` 4/4 (com a regra antiga 1/4: as 3 falhas são P-004 e P-011); 146 29/29, 160 30/30, 161 11/11, 164 10/10, 162 37/37 + 1/1; peças 82/82; navegador 235/235; i18n 2340/2360 (as 20 falhas já existem na `main`: `progImp.*`, `answerPanel.*`, `painel.busca.vazio`). **Staging**: aplicada com o nome antigo `167_admin_overview_class_reviews_fix` (versão `20261203135735`). Produção (leitura, antes): não muda nenhum número hoje (0 de 81 revisões em aula nos 90 dias caem nos dois casos). **Produção**: `20261204135857` (2026-12-04, autorizada; conferido como admin: "Na aula" de 90 dias = 81, igual a antes; sem acesso sem login). Nota do P-010 aprovada pela autora, genérica por idioma sem site. |
