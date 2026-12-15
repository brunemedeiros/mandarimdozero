# Pendências da revisão diária

Memória da tarefa "Revisão diária do trabalho (madrugada)". Só a rotina grava aqui; nada daqui vai para a `main` nem para o site.
Cada pendência fica embaixo da conversa que precisa resolvê-la. Toda noite a rotina confere na `main` (e na produção, só leitura)
quais foram resolvidas, move essas para "Resolvidas" e acrescenta as novas.

Formato de cada linha: `- [P-NNN] [desde DD/MM] [Severo já no ar | Severo corrigir antes de ligar | Médio | Leve] #PR · o problema · onde (arquivo:linha) · como conferir que foi resolvido`

Atualizado em: 15/12

## Conversa "Banco de Revisão" · https://claude.ai/code/session_01MbTyCoU1yEuwCeRkWS9maB
- [P-077] [desde 03/12] [Leve] #599 · o link "Trazer meu progresso" só aparece junto da faixa dos cartões da professora, que some com 0 cartões para hoje: quem já fez os do dia (ou tem tudo agendado) não acha onde colar o código, nem o "Trazer de novo" · `shared/core/revisao-decks.js:638-643` (faixa nula em `:214`) · resolvido quando o link aparecer também sem a faixa (ou a autora aceitar)
- [P-078] [desde 03/12] [Leve] #599 · cores fixas sem token no bloco novo (`--bad`, `--success`, `--warn` não existem no fr/zh; erro vermelho com contraste baixo no escuro) e `textarea` com 14px (zoom no iPhone; regra pede 16px) · `shared/review-bank.css` (bloco "Trazer meu progresso") · resolvido quando usar `--error-red-text` e tokens do projeto e 16px
- [P-081] [desde 03/12] [Leve] #599 · a semente não passa por `logBankHomeStudy`: o Banco da professora continua vendo o item como estava, enquanto a aluna o vê como "já estudado" (pode ser de propósito) · `shared/progresso-trazer.js` · resolvido quando a autora confirmar ou o PR explicar
- [P-064] [desde 01/12] [Leve] #590 · o "Mais 5" puxa vencidos de qualquer origem sem olhar a aba (Última aula/Erros) e o texto da tela não diz isso (a chamada dupla de `rbcMoreItems()` foi consertada pelo #620) · `shared/review-bank-class.js:139-150` · resolvido quando a autora confirmar ou o texto explicar
- [P-016] [desde 26/11] [Leve] #523 · `sair-cartoes/` nasce com `lang="pt-BR"` e `<title>` em português até o JS rodar; no site em inglês pisca português e, sem JS, fica em branco · `sair-cartoes/index.html:2` e `:27` · resolvido quando o título inicial for neutro e houver `<noscript>` nas duas línguas (ainda aberto em 03/12)
- [P-033] [desde 28/11] [Leve] #546 · a 155 copia os motivos antigos mas não passa `teacher_cards_digest_prefs.frequency='semanal'` para `channels.cartoes_professora_semanal`: quem escolheu o semanal entre 26 e 27/11 pode ter perdido a escolha; não conferido na produção (CLAUDE.md diz que as tabelas antigas estão vazias) · `shared/supabase_migrations/155_cards_digest_anonymous_answers.sql:152-155` · resolvido quando a produção confirmar 0 linhas semanais
- [P-028] [desde 27/11] [Leve] #532 · documentação desatualizada: `docs/email-cartoes-professora-proposta.md:61` ainda diz "produção pendente" para a 149 (já aplicada) e a prévia `docs/email/previas/sair-cartoes-previa.html` citada no CLAUDE.md não está na `main` · `docs/email-cartoes-professora-proposta.md`, `CLAUDE.md` · resolvido quando as duas frases forem corrigidas
- [P-137] [desde 11/12] [Severo já no ar] #644 · `bankProgressReload` chama `loadState()` com a sessão aberta e `mergeSavedCards` faz `Object.assign(c, saved)` nos cartões da professora e próprios: resposta de revisão ainda não salva (save falhou ou em andamento) volta à versão do servidor e o `saveState` seguinte grava a velha (perde FSRS em silêncio); se o `loadState` falha nas 3 tentativas só dá `return` e o plano usa o progresso velho · `shared/progresso-trazer.js:149`, `:157-162`, `:189`; `shared/study-trail-model.js:333-353` · resolvido quando só reler sem save pendente (`saveInFlight`/`savePending`) ou salvar antes, e a falha da releitura avisar
- [P-146] [desde 11/12] [Leve] #644 · linha do "Estado atual" diz que o trabalho está "no branch `claude/rachel-painel-aluno`, ainda sem PR", mas o PR já foi mesclado · `CLAUDE.md` (~linha 183) · resolvido quando a linha for corrigida ou apagada
- [P-147] [desde 11/12] [Leve] #644 · a 176 (`decision_note`) não tem teste e `tests/banco-revisao-gerenciar/run.sh` não a aplica; se aplicar, `test_145.sql:89` (`reason like '%repetido ao juntar%'`) quebra; `decision_note` não aparece em nenhuma tela · `shared/supabase_migrations/176_merge_review_bank_decision_note.sql`, `tests/banco-revisao-gerenciar/test_145.sql:89` · resolvido quando houver teste da 176 e o 145 olhar `decision_note`
- [P-148] [desde 11/12] [Leve] #644 · trocar de categoria mantém `reviewHistory`/`reviewRequeued`: no Modo aula, voltar a um cartão da categoria anterior e mudar a nota para Errei coloca o cartão no fim da fila da categoria errada · `shared/core/revisao-decks.js:371`, `:797-801`, `:939-944` · resolvido quando a fila reposta respeitar a categoria do cartão ou a autora aceitar

## Conversa "Cadastro de alunos e Google Agenda" · https://claude.ai/code/session_01KTCF2mBzG2M8vbE4BSoP42
- [P-139] [desde 11/12] [Médio] #654 · "Editar ficha" oferece ligar à ficha sem conta pelo PRIMEIRO nome só: conta "Ana S." e ficha sem conta "Ana L." (outra pessoa) no mesmo idioma; ao confirmar, `link_review_bank_student` passa os itens do Banco e as aulas guardadas (Google/Notion) da outra pessoa para a conta errada · `shared/teacher-roster.js:309-318` (`rosterFichaSemContaPara`) · resolvido quando exigir nome completo (ou primeiro nome só se a ficha tiver uma palavra só)
- [P-140] [desde 11/12] [Médio] #658 · aviso falso "convite aceito por X, que já tem outra ficha": `accept_invite_code` grava `used_by` mesmo quando a ligação deu certo; depois de "Desvincular" no Banco a ficha volta para "Ainda sem conta" com o aviso vermelho e uma ficha que não existe · `shared/supabase_migrations/181_alunos_cadastro_revisao.sql:154-157` e `accept_invite_code` (~:131) · resolvido quando o aviso só aparecer se `used_by` estiver ligado a OUTRA ficha da mesma professora e idioma (migration nova)
- [P-141] [desde 11/12] [Médio] #658 · o aviso manda usar "Juntar em um só" em "Possíveis duplicados", mas o par só aparece com nomes iguais, um começando pelo outro ou o mesmo caderno (ex.: "Luana B." x "Lu", ou par marcado "Não é duplicado" não aparece) e o aviso não tem como ser dispensado · `shared/i18n/pt-BR.js:3255`, `en.js:3236` (`students.roster.conflict`), `shared/review-bank-model.js:329` · resolvido quando o aviso levar a um caminho que sempre existe ou der botão de juntar/dispensar
- [P-149] [desde 11/12] [Leve] #658 · a trava por evento fica presa até o fim da transação (até 300 eventos): rotina e "Sincronizar agora" em agendas diferentes com eventos em ordem cruzada podem dar deadlock (Postgres aborta uma; nada se perde, aparece "ingest: deadlock detected") · `shared/supabase_migrations/181_alunos_cadastro_revisao.sql:23`, `supabase/functions/google-calendar/index.ts:146` · resolvido quando ordenar os eventos ou a autora aceitar
- [P-150] [desde 11/12] [Leve] #658 · `removeStudentLink` faz `update` sem `.select()`: se a regra de acesso filtrar a linha (0 linhas), volta `ok:true` e a ficha é arquivada com o vínculo ainda ativo · `shared/roles.js:108-117`, `shared/admin-students.js:206` · resolvido quando conferir que 1 linha foi alterada
- [P-151] [desde 11/12] [Leve] #654 · só a primeira ficha sem conta com o mesmo primeiro nome é oferecida (`.find`); se recusar, cria ficha nova e a certa nunca aparece · `shared/teacher-roster.js:316` · resolvido quando oferecer todas as candidatas
- [P-152] [desde 11/12] [Leve] #654 · fechar a pergunta "ligar à ficha" com Esc também cria ficha nova (`PainelUI.confirmar` devolve false); e o retorno de `teacher_refresh_waiting` não é conferido · `shared/teacher-roster.js:328-340` · resolvido quando Esc só cancelar e o erro da releitura aparecer
- [P-153] [desde 11/12] [Leve] #654 · `tests/aulas-presenca/run.sh` termina com exit 0 mas imprime 3 "FALHOU 180" (e "8/11 (176)") porque roda `test_176.sql` antes de aplicar a 180; o resultado final é 11/11 · `tests/aulas-presenca/run.sh:84-90` · resolvido quando o teste da 180 só rodar depois de aplicar a 180

## Conversa "Google Agenda: lista" · https://claude.ai/code/session_01W7mkF4iqmJot9jd8prH5xV
- [P-122] [desde 10/12] [Leve] #642 · a lista do Google é pedida com `maxResults=250` sem páginas seguintes: com mais de 250 agendas, desmarcadas fora da 1ª página sairiam da lista (voltam na próxima atualização) · `supabase/functions/google-calendar/index.ts:91` · resolvido quando paginar ou a autora aceitar
- [P-123] [desde 10/12] [Leve] #642 · evento de agenda que saiu da lista e ainda está em "Para conferir"/"Fora do site" aparece sem o nome da agenda (`left join`) · `shared/supabase_migrations/120_gcal_outside_tab.sql` (`google_calendar_review_items`) · resolvido quando o nome vier do evento ou a autora aceitar
- [P-124] [desde 10/12] [Leve] #642 · a 174 não está no histórico 08 e a versão do Staging (`20261209230102`) não foi anotada (produção `20261210031510`) · `docs/historico/08-public-deck-migrations-rollout-059-069.md` · resolvido quando registrada

## Conversa "Avaliação de Nielsen" · https://claude.ai/code/session_01W7mkF7g3vC2EzQzjY2by94

## Conversa "Menus suspensos" · https://claude.ai/code/session_01W7mkF8t4kkmidka482uXqM
- [P-155] [desde 11/12] [Leve] #652 · a janela de novidades da aluna manteve o id `mural-aluna-2026-11`: quem já fechou não vê o texto corrigido (caderno e link só aparecem quando a professora coloca) · `shared/novidades.js:75` · perguntar à Brune se vale novo id; resolvido quando ela decidir

## Conversa "Central de Controle plano" · https://claude.ai/code/session_01W7mkF6UAWsrJCnTY3YddXY
- [P-107] [desde 05/12] [Leve] #614 · o `coalesce(r.student_id, s.linked_student_id)` faz revisões antigas de turma de uma ficha que virou individual contarem para a conta ligada depois (e, no caso inverso, ficha individual que virou turma perde a contagem da dona); hoje 0 de 81 revisões caem nisso · `shared/supabase_migrations/170_admin_overview_class_reviews_fix.sql:33` · resolvido quando a autora aceitar ou o ramo de turma usar `r.student_id` quando preenchido
- [P-108] [desde 05/12] [Leve] #614 · nomes desatualizados: variável `ptNote` (vale para qualquer idioma sem site) e comentário "nota do filtro Português (só com ele)" · `shared/admin-overview-ui.js:388`, `tests/central-de-controle/test_overview_ui_unit.js:157` · resolvido quando renomear e corrigir o comentário
- [P-109] [desde 07/12] [Leve] #622 · o bloco "Aulas" da ficha só conta aulas com `student_id` da aluna ou da turma dela: aula gravada pelo Google Agenda/Notion só com `bank_student_id` (aluna sem conta na época, migration 138) e depois vinculada fica de fora (já era assim antes, não é regressão); não conferido na produção quantas linhas de `teacher_class_logs` caem nisso · `shared/supabase_migrations/171_teacher_student_classes_summary.sql:41-45` · resolvido quando a função também juntar `bank_student_id` de fichas com `linked_student_id` = aluna, ou a autora aceitar
- [P-110] [desde 07/12] [Leve] #622 · "Aulas feitas" conta toda aula já passada, inclusive com rótulo de falta, "other" (ex.: Cancelada) e aula do Google Agenda sem presença: 4 aulas com 1 falta mostram "4 aulas feitas · presença 75%", e o artigo de ajuda diz "quantas aulas o aluno já teve" · `shared/supabase_migrations/171_teacher_student_classes_summary.sql:48`, `ajuda/textos/ficha-do-aluno.html` · perguntar à Brune se falta/cancelada entra em "feitas"; resolvido quando a regra ou o texto da ajuda ficarem coerentes
- [P-111] [desde 08/12] [Leve] #623 · no desenho da novidade o chip "4 semanas" usa `var(--nvd-roxo)` com `color:#fff` (regra "Caixas da marca com texto" pede token `--on-*`); contraste ok, só foge do padrão · `shared/novidades.css:74` · resolvido quando usar token do projeto ou a autora aceitar
- [P-112] [desde 08/12] [Leve] #623 · os botões "7 dias | 4 semanas" (`.aov-janela`) não entram na regra de 44px de toque dos filtros (ficam ~38px no celular) · `shared/admin-overview.css:84` · resolvido quando `.aov-janela` ganhar a mesma altura mínima
- [P-113] [desde 08/12] [Leve] #623 · texto do PR e do registro dizem 172 no Staging e na produção com a versão `20261207155200`, mas o Staging tem `20261207154240` (a produção confere) · `docs/historico/45-engajamento-4-semanas.md`, `CLAUDE.md` ("Estado atual") · resolvido quando o registro citar a versão do Staging

## Conversa "Plano de estudo na entrada e Meta de hoje" · https://claude.ai/code/session_01W7mkF79h3Z5xPLzrWp8NhZ
- [P-136] [desde 11/12] [Severo já no ar] #646 · `studyGoal.blocker` ("o que mais trava": start, forget, speak ou time) passou a ser guardado no progresso da conta (`STATE.studyGoal` inteiro) e não está na Política (`shared/privacy-draft.js`) nem na Ajuda (`ajuda/textos/politica.html`); nenhuma menção a meta/objetivo/trava · `shared/core/estado-salvar.js:25`, `shared/wizard.js:506` · resolvido quando a Política e a Ajuda (e o documento do advogado) citarem o dado (se o advogado entender que "progresso de estudo" já cobre, a autora confirma)
- [P-138] [desde 11/12] [Médio] #646 · só a caixa "Meta de hoje" exige lição + revisão; as bolinhas da semana, o cartão "hoje" e a meta semanal da aba Metas continuam contando só lições (aluna que faz a lição e não revisa vê "revisão a fazer" na Estudo e "meta cumprida" nas Metas); `zh.reminder.body` ainda fala só de lições · `shared/wizard.js:115`, `:371`, `:393`, `shared/core/quase-iguais-chaves.js:80` · perguntar à Brune se a decisão de 04/12 vale só para a caixa; resolvido quando as telas ficarem coerentes
- [P-143] [desde 11/12] [Leve] #646 · a janela "Sua meta agora inclui a revisão" usa `blocker` vazio como sinal de "meta antiga": conta nova que pulou o plano ou convidado também a recebe · `shared/wizard.js:456-460` · resolvido quando usar outro sinal (ex.: data da meta) ou a autora aceitar
- [P-144] [desde 11/12] [Leve] #646 · o plano guardado em `localStorage` (`onboarding-plan`) vale 3 dias e só no aparelho: quem confirma o e-mail em outro aparelho perde o plano em silêncio · `shared/wizard.js:~506` · resolvido quando a autora aceitar ou o plano for guardado na conta

## Conversa "Cadastro de alunos e Google Agenda" (#689) · https://claude.ai/code/session_01KTCF2mBzG2M8vbE4BSoP42
- [P-160] [desde 15/12] [Severo já no ar] #689 · o PR diz que a `182_gcal_delete_cancelled_lesson` está na produção (14/12, SQL Editor), mas `list_migrations` da produção termina na 178 (`20261212052449`); só o Staging tem a 182. Se a função não existe, o botão "Apagar a aula" falha na tela da professora · `shared/supabase_migrations/182_gcal_delete_cancelled_lesson.sql`, `CLAUDE.md` (Estado atual) · resolvido quando a 182 aparecer no `list_migrations` da produção (ou a autora confirmar que aplicou e a versão for anotada)
- [P-161] [desde 15/12] [Médio] #689 · "Apagar a aula" não confere se outra cópia do mesmo evento (outra agenda lida) continua ativa: se o evento saiu só de uma agenda e segue na outra, a aula (assunto, dever, presença, linha do Notion) é apagada mesmo vindo a acontecer · `shared/supabase_migrations/182_gcal_delete_cancelled_lesson.sql:19-22`, `tests/aulas-presenca/test_182.sql` (não cobre) · resolvido quando recusar/avisar com cópia ativa e houver teste
- [P-162] [desde 15/12] [Médio] #689 · aula vazia com comentário de aluna no aviso do Mural é apagada sem confirmação e o comentário some da tela (`_mural_ref` devolve null); os dados ficam órfãos · `182_gcal_delete_cancelled_lesson.sql:27-31` · resolvido quando comentário no aviso exigir confirmação
- [P-163] [desde 15/12] [Leve] #689 · a limpeza da Parte 3 apagou a aula 731 (Rachel, 10/12) conferindo só assunto e presença (não `homework`/`notes`/`observations`/`skills`) e descartou a linha do Notion 643 por id fixo; não conferido na produção que a 643 era da "Aula 11 -" e que a aula 1222 manteve o vínculo do Notion · `docs/rollout-sql/2026-12-14-182-e-limpeza-aulas.sql:56-66` · resolvido quando a produção confirmar

## Conversa "Animações" (#680) · https://claude.ai/code/session_01W7mkF89QiFNr38n6yPKbfj
- [P-164] [desde 15/12] [Severo já no ar] #680 · novos dados guardados no aparelho (`localStorage`) e não descritos na Política nem na Ajuda: `mov-selos-vistos:<site>:<id ou e-mail da conta>` (conquistas e níveis já vistos; o e-mail pode ir no nome da chave) e `mov-luz-*` (data da luz). Nada sai do aparelho · `shared/movimento.js:21-30`, `:226-243` · resolvido quando a chave usar só o id (ou hash) e a Política/Ajuda (`shared/privacy-draft.js:399`, `ajuda/textos/politica.html`) citarem os dois itens
- [P-165] [desde 15/12] [Médio] #680 · `movSelosNovos` grava a lista mesmo vazia (Perfil aberto antes de o progresso carregar): na visita seguinte todas as conquistas caem como "Nova!" · `shared/movimento.js:232-243`, chamada em `shared/profile.js:~633` · resolvido quando não gravar com `selos.length === 0`

## Conversa "Abertura mais leve" (#681) · https://claude.ai/code/session_01W7mkF5YMW3jR8UcQjjYedq
- [P-166] [desde 15/12] [Leve] #681 · atalhos do Mural (Revisão e Aulas da turma/aluno) usam `RB` e `ADMIN_CLASS_LOGS_STATE` antes de o painel terminar de baixar: abrem sem o aluno/turma escolhido, e a ficha desiste após 3 s · `shared/mural.js:762-770`, `:1139-1146` · resolvido quando usar `garantirPainel().then(...)`
- [P-167] [desde 15/12] [Leve] #681 · sem indicador de carregamento ao abrir o Admin e, passados 20 s, o pedido é abandonado (se o arquivo chegar depois, nada abre sozinho) · `shared/painel-carregador.js:60-65`, `:98-114` · resolvido quando houver indicador ou a autora aceitar
- [P-168] [desde 15/12] [Leve] #681 · falha passageira ao ler as permissões apaga a marca do aparelho e perde o download antecipado do painel · `shared/permissions.js:141-143` · resolvido quando só apagar com permissões lidas com sucesso

## Conversa "Número no ícone" (#693, aberto) · https://claude.ai/code/session_01W7mkF6qLk2BJnJdxUzrfS4
- [P-169] [desde 15/12] [Médio] #693 · `updateAppIconCount` só olha `CARDS_READY_FOR_MISSIONS`; se a busca dos cartões da professora falhou, a contagem dá 0 e `clearAppBadge()` apaga o número certo (a trava de missões já usa `cardOriginsWithFailedFetch()`) · `shared/core/revisao-decks.js:~396-403`, `shared/core/estado-trilha-desafios.js:256`, `:372` · resolvido quando sair sem mexer no ícone com `cardOriginsWithFailedFetch().length > 0`
- [P-170] [desde 15/12] [Leve] #693 · `clearAppIconCount()` não cancela o timer de 800 ms: um save pouco antes do logout pode regravar o número de quem saiu · `shared/core/revisao-decks.js` (`clearAppIconCount`), `shared/auth.js` (SIGNED_OUT) · resolvido quando fizer `clearTimeout`

## Conversa "SEO do app" (#669, #678) · https://claude.ai/code/session_01W7mkF7gHZTk8Z3zV6kcpcL
- [P-171] [desde 15/12] [Leve] #678 · as chamadas do rodapé da entrada ("Descubra seu nível de francês", "Buscando aulas particulares de francês?") nascem visíveis em português no HTML e só somem no site em inglês depois do JS (`paintGateCtas`); no site em inglês pisca português (mesmo padrão do P-016) · `index.html` (nav `.gate-ctas`) · resolvido quando os links pt-BR nascerem com `hidden` (ou o JS rodar antes de pintar)

## Perguntas para a autora (não são de nenhuma conversa)
- (03/12) #599: conferir no artifact (versão 83) se a chave de cada item do código `PBP1.` é igual a `review_bank_items.import_key` e se o artifact usa a mesma normalização e o mesmo carimbo (FNV-1a) de `bankProgressNorm`/`bankProgressHash`; senão o casamento pelo texto nunca casa. Também: quando o site `pt` nascer, `pt/index.html` precisa carregar `shared/progresso-trazer.js`.
- (04/12) #612 foi mesclado às 23h43 de 03/12, e o texto do PR dizia "não mesclar antes de a dona olhar as capturas": conferir se ela viu, e se o "Deploy to GitHub Pages" ficou verde. Não conferido na produção: se `get_my_bank_card_class_state` (168, security definer, execute só authenticated) e `public_note_native` (169) ao vivo são iguais aos arquivos.
- (01/12) #590: a rotina da madrugada só gera o Récap sem teto depois do deploy da `review-bank-agent` v11. A produção hoje mostra a função na versão 18, atualizada em 30/11 por volta das 22h50 UTC, quase na hora do merge. Não deu para conferir se o motor novo já está nela. Alunos atrasados vão ter um primeiro Récap bem grande (decisão da autora).
- (01/12) #591: DECIDIDO pela autora em 14/12: "soeur" deve valer como CERTA em todo lugar (hoje já é na Trilha e no "Digite o que ouviu"; falta na Revisão, nos Jogos e na Acentuação). Falta implementar: pedir à conversa do #591 (ver `acentoNoQuase()` e as listas de Quase) e conferir depois.
- (05/12) #616: perguntar se alguém pode contar na produção quantos cartões têm `bankSeed` no bloco do curso e não em `_lang` (P-091); o Claude da madrugada não tem SQL.
- (05/12) #603: DECIDIDO pela autora em 14/12: a janela de novidades da aluna deve ESPERAR haver link do Meet ou do caderno (P-095); falta conferir/corrigir no código (shared/novidades.js:75, id `mural-aluna-2026-11`; ver P-155). Política e Meet/caderno (P-093): a autora acha que SIM, precisa de linha; conferido na main em 14/12: a Política (ajuda/textos/politica.html, shared/privacy-draft.js:284-291) JÁ cita o caderno e o Meet numa linha da tabela. Falta: a autora confirmar que o texto basta e avisar o advogado da inclusão.
- (11/12) #658/#654: conferir na produção se há outra conta de professora sem a permissão `review_bank` (a 181 tranca a aba Alunos para ela) e se `my_class_links` e `_gcal_materialize` ao vivo batem com os arquivos 176/181.
- (11/12) #644: conferir na produção se `get_teacher_student_overview` é igual à 173 e se `review_bank_requests.decision_note` existe.

- (15/12) #693: conferir se o manifest/escopo do PWA separa /fr, /zh e /pt (senão o número de um site aparece no ícone dos outros).

## Resolvidas (ficam 7 dias e saem)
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
