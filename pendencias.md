# Pendências da revisão diária

Memória da tarefa "Revisão diária do trabalho (madrugada)". Só a rotina grava aqui; nada daqui vai para a `main` nem para o site.
Cada pendência fica embaixo da conversa que precisa resolvê-la. Toda noite a rotina confere na `main` (e na produção, só leitura)
quais foram resolvidas, move essas para "Resolvidas" e acrescenta as novas.

Formato de cada linha: `- [P-NNN] [desde DD/MM] [Severo já no ar | Severo corrigir antes de ligar | Médio | Leve] #PR · o problema · onde (arquivo:linha) · como conferir que foi resolvido`

Atualizado em: 10/12

## Conversa "Banco de Revisão" · https://claude.ai/code/session_01MbTyCoU1yEuwCeRkWS9maB
- [P-075] [desde 03/12] [Severo já no ar] #599 · "Trazer meu progresso" decide quem tem histórico olhando o `STATE.cards` da aba (pode estar velho) e não confere de novo ao clicar em "Trazer"; a semente grava `reps` = caixa (até 5) e, na junção do progresso, o registro com mais `reps` vence: aba antiga + a aluna estudou o cartão no celular (ex.: Errei, reps 1, 0 XP, então a barreira de save não trava) = a semente sobrescreve a revisão real; o mesmo vale se o Modo aula der nota ao cartão entre a conferência e o clique · `shared/progresso-trazer.js:68` e `:154` · resolvido quando `bankProgressSeed` pular cartão com `reps>0`, `state!=='new'` ou `lastReview` e o progresso for relido antes de montar o plano
- [P-074] [desde 03/12] [Médio] #599 · a janela diz "Pronto! N itens trazidos" e marca "Progresso trazido em DD/MM" mesmo quando o `saveState()` não gravou (retorna sem erro na barreira do Recomeçar, com sessão local velha ou progresso não carregado; `loadState()` então descarta a semente) · `shared/progresso-trazer.js:155-158` · resolvido quando o "Pronto" só aparecer com o save confirmado (ou o progresso for relido antes)
- [P-077] [desde 03/12] [Leve] #599 · o link "Trazer meu progresso" só aparece junto da faixa dos cartões da professora, que some com 0 cartões para hoje: quem já fez os do dia (ou tem tudo agendado) não acha onde colar o código, nem o "Trazer de novo" · `shared/core/revisao-decks.js:638-643` (faixa nula em `:214`) · resolvido quando o link aparecer também sem a faixa (ou a autora aceitar)
- [P-078] [desde 03/12] [Leve] #599 · cores fixas sem token no bloco novo (`--bad`, `--success`, `--warn` não existem no fr/zh; erro vermelho com contraste baixo no escuro) e `textarea` com 14px (zoom no iPhone; regra pede 16px) · `shared/review-bank.css` (bloco "Trazer meu progresso") · resolvido quando usar `--error-red-text` e tokens do projeto e 16px
- [P-079] [desde 03/12] [Leve] #599 · só o cartão principal recebe o progresso: o reverso `-b` e o `-c2` em diante de Cloze continuam novos; o PR não diz se é de propósito · `shared/progresso-trazer.js:60` · resolvido quando a autora confirmar ou o texto do PR/da janela explicar
- [P-080] [desde 03/12] [Leve] #599 · a semente não grava `fsrsMigrated: true`; cartão que chegou no meio da sessão pode ter a dificuldade recalculada (1 em vez de 5) no próximo carregamento · `shared/progresso-trazer.js:81` · resolvido quando a semente incluir `fsrsMigrated: true`
- [P-081] [desde 03/12] [Leve] #599 · a semente não passa por `logBankHomeStudy`: o Banco da professora continua vendo o item como estava, enquanto a aluna o vê como "já estudado" (pode ser de propósito) · `shared/progresso-trazer.js` · resolvido quando a autora confirmar ou o PR explicar
- [P-070] [desde 02/12] [Leve] #597 · a troca de chip zera `reviewHistory`, `reviewPeek` e `reviewRequeued` ("‹ Anterior" e refazer nota perdem as respostas de antes; o teto de um reforço por cartão volta a zero) e dispara `lesson_start` de novo no GA4 · `shared/core/revisao-decks.js:~796-799` · resolvido quando a troca preservar esses estados ou a autora aceitar
- [P-064] [desde 01/12] [Leve] #590 · o "Mais 5" puxa vencidos de qualquer origem sem olhar a aba (Última aula/Erros) e o texto da tela não diz isso (a chamada dupla de `rbcMoreItems()` foi consertada pelo #620) · `shared/review-bank-class.js:139-150` · resolvido quando a autora confirmar ou o texto explicar
- [P-003] [desde 25/11] [Leve] #518 · ao juntar fichas, o pedido repetido recusado ganha uma marca dentro do texto que a aluna escreveu · `shared/supabase_migrations/145_review_bank_merge_keep_history.sql:70` · resolvido quando o texto da aluna ficar intacto (a marca em outro campo)
- [P-016] [desde 26/11] [Leve] #523 · `sair-cartoes/` nasce com `lang="pt-BR"` e `<title>` em português até o JS rodar; no site em inglês pisca português e, sem JS, fica em branco · `sair-cartoes/index.html:2` e `:27` · resolvido quando o título inicial for neutro e houver `<noscript>` nas duas línguas (ainda aberto em 03/12)
- [P-033] [desde 28/11] [Leve] #546 · a 155 copia os motivos antigos mas não passa `teacher_cards_digest_prefs.frequency='semanal'` para `channels.cartoes_professora_semanal`: quem escolheu o semanal entre 26 e 27/11 pode ter perdido a escolha; não conferido na produção (CLAUDE.md diz que as tabelas antigas estão vazias) · `shared/supabase_migrations/155_cards_digest_anonymous_answers.sql:152-155` · resolvido quando a produção confirmar 0 linhas semanais
- [P-027] [desde 27/11] [Leve] #532 · botões rosa da página com texto branco `#fff` sobre `#E36BCA` (contraste ~2,9:1) e fora do `docs/email/PADRAO-EMAIL.md:15` (texto escuro); o título do PR sugere que foi pedido da autora, confirmar · `sair-cartoes/index.html:87` e `:94` · resolvido quando a autora confirmar a cor ou o contraste chegar a 4,5:1
- [P-028] [desde 27/11] [Leve] #532 · documentação desatualizada: `docs/email-cartoes-professora-proposta.md:61` ainda diz "produção pendente" para a 149 (já aplicada) e a prévia `docs/email/previas/sair-cartoes-previa.html` citada no CLAUDE.md não está na `main` · `docs/email-cartoes-professora-proposta.md`, `CLAUDE.md` · resolvido quando as duas frases forem corrigidas
- [P-089] [desde 05/12] [Médio] #620 · `STATE.reviewSessionCarry` só é zerado em `startReviewSession`; Palavras difíceis e sessão de deck não passam por lá: trocar de categoria na sessão da professora (carry 6), sair e fazer 3 cartões em Palavras difíceis mostra "9 revisados" e grava tempo médio com 9 · `shared/core/revisao-decks.js:373` e `:799`, `shared/core/quase-iguais-simples.js:175` e `:214`, `shared/core/licao-base.js:203` e `:222` · resolvido quando o carry for zerado em todo início de sessão

## Conversa "Site pt" · https://claude.ai/code/session_01W7mkF52wC7pmhXfot7kN1d
- [P-118] [desde 10/12] [Leve] #641 · a condição 1 de `bankSeedCoversEvent` compara o relógio do servidor com o do aparelho da aluna: aparelho mais de 1 min atrasado faz a nota que já está no estado FSRS copiado ser aplicada de novo (revisão contada duas vezes; com Errei, 2 lapsos) · `shared/review-bank-student.js:135` · resolvido quando a condição 1 valer só para a escada antiga (no FSRS a condição do `lastReview` basta)
- [P-119] [desde 10/12] [Leve] #641 · a folga de 60 s também vale contra o `lastReview` do item: "Refazer" no Modo aula (Errei 10:00:00, cópia 10:00:20, Bom 10:00:40 no mesmo item) perde a segunda nota · `shared/review-bank-student.js:137` · resolvido quando a folga não valer nesse caso ou a autora aceitar
- [P-117] [desde 10/12] [Médio] #641 (já existia antes) · o resultado de `ack_my_bank_reviews` não é conferido: nota aplicada e salva, ack falha (rede), na próxima leitura a mesma nota é aplicada de novo (dupla contagem no FSRS) · `shared/review-bank-student.js:113` · resolvido quando a falha do ack impedir reaplicar (ex.: marcar o evento como aplicado no estado do cartão)
- [P-125] [desde 10/12] [Leve] #634 · no bloco Engajamento, faixa "Nenhum", filtro "Todos os idiomas", `remindFor(p, null)` pega o primeiro vínculo: aluno com francês e português pode cair no português e a janela fica desativada ("no_cards") · `shared/admin-overview.js:38` (chamador `shared/admin-overview-ui.js:187`) · resolvido quando preferir o vínculo que não é português ou o do idioma em que está parado
- [P-126] [desde 10/12] [Leve] #634 · o histórico diz que a Edge Function "precisa de novo deploy" mas CLAUDE.md e o PR dizem v3 publicada (a produção está na v3; conteúdo de `SITE_OF` não conferido por SQL/leitura) · `docs/historico/43-site-pt-sem-trilha.md` (seção P-086) · resolvido quando o histórico disser que a v3 foi publicada
- [P-127] [desde 10/12] [Leve] #634 · `bySite.pt` só existe em inglês: aluno de português com site em pt-BR recebe rascunho C "uma lição rapidinha" e o /pt não tem lição · `shared/admin-reminder-ui.js` (`bySite.pt`) · resolvido quando o texto do pt não falar em lição ou a autora aceitar

## Conversa "Cadastro de alunos e Google Agenda" · https://claude.ai/code/session_01KTCF2mBzG2M8vbE4BSoP42
- [P-114] [desde 10/12] [Severo já no ar] #629 · nome e sobrenome de um aluno real de português num chip da prévia, no repositório público (regra "Nada que identifique aluno") · `docs/alunos-cadastro/previa.html:51` · resolvido quando o chip usar só o primeiro nome ou um nome inventado; conferir também as capturas de `docs/alunos-cadastro/previa-novidades/` (só a janela pt-BR foi aberta pela revisão)
- [P-115] [desde 10/12] [Médio] #629 · "Editar ficha" só procura a ficha por `linked_student_id`: aluno cadastrado sem conta que entra pelo link geral ou por turma ganha uma 2ª ficha ligada à conta, e a antiga (com as aulas do Google/Notion) fica em "Ainda sem conta" sem como ser ligada (índice único, `already_student`); só "Juntar fichas" resolve · `shared/teacher-roster.js` (`rosterOpenForLink`) · resolvido quando, antes de criar, oferecer a ficha sem conta do mesmo idioma cujo nome bate com o nome ou com os nomes da agenda
- [P-116] [desde 10/12] [Médio] #640 · a aula fica presa à cópia lida primeiro: se a professora desmarca (ou o "Atualizar lista" tira) a agenda dessa cópia, remarcação do evento deixa a aula com data e hora antigas e cancelamento vira "ignored" sem aviso (nada se apaga) · `shared/supabase_migrations/176_gcal_same_event_two_calendars.sql:16-22` e `_gcal_apply` da 138 (~:165) · resolvido quando a cópia atual assumir o `google_event_ref` (ou atualizar data/hora) e o cancelamento olhar as outras cópias; não conferido na produção: onde estão as cópias dos 14 eventos duplicados
- [P-120] [desde 10/12] [Leve] #640 · sem trava contra duas leituras ao mesmo tempo (rotina e "Sincronizar agora"): cada uma cria uma aula e o índice não impede · `176_gcal_same_event_two_calendars.sql:16-22` · resolvido quando houver trava (advisory lock) ou a autora aceitar
- [P-121] [desde 10/12] [Leve] #640 · o registro da 176 não traz a versão aplicada no Staging (`20261210024408`) nem na produção (`20261210024411`) · `docs/historico/08-public-deck-migrations-rollout-059-069.md` (seção 176) · resolvido quando as versões forem anotadas
- [P-128] [desde 10/12] [Leve] #629 · em `accept_invite_code`, se a conta já está em outra ficha da professora o vínculo é criado, a ficha não é ligada e o link é revogado; a tela não avisa (`card_linked:false`) · `shared/supabase_migrations/173_alunos_cadastro.sql` (bloco do link da ficha) · resolvido quando a tela avisar
- [P-129] [desde 10/12] [Leve] #629 · se `link_review_bank_student` falha no campo "Já tem conta no site?" o erro só vai ao console e a tela mostra "Ficha salva" · `shared/teacher-roster.js` (`rosterSave`) · resolvido quando o erro aparecer
- [P-130] [desde 10/12] [Leve] #629 · `removeStudentFromFicha` arquiva a ficha mesmo quando `removeStudentLink` devolve `ok:false` (ficha em Ex-alunos com vínculo ainda ativo) · `shared/admin-students.js:206-207` · resolvido quando só arquivar com ok
- [P-131] [desde 10/12] [Leve] #629 · `teacher_card_invite_link` e `teacher_roster` checam só `is_teacher()`, não `has_permission('review_bank')` como `link_review_bank_student` · `173_alunos_cadastro.sql` · resolvido quando a checagem for igual ou a autora aceitar
- [P-135] [desde 10/12] [Leve] #629 · `tests/registro/test_registry.js` segue com 1 falha (89/90, igual antes): agora por literais `'portugues'` fora do registro em `teacher-roster.js:4`, `:70` e `:92` · `shared/teacher-roster.js` · resolvido quando os literais vierem do registro e o teste passar

## Conversa "Google Agenda: lista" · https://claude.ai/code/session_01W7mkF4iqmJot9jd8prH5xV
- [P-122] [desde 10/12] [Leve] #642 · a lista do Google é pedida com `maxResults=250` sem páginas seguintes: com mais de 250 agendas, desmarcadas fora da 1ª página sairiam da lista (voltam na próxima atualização) · `supabase/functions/google-calendar/index.ts:91` · resolvido quando paginar ou a autora aceitar
- [P-123] [desde 10/12] [Leve] #642 · evento de agenda que saiu da lista e ainda está em "Para conferir"/"Fora do site" aparece sem o nome da agenda (`left join`) · `shared/supabase_migrations/120_gcal_outside_tab.sql` (`google_calendar_review_items`) · resolvido quando o nome vier do evento ou a autora aceitar
- [P-124] [desde 10/12] [Leve] #642 · a 174 não está no histórico 08 e a versão do Staging (`20261209230102`) não foi anotada (produção `20261210031510`) · `docs/historico/08-public-deck-migrations-rollout-059-069.md` · resolvido quando registrada

## Conversa "Avaliação de Nielsen" · https://claude.ai/code/session_01W7mkF7g3vC2EzQzjY2by94
- [P-133] [desde 10/12] [Leve] #647 · o "Desfazer" do corte no Modo aula reinsere o item do aluno A nos slides do aluno B se a professora trocou de aluno antes de tocar (só a tela; o banco volta certo) · `shared/review-bank-class.js:~174-178` · resolvido quando o callback checar `RBC.sid === it.bank_student_id` e o modo
- [P-134] [desde 10/12] [Leve] #647 · referência velha do teste: os modais ganharam o parágrafo do e-mail de reserva e `tests/i18n/test_playwright.js` passou de 209/209 para 203/209 (6 checks "modais em inglês/idênticos" no fr e no zh); o "depois" está certo · `tests/i18n/test_playwright.js:197-203` (`expectedModals`) · resolvido quando `expectedModals` incluir o parágrafo e voltar a 209/209

## Conversa "Menus suspensos" · https://claude.ai/code/session_01W7mkF8t4kkmidka482uXqM
- [P-093] [desde 05/12] [Severo já no ar] #603 · a Política não descreve o que o PR passou a guardar e mostrar: o link do Meet (por turma em `classrooms` e por aluno em `teacher_students`) não aparece em lugar nenhum, e a linha "Cadernos das aulas (Google Docs)" diz "Quem acessa: Professora; a ferramenta de IA", mas desde a 166 o link do caderno também vai para a conta da aluna (`my_class_links`, "Meu caderno") · `shared/privacy-draft.js:284-289`, `ajuda/textos/politica.html:59` (e a versão em inglês) · resolvido quando a Política (e o documento do advogado) citarem Meet e o acesso da própria aluna ao caderno; "novidade vista" cabe em "Progresso de estudo"
- [P-094] [desde 05/12] [Médio] #603 · o atalho 🗂️ do cartão do Início pode abrir o aluno errado no Banco: sem ficha ligada (ou arquivada) `RB.cur` fica no último aluno aberto e a professora vê o Banco da "Bia" no cartão da "Ana"; a busca por `linked_student_id` não filtra idioma (ficha de pt abre no mural do fr) · `shared/review-bank.js:121-126`, `renderMuralHome` em `shared/mural.js` · resolvido quando filtrar por `language_app_key === APP_KEY` e, sem achar, avisar ou esconder o 🗂️
- [P-095] [desde 05/12] [Médio] #603 · a janela de novidades da aluna diz que o caderno e o link da aula "agora ficam no seu mural", mas a caixa "Links da aula" só aparece com Meet salvo ou ficha ligada com caderno (os Meets nascem vazios): a maioria vê a janela e não acha a caixa · `shared/novidades.js:43`, `shared/mural.js:1157` · resolvido quando a janela esperar haver link ou o texto mudar (perguntar à Brune qual); precisa conferir na produção quantas alunas ativas têm caderno ou Meet hoje
- [P-096] [desde 05/12] [Leve] #603 · duas caixas chamadas "Class link" no inglês (`mural.meet.label` e `mural.manage.link`), uma embaixo da outra; a professora pode mandar o link errado · `shared/i18n/en.js`, `muralLinkBoxHTML` em `shared/mural.js` · resolvido quando os dois títulos forem diferentes (ex.: "Class link (Google Meet)" x "Invite link")
- [P-097] [desde 05/12] [Leve] #603 · no mural da turma sem Meet, "Entrar na aula" usa o Meet individual da aluna (`room.meet_url || my.meet_url`): aluna de dupla que também tem aula sozinha cai na sala errada · `shared/mural.js` (linha `const meet = ...`) · resolvido quando a turma não usar o Meet individual
- [P-098] [desde 05/12] [Leve] #603 · `my_class_links` entrega o endereço do caderno sem exigir vínculo ativo: ex-aluna com ficha ainda ativa continua recebendo · `shared/supabase_migrations/166_class_links_meet_notebook.sql:69-71` · resolvido quando houver `exists` de vínculo ativo (migration nova; não conferido na produção quantas fichas estão nesse caso)
- [P-099] [desde 05/12] [Leve] #603 · o artigo de ajuda manda "tocar em Salvar" / "tap Save", mas o botão é "Salvar alunos" / "Save students" · `ajuda/textos/novo-mural.html` e `.en.html` · resolvido quando o texto citar o nome do botão

## Conversa "Central de Controle plano" · https://claude.ai/code/session_01W7mkF6UAWsrJCnTY3YddXY
- [P-107] [desde 05/12] [Leve] #614 · o `coalesce(r.student_id, s.linked_student_id)` faz revisões antigas de turma de uma ficha que virou individual contarem para a conta ligada depois (e, no caso inverso, ficha individual que virou turma perde a contagem da dona); hoje 0 de 81 revisões caem nisso · `shared/supabase_migrations/170_admin_overview_class_reviews_fix.sql:33` · resolvido quando a autora aceitar ou o ramo de turma usar `r.student_id` quando preenchido
- [P-108] [desde 05/12] [Leve] #614 · nomes desatualizados: variável `ptNote` (vale para qualquer idioma sem site) e comentário "nota do filtro Português (só com ele)" · `shared/admin-overview-ui.js:388`, `tests/central-de-controle/test_overview_ui_unit.js:157` · resolvido quando renomear e corrigir o comentário
- [P-109] [desde 07/12] [Leve] #622 · o bloco "Aulas" da ficha só conta aulas com `student_id` da aluna ou da turma dela: aula gravada pelo Google Agenda/Notion só com `bank_student_id` (aluna sem conta na época, migration 138) e depois vinculada fica de fora (já era assim antes, não é regressão); não conferido na produção quantas linhas de `teacher_class_logs` caem nisso · `shared/supabase_migrations/171_teacher_student_classes_summary.sql:41-45` · resolvido quando a função também juntar `bank_student_id` de fichas com `linked_student_id` = aluna, ou a autora aceitar
- [P-110] [desde 07/12] [Leve] #622 · "Aulas feitas" conta toda aula já passada, inclusive com rótulo de falta, "other" (ex.: Cancelada) e aula do Google Agenda sem presença: 4 aulas com 1 falta mostram "4 aulas feitas · presença 75%", e o artigo de ajuda diz "quantas aulas o aluno já teve" · `shared/supabase_migrations/171_teacher_student_classes_summary.sql:48`, `ajuda/textos/ficha-do-aluno.html` · perguntar à Brune se falta/cancelada entra em "feitas"; resolvido quando a regra ou o texto da ajuda ficarem coerentes
- [P-111] [desde 08/12] [Leve] #623 · no desenho da novidade o chip "4 semanas" usa `var(--nvd-roxo)` com `color:#fff` (regra "Caixas da marca com texto" pede token `--on-*`); contraste ok, só foge do padrão · `shared/novidades.css:74` · resolvido quando usar token do projeto ou a autora aceitar
- [P-112] [desde 08/12] [Leve] #623 · os botões "7 dias | 4 semanas" (`.aov-janela`) não entram na regra de 44px de toque dos filtros (ficam ~38px no celular) · `shared/admin-overview.css:84` · resolvido quando `.aov-janela` ganhar a mesma altura mínima
- [P-113] [desde 08/12] [Leve] #623 · texto do PR e do registro dizem 172 no Staging e na produção com a versão `20261207155200`, mas o Staging tem `20261207154240` (a produção confere) · `docs/historico/45-engajamento-4-semanas.md`, `CLAUDE.md` ("Estado atual") · resolvido quando o registro citar a versão do Staging

## Conversa "Revisão rápida e botões desativados" · https://claude.ai/code/session_01W7mkF5zLCteCJAUJhjs5vM
- [P-132] [desde 10/12] [Leve] #633 · `swapImpossibleRevisaoMission` troca a missão de Revisão e grava `STATE.daily.missionSwapped` pelo dia todo; se o desenho das missões rodar antes de os cartões da professora/próprios entrarem em `STATE.cards`, a missão vira Conjugação/Caracteres/áudio sem volta (ordem de carga não confirmada) · `shared/core/estado-trilha-desafios.js:~370-382` (chamada ~:479 e ~:696) · resolvido quando a troca esperar a carga dos cartões ou um teste mostrar que não ocorre
- [P-101] [desde 05/12] [Leve] #619 · o botão "Revisar caracteres" do zh perdeu o `data-i18n`: o texto só é escrito em `syncHanziReviewButton()` (dentro de `renderHanziLessonsGrid()`); trocar o idioma do site com a aba Hanzi aberta pode deixá-lo no idioma antigo · `zh/app.js:~1763`, `zh/index.html:5134` · resolvido quando `i18n:change` chamar `syncHanziReviewButton`
- [P-102] [desde 05/12] [Leve] #619 · sobras sem uso: chaves `review.mode.speed.empty` e `review.today.speedSplitAria` e CSS `.speed-split` nos três `index.html` · `shared/i18n/pt-BR.js`, `en.js`, `fr/index.html`, `zh/index.html`, `pt/index.html` · resolvido quando forem removidas
- [P-103] [desde 05/12] [Leve] #619 · o botão "Estudar agora" desativado do Deck não tem `aria-describedby` apontando para "Nada para hoje neste Deck" · `shared/deck-browser.js:~663` · resolvido quando a mensagem for ligada ao botão

## Perguntas para a autora (não são de nenhuma conversa)
- (03/12) #599: conferir no artifact (versão 83) se a chave de cada item do código `PBP1.` é igual a `review_bank_items.import_key` e se o artifact usa a mesma normalização e o mesmo carimbo (FNV-1a) de `bankProgressNorm`/`bankProgressHash`; senão o casamento pelo texto nunca casa. Também: quando o site `pt` nascer, `pt/index.html` precisa carregar `shared/progresso-trazer.js`.
- (04/12) #612 foi mesclado às 23h43 de 03/12, e o texto do PR dizia "não mesclar antes de a dona olhar as capturas": conferir se ela viu, e se o "Deploy to GitHub Pages" ficou verde. Não conferido na produção: se `get_my_bank_card_class_state` (168, security definer, execute só authenticated) e `public_note_native` (169) ao vivo são iguais aos arquivos.
- (04/12) #598: passo manual da autora ainda pendente: colar `docs/rotina-banco/tarefa-nova-producao.txt` na tarefa agendada do Banco (`trig_01Ta2vz9PGZktySgX5qMxQj9`) agora que o PR foi publicado.
- (01/12) #590: a rotina da madrugada só gera o Récap sem teto depois do deploy da `review-bank-agent` v11. A produção hoje mostra a função na versão 18, atualizada em 30/11 por volta das 22h50 UTC, quase na hora do merge. Não deu para conferir se o motor novo já está nela. Alunos atrasados vão ter um primeiro Récap bem grande (decisão da autora).
- (01/12) #591: "soeur" agora é certo na Trilha e no "Digite o que ouviu", mas continua Quase na Revisão, nos Jogos e na Acentuação; pergunta já aberta no PR.
- (05/12) #616: perguntar se alguém pode contar na produção quantos cartões têm `bankSeed` no bloco do curso e não em `_lang` (P-091); o Claude da madrugada não tem SQL.
- (05/12) #603: a janela de novidades da aluna deve esperar haver link (P-095)? E a Política precisa de linha nova sobre Meet e caderno (P-093); avisar o advogado.

## Resolvidas (ficam 7 dias e saem)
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
