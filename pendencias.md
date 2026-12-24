# Pendências da revisão diária

Memória da tarefa "Revisão diária do trabalho (madrugada)". Só a rotina grava aqui; nada daqui vai para a `main` nem para o site.
Cada pendência fica embaixo da conversa que precisa resolvê-la. Toda noite a rotina confere na `main` (e na produção, só leitura)
quais foram resolvidas, move essas para "Resolvidas" e acrescenta as novas.

Formato de cada linha: `- [P-NNN] [desde DD/MM] [Severo já no ar | Severo corrigir antes de ligar | Médio | Leve] #PR · o problema · onde (arquivo:linha) · como conferir que foi resolvido`

Atualizado em: 23/12

## Conversa "Banco de Revisão" · https://claude.ai/code/session_01MbTyCoU1yEuwCeRkWS9maB
- [P-033] [desde 28/11] [Leve] #546 · a 155 copia os motivos antigos mas não passa `teacher_cards_digest_prefs.frequency='semanal'` para `channels.cartoes_professora_semanal`: quem escolheu o semanal entre 26 e 27/11 pode ter perdido a escolha; não conferido na produção (CLAUDE.md diz que as tabelas antigas estão vazias) · `shared/supabase_migrations/155_cards_digest_anonymous_answers.sql:152-155` · resolvido quando a produção confirmar 0 linhas semanais
- [P-190] [desde 19/12] [Médio] #718 · a contagem é enviada à professora sem a aluna confirmar: em "Conferir", se nenhum item entra no agendamento, `bankProgressSendSeen` já grava (só o "Cancelar" com itens não envia) e a janela não avisa que a professora vê isso · `shared/progresso-trazer.js` (`bankProgressStep2`, `if (!plan.enter.length) bankProgressSendSeen(plan)`), `progImp.safe`/`progImp.intro` em pt-BR e en · resolvido quando o envio só sair no clique dela e a janela disser que a professora vê
- [P-191] [desde 19/12] [Médio] #718 · "Juntar fichas" (184) e "Mover item" (137) atualizam `bank_student_id` nas outras tabelas mas não em `review_bank_brought`: a caixa "Antes de trazer" e as etiquetas somem da ficha que ficou (dado não se perde) · `shared/review-bank.js:94-96` (leitura por `.eq('bank_student_id')`), `shared/supabase_migrations/184_*.sql:101-103`, `137_*.sql:102-104,147-148` · resolvido quando ler pelos `item_id` ou uma migration nova acompanhar o Juntar/Mover; conferir na produção se há linhas com `bank_student_id` diferente do item (o PR diz 0 linhas em 18/12)
- [P-192] [desde 19/12] [Médio] #718 · na turma o mesmo item tem uma linha por membro (chave `item_id, student_id`) e o mapa `Object.fromEntries(br.data.map(r => [r.item_id, r.seen_before]))` fica só com uma delas: etiqueta e soma da caixa saem erradas (ex.: 5 e 3 viram 5 ou 3) · `shared/review-bank.js:356` · resolvido quando somar por item e houver teste com turma
- [P-193] [desde 19/12] [Médio] #718 · o conserto do saveState do P-173 ficou pela metade: `bankProgressSeed` marca os cartões no STATE antes do `saveState({semRecarregar:true})`; se a gravação é recusada (aba velha), aparece "errSave" mas os cartões ficam "já estudados" na tela e, ao colar o código de novo, tudo cai em "Já têm histórico aqui" e não há botão "Trazer" · `shared/progresso-trazer.js` (handler "go") · resolvido quando restaurar os campos se `bankProgressVerifySaved` falhar
- [P-194] [desde 19/12] [Leve] #718 · o teste de P-173 só confere o comprimento do array do STATE (não pega P-193); `test_185.sql` não cobre turma nem Juntar/Mover; o teste de navegador não cobre o envio no "Conferir" sem itens · `tests/banco-revisao/test_trazer_semente_lang.js:~820`, `tests/banco-revisao-trazido/test_185.sql` · resolvido quando os casos entrarem
- [P-195] [desde 19/12] [Leve] #718 · o plano admite "a conferir no artifact que `seen` conta toda vez que o item aparece": se contar outra coisa, a professora vê número enganoso (ex.: "180 vezes") · `docs/banco-revisao-estudo-trazido-plano.md` · resolvido quando conferido no artifact
- [P-196] [desde 19/12] [Leve] #718 · inglês estranho "Before bringing" / "Before bringing: 5 times" (falta o objeto; "Before import" ou "From the old study tool" lê melhor) · `shared/i18n/en-painel.js:1210-1214` · resolvido quando o texto for trocado
- [P-197] [desde 19/12] [Leve] #718 · `bankProgressSendSeen` faz `slice(0, 500)`: código com mais de 500 itens casados perde o resto sem avisar · `shared/progresso-trazer.js` · resolvido quando enviar em lotes
- [P-198] [desde 20/12] [Leve] #718 · o plano ainda diz que a mudança ganha janela de novidades, mas a decisão foi "sem janela" · `docs/banco-revisao-estudo-trazido-plano.md` (seção Site) · resolvido quando o texto for corrigido
- [P-199] [desde 20/12] [Leve] #718 · a linha do "Estado atual" diz "no PR da branch `claude/revisao-diaria-p172-p173`", mas já é o PR #718 mesclado e publicado · `CLAUDE.md` (linha "Estudo antes de trazer") · resolvido quando disser "publicado pelo PR #718 (2026-12-19)"
- [P-200] [desde 20/12] [Leve] #718 · o painel diz sempre "a aluna" em pt-BR e o inglês diz "her progress", mesmo para alunos homens · `shared/i18n/pt-BR-painel.js` e `shared/i18n/en-painel.js:1210-1214` · resolvido quando o texto usar forma neutra ("quem estudou", "their")
- [P-210] [desde 23/12] [Severo já no ar] #735 · o texto novo da Política e da Ajuda diz "Não ficam guardadas datas", mas a 185 guarda `brought_at` (data em que a aluna trouxe, atualizada quando o número sobe); promessa de privacidade que o dado não cumpre · `shared/privacy-draft.js` (item "Estudo anterior trazido de fora do site"), `ajuda/textos/politica.html:20`, `shared/supabase_migrations/185_bank_brought_progress.sql:17,65` · resolvido quando o texto disser que guarda a data em que a aluna trouxe (não as datas em que estudou) ou a coluna deixar de existir; avisar o advogado
- [P-211] [desde 23/12] [Médio] #735 · o texto liga a visão da professora ao "acompanhamento" e ao vínculo ativo, mas a regra de leitura de `review_bank_brought` só pede ser a professora dona (sem `teacher_link_is_active`): fim do vínculo não corta a leitura · `shared/supabase_migrations/185_bank_brought_progress.sql` (policy `review_bank_brought_teacher_select`), `shared/review-bank.js:94` · perguntar à Brune se a professora deve deixar de ver ao fim do vínculo (migration nova) ou se o texto basta
- [P-212] [desde 23/12] [Leve] #735 · a linha "sem prazo automático, apagado com a conta" do mapa de fluxo não cita que o dado também some se a professora exclui o item do Banco (`on delete cascade` em `item_id`) · `shared/privacy-draft.js` (mapa de fluxo, linha das tabelas do Banco) · resolvido quando a frase citar isso ou a autora aceitar

## Conversa "Cadastro de alunos e Google Agenda" · https://claude.ai/code/session_01KTCF2mBzG2M8vbE4BSoP42
- [P-183] [desde 18/12] [Médio] #713 · "Juntar" leva as aulas guardadas (`bank_student_id`) da ficha sem conta para a ficha que tem conta: essas aulas ficam sem `student_id`/`classroom_id` e a regra de acesso (138) só deixa editar aula de ficha arquivada sem conta; a professora não consegue mais editar assunto, presença ou competências delas (erro genérico) e `fetchTeacherFormerLogs` ainda as lista como "ex-alunos"; nenhum dado se perde · `shared/supabase_migrations/184_gcal_ordem_juntar_aulas_apagar.sql:136`, `shared/teacher-class-logs.js:86-95` · perguntar à Brune/conversa: no Juntar, quando a ficha que fica tem conta, passar `student_id` e zerar `bank_student_id` (migration nova); precisa conferir na produção quantas aulas já estão nesse estado
- [P-184] [desde 18/12] [Leve] #713 · quando a aula está vazia e só o aviso do Mural tem comentário, a pergunta de apagar começa dizendo "Esta aula já tem coisas registradas (assunto, presença, anotações ou uma linha do Notion)", o que é falso nesse caso · `shared/google-calendar.js:267` · resolvido quando a pergunta só falar dos comentários nesse caso
- [P-185] [desde 18/12] [Leve] #713 · a mensagem "Fichas juntas. Não deu para reler as aulas guardadas" quase nunca aparece: `teacher_refresh_waiting` captura qualquer erro dentro do banco e só registra no log; a professora vê "Fichas juntas." mesmo se a releitura falhou (nada se perde, a próxima rodada relê) · `shared/teacher-roster.js:~385-390`, `shared/supabase_migrations/173_alunos_cadastro.sql:70-85` · resolvido quando a função devolver o erro ou a autora aceitar
- [P-186] [desde 18/12] [Leve] #713 · o `test_184.sql` não confere que a aula levada pelo Juntar continua editável, que a ordem do `gcal_retry_waiting` é real (só procura o texto `order by event_id, id`) nem que outro aviso do Mural fica intacto ao apagar · `tests/aulas-presenca/test_184.sql` · resolvido quando os três casos entrarem

## Conversa "Páginas abertas, cookies e /aulas" · https://claude.ai/code/session_01W7mkF7yFmCzdFD4ZaiC7E8
- [P-201] [desde 20/12] [Leve] #724 · o "Estado atual" do CLAUDE.md não registra o visual novo dos e-mails (cartão-postal, botão azul) nem os passos manuais ainda pendentes: colar os 4 modelos do Auth no painel e republicar `notification-cron`, `report-reply-send`, `teacher-cards-digest` e `admin-send-reminder` (produção segue na v43/v14/v8/v3 de 10/12, com o cabeçalho roxo antigo) · `CLAUDE.md` (linha "Botão dos e-mails no estilo do site") · resolvido quando a linha citar o visual novo e os deploys feitos ou pendentes; conferir `list_edge_functions` depois do deploy
- [P-177] [desde 16/12] [Leve] #696 · os links da política de cookies agora abrem em nova aba (`target=_blank rel=noopener`) sem avisar quem usa leitor de tela (WCAG G201); decisão pedida pela dona · `shared/consent.js:240`, `:256` e as 10 páginas · perguntar à Brune se quer um aviso (precisa de chave em pt-BR e en)

## Conversa "SEO etapa G" · https://claude.ai/code/session_01W7mkF4VxMp4kNexKeTRoHC
- [P-204] [desde 22/12] [Leve] #728 · o "Estado atual" do CLAUDE.md diz que a gaveta de compartilhar está "no PR #728 (aberto em 2026-12-21, ainda não mesclado)", mas ele foi mesclado em 21/12 · `CLAUDE.md` (linha "SEO do próprio app") · resolvido quando disser "publicada pelo PR #728"
- [P-206] [desde 22/12] [Leve] #728 · o botão antigo "📱 QR code" de Amigos continua ao lado de "Convidar amigos", com janela e CSS próprios: agora há dois QR na mesma tela · `shared/friends.js:265` e `:1299` · perguntar à Brune se remove o botão antigo · **Brune decidiu (24/12): remover o botão antigo.** Resolvido quando o botão e o que só ele usa saírem
- [P-207] [desde 22/12] [Leve] #728 · a chave `tinvite.link.whatsapp` ficou sem uso nos catálogos; link longo no `wa.me/?text=` pode ser cortado pelo WhatsApp e, sem permissão de área de transferência, cai num `window.prompt` · `shared/i18n/pt-BR.js`, `shared/i18n/en.js`, `shared/compartilhar.js:~76` e `:~127` · resolvido quando a chave for apagada (o resto, a autora aceitar) · **Brune decidiu (24/12): só apagar a chave; o link cortado no WhatsApp e a caixinha "Copie o link" ficam aceitos** (o link de convite é curto)

## Conversa "CSS comum" · https://claude.ai/code/session_01W7mkF8MHL2Ssp2Vm5zqi4N
- [P-205] [desde 22/12] [Leve] #733 (mesclado) · o comentário de `shared/trilha-mapa.css` (linhas 4-5 e ~39) diz "nada muda na tela", mas no zh a Revisão do módulo do mapa passa de borda dourada para cinza (e pontilhada sem cartões); foi a opção A da autora, só o texto está impreciso · `shared/trilha-mapa.css:4-5,39-43` · resolvido quando o comentário disser isso
- [P-208] [desde 22/12] [Leve] #734 (aberto) · a guarda `test_sem_repeticao.js` só roda à mão (a `main` só exige `campos-estado`) e só compara fr x zh; o `.btn-sm` do zh perdeu o comentário histórico ao ir para `shared/botoes-revisao.css` · `tests/css-comum/test_sem_repeticao.js:6-19` · resolvido quando a autora aceitar ou o teste entrar numa verificação obrigatória; conferir depois de mesclar · **Brune decidiu (24/12): fica como está** (a guarda já roda na bateria de domingo e na revisão da madrugada quando um PR mexe em CSS; o comentário do `.btn-sm` também fica). Mover para Resolvidas na próxima rodada

## Conversa "Revisão: cartão da trilha e hanzi" · https://claude.ai/code/session_01W7mkF7gHZTk8Z3zV6kcpcL

## Conversa "Avaliação de Nielsen" · https://claude.ai/code/session_01W7mkF7g3vC2EzQzjY2by94

## Conversa "Menus suspensos" · https://claude.ai/code/session_01W7mkF8t4kkmidka482uXqM
- [P-155] [desde 11/12] [Leve] #652 · a janela de novidades da aluna manteve o id `mural-aluna-2026-11`: quem já fechou não vê o texto corrigido (caderno e link só aparecem quando a professora coloca) · `shared/novidades.js:75` · perguntar à Brune se vale novo id; resolvido quando ela decidir

## Conversa "Plano de estudo na entrada e Meta de hoje" · https://claude.ai/code/session_01W7mkF79h3Z5xPLzrWp8NhZ
- [P-138] [desde 11/12] [Médio] #646 · só a caixa "Meta de hoje" exige lição + revisão; as bolinhas da semana, o cartão "hoje" e a meta semanal da aba Metas continuam contando só lições (aluna que faz a lição e não revisa vê "revisão a fazer" na Estudo e "meta cumprida" nas Metas); `zh.reminder.body` ainda fala só de lições · `shared/wizard.js:115`, `:371`, `:393`, `shared/core/quase-iguais-chaves.js:80` · perguntar à Brune se a decisão de 04/12 vale só para a caixa; resolvido quando as telas ficarem coerentes
- [P-143] [desde 11/12] [Leve] #646 · a janela "Sua meta agora inclui a revisão" usa `blocker` vazio como sinal de "meta antiga": conta nova que pulou o plano ou convidado também a recebe · `shared/wizard.js:456-460` · resolvido quando usar outro sinal (ex.: data da meta) ou a autora aceitar
- [P-144] [desde 11/12] [Leve] #646 · o plano guardado em `localStorage` (`onboarding-plan`) vale 3 dias e só no aparelho: quem confirma o e-mail em outro aparelho perde o plano em silêncio · `shared/wizard.js:~506` · resolvido quando a autora aceitar ou o plano for guardado na conta

## Conversa "Cadastro de alunos e Google Agenda" (#689) · https://claude.ai/code/session_01KTCF2mBzG2M8vbE4BSoP42
- [P-163] [desde 15/12] [Leve] #689 · a limpeza da Parte 3 apagou a aula 731 (Rachel, 10/12) conferindo só assunto e presença (não `homework`/`notes`/`observations`/`skills`) e descartou a linha do Notion 643 por id fixo; não conferido na produção que a 643 era da "Aula 11 -" e que a aula 1222 manteve o vínculo do Notion · `docs/rollout-sql/2026-12-14-182-e-limpeza-aulas.sql:56-66` · resolvido quando a produção confirmar

## Conversa "Animações" (#714) · https://claude.ai/code/session_01W7mkF89QiFNr38n6yPKbfj

## Perguntas para a autora (não são de nenhuma conversa)
- (03/12) #599: conferir no artifact (versão 83) se a chave de cada item do código `PBP1.` é igual a `review_bank_items.import_key` e se o artifact usa a mesma normalização e o mesmo carimbo (FNV-1a) de `bankProgressNorm`/`bankProgressHash`; senão o casamento pelo texto nunca casa. Também: quando o site `pt` nascer, `pt/index.html` precisa carregar `shared/progresso-trazer.js`.
- (04/12) #612 foi mesclado às 23h43 de 03/12, e o texto do PR dizia "não mesclar antes de a dona olhar as capturas": conferir se ela viu, e se o "Deploy to GitHub Pages" ficou verde. Não conferido na produção: se `get_my_bank_card_class_state` (168, security definer, execute só authenticated) e `public_note_native` (169) ao vivo são iguais aos arquivos.
- (01/12) #590: a rotina da madrugada só gera o Récap sem teto depois do deploy da `review-bank-agent` v11. A produção hoje mostra a função na versão 18, atualizada em 30/11 por volta das 22h50 UTC, quase na hora do merge. Não deu para conferir se o motor novo já está nela. Alunos atrasados vão ter um primeiro Récap bem grande (decisão da autora).
- (01/12) #591: DECIDIDO pela autora em 14/12: "soeur" deve valer como CERTA em todo lugar (hoje já é na Trilha e no "Digite o que ouviu"; falta na Revisão, nos Jogos e na Acentuação). Falta implementar: pedir à conversa do #591 (ver `acentoNoQuase()` e as listas de Quase) e conferir depois.
- (05/12) #616: perguntar se alguém pode contar na produção quantos cartões têm `bankSeed` no bloco do curso e não em `_lang` (P-091); o Claude da madrugada não tem SQL.
- (05/12) #603: DECIDIDO pela autora em 14/12: a janela de novidades da aluna deve ESPERAR haver link do Meet ou do caderno (P-095); falta conferir/corrigir no código (shared/novidades.js:75, id `mural-aluna-2026-11`; ver P-155). Política e Meet/caderno (P-093): a autora acha que SIM, precisa de linha; conferido na main em 14/12: a Política (ajuda/textos/politica.html, shared/privacy-draft.js:284-291) JÁ cita o caderno e o Meet numa linha da tabela. Falta: a autora confirmar que o texto basta e avisar o advogado da inclusão.


## Resolvidas (ficam 7 dias e saem)
- [P-189] resolvida em 23/12 · #735 · Política e Ajuda passaram a citar o Trazer meu progresso (restou a imprecisão das datas: P-210)
- [P-188] resolvida em 23/12 · #737 · `shared/movimento.js` ignora clique em opção desativada
- [P-202] resolvida em 23/12 · #719 · CLAUDE.md já diz "publicada pelo PR #719"
- [P-203] resolvida em 23/12 · #728/#737 · `compartilhar.css` usa `var(--mov-menu-fecha, 150ms)`; `test_duracoes` 9/9
- [P-209] resolvida em 23/12 · #727 · ResizeObserver + `updateDimensions` no quadro do hanzi; `test_quadro_playwright` 21/21
- [P-181] resolvida em 22/12 · #729 · `updateAppIconCount` sai sem conta (`shared/core/revisao-decks.js:403`); `test_numero_no_icone` 43/43
- (22/12) `tests/conquistas/test_playwright.js` falha 29/30 na `main` (já falhava antes); o #731 (aberto) conserta; `tests/menus-suspensos` voltou a 113/113 pelo #732
- [P-107] [P-111] resolvidas em 21/12 · #670 · decisão da autora em 10/12: manter como está (registrado em `docs/historico/45-engajamento-4-semanas.md`, seção "177 e pendências P-107 a P-113"); não reabrir pelo código
- [P-108] resolvida em 21/12 · #670 · `ptNote` virou `noSiteNote` em `shared/admin-overview-ui.js` e o comentário do teste diz "nota do idioma sem site"
- [P-109] [P-110] resolvidas em 21/12 · #670 · `178_ficha_aulas_banco_e_feitas` na produção (`20261212052449`): aulas da ficha do Banco ligada entram na ficha e no lembrete; "Aulas feitas" só Presente ou sem presença; Ajuda atualizada; `tests/ficha-aluno/test_178.sql` 10/10
- [P-112] resolvida em 21/12 · #670 · `shared/admin-overview.css`: `.painel .aov-janela button{ min-height: 44px; }` na regra do celular
- [P-113] resolvida em 21/12 · #670 · histórico 45 e `CLAUDE.md` citam a 172 no Staging como `20261207154240`
- [P-064] [P-077] [P-081] [P-172] [P-173 leitura] [P-028] [P-078] resolvidas em 20/12 · #718 · aviso do "Mais 5" (`rb.endMoreHint`), link Trazer sem a faixa (`revisao-decks.js:670-674`), semente `bankSeed` fora do histórico do servidor (`progresso-trazer.js:187`), leitura de `_lang`, estudo anterior em tabela própria (185 na produção `20261218201429` e no Staging `20261218181010`); `test_trazer_progresso` 16/16, `test_trazer_semente_lang` 10/10, banco-revisao 1110/1110; a gravação do P-173 virou o P-193
- [P-187] resolvida em 20/12 · #722 · a frase com o login e as marcas das animações saiu da Política e do rascunho; a página de cookies tem uma linha genérica (decisão da autora de 19/12)
- [P-136] resolvida em 20/12 · #723 · a Política, o rascunho e a Ajuda citam a meta de estudo e "o que mais te trava" (o documento do advogado: a autora confirma)
- [P-122] resolvida em 19/12 · #673 · a lista de agendas lê todas as páginas: `supabase/functions/google-calendar/calendar-list.mjs` (`listAllCalendars`, segue o `nextPageToken`; o `maxResults=250` que ficou na linha 91 é o tamanho de CADA página, não um corte); `google-calendar` v7 na produção desde 12/12 (mesmo pacote da v10 do Staging); teste `tests/google-agenda-lista/test_paginas.mjs` 10/10. Marcada pela conversa "Google Agenda: lista", a pedido da autora
- [P-123] resolvida em 19/12 · #673 · a autora escolheu a opção B (12/12): evento de agenda que saiu da lista mostra "agenda que saiu da lista" no lugar do nome (`gcalReviewItemHTML` em `shared/google-calendar.js`, chave `panel.gcal.calendarGone`, pt-BR e en); conta como "a autora aceitar"; `tests/painel-professora/test_playwright.js` 919/919. Marcada pela conversa "Google Agenda: lista", a pedido da autora
- [P-124] resolvida em 19/12 · #673 · seção `## 174_gcal_list_drop_removed` no histórico 08 com Staging `20261209230102` e produção `20261210031510`. Marcada pela conversa "Google Agenda: lista", a pedido da autora
- (19/12) nada resolvido na main desde 18/12: só entrou o #717 (docs da rotina); o #718 (P-064, P-077, P-081, P-172, P-173, P-028) está aberto e não conta até mesclar; a 185 já está na produção `20261218201429` e no Staging `20261218181010` (conferido)
- [pergunta #658/#654] respondida em 18/12 · só existe 1 conta de professora/admin e ela tem a permissão `review_bank`; `my_class_links` na produção idêntica à 176; `_gcal_materialize` igual à 181 (só mudam comentários)
- [P-174] [P-175] [P-176] [P-161] [P-162] resolvidas em 18/12 · #713 · 184 (retry em ordem, Juntar leva as aulas, hífen/ponto, outra cópia ativa, comentário pede confirmação) no Staging `20261217134039`; produção pelo SQL Editor (não aparece no `list_migrations`); `google-calendar` v8 na produção; ver P-183 a P-186
- [P-164] [P-165] [P-178] [P-179] [P-182] resolvidas em 18/12 · #714 · marca só com id da conta, lista vazia não grava, sino e "marcar todos" ajustados, luz só no toque que acertou; testes de animações e sino passam (ver P-187, P-188)
- [P-171] resolvida em 18/12 · #715 · chamadas do rodapé nascem `hidden`; `test_entrada_idioma` 180/180, `tests/seo` 96/96
- [P-180] resolvida em 18/12 · #709 · docs dizem que o Android não mostra o número
- [pergunta #644] respondida em 17/12 · `get_teacher_student_overview` na produção igual à 173 (só faltam 5 comentários), security definer, execute só para authenticated; `review_bank_requests.decision_note` existe (text)
- [pergunta #693] respondida em 17/12 · cada site tem o próprio manifest (`fr/`, `zh/`, `pt/manifest.json`, scope `./`): são 3 apps separados, o número de um não vai para o ícone dos outros
- [P-169] [P-170] resolvidas em 17/12 · #693 · trava de busca com falha (`revisao-decks.js:401-403`) e timer cancelado no logout (`:414-418`); `test_numero_no_icone` 37/37
- [P-166] [P-167] [P-168] resolvidas em 17/12 · #706 · `muralComPainel`, aviso "Carregando" do painel e marca do aparelho só apagada com permissões lidas
- [P-160] resolvida em 16/12 · #689 · alarme falso: a 182 foi aplicada pelo SQL Editor (não entra no `list_migrations`); `google_calendar_delete_lesson` existe na produção, security definer, `search_path=public`, execute para authenticated, corpo igual ao do repositório (só muda a quebra de linha CRLF); conferido em 15/12
- [P-137] resolvida em 16/12 · #674 · lê só o servidor, sem loadState (mas ver P-172)
- [P-146] resolvida em 16/12 · #697 · linha do Estado atual corrigida
- [P-147] resolvida em 16/12 · #697 · run.sh aplica a 176 e test_145 olha decision_note
- [P-148] resolvida em 16/12 · #697 e #702 · reposição só na categoria do cartão (teste no navegador 23/23)
- [P-139] resolvida em 16/12 · #698 · primeiro nome só se a ficha tiver uma palavra
- [P-140] resolvida em 16/12 · #698 · aviso exige outra ficha ligada ao convite (183)
- [P-141] resolvida em 16/12 · #698 · botão para dispensar o aviso (`teacher_invite_conflict_dismiss`, 183)
- [P-149] resolvida em 16/12 · #698 · eventos ordenados no `gcal_ingest` (ver P-174 para o retry)
- [P-150] resolvida em 16/12 · #698 · `removeStudentLink` confere 1 linha
- [P-151] resolvida em 16/12 · #698 · oferece todas as candidatas
- [P-152] resolvida em 16/12 · #698 · Esc só cancela
- [P-153] resolvida em 16/12 · #698 · test_176 roda depois da 180
- [P-016] resolvida em 16/12 · #523 · título neutro e `<noscript>` nas duas línguas (html lang ainda pt-BR)
- [P-142] resolvida em 15/12 · #670 · os arquivos 177 e 178 já estão na main
- [P-154] resolvida em 15/12 · #684 · erro de rede no login avisa e o bloco de ajuda some ao sair
- [P-134] resolvida em 15/12 · #684 · `tests/i18n/test_playwright.js` 215/215
- [P-156] resolvida em 15/12 · #686 · contagem da tag segue os outros filtros
- [P-157] resolvida em 15/12 · #686 · `test_i18n_unit` 2339/2339
- [P-158] resolvida em 15/12 · #683 · `test_i18n_unit` 2339/2339
- [passo manual] resolvida em 14/12 · #598 · a autora confirmou que o texto de `docs/rotina-banco/tarefa-nova-producao.txt` já estava colado na tarefa agendada do Banco
- [P-159] resolvida em 14/12 · #654 · decisão da autora: deixar o sobrenome antigo no histórico de commits como está (sem reescrever)
- [P-145] resolvida em 12/12 · #668 · `plano-entrada-neutro.js` tira `blocker` dos dois lados; conjugação 344/344, desafios 2333/2333, ditados 807/807, módulos e níveis 91/91
- [P-075] [P-074] resolvidas em 11/12 · #644 · a releitura do progresso antes de montar o plano e o "Pronto" só com save conferido (mas ver P-137)
- [P-079] [P-080] [P-003] [P-027] [P-070] [P-089] resolvidas em 11/12 · #644 (conforme o texto do PR e o ajudante; P-070 deixou uma ponta, ver P-148)
- [P-117] [P-118] [P-119] resolvidas em 11/12 · #649 · marca `bankEvIds` no cartão e nota mais próxima; `test_semear_aula` 41/41
- [P-114] [P-115] [P-116] resolvidas em 11/12 · #654 · prévia sem sobrenome, "Editar ficha" oferece a ficha sem conta (ver P-139), cópia assume a aula (180 na produção `20261210180046`); capturas de `previa-novidades/` não abertas
- [P-120] [P-121] [P-128] [P-129] [P-130] [P-131] resolvidas em 11/12 · #658 · trava, versões anotadas, avisos e `has_permission` (181 na produção `20261210191117`; ver P-140, P-141, P-149, P-150)
- [P-135] resolvida em 11/12 · #650 · `tests/registro/test_registry.js` 90/90
- [P-125] [P-126] [P-127] resolvidas em 11/12 · #659 · vínculo que não é português primeiro, histórico corrigido, texto C do /pt sem lição
- [P-132] resolvida em 11/12 · #657 · a troca da missão espera `CARDS_READY_FOR_MISSIONS`
- [P-133] resolvida em 11/12 · #664 · Desfazer confere `RBC.sid` e o modo
- [P-101] [P-102] [P-103] resolvidas em 11/12 · #651 · `i18n:change` chama `syncHanziReviewButton`, sobras removidas, `aria-describedby` no botão do Deck
- [P-093] [P-094] [P-095] [P-096] [P-097] [P-098] [P-099] resolvidas em 11/12 · #652 · Política cita Meet, atalho filtra idioma, caixas "Invite link" x "Class link (Google Meet)", migration 176_my_class_links_active_link na produção (`20261210112915`; corpo ao vivo não conferido), artigo cita "Salvar alunos"
- [P-086] resolvida em 10/12 · #634 · "Escrever lembrete" com o português (migration 175 na produção `20261210024056`; teste registro ainda falha por outro motivo, ver P-135)
- [P-090] [P-091] [P-092] resolvidas em 10/12 · #641 · comparação pelo momento da cópia, marca da aula mantida no empate, nota confirmada contada (`test_semear_aula` 31/31; ver P-117 a P-119)
- [P-100] resolvida em 10/12 · #637 · `pt/app.js:225` chama `repaintExportForUiLanguage`
- [P-104] [P-105] resolvidas em 10/12 · #638
- [P-106] resolvida em 10/12 · #636 · `test_137.sql` usa "Luana T"
- [P-076] resolvida em 10/12 · #645 · `tests/i18n/test_i18n_unit.js` passa (rc=0)
- [P-087] resolvida em 05/12 · #603 · as migrations 166_class_links_meet_notebook e 167_teacher_class_links_cover estão na main; produção confere (`20261203135551`, `20261203135556`)
- [P-004] [P-011] resolvidas em 05/12 · #614 · migration 170 na produção (`20261204135857`) e no Staging (`20261203135735`)
- [P-010] [P-012] [P-013] [P-014] resolvidas em 05/12 · #614 · nota para idioma sem site, conferência 14/14/14, plano e rodapé UTC
- [P-068] [P-069] [P-071] [P-063] resolvidas em 05/12 · #620 · chips somem fora da sessão e na tela final, resumo soma as filas (ver P-089), categoria antes do limite
- [P-061] resolvida em 05/12 · #603 · Enter no combobox sempre faz `preventDefault`
- [P-072] [P-073] [P-065] resolvidas em 05/12 · #615 · chinês por caractere, fonte só do campo certo, Revisão do nível fica aberta (ver P-104 e P-105)
- [P-084] [P-088] resolvidas em 05/12 · #616 · semente antes das notas pendentes; CLAUDE.md atualizado (ver P-090)
- [P-085] resolvida em 05/12 · #616 · `bankSeed` em `PROGRESS_FIELDS` (mas ver P-091)
- [P-021] [P-022] resolvidas em 05/12 · #604 · cópia fantasma ignorada e rolagem só se a unidade estiver fora da vista
- [P-082] resolvida em 04/12 · sem PR · `test_quase_iguais.js` voltou a 2770/2770
- [P-083] resolvida em 04/12 · #612 · arquivo da 168 está na main e o CLAUDE.md cita
- [P-055] resolvida em 04/12 · #598 · texto do jogo "N de M frases vistas, K certas"
- [P-056] resolvida em 04/12 · #598 · ✕ do painel de erro com contraste 4,9:1
- [P-057] resolvida em 04/12 · #598 · chave `games.almost` e `exprMeaningBoxHTML` removidas (conferido na main)
- [P-058] resolvida em 04/12 · #598 · inglês de "espèce de con" ajustado (aprovação do revisor de conteúdo não conferida)
- [P-018] resolvida em 04/12 · #605 · conferido no ar que a CSP não bloqueia o GA4
- [P-007] resolvida em 04/12 · #515 · a página `/aulas/` agora só tem um link para o formulário (nada do Google Forms carrega); `tests/aulas` 66/66
- [P-038] resolvida em 04/12 · #606 · cinza do botão desativado no guia de estilo; prévia decidida (A)
- [P-066] resolvida em 04/12 · #610 · comentários de badge_grants seguem a regra da 165
- [P-030] resolvida em 04/12 · #608 · ajuda do iPhone com alertas negados
- [P-002] resolvida em 03/12 · sem PR certo · o "Estado atual" do CLAUDE.md já cita a `review-bank-agent` v18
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
