# Revisão diária do trabalho (rotina da madrugada)

Decidida pela autora em 2026-11-10 (grilling nesta data). Texto da tarefa: `tarefa.txt` (colar de novo na tarefa agendada se mudar).

## O que ela faz
Às 02h20 (America/Sao_Paulo) lê tudo das últimas 24 horas (PRs mesclados e abertos, commits direto na `main`),
procura problemas que a sessão não percebeu, classifica em Severo / Médio / Leve e manda um resumo matinal por
notificação. **Só lê**: não corrige, não comenta, não envia nada às sessões.

## Decisões (Q1 a Q14)
| # | Decisão |
|---|---|
| Q1 | Revisão depois de publicar (madrugada); checagem na abertura do PR fica para depois, se aparecerem muitos Severos |
| Q2 | PRs mesclados + abertos + conferência só leitura na produção do que o PR afirma (migrations, Edge Functions); rotinas do Banco e do Recap ficam fora |
| Q3 | Janela = últimas 24 horas; horário 02h20 (as rotinas das 01h50 já terminaram) |
| Q4 | Escala Severo / Médio / Leve (definições em `tarefa.txt`) |
| Q5 | Maestro no Sonnet; testes no Haiku (agente `regressao`); Opus só nos PRs arriscados |
| Q6 | Encaminhar às sessões = texto pronto no resumo para a autora colar; o agente não envia (passo B, enviar com aprovação, fica para depois) |
| Q7 | Notificação no celular; silêncio nos dias sem PR |
| Q8 | Memória: lê o relatório da noite anterior (bloco "Pendências em aberto") |
| Q9 | Paridade: só aponta o que não está classificado em `docs/auditoria-paridade-fr-zh.md`; pt só como nota |
| Q10 | Testes só das áreas mexidas (+ `tests/paridade-sites/` quando tocar fr/zh); nunca `capturas_*.js` |
| Q11 | Conectores: só Supabase (list_migrations, list_edge_functions, get_edge_function, get_advisors) e Claude_Code_Remote (leitura). GitHub só leitura por instrução (não há como travar por ferramenta) |
| Q12 | Lê só as mensagens da autora nas sessões dos PRs arriscados |
| Q13 | Formato do resumo em `tarefa.txt`, Passo 4 |
| Q14 | Execução de teste antes de agendar |

## Grátis x Premium
Não se aplica (ferramenta interna da autora, nada muda para alunos).

## Ajustes depois da experiência
- 2026-11-13: sem memória entre noites (o conector Claude_Code_Remote não chega à tarefa), então teste com falha é comparado com a `main` de 24 horas antes; Opus obrigatório nos PRs arriscados; histórico completo do repositório.
- 2026-11-24 (rotina aprovada): perda de dado de aluno, mesmo indireta, é sempre Severo (em 16/11 o apagamento em cascata do histórico do Modo aula ao juntar fichas saiu como Médio); no máximo 3 Leves; nada de mensagens sobre o próprio funcionamento.
- Entrega: o e-mail das tarefas agendadas não chega ao Gmail da autora; vale a notificação no celular (ligada em 2026-11-18).
- 2026-11-24 (depois da revisão de 24/11, que custou ~US$ 5,50 a preço de tabela com 5 Opus): Opus só nos PRs CRÍTICOS (migration, dado de aluno, FSRS, produção); os outros arriscados vão para um ajudante Sonnet. A regra de só leitura vai copiada para cada ajudante e eles não usam o Supabase (um Opus tinha rodado `execute_sql` com SELECT). Severo leva a etiqueta "já no ar" ou "corrigir antes de ligar". PR sem link de sessão aparece pela branch.
- 2026-11-25: a autora não achava as conversas pela branch (a branch muda e o app mostra o título da conversa). O link da conversa passa a vir do texto do PR ou, se faltar, da linha "Claude-Session:" dos commits; a branch só em último caso.
- 2026-11-25 (autorizado): memória entre noites pelo arquivo `pendencias.md` na branch `revisao-diaria-pendencias` (única exceção ao "só leitura"; nunca na `main`). Cada pendência fica embaixo da conversa que precisa resolvê-la; toda noite a rotina confere quais foram resolvidas e o resumo traz "Resolvido desde ontem" e "Continua aberto". Todos os Leves voltam para a notificação.
- 2026-11-26: Leves sempre um por linha (a revisão de 26/11 agrupou "#517 (5 itens)"); dado de conta privada exposto e serviço de terceiros carregado antes do consentimento são sempre Severo (o #515 e o #522 tinham saído como Médio).
- 2026-11-27: privacidade virou princípio, não lista de exemplos: toda promessa de privacidade ou consentimento que o código não cumpre é Severo (o P-026, "motivo anônimo" que dava para cruzar com a conta, e o P-025, resumo semanal que volta depois de desligar, tinham saído como Médio).
- 2026-11-30: dado de aluno ou de conta guardado, usado, enviado ou mantido por prazo sem estar descrito na Política e na Central de Ajuda também é Severo (o P-054, e-mail manual de lembrete e registro de 12 meses fora da Política, tinha saído como Leve).
- 2026-12-01: a revisão de 01/12 trouxe só os textos para colar das pendências novas e "Continua aberto" só com o P-054 (os outros ~25, inclusive o Severo P-007, ficaram só no arquivo). Agora "Continua aberto" é completo e há um texto para colar para CADA conversa com pendência aberta, de qualquer gravidade (Leve também), com o link e cada P-NNN dizendo o que corrigir; a rotina confere se o número de pendências abertas bate com o dos textos antes de enviar. Nada é escrito depois da mensagem final. A autora não quer precisar abrir o `pendencias.md`.
- 2026-12-03: a revisão de 03/12 pôs os textos para colar só na notificação (a regra de 01/12 mandava o texto inteiro por notificação), e a autora teve que pedi-los na conversa da tarefa. Agora a notificação leva só um resumo curto, e a mensagem final da conversa leva o texto completo, com um bloco de código por conversa (link e todas as pendências abertas). Motivo: ela copia os textos pelo computador. A revisão de 04/12 já veio assim (36 pendências no arquivo e 36 nos textos, em 7 conversas).
- 2026-12-04: em 04/12 o resumo dizia "Severo (0)" enquanto o P-075 ("Trazer meu progresso" pode sobrescrever a revisão real da aluna, já no ar) seguia aberto, visível só dentro do bloco da conversa do Banco. Agora a seção Severo lista TODOS os Severos abertos, novos e antigos. A lista "Continua aberto" saiu: os textos para colar já trazem todas as pendências, por conversa.
- 2026-12-09: o repositório e a branch `revisao-diaria-pendencias` são públicos, então o `pendencias.md` e a mensagem do commit nunca levam nome completo, sobrenome, @, e-mail nem código de caderno de aluno (só primeiro nome ou iniciais), como a regra "Nada que identifique aluno" do `CLAUDE.md`. A regra entrou na tarefa agendada por outra conversa e foi copiada para o `tarefa.txt` no mesmo dia. As 16 versões do arquivo até 04/12 foram conferidas e estavam limpas.
- 2026-12-10: a revisão de 10/12 juntou os 5 PRs ARRISCADOS (#625, #626, #633, #638, #647) numa chamada só do Sonnet, e a revisão de cada um ficou rasa. Agora é um ajudante por PR, nunca juntos (podem rodar ao mesmo tempo); juntar conta como falha da rotina no relatório.
- 2026-12-15: a rodada manual de 14/12 chamou os ajudantes em segundo plano e encerrou a vez com "aguardando a notificação"; a tarefa foi dada como concluída e a conversa arquivada, sem resumo, sem textos para colar e sem `pendencias.md` (a de 13/12 também não deixou commit, motivo não confirmado). Agora todo ajudante é chamado esperando a resposta (vários na mesma mensagem rodam juntos) e a vez só termina depois da mensagem final e do Passo 5. O #682 (1.325 linhas de CSS levadas para `shared/`) ficou sem ajudante: CSS ou HTML que só mudou de arquivo também conta nas 400 linhas.
- 2026-12-17: as rodadas de 15, 16 e 17/12 (e a extra de 15/12) funcionaram, mas todas mandaram uma segunda mensagem curta depois do resumo ("esse aviso é só do comando de espera que terminou"; em 16/12 com uma correção de link). Causa: um comando (Bash) deixado em segundo plano, que terminava depois da mensagem final e acordava a conversa. Agora comandos também rodam sem segundo plano, esperando o fim.
- 2026-12-18: a mensagem extra voltou mesmo sem pedido de segundo plano. Causa real: os ajudantes rodaram em segundo plano apesar do pedido, a rotina esperou com "sleep 240" e o sistema passou essa pausa para segundo plano quando a resposta do ajudante chegou; ela terminou depois do resumo. Agora a espera é de no máximo 30 segundos por comando, e antes da mensagem final a rotina espera acabar qualquer pausa que tenha sobrado. O ajudante dos testes passa a usar timeout de 10 minutos em cada comando (com o padrão de 2 minutos um teste foi para segundo plano).
- 2026-12-19: a espera curta funcionou (19/12 terminou sem a mensagem extra). Mas em 18 e 19/12 os contadores do resumo saíram errados ("Médio (6)" com 7, "Leve (28)" com 31), os Leves antigos vieram em faixas ("P-107 a P-113") ou só com o número, e o texto para colar do Banco juntou cinco pendências numa linha. Agora os contadores saem da contagem do pendencias.md e cada pendência tem a sua linha com o problema, no resumo e nos textos para colar.
- 2026-12-24: os PRs #738, #739 e #740 foram mesclados por squash (viram um commit só na `main`, sem o commit de junção) e cairiam na busca de "commit direto na main" (`--no-merges`), com um Médio falso cada e sem a triagem de PR. A tarefa agora trata como PR o commit cujo título termina em "(#NNN)" de um PR mesclado com esse mesmo commit (`merge_commit_sha`). As rodadas de 22 e 23/12 cumpriram as regras de 18 e 19/12 (sem mensagem extra, um ajudante por PR, um Leve por linha, contadores certos).
- 2026-12-26: a rodada de 25/12 trouxe os 26 Leves sem o link da conversa e as resolvidas só como lista de números ("P-190, P-191..."). A autora pediu: link inteiro em toda linha de pendência; resolvidas uma por linha com descrição; estado de cada PR (aberto aguardando a revisão dela, aprovado aguardando merge, mesclado aguardando publicação, mesclado e publicado); cada migration com Staging, produção, PR e main separados (a 188 estava na produção sem PR); pendência só resolvida quando a correção está na `main`. Ajudantes continuam como antes (Opus no CRÍTICO, Sonnet no ARRISCADO, Haiku nos testes); a tarefa continua sem mesclar, aplicar migration nem publicar nada.

- 2026-12-28: regra "LINK PELA SEÇÃO DO PENDENCIAS.MD" no Passo 4. Motivo: na rodada de 26/12 as pendências do #745 e do #749 (P-218 a P-222 e P-225, conversa "Aula na pessoa errada e Vincular aluno") saíram no bloco do "Cadastro de alunos", com o link errado, embora o pendencias.md estivesse certo. Agora o link e o bloco de cada pendência saem da seção do pendencias.md em que ela está. Horário (02h20) sem mudança.

- 2026-12-29: regra "LEVES EM LISTA CORRIDA" no Passo 4. Motivo: na rodada de 29/12 a regra do link pela seção funcionou nos blocos, mas os 34 Leves do resumo vieram agrupados por conversa, com o link só no título do grupo. Agora o resumo é sempre lista corrida, com o link em cada linha; agrupar só nos blocos para colar. Horário (02h20) sem mudança.
