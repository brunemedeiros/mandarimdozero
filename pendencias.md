# Pendências da revisão diária

Memória da tarefa "Revisão diária do trabalho (madrugada)". Só a rotina grava aqui; nada daqui vai para a `main` nem para o site.
Cada pendência fica embaixo da conversa que precisa resolvê-la. Toda noite a rotina confere na `main` (e na produção, só leitura)
quais foram resolvidas, move essas para "Resolvidas" e acrescenta as novas.

Formato de cada linha: `- [P-NNN] [desde DD/MM] [Severo já no ar | Severo corrigir antes de ligar | Médio | Leve] #PR · o problema · onde (arquivo:linha) · como conferir que foi resolvido`

Atualizado em: 02/12

## Conversa "Banco de Revisão" · https://claude.ai/code/session_01MbTyCoU1yEuwCeRkWS9maB
- [P-068] [desde 02/12] [Médio] #597 · os chips de categoria (`#class-review-cats`) só são removidos em `startReviewSession`; ao sair da sessão da professora e abrir Revisão de Deck, de módulo, Palavras difíceis, Revisão rápida ou Combinar, os chips antigos aparecem em cima e tocar num vira Revisão geral · `shared/core/revisao-decks.js:359-381` (limpar em `backToClassReviewTab` e ao abrir as outras sessões, ou chamar `renderClassReviewCats()` em `renderReviewViewInner`) · resolvido quando os chips sumirem fora da sessão da professora
- [P-069] [desde 02/12] [Leve] #597 · trocar de chip recria a fila: o resumo do fim e o tempo registrado contam só a última fila (responde 5 em Gramática, troca para Tudo com 8, termina: diz 8, foram 13); o PR diz que o resumo soma tudo · `shared/core/licao-base.js:~210` · resolvido quando o resumo somar as respostas da sessão inteira
- [P-070] [desde 02/12] [Leve] #597 · a troca de chip zera `reviewHistory`, `reviewPeek` e `reviewRequeued` ("‹ Anterior" e refazer nota perdem as respostas de antes; o teto de um reforço por cartão volta a zero) e dispara `lesson_start` de novo no GA4 · `shared/core/revisao-decks.js:~796-799` · resolvido quando a troca preservar esses estados ou a autora aceitar
- [P-071] [desde 02/12] [Leve] #597 · os chips continuam na tela "Fim da sessão"; tocar num começa sessão nova do zero (de novo `registerStudyToday`, `lesson_complete`, tempo) · `shared/core/licao-base.js:~196-225` · resolvido quando os chips sumirem no fim ou a autora aceitar
- [P-063] [desde 01/12] [Leve] #590 · o "Mais 5" com categoria escolhida pega só os 60 primeiros vencidos e filtra depois: com mais de 60 vencidos fora da sessão e nenhum da categoria entre eles, o botão some mesmo havendo itens daquela categoria · `shared/review-bank-class.js:139` · resolvido quando o filtro de categoria entrar antes do limite
- [P-064] [desde 01/12] [Leve] #590 · o "Mais 5" puxa vencidos de qualquer origem sem olhar a aba (Última aula/Erros) e o texto da tela não diz isso; `rbcMoreItems()` é chamado duas vezes na mesma renderização · `shared/review-bank-class.js:139-150` · resolvido quando a autora confirmar ou o texto explicar
- [P-002] [desde 25/11] [Leve] #518 · o "Estado atual" do `CLAUDE.md` cita a migration 145 (feito no #524), mas ainda não registra a `review-bank-agent` v17 na produção (nenhuma "v17" no arquivo) · `CLAUDE.md` · resolvido quando a linha do Banco citar a versão atual da função
- [P-003] [desde 25/11] [Leve] #518 · ao juntar fichas, o pedido repetido recusado ganha uma marca dentro do texto que a aluna escreveu · `shared/supabase_migrations/145_review_bank_merge_keep_history.sql:70` · resolvido quando o texto da aluna ficar intacto (a marca em outro campo)
- [P-016] [desde 26/11] [Leve] #523 · `sair-cartoes/` nasce com `lang="pt-BR"` e `<title>` em português até o JS rodar; no site em inglês pisca português e, sem JS, fica em branco · `sair-cartoes/index.html:2` e `:27` · resolvido quando o título inicial for neutro e houver `<noscript>` nas duas línguas (ainda aberto em 28/11)
- [P-033] [desde 28/11] [Leve] #546 · a 155 copia os motivos antigos mas não passa `teacher_cards_digest_prefs.frequency='semanal'` para `channels.cartoes_professora_semanal`: quem escolheu o semanal entre 26 e 27/11 pode ter perdido a escolha; não conferido na produção (CLAUDE.md diz que as tabelas antigas estão vazias) · `shared/supabase_migrations/155_cards_digest_anonymous_answers.sql:152-155` · resolvido quando a produção confirmar 0 linhas semanais
- [P-027] [desde 27/11] [Leve] #532 · botões rosa da página com texto branco `#fff` sobre `#E36BCA` (contraste ~2,9:1) e fora do `docs/email/PADRAO-EMAIL.md:15` (texto escuro); o título do PR sugere que foi pedido da autora, confirmar · `sair-cartoes/index.html:87` e `:94` · resolvido quando a autora confirmar a cor ou o contraste chegar a 4,5:1
- [P-028] [desde 27/11] [Leve] #532 · documentação desatualizada: `docs/email-cartoes-professora-proposta.md:61` ainda diz "produção pendente" para a 149 (já aplicada) e a prévia `docs/email/previas/sair-cartoes-previa.html` citada no CLAUDE.md não está na `main` · `docs/email-cartoes-professora-proposta.md`, `CLAUDE.md` · resolvido quando as duas frases forem corrigidas

## Conversa "Jogos e Expressões" · https://claude.ai/code/session_01W7mkF4cqrnbH4cNJwzx2XW
- [P-072] [desde 02/12] [Leve] #598 (aberto) · no zh, resposta errada sem espaços vira uma única "palavra" e o texto digitado inteiro sai vermelho e sublinhado (o fr não perde nada); `typedAttemptWordsHTML` também ignora `LANG_HOOKS.typedAttemptForm`; perguntar à autora se aceita no zh (paridade) · `shared/core/licao-feedback.js` · resolvido quando o zh marcar só os caracteres errados ou a autora aceitar
- [P-073] [desde 02/12] [Leve] #598 (aberto) · em cartão invertido o prompt é a tradução em português e `painelRespostaMarcarAuto` recebe esse texto como `fonte`: palavras da nota com 4+ letras que coincidem com a tradução ficam pintadas como francês · `shared/core/quase-iguais-pinyin.js:204` e `shared/core/revisao-decks.js`/`revisao-cartoes.js` (~230) · resolvido quando o prompt invertido não entrar como fonte
- [P-065] [desde 01/12] [Leve] #586 · a Revisão do nível abre só com todos os jogos "concluídos" (70% na última resposta); errar frases dentro da Revisão pode derrubar um jogo abaixo de 70% e trancar a Revisão de novo; confirmar com a autora se é isso mesmo · `shared/conj-games.js:37-49` e `:170` · resolvido quando a autora confirmar ou o comportamento mudar
- [P-055] [desde 30/11] [Leve] #576 · a tela do jogo diz "5 de 19 frases vistas, 26% certas": a conta é acertos sobre o total do jogo, não sobre as vistas, e parece que a aluna errou muito · `shared/conj-games.js` (`openIntro`, chave `games.intro.status`) · resolvido quando o texto disser "% do jogo" ou a autora aprovar como está · (02/12: corrigido no #598, ainda ABERTO e não mesclado)
- [P-056] [desde 30/11] [Leve] #576 · o ✕ do painel de erro usa `--on-brand-fill` (branco) sobre `--error-red` (#FF6B5C no escuro), contraste ~2,6:1; a regra pede `--on-vivid` · `shared/painel-resposta.css` (`.is-err .pr-marca`) · resolvido quando o token certo for usado · (02/12: corrigido no #598, ainda ABERTO e não mesclado)
- [P-057] [desde 30/11] [Leve] #576 · sobras sem uso: chave `games.almost` (pt-BR e en) e função `exprMeaningBoxHTML` · `shared/desafios-telas.js:816` · resolvido quando forem removidas · (02/12: corrigido no #598, ainda ABERTO e não mesclado)
- [P-058] [desde 30/11] [Leve] #576 · "seu con" (expr-lote3-018): o pt ficou mais forte ("seu babaca / seu imbecil") e o en diz "you idiot (insult)"; pedir revisão de conteúdo · `docs/i18n/lote-profnote-expressoes/` · resolvido quando o revisor de conteúdo aprovar · (02/12: corrigido no #598, ainda ABERTO e não mesclado)

## Conversa "Trilha fr: Traduza e acento" · https://claude.ai/code/session_01PoUmt27aQgPNkCcnEmkgMN

## Conversa "Menus suspensos" · https://claude.ai/code/session_01W7mkF8t4kkmidka482uXqM
- [P-061] [desde 30/11] [Leve] #570 · Enter com a lista fechada no combobox de busca não faz `preventDefault`; dentro de um `<form>` (select de vincular aluno) pode enviar com o campo vazio (hipotético, a tela valida) · `shared/painel/painel-ui.js` (~330-390), `shared/teacher-students-ui.js:184` · resolvido quando o Enter for tratado

## Conversa "Parte visual (Banco)" · https://claude.ai/code/session_019LkmMEe9QHUpJmR6yAr7Rr

## Conversa "Central de Controle plano" · https://claude.ai/code/session_01W7mkF6UAWsrJCnTY3YddXY
- [P-004] [desde 25/11] [Leve] #517 · a contagem "Na aula" de turma ignora a data em que a aluna entrou na turma · `shared/supabase_migrations/146_admin_overview.sql` · resolvido quando a contagem só considerar aulas a partir da entrada da aluna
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

## Conversa "Notificações no celular (Segurança)" · https://claude.ai/code/session_01W7mkF4iqmJot9jd8prH5xV

## Conversa "Passaporte e selos" · https://claude.ai/code/session_01W7mkF561UhmK9d3RKazEz5
- [P-066] [desde 01/12] [Leve] #592 · comentários ainda dizem que `badge_grants` tem "leitura pública por RLS", o que deixou de ser verdade · `shared/leaderboard.js:320`, `shared/admin-analytics.js:250`, `fr/index.html:2299` e trecho igual em `zh/index.html` · resolvido quando os comentários forem corrigidos

## Conversa "Notificações no celular" · https://claude.ai/code/session_01W7mkF4iqmJot9jd8prH5xV
- [P-030] [desde 27/11] [Leve] #530 · iPhone com o site na Tela de Início e alertas negados cai no texto "desktop" ("Clique no cadeado ao lado do endereço"), mas o app aberto pelo ícone não tem barra de endereço; o caminho certo é Ajustes do iPhone > Notificações · `shared/push-convite.js:298-305` · resolvido quando o texto do iPhone cobrir esse caso

## Perguntas para a autora (não são de nenhuma conversa)
- (01/12) #590: a rotina da madrugada só gera o Récap sem teto depois do deploy da `review-bank-agent` v11. A produção hoje mostra a função na versão 18, atualizada em 30/11 por volta das 22h50 UTC, quase na hora do merge. Não deu para conferir se o motor novo já está nela. Alunos atrasados vão ter um primeiro Récap bem grande (decisão da autora).
- (01/12) #591: "soeur" agora é certo na Trilha e no "Digite o que ouviu", mas continua Quase na Revisão, nos Jogos e na Acentuação; pergunta já aberta no PR.

## Resolvidas (ficam 7 dias e saem)
- [P-067] resolvida em 02/12 · #597 · as 7 chaves `rb.*` do en ganharam o comentário ALTA; `test_i18n_unit` 2336/2339
- [P-062] resolvida em 02/12 · #593 · o Banco carrega todas as respostas (paginado) para a regra de Erros
- [P-052] resolvida em 02/12 · #595 · limitação anotada em `sair-lembretes/index.html`
- [P-053] resolvida em 02/12 · #595 · só `sent` aparece como "Lembrete enviado"
- [P-054] resolvida em 02/12 · #595 · Política (`ajuda/textos/politica.html`, `shared/privacy-draft.js`) cita o registro de 12 meses
- [P-009] resolvida em 01/12 · #517 · "Meus alunos" passou a considerar o vínculo da admin em qualquer idioma pela migration `164_admin_overview_mine_any_language` (Staging `20261130032411`, produção `20261130032919`); conferido pelo Claude na main a pedido da autora
- [P-059] resolvida em 01/12 · #591 · referência do teste atualizada, 1.483.871/1.483.871
- [P-060] resolvida em 01/12 · #591 · `acentoNoQuase()` cobre as duas formas
- [P-051] resolvida em 01/12 · sem PR certo · a página já usa "Lembretes para voltar"
- [P-045] resolvida em 01/12 · #589 · texto "a rodada terminou com alguns erros"
- [P-046] resolvida em 01/12 · #589 · texto "uma rodada ficou parada"
- [P-047] resolvida em 01/12 · #588 · a região aria-live nasce vazia
- [P-048] resolvida em 01/12 · #588 · chave `dcs-seen:<curso>:<conta>`
- [P-050] resolvida em 01/12 · #592 · a tela só mostra o selo em destaque e a migration 165 está na produção (`20261130215456`); policy não conferida por SQL (só leitura)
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
