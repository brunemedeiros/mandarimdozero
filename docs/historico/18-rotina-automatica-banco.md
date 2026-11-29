# Rotina automática do Banco de Revisão (tarefa da madrugada -> site)

Decidido com a autora em 2026-10-13. Substitui, aluno por aluno, a tarefa agendada "Recap dos alunos" que hoje grava no artifact.

## Ideia
- A parte inteligente continua na tarefa agendada do Claude (ler o caderno no Drive, a agenda no Calendar, aplicar o Manual).
  Só muda o destino: em vez do banco do artifact, ela chama a Edge Function `review-bank-agent`.
- **Cada aluno tem um único dono**: `review_bank_students.agent_managed = false` (ainda do artifact, padrão) ou `true` (do site).
  A caixa "Atualizar automaticamente toda madrugada" está no formulário do aluno (Professora > Cartões > Banco > Alunos > Editar).
- Alunos sem conta continuam no artifact (área `#revisar` com código) até criarem conta; a tarefa antiga segue igual para eles.

## Função `supabase/functions/review-bank-agent`
- `index.ts` (Deno, borda), `core.mjs` (lógica pura, testada com banco falso), `engine.generated.mjs` (GERADO por
  `node scripts/build-review-bank-agent.js` a partir dos MESMOS `shared/*.js` do navegador: motor de cartões + modelo do Banco + parser da importação).
  Teste `test_agent_core.js` falha se o gerado estiver desatualizado.
- Autenticação: JWT do gateway (`verify_jwt: true`, serve a chave anon) + cabeçalho `x-agent-token` = secret `REVIEW_BANK_AGENT_TOKEN`.
  A professora vem do secret `REVIEW_BANK_AGENT_TEACHER_ID`, nunca do corpo. Sem secrets: 503. Usa service role, então toda consulta filtra por teacher.
- Os valores dos secrets a autora digita no painel do Supabase (a ferramenta MCP nunca vê o valor). O token também vai no texto da tarefa agendada.
- Ações (POST JSON):
  - `ping`: confere token, secrets e rede; devolve `managed_students`.
  - `state`: alunos gerenciados e ativos (id, nome, idioma, língua de referência, caderno, nomes na agenda, datas de aula, última entrada lida,
    e-mail da conta vinculada) com os itens existentes compactos (para a tarefa não repetir), `manual_markdown`, `auto_generate`.
  - `register_student {name, language, reference, agenda_names, notebook_id, last_entry_read, started_on}`: cria aluno novo já gerenciado (idempotente por nome+idioma).
  - `ingest {students:[{student_id, items:[{key?, type, q, a, wrong, gap, note, doubt, sensitive, proposal, date}], lesson_dates, last_entry_read, recap_date}]}`.
- Regras do `ingest` (nenhuma delas depende do texto da tarefa):
  - só aluno do Banco da professora com `agent_managed = true`; outros vão para `rejected`;
  - só INSERE (itens e recaps). Nunca edita, apaga, corta nem aprova item existente; nunca toca em progresso (FSRS);
  - status vem da regra, nunca do que a tarefa manda: dúvida, sensível, linha `[pessoal]` (a marca é tirada do texto), sugestão ou pedido de
    `cortado` => `pendente` (com "Para conferir" preenchido, senão a geração automática entregaria o cartão); só o item limpo entra `aprovado`;
    com "geração automática" desligada, item limpo de aluno vinculado também entra `pendente` (aluno sem conta segue aprovado: não há cartão a gerar);
  - duplicado por chave ou por conteúdo (tipo + pergunta + resposta normalizados) é ignorado; chave sem `key` = hash determinístico;
  - `lesson_dates`: mantém as passadas, troca as futuras; `last_entry_read` só avança;
  - Récap da aula (`recap_date`): `rbSelectRecap` (tamanho 8), não refaz se já existe para a data;
  - cartões: só aluno com conta vinculada, pela mesma regra (`rbReadyToDeliver`) e o mesmo motor (`rbBuildCard`) da tela "Gerar cartões",
    gravados por `agent_approve_review_bank_item` (só `service_role` executa); respeita "geração automática" ligada/desligada;
  - cada rodada grava uma linha em `review_bank_agent_runs` (a professora lê; só a função grava).

## Migrations 089 e 090 (no Staging aparecem como `086_review_bank_agent` e `087_review_bank_agent_deck_fix`)
Renumeradas de 086/087 para 089/090 em 2026-10-13: outras conversas já usavam 086 (friends_streak), 087 (mural) e 088 (revoke_anon_ensure_user_decks).
- `089_review_bank_agent.sql`: `agent_managed` em `review_bank_students`, tabela `review_bank_agent_runs`, função `agent_approve_review_bank_item`.
- `090_review_bank_agent_deck_fix.sql`: corrige a função da 089 (deck "Cartões da professora" com `auth.uid()` nulo). Aplicar sempre as duas, em ordem.
Staging e produção: aplicadas em 2026-10-13 (produção: versões 20261013172151 e 20261013172156; conferido: 24 alunos, 2076 itens e 75 cartões do Banco intactos, `agent_managed` falso em todos).

## Deploy (feito pela ferramenta MCP, sem CLI)
O motor gerado tem ~288 KB e não cabe inline na chamada. O deploy leva `index.ts` (sem os comentários longos) e dois atalhos de 2 linhas
(`engine.generated.mjs` e `core.mjs`) que reexportam os arquivos do GitHub **fixados no commit** (`raw.githubusercontent.com/.../<sha>/...`).
O bundle é montado no deploy; em execução não há dependência do GitHub. Mudou código em `shared/` ou na função: push, novo deploy com o novo SHA.
A ferramenta de segredos do MCP pede que a autora digite o valor no painel do Supabase (nunca passa pelo chat).
- Staging: função v7 (commit adf0eb5), migrations 086 e 087, secrets digitados pela autora. Teste ao vivo feito em 2026-10-13 com alunos "ZZ":
  ping, state (traz o e-mail da conta vinculada), ingest com todos os casos (limpo, erro, estrutura, verbo, dúvida, sensível, `[pessoal]`, cortado, duplicado,
  inválido), cartões em "Cartões da professora" (modo digitar para erro, observação preservada), repetir a rodada não duplica nada, aluno sem conta não gera cartão,
  aluno não gerenciado e id inexistente rejeitados, register_student idempotente, token errado 401, JSON inválido 400, geração automática desligada.
  O teste achou um bug que o teste local não pegou: `ensure_teacher_decks` confere `auth.uid()`, nulo no service role (087 corrige assumindo a identidade da professora
  só dentro da transação). O teste local passou antes por herdar as claims de uma sessão anterior; agora a sessão é limpa antes do service_role.
  Dados de teste ainda no Staging: limpar com `tests/banco-revisao/limpar_staging_zz.sql` (a ferramenta MCP não executa DELETE: trava em 60 s).
- Produção: função v1 implantada em 2026-10-13 (commit adf0eb5), TRAVADA: sem os 2 segredos responde 503 `not_configured`. A autora digita os segredos de produção (id da professora `33c478d9-b6f4-4b5a-8798-a037672edce4` e um token novo, privado) e só então a função passa a aceitar chamadas.

## Virada por aluno (não aplicar tudo de uma vez)
1. A autora já importou os 24 alunos no site (todos com `agent_managed = false`). Para um aluno migrar: conta criada e vínculo ativo + vinculado no Banco.
2. Gerar um arquivo novo só com o estado atual daquele aluno no artifact (a importação só insere o que falta), importar, conferir.
3. No MESMO dia, antes da tarefa das 01:50: marcar "Atualizar automaticamente" no site e arquivar o aluno no artifact (a tarefa antiga ignora arquivados). Arquivar tira o acesso dele ao `#revisar`.
4. A tarefa nova (texto próprio, chama a função) cuida só dos gerenciados. A antiga só sai do ar quando o último aluno migrar.

## Teste de rede da tarefa agendada (2026-10-14): bloqueado pelo classificador
A versão 1 do teste (`docs/rotina-banco/teste-de-rede.md`) foi recusada pela própria sessão da tarefa (modo Auto) como "Exfil Scouting / Data Exfiltration":
tokens dentro de um `curl` para um endereço desconhecido e pedido de contagem de alunos. Não é firewall. Próximo passo: versão 2 (só ping, autorização da dona dita às claras);
se também for bloqueada, plano B sem HTTP (conector do Supabase + tabela caixa de entrada processada dentro do Supabase). Segredos de produção conferidos: a função
responde 401 (não 503) a um token inventado, então os dois segredos existem lá.

### Versão 2 (2026-10-14): bloqueada de novo
Mesmo com a autorização da dona dita às claras e só um ping, o classificador negou o `curl` (motivo `[Exfil Scouting]`). Conclusão: no modo Auto, sem ninguém para aprovar,
qualquer POST a um endereço que não seja um conector já autorizado é barrado. Não insistir nem tentar outra ferramenta para mandar a mesma requisição.
Caminho escolhido para propor (aguarda o aval da autora): plano B sem HTTP, com `pg_net`, `pg_cron` e `supabase_vault`, que já estão instalados na produção.
Desenho: a tarefa lê o estado por uma função SQL e grava a entrega numa tabela caixa de entrada pelo conector do Supabase; um `pg_cron` chama a função `review-bank-agent`
(ação `process_inbox`) por dentro do Supabase, com o token guardado no Vault. A função processa (itens, recap, cartões) e devolve o resultado na própria linha da caixa.
Bônus: recap e geração de cartões podem rodar pelo cron mesmo que a tarefa falhe numa noite. Na tarefa nova, ligar só os conectores necessários (Drive, Agenda, Supabase).

## Plano B construído e testado no Staging (2026-10-15)
Migrations `097` (no Staging aparece como `091`; renumerada porque as 091 a 096 já eram de outras conversas) (caixa de entrada, funções `review_bank_agent_state`/`agent_inbox_submit`, gatilho com `pg_net`, `agent_inbox_sweep`, `agent_inbox_claim`), `098` (no Staging `092`) (o motivo da falha de envio fica em `error`) e `099` (no Staging `093`)
(estado leve + `review_bank_agent_items(aluno)`). Segredos do Vault: `rb_agent_url`, `rb_agent_anon`, `rb_agent_token`, `rb_agent_teacher`. Ações novas da função: `process_inbox` e `nightly`.
Agendamentos: `docs/rotina-banco/agendar-cron.sql` (`rb-agent-sweep` a cada 5 min; `rb-agent-nightly` às 05:30 UTC = 02:30 em Brasília). Texto da tarefa: `docs/rotina-banco/tarefa-nova.md`.
Teste ao vivo no Staging: `state` leve, entrega por `agent_inbox_submit`, o gatilho chamou a função (HTTP 200), a linha foi para `feito` com o resultado, aluno novo cadastrado, itens limpos aprovados e com cartão (vinculada),
`[pessoal]`/dúvida/"cortado" pendentes, recap criado, `nightly` pelo cron OK. Lição: o Staging não tinha `pg_net` nem `pg_cron` (criados lá para o teste; a produção já os tinha) e o gatilho engolia o erro (corrigido na 092).
Testes locais: SQL 83/83, lógica 44/44.
Produção (2026-10-15, autorizado pela autora): 097, 098 e 099 aplicadas (versões 20261015005052, 005101, 005107), Vault com `rb_agent_url`, `rb_agent_anon` e `rb_agent_teacher`, cron `rb-agent-sweep` e `rb-agent-nightly`, função v4 (commit 2c39829). Falta o `rb_agent_token` no Vault (a autora cria; tem de ser igual ao segredo da função). Conferido: 24 alunos, 2076 itens e 635 cartões do Banco intactos, nenhum aluno gerenciado, clientes sem acesso às funções. A 097 foi aplicada com uma versão simplificada de `review_bank_agent_state` (estado sem alunos), logo substituída pela da 099, que é a do repositório.

### 2026-10-15: token e tarefa nova
`rb_agent_token` criado no Vault de produção pelo próprio banco (valor aleatório de 48 caracteres, nunca mostrado no chat); a autora o lê no SQL Editor e cola em `REVIEW_BANK_AGENT_TOKEN` (Edge Function secrets). Conferir depois com
`select public._rb_agent_post('{"action":"ping"}'::jsonb)` e a resposta em `net._http_response` (200 `ok:true` = os dois lados batem).
Tarefa nova criada em claude.ai sem agendamento: `trig_015AkoX1hyDJuWs1MimQDTbE` ("Banco de Revisão: rotina da madrugada (site)"). A ferramenta não consegue gravar conectores nesta organização, então ela nasceu SEM conectores:
a autora precisa abri-la e ligar só Google Drive, Google Calendar e Supabase (Configurações avançadas > Conectores), escolher o modelo e rodar com "Executar agora" antes de agendar (01:50, America/Sao_Paulo).

### 2026-10-15: primeira execução em produção achou duplicatas
A primeira rodada da tarefa (22:12 de 14/10, "Executar agora") cadastrou "Luana Baionne" e "Makena Bento de Azevedo" como alunos NOVOS, embora "Luana" e "Makena" já existissem (importados do artifact, não gerenciados). Causa: o estado só mostrava alunos gerenciados e
`register_student` só comparava o nome exato. Contenção: as duas linhas (sem itens) foram arquivadas e desmarcadas como gerenciadas; apagar de vez exige o SQL Editor (`delete from review_bank_students where import_key like 'agent:%' and name in ('Luana Baionne','Makena Bento de Azevedo')`).
Correção: migration `100_review_bank_agent_other_students` (o estado devolve `other_students`, só identificação), `register_student` recusa duplicata por caderno, nome ou agenda, e o texto da tarefa manda ignorar `other_students`. O ping de produção deu 200 (token do Vault = segredo da função).

## Pendências
- Teste de chamada de escrita a partir do ambiente da tarefa agendada: versão 1 bloqueada pelo classificador (ver acima); rodar a versão 2.
- Escrever o texto da tarefa nova (passos: `state` -> agenda -> caderno -> `ingest`); só ligar depois de testada.
- Produção: migrations e função feitas; falta a autora digitar os segredos lá e o merge da branch (caixa "Atualizar automaticamente" no formulário do aluno).
- Interface: mostrar "última rodada" (lê `review_bank_agent_runs`).

- 2026-10-15: função v8 na produção (autorizada pela autora), motor regerado no PR #337 (Banco ligado a Turma: `rbReadyToDeliver`
  aceita turma; `teacherId` no cartão). Atalhos fixados no commit c57286f; `index.ts` igual ao da v7. A rotina segue só para
  alunos ligados a uma conta (`core.mjs` exige `linked_student_id`).

## Caderno alterado e avisos de leitura (2026-11-08)
- Pedido da dona (sugestões 1 e 2): a tarefa `trig_01Ta2vz9PGZktySgX5qMxQj9` agora (1) consulta só os metadados do caderno de cada aluno gerenciado (Drive `get_file_metadata`, sem abrir o conteúdo) e lê o caderno
  também quando `modifiedTime` é dos últimos 3 dias e posterior a `last_entry_read`, mesmo sem aula na agenda (releitura é segura: o servidor ignora itens repetidos); (2) a mensagem da manhã traz avisos de caderno:
  "alterado em DD/MM, sem entrada nova depois de DD/MM", "aula de DD/MM, caderno ainda sem alteração" (só aula de ontem ou de hoje) e "caderno que não exportou (texto simples)".
- Texto igual em `docs/rotina-banco/tarefa-nova-producao.txt` (colar de novo na tarefa se mudar). Só o prompt mudou: nenhuma função ou migration.
- Motivo: Rachel teve aulas em 23/10, 30/10 e 06/11, mas o caderno só foi alterado em 06/11, depois da última leitura (16/10); e a rotina só lia quando havia aula na agenda dentro de 7 dias.
- 2026-11-08 (pedido da dona): agenda principal também aceita evento cujo título traz o nome do aluno como palavra inteira, sem convidado e sem "Agendamento" (caso "Maxi - PLE"); a rotina já tinha incluído a data por conta própria, agora é regra. Texto igual em `docs/rotina-banco/tarefa-nova-producao.txt`.
- Conector Google Docs NÃO está na lista da tarefa agendada (`mcp_connections`) e a janela "Editar tarefa agendada > Configurações avançadas > Conectores" não permite marcar. Não recriar a tarefa por MCP (a cópia `trig_015AkoX1hyDJuWs1MimQDTbE`, criada assim, ficou sem conectores e foi desligada). Sem o conector, a leitura estruturada do Passo 3 é ignorada e vale o texto simples.

## Divisão entre os dois Bancos: francês no site, português no artifact (decisão da dona, 2026-11-06; aplicada em 2026-11-09)
- Mensagem do artifact (a dona confirmou a decisão em 2026-11-09). Causa: as duas rotinas cadastravam sozinhas alunos novos da agenda; Clare, Jordan e Justin ficaram duplicados e Maxi e Taryn Crosby (português) foram parar no site.
- Texto da tarefa do site (`trig_01Ta2vz9PGZktySgX5qMxQj9`, igual a `docs/rotina-banco/tarefa-nova-producao.txt`): só processa e só cadastra alunos de francês (pasta de francês e, no outro drive, só caderno de francês; nunca a pasta de português);
  leitura do caderno com HTML primeiro e NUNCA pular um aluno sem tentar todas as formas (HTML, leitura estruturada, text/plain, read_file_content), registrando o motivo e sem mexer em `last_entry_read` se nada funcionar.
  A ordem "text/plain primeiro" da mensagem NÃO foi adotada (só depois de testar num caderno pequeno).
- Dados (produção, autorizado): `agent_managed = false` para Clare, Jordan, Justin, Maxi e Taryn Crosby (178 itens aprovados e 69 pendentes guardados, nada apagado, sem conta nem cartão); Fred (francês, já existia no site, importado) com `agent_managed = true` (caderno `19HsT4NbULrJIrMhX_FlY7X8VvKO5YL0yp5EaWmIkXQg`, última leitura 28/08).
  Estado da rotina depois: 11 alunos gerenciados (todos de francês) e 18 em `other_students`.
- Atenção Fred: o caderno tem 15 MB (alterado pela última vez em 2026-10-01); a exportação em HTML e o text/plain provavelmente falham. Avisar a dona para arquivá-lo no artifact só depois da primeira leitura bem-sucedida.
- Regra da dona (2026-11-09): não criar caderno novo nem trocar o `notebook_id` de nenhum aluno sem aprovação explícita (ex.: o caderno do Fred, de 15 MB, foi só uma sugestão).
- 2026-11-10 (pedido da dona): Carmen (francês) virou ex-aluna e foi ARQUIVADA no Banco (`status = 'arquivado'`; 72 itens e 63 cartões mantidos, o vínculo de aluna foi removido pela própria dona e conferido em 2026-11-10: não há mais linha dela em `teacher_students`). A rotina só lê alunos `ativo`, então ela saiu sozinha do estado (10 gerenciados).

## 2026-11-14/15: Turma, faltas e botões novos do Banco
- Migration 135 (Staging e produção, 2026-11-14) + `review-bank-agent` v16 (core fixado no commit `9612252`, PR #474): a rotina gera cartões para aluno ligado a Turma e entrega os aprovados sem cartão (caso Sandra e Eduardo, 219 itens). `review_bank_agent_state()` devolve `absent_dates` (faltas dos últimos 14 dias marcadas nas Aulas do site); o texto da tarefa ignora essas datas.
- Decisão da dona (2026-11-15): outras professoras usando o Banco são para o FUTURO, não agora (caminhos: colar/subir caderno no site, conectar o Google de cada professora, ou rotina por professora).
- Prévia dos botões novos (editar caderno/agenda/última leitura, aprovar em lote, juntar duplicados e mover itens, apagar de verdade): `docs/banco-revisao-previa-botoes.html`, aguardando aprovação.

## 2026-11-15: botões novos do Banco construídos (prévia aprovada)
- Migration `137_review_bank_manage_students_items` (era 136, renumerada porque a 136 da produção é a de privacidade; **Staging e produção: ainda não aplicada**): `review_bank_student_footprint`, `delete_review_bank_item` (só sem cartão), `delete_review_bank_student` (só sem cartão entregue, memória FSRS nem respostas), `move_review_bank_item` (mesmo idioma; com cartão só se os dois entregam ao mesmo destino), `merge_review_bank_students` (prévia com `p_dry_run`; repetidos com cartão bloqueiam; regras do Google Agenda e do Notion seguem a ficha que fica; caderno nunca muda).
- Telas em `shared/review-bank.js` (+ modelo em `review-bank-model.js`, textos pt-BR e en, CSS): ficha com caderno (abrir/trocar com confirmação, só com link ou id, nunca cria), nomes na agenda e última leitura; zona de perigo (apagar com nome digitado ou arquivar); aprovar/cortar em lote (sensíveis e itens com pedido da aluna não entram no "marcar todos"); mover item; apagar item sem cartão; aviso de possíveis duplicados com prévia e "Não é duplicado".
- Diferença da prévia: mover item com cartão só vale entre alunos que recebem no mesmo lugar (a prévia dizia que o cartão ia junto).
- Testes: `tests/banco-revisao-gerenciar/run.sh` 27/27 (SQL local) e `test_model.js` 19/19; `tests/banco-revisao/test_playwright.js` 846/846 (fr e zh, claro e escuro, 390px); `test_i18n_keys` 5/5; núcleo da rotina 50/50 (engine regerada, produção continua no engine antigo até novo deploy).

## 2026-11-25: "Juntar fichas" sem perder histórico (migration 145, achado da revisão diária)
- Problema (confirmado no código da 137): ao juntar, o item repetido (mesma `import_key`) da ficha que sai era apagado e, por cascata, sumiam as respostas do Modo aula (`review_bank_reviews`) e os pedidos da aluna (`review_bank_requests`), embora a tela dissesse que nada era apagado.
- `145_review_bank_merge_keep_history` (aplicada no Staging em 2026-11-25, versão `20261125021913`, depois da confirmação da dona; **produção: aplicada em 2026-11-25, versão `20261125022116`**, conferido ao vivo pelo `schema_migrations` no mesmo dia): respostas e pedidos passam para o item que fica antes do repetido sair; a memória (FSRS e escada) do item revisado mais recentemente fica; pedido aberto repetido da mesma aluna vira "recusado" com a razão; Récaps da mesma data são unidos e os ids de repetidos apagados são trocados pelos que ficaram; se só a ficha que sai tem conta/turma, ela passa para a ficha que fica (antes o vínculo se desfazia em silêncio); contas diferentes não juntam (`different_targets`); a prévia diz quantas respostas e pedidos passam e se a conta muda de ficha.
- Salvar o formulário do aluno só grava o que a professora mudou (última leitura, datas das aulas, nomes da agenda, caderno): antes gravava os valores de quando o formulário abriu e fazia a "última leitura" voltar atrás.
- Testes: `tests/banco-revisao-gerenciar/run.sh` (137: 27/27; 145: 16/16, inclui "nenhuma resposta e nenhum pedido some"), Banco no navegador 858/858, textos 5/5.
- 2026-11-29 (pedido da dona): Ayyoub (português, ativo, sem conta no site) cadastrado no Banco do site só para o Google Agenda reconhecer os eventos (nomes na agenda "Ayyoub" e "Ayyoub Albokhari"; atualização automática DESLIGADA, nada migrado: ele continua na rotina antiga do artifact). A regra antiga "Fora do site" dele foi desligada; os 3 eventos ficaram em "Alunos sem conta", esperando a conta e o vínculo.
