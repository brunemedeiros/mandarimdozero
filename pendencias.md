# Pendências da revisão diária

Memória da tarefa "Revisão diária do trabalho (madrugada)". Só a rotina grava aqui; nada daqui vai para a `main` nem para o site.
Cada pendência fica embaixo da conversa que precisa resolvê-la. Toda noite a rotina confere na `main` (e na produção, só leitura)
quais foram resolvidas, move essas para "Resolvidas" e acrescenta as novas.

Formato de cada linha: `- [P-NNN] [desde DD/MM] [Severo já no ar | Severo corrigir antes de ligar | Médio | Leve] #PR · o problema · onde (arquivo:linha) · como conferir que foi resolvido`

Atualizado em: 30/11

## Conversa "Banco de Revisão" · https://claude.ai/code/session_01MbTyCoU1yEuwCeRkWS9maB
- [P-062] [desde 30/11] [Leve] #571 (aberto) · só as últimas 1000 respostas entram na regra dos 2 acertos; num histórico longo um erro antigo fora da janela não conta (o item sai de Erros, nunca fica preso) · `shared/review-bank.js:80` · resolvido quando a autora aceitar ou o limite subir
- [P-002] [desde 25/11] [Leve] #518 · o "Estado atual" do `CLAUDE.md` cita a migration 145 (feito no #524), mas ainda não registra a `review-bank-agent` v17 na produção (nenhuma "v17" no arquivo) · `CLAUDE.md` · resolvido quando a linha do Banco citar a versão atual da função
- [P-003] [desde 25/11] [Leve] #518 · ao juntar fichas, o pedido repetido recusado ganha uma marca dentro do texto que a aluna escreveu · `shared/supabase_migrations/145_review_bank_merge_keep_history.sql:70` · resolvido quando o texto da aluna ficar intacto (a marca em outro campo)
- [P-016] [desde 26/11] [Leve] #523 · `sair-cartoes/` nasce com `lang="pt-BR"` e `<title>` em português até o JS rodar; no site em inglês pisca português e, sem JS, fica em branco · `sair-cartoes/index.html:2` e `:27` · resolvido quando o título inicial for neutro e houver `<noscript>` nas duas línguas (ainda aberto em 28/11)
- [P-033] [desde 28/11] [Leve] #546 · a 155 copia os motivos antigos mas não passa `teacher_cards_digest_prefs.frequency='semanal'` para `channels.cartoes_professora_semanal`: quem escolheu o semanal entre 26 e 27/11 pode ter perdido a escolha; não conferido na produção (CLAUDE.md diz que as tabelas antigas estão vazias) · `shared/supabase_migrations/155_cards_digest_anonymous_answers.sql:152-155` · resolvido quando a produção confirmar 0 linhas semanais
- [P-027] [desde 27/11] [Leve] #532 · botões rosa da página com texto branco `#fff` sobre `#E36BCA` (contraste ~2,9:1) e fora do `docs/email/PADRAO-EMAIL.md:15` (texto escuro); o título do PR sugere que foi pedido da autora, confirmar · `sair-cartoes/index.html:87` e `:94` · resolvido quando a autora confirmar a cor ou o contraste chegar a 4,5:1
- [P-028] [desde 27/11] [Leve] #532 · documentação desatualizada: `docs/email-cartoes-professora-proposta.md:61` ainda diz "produção pendente" para a 149 (já aplicada) e a prévia `docs/email/previas/sair-cartoes-previa.html` citada no CLAUDE.md não está na `main` · `docs/email-cartoes-professora-proposta.md`, `CLAUDE.md` · resolvido quando as duas frases forem corrigidas

## Conversa "Jogos e Expressões" · https://claude.ai/code/session_01W7mkF4cqrnbH4cNJwzx2XW
- [P-055] [desde 30/11] [Leve] #576 · a tela do jogo diz "5 de 19 frases vistas, 26% certas": a conta é acertos sobre o total do jogo, não sobre as vistas, e parece que a aluna errou muito · `shared/conj-games.js` (`openIntro`, chave `games.intro.status`) · resolvido quando o texto disser "% do jogo" ou a autora aprovar como está
- [P-056] [desde 30/11] [Leve] #576 · o ✕ do painel de erro usa `--on-brand-fill` (branco) sobre `--error-red` (#FF6B5C no escuro), contraste ~2,6:1; a regra pede `--on-vivid` · `shared/painel-resposta.css` (`.is-err .pr-marca`) · resolvido quando o token certo for usado
- [P-057] [desde 30/11] [Leve] #576 · sobras sem uso: chave `games.almost` (pt-BR e en) e função `exprMeaningBoxHTML` · `shared/desafios-telas.js:816` · resolvido quando forem removidas
- [P-058] [desde 30/11] [Leve] #576 · "seu con" (expr-lote3-018): o pt ficou mais forte ("seu babaca / seu imbecil") e o en diz "you idiot (insult)"; pedir revisão de conteúdo · `docs/i18n/lote-profnote-expressoes/` · resolvido quando o revisor de conteúdo aprovar

## Conversa "Trilha fr: Traduza e acento" · https://claude.ai/code/session_01PoUmt27aQgPNkCcnEmkgMN
- [P-059] [desde 30/11] [Leve] #572 · `tests/familia-latina/test_paridade_fr.js` falha (vocab-type e lacuna-type: "s'il te plaît | s'il te plait" era "ok" e agora é "quase") porque a referência é velha: a decisão de 29/11 mudou acento para Quase; antes da main de ontem passava · `tests/familia-latina/test_paridade_fr.js` · resolvido quando as diferenças autorizadas incluírem a regra de acento e a suíte voltar a passar
- [P-060] [desde 30/11] [Leve] #572 · com resposta de duas formas ("un / une") o aviso de acento sai genérico ("Quase lá") · `shared/core/familias/latina-licao.js:127-132` · resolvido quando as variantes entrarem na comparação

## Conversa "Menus suspensos" · https://claude.ai/code/session_01W7mkF8t4kkmidka482uXqM
- [P-061] [desde 30/11] [Leve] #570 · Enter com a lista fechada no combobox de busca não faz `preventDefault`; dentro de um `<form>` (select de vincular aluno) pode enviar com o campo vazio (hipotético, a tela valida) · `shared/painel/painel-ui.js` (~330-390), `shared/teacher-students-ui.js:184` · resolvido quando o Enter for tratado

## Conversa "Parte visual (Banco)" · https://claude.ai/code/session_019LkmMEe9QHUpJmR6yAr7Rr

## Conversa "Central de Controle plano" · https://claude.ai/code/session_01W7mkF6UAWsrJCnTY3YddXY
- [P-051] [desde 30/11] [Leve] #580 · a página `sair-lembretes/` manda religar em "Configurações > Notificações > Lembretes", mas a linha se chama "Lembretes para voltar" · `sair-lembretes/index.html:77` · resolvido quando o texto usar o nome real
- [P-052] [desde 30/11] [Leve] #580 · o endereço da função está fixo na produção: link de e-mail enviado pelo Staging dá "link não é válido" na página de sair · `sair-lembretes/index.html:71` · resolvido quando a página escolher o projeto certo ou a limitação for anotada
- [P-053] [desde 30/11] [Leve] #580 · registro que ficou `pending` (função caiu antes de gravar o resultado) aparece como "Lembrete enviado em DD/MM" · `shared/admin-reminder-ui.js:80` · resolvido quando `pending` não contar como enviado
- [P-054] [desde 30/11] [Severo já no ar] #580 · a Política e a Central de Ajuda ainda não citam o e-mail manual de lembrete nem o registro guardado por 12 meses · `ajuda/textos`, `shared/privacy-draft.js` · resolvido quando entrarem (junto do texto do advogado) (Severo pela regra da autora de 30/11: dado guardado ou usado sem estar descrito na Política)
- [P-045] [desde 29/11] [Leve] #566 · "algumas contas deram erro" na luz dos avisos diários é impreciso: `error_count` vem de `errors.length`, que também conta falhas que não são de conta (ranking semanal, lembrete de badge, `process_friend_overtakes`), e `some_failed` vira vermelho; se uma dessas falhar todo dia a luz fica vermelha sem dizer o quê · `shared/supabase_migrations/161_notification_cron_runs.sql`, `supabase/functions/notification-cron/index.ts:948` · resolvido quando o texto não prometer "contas" ou o erro parcial for amarelo
- [P-046] [desde 29/11] [Leve] #566 · o texto "uma leitura ficou parada" (`detail.stuck`) é de outra rotina e aparece também nos avisos diários · `shared/i18n/pt-BR.js:2883` · resolvido quando disser "uma rodada ficou parada"
- [P-004] [desde 25/11] [Leve] #517 · a contagem "Na aula" de turma ignora a data em que a aluna entrou na turma · `shared/supabase_migrations/146_admin_overview.sql` · resolvido quando a contagem só considerar aulas a partir da entrada da aluna
- [P-009] [desde 26/11] [Médio] #517 · com o filtro Francês, a aluna que estuda português (vínculo só em `portugues`, eventos em `frances`) cai em "Outras contas" e some de "Meus alunos"; contraria a decisão 5.6 do plano · `shared/supabase_migrations/146_admin_overview.sql:32-38` · resolvido quando "Meus alunos" considerar o vínculo ativo da admin em qualquer idioma
- [P-010] [desde 26/11] [Leve] #517 · com o filtro Português os blocos se contradizem (Situação "Em dia", Engajamento e "Em casa" zerados, "Na aula" com números) · `shared/admin-overview.js:50` · resolvido quando houver nota na tela ou a autora decidir o comportamento
- [P-011] [desde 26/11] [Leve] #517 · "Na aula" de aluno individual usa `r.student_id`; revisões do Modo aula feitas antes de a ficha ter conta ligada (student_id nulo) não entram · `shared/supabase_migrations/146_admin_overview.sql:150-157` · resolvido quando usar o `linked_student_id` da ficha
- [P-012] [desde 26/11] [Leve] #517 · o número "Alunos" conta contas e a Situação conta vínculos (aluna com 2 idiomas vale 2); o plano 5.5 pede que a Situação bata 15/15 com a aba Alunos e isso não foi registrado como conferido · `shared/admin-overview.js` · resolvido quando a conferência na produção estiver registrada
- [P-013] [desde 26/11] [Leve] #517 · o plano ainda diz "Nada foi implementado ainda" · `docs/central-de-controle-plano.md:5` · resolvido quando a frase for trocada
- [P-014] [desde 26/11] [Leve] #517 · texto "horário de Londres (UTC)" impreciso (Londres muda no verão) · `shared/i18n/pt-BR.js:2803` e chave `admin.overview.foot.tz` em en · resolvido quando disser só "UTC"

## Conversa "Auditoria de segurança Cloudflare" · https://claude.ai/code/session_01W7mkF892tX2Tp3R8Ti9E7E
- [P-018] [desde 26/11] [Médio] #520 · a CSP só libera `googletagmanager.com`, `*.google-analytics.com` e `*.analytics.google.com` em `connect-src`; o GA4 pode precisar de `www.google.com/ccm/collect` ou `stats.g.doubleclick.net`, e então ficaria bloqueado (a confirmar) · `scripts/csp-atualizar.js` · resolvido quando a autora aceitar os cookies no site no ar, o console não mostrar "Refused to connect" e o "Tempo real" do GA4 mostrar a visita

## Conversa "Parte visual" · https://claude.ai/code/session_019LkmMEe9QHUpJmR6yAr7Rr

## Conversa "Google Analytics" · https://claude.ai/code/session_01W7mkF7qKGxhhZKCmUoXrcy
- [P-007] [desde 25/11] [Severo corrigir antes de ligar] #515 (aberto) · a página `/aulas/` carrega o Google Forms (data de nascimento, LGBTQIA+) antes da escolha de cookies, e é só em português · `aulas/` · resolvido quando o Forms só carregar depois do "Aceitar" (ou virar link) e a autora decidir sobre o idioma

## Conversa "Animações" · https://claude.ai/code/session_01W7mkF6x9GYvaRVyMK1zWSi
- [P-021] [desde 26/11] [Leve] #521 · a cópia "fantasma" de janela fechada mantém `.app-modal-overlay` e `display:flex` por 170 ms: atalhos do teclado (1-4, r, Enter) ficam bloqueados e o aviso de idade/escolha de @ pode atrasar · `shared/janelas-movimento.js:28-37` · resolvido quando a cópia não contar como modal aberto
- [P-022] [desde 26/11] [Leve] #521 · rolagem automática para a unidade recém-liberada, sem o aluno pedir (confirmar com a dona) · `shared/core/trilha-licao.js:~95-105` · resolvido quando a dona confirmar ou o comportamento mudar

## Conversa "Revisão rápida e testes" · https://claude.ai/code/session_01W7mkF892tX2Tp3R8Ti9E7E
- [P-038] [desde 28/11] [Leve] #545 · o cartão de Revisão desativado só apaga o conteúdo (fundo e borda ficam ligados) e o `--disabled-fill` não existe no `guia-de-estilo.html` · `fr/index.html:~1804`, `zh/index.html:~2093`, `shared/painel/painel-componentes.css` · resolvido quando a autora aprovar a prévia

## Conversa "Abertura e missões animadas" · https://claude.ai/code/session_01W7mkF5YMW3jR8UcQjjYedq
- [P-047] [desde 29/11] [Leve] #557 · o anúncio "Missão concluída" (`dcAnnounce`) cria a região `aria-live` já com o texto e dentro de um bloco que é recriado; leitores de tela podem não ler · `shared/core/estado-trilha-desafios.js` · resolvido quando a região nascer vazia e o texto entrar depois
- [P-048] [desde 29/11] [Leve] #557 · a chave `dcs-seen` da sessionStorage não distingue conta nem curso: trocar de /fr para /zh ou de conta na mesma aba pode animar uma conclusão que não aconteceu · `shared/core/estado-trilha-desafios.js:~138-144` · resolvido quando a chave levar o id da conta e o curso

## Conversa "Notificações no celular (Segurança)" · https://claude.ai/code/session_01W7mkF4iqmJot9jd8prH5xV

## Conversa "Passaporte e selos" · https://claude.ai/code/session_01W7mkF561UhmK9d3RKazEz5
- [P-050] [desde 30/11] [Severo já no ar] #574 (achado fora do diff, a confirmar) · `badge_grants` ainda é legível por qualquer conta logada: dá para pedir `badge_grants?user_id=eq.<conta privada>` e receber os selos dados à mão com `granted_at`, `granted_by` e `note`; a tela do perfil privado também lista esses selos (a lista `badges` não passa pelo filtro `isPublic`); contraria "só nome, @ e conquista em destaque" · `shared/supabase_migrations/002_create_badge_grants_table.sql:30`, `shared/public-profile.js:120-129` · resolvido quando `badge_grants` seguir a privacidade do perfil como a 159 fez com `earned_badges`, ou a autora confirmar que não há linhas com nota/`granted_by` em contas privadas (conferir na produção com SQL da autora)

## Conversa "Notificações no celular" · https://claude.ai/code/session_01W7mkF4iqmJot9jd8prH5xV
- [P-030] [desde 27/11] [Leve] #530 · iPhone com o site na Tela de Início e alertas negados cai no texto "desktop" ("Clique no cadeado ao lado do endereço"), mas o app aberto pelo ícone não tem barra de endereço; o caminho certo é Ajustes do iPhone > Notificações · `shared/push-convite.js:298-305` · resolvido quando o texto do iPhone cobrir esse caso

## Perguntas para a autora (não são de nenhuma conversa)

## Resolvidas (ficam 7 dias e saem)
- [P-026] resolvida em 30/11 · #577 · a autora decidiu manter como está (só ela acessa o banco; a página da aluna não promete anonimato)
- [P-029] resolvida em 30/11 · #577 · a autora é a única conta com papel de professora (conferido na produção)
- [P-040] resolvida em 30/11 · #578 · a autora confirmou a abertura rápida no celular
- [P-044] resolvida em 30/11 · #574 · a migration 159 e o teste estão na main e na produção (`20261128173955`)
- [P-049] resolvida em 30/11 · #562 · esbuild fixado em 0.24.2 no deploy; `test_anki_sob_demanda` 14/14
- [P-035] resolvida em 29/11 · #554 · a Revisão rápida tira só o atalho do texto da opção
- [P-032] resolvida em 29/11 · #556 · o botão geral de e-mails mantém o resumo semanal
- [P-036] resolvida em 29/11 · #558 · Complete a frase nunca com menos de 4 opções
- [P-037] resolvida em 29/11 · #554 · cópia obsoleta do robô de avisos apagada
- [P-034] resolvida em 29/11 · #560 · "Ver item" não enche mais a busca
- [P-039] resolvida em 29/11 · #557 · foto das Missões limpa ao sair da lição
- [P-023] resolvida em 29/11 · #561 + migration 159 (na produção; ver P-044 sobre o arquivo fora da main)
- [P-041] resolvida em 29/11 · #559 · extensão segura no Material de apoio (teste 14/14)
- [P-042] resolvida em 29/11 · #559 · migration 158 limpa pendências OAuth (cron)
- [P-043] resolvida em 29/11 · #559 · migration 157 (`select public.is_admin()`)
- [P-025] resolvida em 28/11 · #546 · Configurações enxerga o resumo semanal e o servidor só envia se o canal estiver marcado
- [P-006] resolvida em 28/11 · #538 · "Link a caminho" só com "after N seconds"
- [P-020] resolvida em 28/11 · `test_quase_iguais.js` voltou a 2770/2770
- [P-031] resolvida em 28/11 · CLAUDE.md não diz mais "aguardando a autora mesclar"
- [P-015] resolvida em 27/11 · #532 · `sair-cartoes/` agora carrega `anti-moldura.js` e está na lista do teste
- [P-024] resolvida em 27/11 · #530 · migrations 147 e 148 e `push-send` v13 agora estão na `main` (PR mesclado)
- [P-008] resolvida em 26/11 · a autora confirmou que não usou o "Juntar" entre 16/11 e 25/11: nenhuma resposta foi perdida antes da migration 145
- [P-000] resolvida em 25/11 · #517 · migration da Central de Controle renumerada de 145 para 146 (as duas estão na produção sem conflito)
- [P-001] resolvida em 26/11 · #523 · "Parar de receber" agora abre a página `sair-cartoes/` do site (200 no ar), função `teacher-cards-digest` v5 na produção sem JWT
- [P-005] resolvida em 26/11 · #509/#527 · `tests/i18n/test_i18n_unit.js` voltou a passar 2333/2333
