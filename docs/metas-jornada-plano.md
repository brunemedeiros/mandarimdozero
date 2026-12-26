# Aba Metas nova ("Minha jornada de aprendizado") e janela do 🔥: plano técnico

Status: **PLANO v3 aprovado em 2026-12-23 e implementado. Migration 186 no Staging e na produção (2026-12-24); site em PR, sem merge.** v1 em 2026-12-22; v2 em 2026-12-23 (5 ajustes);
v3 em 2026-12-23 com a decisão da autora: **função no banco, Staging primeiro, para fechar a janela do teste 4**.
Branch `claude/amazing-mayer-ftkxhn`. Já existe na branch a P-138 (commit `37846e3d`, sem PR).

## 0. O que mudou

| Versão | Mudança |
|---|---|
| v2 | Meta gravada por dia; dias antigos pela cópia do próprio curso; lições pelo id; testes de dois aparelhos |
| v2 (teste) | `tests/metas-jornada/test_concorrencia_prototipo.js`: juntar dentro do `saveState` deixa uma janela (teste 4) |
| **v3** | O registro do dia sai da linha `progress` e vai para uma **tabela própria**, gravada só por **funções do banco** que juntam numa única instrução SQL, com a linha travada pelo Postgres. O `saveState` **não muda**. A comemoração 7/7 vira "reservar a semana" no banco: só um aparelho ganha, então ela **não repete nem com dois aparelhos ao mesmo tempo** |

**Por que uma tabela separada, e não a função juntando dentro da linha `progress`:** o `saveState` grava a linha
`progress` inteira a cada salvamento (`upsert`). Se a junção feita pelo banco morasse nessa linha, o próximo `saveState`
de um aparelho atrasado gravaria por cima dela e a janela voltaria. Numa tabela própria, que o `saveState` nunca toca,
quem junta é sempre o banco, com o valor que está lá naquele instante.

## 1. O que muda para a aluna (resumo)

| Lugar | Antes | Depois |
|---|---|---|
| Título do cartão | "Minha meta de estudo" | "Minha jornada de aprendizado" (en: "My learning journey") |
| Meta de hoje | "2 / 2 lições" grande + "Revisão: a fazer" | Status (Não iniciada / Em andamento / Concluída) + "2 de 3 etapas" com barra + linhas Lições e Revisão + botão da próxima ação |
| Botão | não tinha | Falta lição: "Continuar a lição →". Lições feitas e falta revisão: "Fazer minha revisão →". Tudo feito: "Meta de hoje completa ✓", sem botão |
| Semana | últimos 7 dias, 2 estados | **seg → dom**, 3 estados: Completo (verde ✓), Parcial (amarelo ⏳), Não iniciado (neutro), marca "hoje"; tocar num dia mostra "2 lições · revisão ✓" |
| Círculo | "5 / 7 dias com a meta cumprida" | "**4 de 7 dias com a meta completa**" + frase: 7 "Semana perfeita!", 4 a 6 "Boa frequência!", 1 a 3 "Cada dia conta.", 0 "Que tal começar hoje?" |
| Previsão | "Nesse ritmo, você alcança sua meta até X" (repetia o topo) | Sai. Topo: "Prazo do plano: até X". Linha nova, com outra cara (etiqueta "Estimativa"), só quando há dados: "No seu ritmo atual, você deve concluir seu plano até Y" |
| Meta não definida | convite | Estado próprio: semana com **dias com estudo** e o convite "Defina sua meta diária →". Nada de "incompleta", nada amarelo, nada obrigatório |
| 7/7 | nada | Comemoração que já existe, **uma vez por semana por curso**, também entre aparelhos |
| Janela do 🔥 | Cabeçalho vermelho "Hoje pode ser o dia 1", semana, maior sequência, amigos | 1) **Dias de estudo** (total, nunca diminui) em destaque; 2) "6 de 7 dias com estudo" (2 estados); 3) Sequência atual 🔥 e Maior sequência lado a lado; 4) Próxima conquista "Dias de estudo" (que já existe) com barra; 5) Sequências com amigos. O cabeçalho vermelho sai (**mudou em 2026-12-26**: a autora comparou três versões e escolheu o cabeçalho na cor da marca, igual ao da janela do XP; o conteúdo não mudou) |

Grátis x Premium: **tudo grátis**. Vale para fr e zh já; no pt a aba Metas segue escondida, com o mesmo código (`shared/`).

## 2. Três números que nunca se misturam

| Número | Regra | De onde vem | Escopo | Onde aparece |
|---|---|---|---|---|
| **Dias de estudo** (dias ativos) | dia com qualquer resposta de lição ou revisão | `activityLog` (já existe) | conta | janela do 🔥 |
| **Sequência** 🔥 | dias seguidos com qualquer estudo | `streak` / `lastStudyDay` (já existe) | conta | janela do 🔥 |
| **Dias com a meta completa** | lições do dia ≥ meta do dia **e** revisão feita | tabela nova `daily_goal_days` (seção 3) | **curso** | aba Metas |

Rótulo sempre junto do número. Nenhuma função calcula um a partir do outro.

**Não muda nada** (restrição da autora): regra da sequência (`registerStudyToday`), conquistas (`shared/badge-tracks.js`),
amigos (`shared/friends.js`), avisos do servidor (`notification-cron`), push. Nenhuma Edge Function nem deploy
de servidor, além da migration desta feature (seção 13). O `dailyLessonsLog`, o `activityLog` e a linha `progress` continuam sendo gravados exatamente como hoje.

## 3. Registro do dia, por curso, no banco

### 3.1 Tabela `public.daily_goal_days` (uma linha por aluna, curso e dia)

| Coluna | Tipo | O que é | Regra de união (ver 13.3) |
|---|---|---|---|
| `user_id` | uuid, FK `auth.users` com `on delete cascade` | dona da linha; vem SEMPRE do login (`auth.uid()`), nunca do navegador | parte da chave |
| `course_key` | text | o bloco do curso (`frances`, `frances@en`, `mandarim`...), o mesmo `blockKey` do progresso | parte da chave |
| `day` | date | dia local da aluna (`todayStr()`) | parte da chave |
| `lesson_keys` | text[] | lições que contaram para a meta, pelo id publicado (3.2); é o antigo `l` (o total é o tamanho da lista) | união sem repetir |
| `review_done` | boolean | é o antigo `r` | OU |
| `goal` | smallint | meta de lições que valia no dia; é o antigo `m` | a maior |
| `updated_at` | timestamptz | última junção | `now()` |

Chave primária `(user_id, course_key, day)`: impossível ter duas linhas do mesmo dia.

### 3.1a Tabela `public.goal_week_celebrations` (uma linha por aluna e curso)

`user_id`, `course_key`, `week_start date` (segunda-feira da última semana comemorada), `updated_at`. É o antigo
`goalWeekCelebrated`, agora fora do progresso. Chave `(user_id, course_key)`.

Nenhuma das duas entra na linha `progress`: **nenhum campo novo no progresso salvo** (a verificação `campos-estado`
continua igual à `main`; o `dailyReviewLog` que a P-138 pôs no progresso sai, porque nunca foi publicado).

**Guardar por quanto tempo:** sem poda automática. Uma linha por dia estudado (poucas dezenas de bytes); fica enquanto a
conta existir, como o resto do progresso, e some ao excluir a conta (cascade). Motivo extra: uma poda dentro da função
teria `DELETE`, que o MCP não aplica (skill `migration-supabase`). A tela lê só os últimos 60 dias.


### 3.2 Chave da lição (conferido em 2026-12-23)

- Chave = id **publicado** da lição, `"<id da unidade>/<id da lição>"` (ex.: `A1-1/ola-e-tchau`, `A1-1/checkpoint`): o
  campo `id` de cada lição em `fr/content.js` e `zh/content.js`, no mesmo formato de `<site>/published_ids.json`
  (`scripts/ids_publicados.js`, linha `lessons: UNITS.flatMap(u => (u.lessons || []).map(l => u.id + '/' + l.id))`).
- Não muda com tradução nem com título (é um campo próprio, sem texto de tela). Não muda se as lições forem reordenadas
  dentro da unidade. Sumir/renomear é barrado pelo `tests/curriculo-ids/test_ids_publicados.js` (bloqueia o merge) e só
  acontece pelo `curriculum-changes.js` (`UNIT_MERGES`, `RETIRED_LESSON_IDS`).
- **NÃO** é a chave que o site usa hoje para não contar a mesma lição 2x no dia (`goalCountedLessonKeys`, em
  `shared/core/licao-base.js`: `${u.id}:${currentLessonIdx(u.id)}`, a POSIÇÃO da lição). A posição muda se uma lição for
  inserida antes; por isso o registro novo usa o id publicado. A trava de replay do dia passa a usar o mesmo id.
- Unidade fundida depois (`UNIT_MERGES`): a união passa as chaves antigas pelo mapa antes de comparar.
- Unidade de gramática sem lista de lições: o ponto de verificação vira `<id da unidade>/checkpoint` (id de unidade
  também é publicado).
- Hoje: fr 82 lições e zh 74, todas com id, nenhuma repetida, todas no livro-razão (`tests/metas-jornada/test_identificador_licao.js`).

### 3.3 Dias antes do registro existir (limitação documentada)

O registro no banco começa no dia da publicação. Para os dias anteriores que ainda aparecem na semana (no máximo 6):

- **Lições:** o site já guarda no bloco de cada curso uma cópia **só com os dias daquele curso** (`dailyLessonsLog` do
  bloco, chamado de "espelho", desde 2026-10-13; `shared/account-progress.js`, `mirrorForBlock`). A v2 usa essa cópia,
  nunca o registro da conta. Lição de chinês não aparece no francês.
- **Revisão:** não existe registro antigo. Regra da P-138 (já aprovada): dia antigo conta só as lições.
- **Meta do dia:** não existe registro antigo; usa a meta atual.
- **Dia antigo só com revisão:** o espelho do curso também tem `activityLog` só do curso; dia com atividade e 0 lições = Parcial.
- Estados de dia antigo: lições do curso ≥ meta = Completo; algo feito sem bater a meta = Parcial; nada = Não iniciado.
- Se o espelho do curso não existir (conta muito antiga sem gravação depois de 2026-10-13), o dia fica Não iniciado:
  melhor faltar do que atribuir estudo de outro idioma.
- **Some sozinha:** só os dias de antes da publicação usam essa regra; como a semana vai de seg a dom, no máximo na
  segunda semana depois da publicação nenhum dia da tela usa mais a aproximação. A estimativa (seção 6) nunca usa dia antigo.

## 4. Fluxo completo: navegador, `saveState` e Supabase

### 4.1 Gravação

```
Lição concluída ─> registerDailyLessonForGoal (exercicios-licao.js)
   ├─ STATE.daily.lessonsForGoal / goalCountedLessonKeys      (já existe; a trava do dia passa a usar o id publicado)
   ├─ STATE.dailyLessonsLog[hoje]                             (conta; já existe, intocado)
   ├─ saveState()  ── linha `progress` ──────────────────────> igual a hoje, NADA muda
   └─ MetaDiaria.enviar({ dia, licao: "A1-2/pedir-a-conta", meta: 2 })
          ├─ guarda o pedido na fila local (memória + localStorage do aparelho, por conta e curso)
          └─ supabase.rpc('record_daily_goal', ...) ─────────> Postgres: INSERT ... ON CONFLICT DO UPDATE (1 instrução)
                 ├─ ok: devolve a linha do dia JÁ UNIDA; o aparelho troca o seu cache por ela e tira o pedido da fila
                 └─ erro (rede, banco fora): o pedido fica na fila; reenvia no próximo salvamento, ao voltar para a aba
                    ou ao abrir o site. Reenviar é seguro (13.4).
Cartão revisado ─> registerDailyReviewCard (revisao-decks.js)
   └─ MetaDiaria.enviar({ dia, revisao: true, meta })        (só a 1ª revisão do dia vai ao banco: 1 chamada por dia)
Qualquer resposta ─> registerStudyToday -> activityLog / streak   (INTOCADO)
```

### 4.2 Leitura

```
loadState() (igual a hoje) ─> depois dele: select em daily_goal_days (curso atual, últimos 60 dias) e goal_week_celebrations
   └─ cache = linhas do banco + pedidos ainda na fila (unidos no aparelho só para mostrar; quem manda é o banco)
Aba Metas ─> regra central (shared/core/meta-diaria.js) lê: cache, espelho do curso (dias antigos, 3.3), meta atual
Hoje ─> lições de hoje = união de STATE.daily (aparelho) com a linha de hoje do banco (inclui o outro aparelho)
```

- Se o `select` falhar: a aba mostra o que o aparelho tem (hoje e espelho do curso) e tenta de novo depois, sem aviso.
- Recomeçar o curso (migration 123, `restart_course`): as linhas NÃO são apagadas (as funções de recomeço não mudam).
  A tela ignora linhas com dia anterior ao `restartedAt` do bloco. Desfazer o recomeço devolve o bloco antigo (sem esse
  `restartedAt`) e as linhas voltam a aparecer. Limitação: no próprio dia do recomeço, a linha do dia junta o antes e o
  depois.

### 4.3 Regra central (`shared/core/meta-diaria.js`, funções puras, sem tela)

```
estadoDoDia(linhaDoDia, espelhoDoCurso, metaAtual)  -> 'completo' | 'parcial' | 'vazio' | 'sem-meta'
semanaSegDom(hoje, ...)                    -> 7 dias com estado, rótulo e marca de hoje
etapasDeHoje(meta, licoesHoje, revisaoOk)  -> { feitas, total, status, proximaAcao }
previsaoRitmo(licoesFaltando, linhas, hoje, prazoDoPlano) -> { data, noPrazo } | null
juntarParaMostrar(linhasDoBanco, fila)     -> mesmas regras do banco (só para a tela, nunca gravado assim)
```

A janela do 🔥 não lê nada disso: conta estudo, não meta (Q11).

### 4.4 Contrato de dados da tela (implementado na fase 1, 2026-12-23)

A fase 2 (tela) lê **só** `MetaDiaria.resumo({ revisaoHoje, licoesFaltando, prazo })` (`shared/core/meta-diaria.js`) e reage a
`MetaDiaria.aoMudar(fn)` (chamado quando o banco responde ou a fila muda). Formato:

```
{ curso: 'frances', carregado: bool, semMeta: bool, meta: 2, pendentes: N (pedidos na fila),
  hoje:   { dia, licoes, revisao, etapas: { semMeta, feitas, total, status: 'nao-iniciada'|'em-andamento'|'concluida'|'sem-meta',
                                            proximaAcao: 'licao'|'revisao'|'definir-meta'|null } },
  semana: { segunda, semMeta, completos, comEstudo,
            dias: [7 x { dia, estado: 'completo'|'parcial'|'vazio'|'estudo'|'futuro', licoes, revisao, meta, hoje, antigo, futuro }] },
  frase:  'perfeita'|'boa'|'cadaDia'|'comecar',
  previsao: null | { data: 'AAAA-MM-DD', noPrazo: bool },
  precisaReservar: bool }   // true -> a tela chama MetaDiaria.reservarSemana(semana.segunda) e comemora só se vier true
```

- `estado 'estudo'` só existe sem meta (verde de "dia com estudo"); com meta, nunca aparece.
- `previsao: null` = a linha da estimativa não é criada (seção 6).
- Envio: `MetaDiaria.enviar({ licoes: [chave] })` (em `registerDailyLessonForGoal`) e `MetaDiaria.enviar({ revisao: true })` (1ª revisão do dia em
  `registerDailyReviewCard` e no chip "Meta de hoje" quando a revisão do dia conta como feita). Leitura: `MetaDiaria.carregar()` no fim de
  `loadStateAndRender`. Reenvio: ao reabrir o site, ao voltar para a aba e quando a internet volta.
- Limitação conhecida: no dia da publicação, uma lição feita ANTES da atualização (chave antiga "A1-1:2") e refeita depois conta 2 vezes só naquele dia.

## 5. Contas antigas e casos de borda

- **Sem meta (`dailyLessonsGoal = 0`, inclui quem pulou o plano):** estado `sem-meta`: semana com verde para dia com
  estudo e neutro sem estudo (sem "parcial"), círculo "N de 7 dias com estudo", sem previsão, botão "Defina sua meta
  diária →". Nunca aparece "incompleta". Dia gravado com meta 0 também é `sem-meta`.
- **Meta trocada** (caminho 1 da dona, 2026-12-24; antes: "hoje pela meta atual"): a meta de um dia é a MAIOR escolhida naquele dia. Ao trocar, o site grava já a maior entre a de antes e a nova (`MetaDiaria.registrarMeta`, só a meta: não é estudo, passa pela fila). Hoje (chip e aba Metas) e o histórico usam a mesma meta (`metaEfetiva`), então a cor de hoje não muda amanhã.
- **Fila de revisão vazia hoje** (opção A da dona, 2026-12-24; antes: "conta como feita e grava"): a linha Revisão mostra "nada para revisar hoje" (no chip, "nada hoje"); ela completa a meta e vai ao banco só quando o dia já tem pelo menos 1 lição. Sozinha não é estudo: abrir o site sem fazer nada deixa o dia tracejado e "0 de N+1". Regra em `MetaDiaria.revisaoDoDia`; testes em `tests/metas-jornada/test_calculo.js` (MI) e `test_revisao_automatica_playwright.js`.
- **Virada do dia com a aba aberta:** recalcula ao reabrir a aba Metas.
- **Fuso:** `todayStr()` (dia local), igual ao resto do site.

## 6. Previsão pelo ritmo real

- Média diária = lições do **curso** nos últimos 14 dias (tabela `daily_goal_days`, hoje incluso) ÷ 14.
- Dias estimados = lições que faltam (`estimateLessonsRemainingForLevels`, já existe) ÷ média.
- Só aparece com: pelo menos 5 dias com estudo do curso nos 14, média > 0 e lições faltando.
- **Sem dados suficientes: a linha não é criada.** O cartão fica igual ao de hoje (topo com o prazo do plano), sem
  espaço vazio, sem "calculando", sem "dados insuficientes". O teste confere que o elemento nem existe na página.
- Diferença de até 7 dias para o prazo do plano: "No seu ritmo atual, você conclui no prazo do plano.". Mais lento
  ou mais rápido: mostra a data real, sem arredondar para melhor.
- Visual: topo com o rótulo "Prazo do plano"; a linha nova tem a etiqueta "Estimativa", letra menor e cor secundária.
  Nunca substitui o prazo.
- Como o registro por curso nasce agora, a linha aparece só depois de 5 dias de estudo após a publicação.

## 7. Comemoração 7/7

- Quando a semana chega a 7/7 (ou ao abrir a aba com 7/7), o aparelho chama `claim_goal_week(curso, segunda-feira)`.
- O banco grava a semana **só se ela for mais nova** que a guardada, numa única instrução, e responde `true` só para
  quem gravou. Só quem recebe `true` comemora.
- Resultado: **uma comemoração por semana por curso, mesmo com dois aparelhos fechando a semana no mesmo segundo**
  (melhor que a v2, que aceitava uma repetição nesse caso). Uma semana mais velha nunca volta.
- Sem internet ou erro: não comemora agora; tenta de novo na próxima abertura da aba.
- Comemoração que já existe (`shared/comemoracoes.css`); com "reduzir movimento", sem animação. Não mexe em XP,
  sequência, conquistas nem missões. A conquista "Semana completa" não entra agora.

### 7.1 Como o `claim_goal_week` funciona hoje (conferido no Staging em 2026-12-24)

- Confere só: conta logada, nome do curso válido, data numa segunda-feira, semana entre 13 dias antes e 2 dias depois de hoje.
- **Não confere se a semana está completa.** Quem decide é o navegador: o site só chama quando `resumo().precisaReservar`
  (7 de 7 dias completos). Uma chamada feita à mão (pelo console, com a própria conta) para uma semana incompleta é aceita.
- Grava só na conta de quem chama (`auth.uid()`): ninguém reserva nem lê a semana de outra conta (teste E8 e IDOR).
- Efeito de uma chamada à mão: a própria aluna "gasta" a comemoração daquela semana (ou de uma semana mais nova) e não vê
  o confete quando completar de verdade. Não mexe em XP, sequência, conquistas, Ranking nem em nenhum outro dado; nada de
  outra conta muda. Risco baixo: só prejudica quem fez a chamada.

### 7.2 Proposta separada (NÃO aplicada, sem migration criada): validar a semana completa no banco

- Dentro do `claim_goal_week`, antes de gravar: contar em `daily_goal_days` os 7 dias da semana do mesmo curso e conta
  com `goal > 0`, `review_done` e `cardinality(lesson_keys) >= goal`; se forem menos de 7, devolver `false` sem gravar.
- Cuidado 1: a regra do dia completo passa a existir em dois lugares (navegador e banco). Precisa ficar idêntica, inclusive
  o "nada para revisar" (hoje só o navegador sabe; o banco veria `review_done` falso e recusaria uma semana certa).
- Cuidado 2: a fila sem internet. Se a última lição ainda está na fila do aparelho, o banco ainda não tem o 7º dia e
  recusaria; o site teria de esvaziar a fila antes de pedir a reserva (hoje já tenta de novo na próxima abertura).
- Custo: migration nova (187 ou o número livre), teste local, Staging, produção, cada passo com autorização.
- Recomendação: deixar para depois. O ganho é pequeno (só impede a aluna de estragar a própria comemoração) e o cuidado 1
  pode recusar semanas certas. Se for feito, resolver antes como o banco fica sabendo do "nada para revisar".

## 8. Arquivos

**Novos**
- `shared/supabase_migrations/NNN_daily_goal_days.sql`: tabelas, regras de acesso (RLS) e as 2 funções (seção 13).
  Número: o próximo livre no dia de aplicar, conferido no `list_migrations` do Staging e da produção (hoje a última é 185;
  outras conversas criam migrations em paralelo).
- `shared/supabase_migrations/NNN_daily_goal_days_rollback.sql`: desfaz tudo (tem `DROP`: vai pelo SQL Editor da autora).
- `shared/core/meta-diaria.js`: regra central (4.3) e o envio com fila (4.1).
- `tests/metas-jornada/test_calculo.js`: regra, sem navegador.
- `tests/metas-jornada/test_daily_goal.sql`: funções e regras de acesso no Postgres local, termina com `ROLLBACK`.
- `tests/metas-jornada/test_trava_local.sh`: duas conexões ao Postgres local ao mesmo tempo (13.7).
- `tests/metas-jornada/staging_concorrencia.js`: dois aparelhos no **Staging real**, pela internet (seção 12.3).
- `tests/metas-jornada/test_playwright.js`: telas (fr e zh, claro e escuro, 390 e 1200), com o banco de mentira.

**Modificados**
- `shared/wizard.js`: cartão novo, botão, semana, previsão, sem-meta, 7/7; tira o `dailyReviewLog` da P-138.
- `shared/meta-de-estudo.css`: visual (tokens; verde com texto `--success-fill`/`--on-success-fill`; botão
  `--brand-fill`/`--on-brand-fill`).
- `shared/janelas-topo.js` e `.css`: nova ordem da janela do 🔥.
- `shared/core/exercicios-licao.js` e `shared/core/licao-base.js`: chave da lição pelo id publicado e envio ao banco
  (poucas linhas; XP, sequência e missões intocados).
- `shared/core/revisao-decks.js`: envio da 1ª revisão do dia (troca a chamada da P-138).
- `shared/core/estado-salvar.js`, `fr/app.js`, `zh/app.js`, `pt/app.js`: **desfazem** o `dailyReviewLog` da P-138.
- `fr/index.html`, `zh/index.html` (e `pt/index.html` regerado): carregar `meta-diaria.js`; `node scripts/csp-atualizar.js`
  se algum script em linha mudar.
- `shared/i18n/pt-BR.js` e `shared/i18n/en.js`; `shared/novidades.js`; `ajuda/textos/meta-licao-revisao.html` e
  `.en.html`; `ajuda/conteudo.js`.
- Testes que mudam de propósito: `tests/janelas-topo/*`, `tests/metas-wizard/`, `tests/i18n/test_i18n_unit.js`;
  `tests/paridade-sites/` volta a não ter o `dailyReviewLog` (desfaz a entrada da P-138).
- `tests/seguranca-idor/idor_staging.sql`: as 2 tabelas e as 2 funções entram no teste "aluna A x aluna B".
- Depois de aplicar no Staging: `docs/historico/08-*` (registro da migration) e a linha de "Estado atual" do `CLAUDE.md`.

**Saem:** `tests/metas-jornada/prototipo-meta-diaria.js` e `test_concorrencia_prototipo.js` (desenho superado;
o resultado deles fica registrado na seção 0: código de hoje 6/12, protótipo 14/15, falha só o teste 4).

**Não tocados:** `shared/auth.js` (`saveState`, `loadState`), `shared/account-progress.js`, `estado-trilha-desafios.js`
(sequência), `badge-tracks.js`, `friends.js`, `gamificacao.js` (no máximo um gancho de leitura para a comemoração),
`restart_course`/`undo_restart_course`, Edge Functions.

## 9. Campos salvos, privacidade e documento do advogado

- Nenhum campo novo na linha `progress`. A verificação `campos-estado` fica igual à da `main`.
- As tabelas novas guardam progresso de estudo (lições feitas, revisão feita, meta do dia), sem dado pessoal além do
  `user_id`. A linha "Progresso de estudo (... meta do dia ...)" da Política e do documento do advogado cobre o conteúdo.
  Antes do PR: reler a Política e a aba do advogado; se elas listarem onde ou por quanto tempo cada dado fica, proponho
  a frase antes de mexer.
- Excluir a conta (`delete-my-account`, que usa `auth.admin.deleteUser`) apaga as linhas pelo cascade. Teste próprio no
  Staging.

## 10. Riscos

| Risco | Tratamento |
|---|---|
| A janela do teste 4 | Fechada: quem junta é o Postgres, com a linha travada, numa instrução só (13.3). Medido em 13.7 e 12.3 |
| Chamada ao banco falha (rede) | Fila local com reenvio; reenviar não duplica (13.4); a tela mostra o que o aparelho tem |
| Fila local apagada (navegação privada, limpeza do navegador) antes de reenviar | Perde-se só o registro da meta daquele pedido. Sequência, XP e progresso continuam no `progress` como hoje. Risco pequeno, documentado |
| Função com mais poder que a aluna (SECURITY DEFINER) | `user_id` sempre do login; validação de cada entrada; sem acesso a outra conta; `search_path` fixo; teste IDOR; `get_advisors` |
| Número de migration repetido (outras conversas) | Confere `list_migrations` nos dois projetos no dia de aplicar |
| Desfazer a migration | Arquivo de rollback; o site tolera a função ausente (13.6), então nada quebra; perde-se só o histórico da meta |
| Dia do recomeço do curso | A linha daquele dia mistura antes e depois (4.2) |
| Fuso / relógio errado do aparelho | O banco só aceita dias entre hoje −2 e hoje +2 (data do servidor) |
| Mais chamadas de rede | 1 por lição que conta para a meta + 1 por dia na revisão + 1 leitura ao abrir |
| Site publicado antes da migration na produção | Ordem obrigatória: produção recebe a migration **antes** do merge (com autorização própria); mesmo assim, o site funciona sem ela (13.6) |

## 11. Etapas de trabalho (só depois da aprovação deste plano)

1. **Subagente A (auditoria, só lê; Sonnet):** confirmar que nada do plano encosta em sequência, conquistas, amigos,
   avisos, `saveState` e recomeço. Eu confiro as conclusões.
2. Migration + rollback + `test_daily_goal.sql` + `test_trava_local.sh` no **Postgres local**.
3. `meta-diaria.js` + `test_calculo.js`.
4. Telas, textos, Ajuda, novidades.
5. **Prévia para a autora** (capturas fr e zh, claro e escuro, iPhone SE, iPhone 16 Pro Max e computador; todos os estados).
6. **Pedir autorização** para aplicar a migration no **Staging**. Com ela: aplicar e seguir 13.7 (passos 3 a 9).
7. **Subagente B (regressão; Haiku, agente `regressao`):** tudo da seção 12.
8. Eu integro, confiro e relato números reais. Produção, push, PR, merge e deploy só com autorização explícita, nessa
   ordem: migration na produção, depois o merge.

## 12. Testes e critérios objetivos de aprovação

Regra geral: um teste só "passa" com **todos** os itens dele certos; relato sempre `N/N` real. Simulação local e Staging
real são relatados separados (o local prova a regra e a trava do Postgres; o Staging prova o mesmo pela internet, com
o login de verdade).

### 12.1 Regra (`test_calculo.js`, Node) — critério: 100% dos casos

Os 25 casos da v2 (estados do dia pela tabela da autora, meta do dia, sem-meta, semana seg → dom com viradas de mês e
ano, dias antigos pelo espelho do curso e nunca pelo da conta, botão, etapas, estimativa ausente sem buraco, poda da
leitura em 60 dias, 7/7) + união para mostrar igual à do banco (500 casos aleatórios: nunca perde, ordem não importa,
repetir dá o mesmo).

Tabela dos 25 casos (da v2; o 23 virou "a leitura pede só os últimos 60 dias", porque o banco não poda):

| # | Caso | Esperado |
|---|---|---|
| 1 | meta 2: 2 lições + revisão | Completo |
| 2 | meta 2: 2 lições, sem revisão | Parcial |
| 3 | meta 2: 1 lição, sem revisão | Parcial |
| 4 | meta 2: 0 lições, revisão feita | Parcial |
| 5 | nada | Não iniciado |
| 6 | meta 0 (não definida), dia com estudo / sem estudo | sem-meta verde / neutro, nunca Parcial |
| 7 | dia passado com meta 2 e 1 lição, meta atual 1 | continua Parcial |
| 8 | dia passado com meta 1 e 1 lição + revisão, meta atual 3 | continua Completo |
| 9 | meta trocada hoje de 2 para 1, 1 lição + revisão | hoje Parcial (a meta do dia continua 2; caminho 1, 2026-12-24) |
| 10 | semana seg → dom num domingo, numa segunda, na virada de mês e de ano | 7 dias certos, hoje marcado |
| 11 | dia antigo: 3 lições de chinês, 0 no francês, aba do fr | fr Não iniciado |
| 12 | dia antigo: 2 lições no espelho do fr, meta 2 | Completo (regra P-138) |
| 13 | dia antigo: atividade no espelho do fr, 0 lições | Parcial |
| 14 | dia antigo sem espelho do curso | Não iniciado |
| 15 | semana seguinte ao 1º registro | nenhum dia usa a regra antiga |
| 16 | botão: falta lição / só revisão / nada / sem meta | Continuar a lição / Fazer minha revisão / sem botão / Defina sua meta |
| 17 | etapas: meta 2, 1 lição | "1 de 3 etapas", Em andamento |
| 18 | estimativa: 4 dias com estudo nos 14 | nada (linha não existe) |
| 19 | estimativa: média 0 ou nenhuma lição faltando | nada |
| 20 | estimativa: diferença de 5 dias para o prazo | "no prazo do plano" |
| 21 | estimativa: mais lenta | a data real, mais tarde |
| 22 | estimativa ignora dias de antes do registro e lições de outro curso | só o registro do curso |
| 23 | leitura | só os últimos 60 dias do curso |
| 24 | 7/7 na semana já comemorada | não comemora |
| 25 | 7/7 com semana anterior guardada, dois aparelhos juntos | comemora uma vez (um aparelho) e grava a semana |

Fila (F1 a F12): rede cai e o pedido fica; reabrir reenvia; reenvio não duplica; fila por conta e curso; função ausente;
recusa definitiva; nada quebra sem cliente/login/armazenamento; revisão repetida não chama o banco; pedido durante o envio
não se perde; pedaços de 10; recomeço do curso; dois aparelhos no mesmo dia.

### 12.2 Banco no Postgres local (`test_daily_goal.sql` e `test_trava_local.sh`) — critério: 100% e tempos medidos

| # | Caso | Aprovado se |
|---|---|---|
| B1 | lição nova num dia vazio | 1 linha, `lesson_keys` = [a], `review_done` falso, `goal` = o enviado |
| B2 | outra lição no mesmo dia | [a, b], em ordem, sem repetir |
| B3 | a mesma lição de novo (10 vezes) | continua [a, b] e `updated_at` muda; nada mais |
| B4 | revisão | `review_done` verdadeiro; depois, chamada com revisão falsa não desliga |
| B5 | meta 2 e depois meta 1 no mesmo dia | `goal` = 2 |
| B6 | dia fora de hoje −2 a hoje +2, meta 11, chave de lição malformada, 11 lições numa chamada, curso com formato errado | erro com o código esperado e **nenhuma** linha mudada |
| B7 | sem login (anônimo) | erro `not_authenticated`; sem permissão de executar para `anon` |
| B8 | aluna B lê, grava ou apaga linhas da aluna A (tabela e funções) | 0 linhas lidas; impossível gravar em nome da A (o dono vem do login) |
| B9 | gravação direta na tabela (sem função) por `authenticated` | recusada |
| B10 | **trava**: conexão A abre transação, grava lição a e espera 3 s; conexão B grava lição b no mesmo dia durante a espera | B espera A terminar (tempo de B ≥ 2,5 s) e o final é [a, b] |
| B11 | **trava da semana**: A reserva a semana e espera; B reserva a mesma semana | A `true`, B `false` |
| B12 | 200 chamadas em paralelo (20 conexões), 2 dias, 40 lições diferentes, cada uma repetida 5 vezes | exatamente 40 chaves ao todo, nenhuma faltando ou repetida |
| B13 | semana mais velha depois de uma mais nova | `false` e a guardada não muda |
| B14 | excluir a conta | linhas das 2 tabelas somem |
| B15 | `restart_course` e `undo_restart_course` | não mexem nas linhas (as funções não mudaram) |

### 12.3 Staging real (`staging_concorrencia.js`) — só depois da autorização para aplicar no Staging

Montagem: 2 contas fictícias (`zz-metas-a@example.invalid` e `zz-metas-b@example.invalid`), criadas por SQL no Staging
(mesmo método do teste IDOR), senha gerada na hora e guardada só na memória do teste. O "celular" e o "computador" são
**dois logins separados da conta A** (dois tokens, duas conexões), disparando ao mesmo tempo pela internet. A conta B
serve para os testes de autorização. No fim, as contas de teste são apagadas.

Cada rodada abaixo roda **10 vezes**; aprovado só com as 10 certas.

| # | Teste obrigatório da autora | Cenário e operações | Aprovado se |
|---|---|---|---|
| R1 | Dois aparelhos leem o mesmo estado inicial | os dois leem o dia (vazio, depois com 2 lições) | as duas leituras iguais |
| R2 + R3 + R4 | Lições diferentes, quase ao mesmo tempo, servidor com as duas | celular e computador mandam 20 lições diferentes cada, todas disparadas juntas (`Promise.all`) | servidor e as duas leituras finais com as 40 |
| R5 | A mesma lição nos dois conta uma vez | os dois mandam as mesmas 10 lições, 5 vezes cada, juntas | exatamente 10 |
| R6 | Revisão não some | celular manda revisão enquanto o computador manda 10 lições sem revisão, juntas | `review_done` verdadeiro e as 10 lições |
| R7 | Meta histórica não é sobrescrita | ontem com meta 2; o computador (meta nova 1) manda uma lição atrasada de ontem e uma de hoje | ontem continua 2, hoje 1 |
| R8 | Aparelho desatualizado não apaga | o computador fica "parado" com uma fila de 5 pedidos velhos (de ontem e de hoje) enquanto o celular grava 15; depois o computador esvazia a fila | as 20 lições e a revisão no servidor; nada sumiu |
| R9 | Repetição | a mesma chamada reenviada 50 vezes, em paralelo | linha igual à de 1 envio |
| R10 | 7/7 | 2 aparelhos × 10 reservas da mesma semana, juntas | exatamente 1 `true` |
| R11 | Dias diferentes | cada aparelho grava dias diferentes ao mesmo tempo | todos os dias presentes |
| R12 | Autorização | conta B tenta ler as linhas da A; visitante sem login chama as funções | 0 linhas; recusado |
| R13 | Entradas inválidas | os casos do B6 pela internet | recusados, nada gravado |

Também no Staging: `tests/seguranca-idor/idor_staging.sql` atualizado → `IDOR_OK`; `get_advisors` (segurança e
desempenho) sem aviso novo para os objetos desta migration.

### 12.4 Navegador e regressão — critério: nenhuma falha nova

- `tests/metas-jornada/test_playwright.js`: estados Não iniciada, Em andamento, Concluída, sem meta, sem dados de
  estimativa (elemento inexistente, sem espaço vazio), 7/7 uma vez, banco fora do ar (tela sem erro, fila guardada),
  "reduzir movimento"; fr e zh, claro e escuro, iPhone SE, iPhone 16 Pro Max e computador.
- `tests/janelas-topo/`, `tests/metas-wizard/`, `tests/onboarding-plano/`, `tests/novidades/`, `tests/conquistas/`,
  `tests/curso-progresso/`, `tests/paridade-sites/` (`test_campos_estado` igual à `main`), quase-iguais, i18n, ajuda,
  CSS compartilhado, cores da marca, desafios, ditados, conjugação, módulos/níveis, banco de revisão.
- Falha conhecida que não conta: 1 em `tests/novidades` ("pt: tem Em palavras simples...") que também falha na `main`.
- **Regressão completa de 2026-12-24** (commit `ad85290a`, 413 suítes, uma por vez): 408 passaram, 5 falharam.
  - **Diferença intencional desta branch (aceita pela autora em 2026-12-24):** `tests/css-comum/test_cascata.js` 9/12. Os 3 "fr/pt/zh: mesmas N regras
    na mesma ordem" acusam as 82 regras novas `.nvd-jornada` da janela de novidades da Jornada (commit `ce86b5b4`, `shared/novidades.css`), antes de
    `.nvd-tela.nvd-cancel`. O teste compara com a `origin/main` e foi feito para refatoração (mover CSS sem mudar nada); um recurso novo com CSS
    novo muda a lista de propósito. Volta a 12/12 quando a `main` receber a branch. O teste não foi alterado nem silenciado.
  - **Pré-existentes, iguais na `main`** (não vêm desta branch e continuam abertas): `tests/novidades/test_playwright.js` 1 falha ("pt: tem Em palavras
    simples, artigos relacionados e artigo na lateral"); `tests/recomecar-curso/test_unit.js` (TypeError `setAttribute is not a function`);
    `tests/fase-i/test_playwright.js` (clique bloqueado pelo `#novidades-overlay`, tempo esgotado em 4 s); `tests/planos-permissoes/test_playwright.js`
    5 de 105 ("Jogos com bloqueio desligado/ligado" em fr free, student, premium e teacher).

## 13. Função no banco

### 13.1 Arquitetura

```
Navegador (aluna logada) ──token do login──> PostgREST (Supabase) ──> função SECURITY DEFINER
                                                                         ├─ dono = auth.uid() (do token)
                                                                         ├─ valida tudo
                                                                         └─ 1 instrução: INSERT ... ON CONFLICT DO UPDATE
Leitura: select direto na tabela, filtrado pela regra de acesso (só as linhas da própria aluna)
```

### 13.2 Esboço do SQL (a versão final nasce na implementação; não aplicar este texto)

```sql
create table public.daily_goal_days (
  user_id     uuid not null references auth.users(id) on delete cascade,
  course_key  text not null check (course_key ~ '^[a-z]{2,20}(@[A-Za-z-]{2,10})?$'),
  day         date not null,
  lesson_keys text[] not null default '{}' check (cardinality(lesson_keys) <= 60),
  review_done boolean not null default false,
  goal        smallint not null default 0 check (goal between 0 and 10),
  updated_at  timestamptz not null default now(),
  primary key (user_id, course_key, day)
);
create table public.goal_week_celebrations (
  user_id uuid not null references auth.users(id) on delete cascade,
  course_key text not null check (course_key ~ '^[a-z]{2,20}(@[A-Za-z-]{2,10})?$'),
  week_start date not null, updated_at timestamptz not null default now(),
  primary key (user_id, course_key)
);
alter table public.daily_goal_days enable row level security;
alter table public.goal_week_celebrations enable row level security;
create policy daily_goal_days_select_own on public.daily_goal_days
  for select to authenticated using (user_id = (select auth.uid()));
create policy goal_week_celebrations_select_own on public.goal_week_celebrations
  for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.daily_goal_days, public.goal_week_celebrations from anon;
revoke insert, update, delete on public.daily_goal_days, public.goal_week_celebrations from authenticated;
grant select on public.daily_goal_days, public.goal_week_celebrations to authenticated;

create function public.record_daily_goal(p_course_key text, p_day date, p_lesson_keys text[],
                                         p_review boolean, p_goal smallint)
returns public.daily_goal_days language plpgsql security definer set search_path = public, pg_temp as $$
declare v_me uuid := auth.uid(); v_keys text[]; v_row public.daily_goal_days;
begin
  if v_me is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if p_course_key is null or p_course_key !~ '^[a-z]{2,20}(@[A-Za-z-]{2,10})?$' then raise exception 'invalid_course' using errcode = '22023'; end if;
  if p_day is null or p_day < current_date - 2 or p_day > current_date + 2 then raise exception 'invalid_day' using errcode = '22023'; end if;
  if p_goal is null or p_goal < 0 or p_goal > 10 then raise exception 'invalid_goal' using errcode = '22023'; end if;
  if cardinality(coalesce(p_lesson_keys, '{}')) > 10 then raise exception 'too_many_lessons' using errcode = '22023'; end if;
  if exists (select 1 from unnest(coalesce(p_lesson_keys, '{}')) k
             where k is null or k !~ '^[A-Za-z0-9_-]{1,40}/[A-Za-z0-9_-]{1,60}$') then
    raise exception 'invalid_lesson_key' using errcode = '22023'; end if;
  select coalesce(array_agg(distinct k order by k), '{}') into v_keys from unnest(coalesce(p_lesson_keys, '{}')) k;
  insert into public.daily_goal_days as d (user_id, course_key, day, lesson_keys, review_done, goal)
  values (v_me, p_course_key, p_day, v_keys, coalesce(p_review, false), p_goal)
  on conflict (user_id, course_key, day) do update set
    lesson_keys = (select coalesce(array_agg(distinct k order by k), '{}') from unnest(d.lesson_keys || excluded.lesson_keys) k),
    review_done = d.review_done or excluded.review_done,
    goal        = greatest(d.goal, excluded.goal),
    updated_at  = now()
  returning * into v_row;
  return v_row;
end $$;

create function public.claim_goal_week(p_course_key text, p_week_start date)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare v_me uuid := auth.uid(); v_ok boolean;
begin
  if v_me is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if p_course_key is null or p_course_key !~ '^[a-z]{2,20}(@[A-Za-z-]{2,10})?$' then raise exception 'invalid_course' using errcode = '22023'; end if;
  if p_week_start is null or extract(isodow from p_week_start) <> 1
     or p_week_start < current_date - 13 or p_week_start > current_date + 2 then
    raise exception 'invalid_week' using errcode = '22023'; end if;
  insert into public.goal_week_celebrations as c (user_id, course_key, week_start)
  values (v_me, p_course_key, p_week_start)
  on conflict (user_id, course_key) do update set week_start = excluded.week_start, updated_at = now()
    where c.week_start < excluded.week_start
  returning true into v_ok;
  return coalesce(v_ok, false);
end $$;

revoke all on function public.record_daily_goal(text, date, text[], boolean, smallint) from public, anon;
revoke all on function public.claim_goal_week(text, date) from public, anon;
grant execute on function public.record_daily_goal(text, date, text[], boolean, smallint) to authenticated;
grant execute on function public.claim_goal_week(text, date) to authenticated;
```

O arquivo não tem `DROP` nem `DELETE`: pode ser aplicado pelo MCP (`apply_migration`), primeiro no Staging.

### 13.3 Por que a união é atômica (resolve a janela, não só diminui)

- Cada chamada pela internet é **uma transação** com **uma instrução** (`INSERT ... ON CONFLICT DO UPDATE`).
- Nessa instrução, o "valor antigo" (`d.lesson_keys`, `d.review_done`, `d.goal`) **não vem do aparelho**: é o que está na
  linha naquele instante. O Postgres trava a linha; uma segunda chamada para o mesmo dia **espera** a primeira terminar
  e então junta com o valor já atualizado. Quando a linha ainda não existe e duas chamadas chegam juntas, a chave
  primária garante que uma cria e a outra cai na junção.
- A documentação do Postgres garante que `ON CONFLICT DO UPDATE` termina sempre em inserir ou atualizar, de forma
  atômica, mesmo com muita concorrência.
- O aparelho não faz mais "ler, juntar e gravar por cima". Não sobra intervalo entre ler e gravar em que outro aparelho
  possa entrar.
- O teste B10 mede a espera de verdade; o R2 a R4 refaz o teste 4 pela internet.

### 13.4 Idempotência e duplicação

- Lições: união de conjunto (`distinct`). Mandar a mesma lição 1 ou 50 vezes dá o mesmo resultado (B3, R5, R9).
- Revisão: OU. Meta: a maior. Repetir nunca muda o resultado.
- Semana: só grava se for mais nova; repetir devolve `false` e nada muda (B13, R10).
- Por isso a fila do aparelho pode reenviar sem medo depois de uma queda de rede, inclusive quando a resposta se perdeu.

### 13.5 Autenticação e autorização

- O dono da linha é sempre `auth.uid()`, lido do token do login. A função **não recebe** `user_id`: não há como mirar
  outra aluna.
- Visitante sem login: a função recusa (`not_authenticated`), e o papel `anon` nem tem permissão de executá-la.
- Leitura: regra de acesso (RLS) devolve só as linhas da própria aluna. Escrita direta na tabela: proibida para todos;
  só as funções gravam.
- `security definer` com `search_path` fixo (proteção contra objetos falsos com o mesmo nome) e validação de cada
  entrada antes de gravar. A professora e a admin **não** leem essas tabelas (nada foi pedido; se um dia o Painel
  precisar, vira outra decisão).
- Conferência: teste IDOR (B8, R12) e `get_advisors`.

### 13.6 Escopo mínimo

- A migration cria só 2 tabelas, 2 regras de leitura e 2 funções. Não altera nenhuma tabela, função ou regra que já
  existe (`progress`, `restart_course`, `undo_restart_course`, `weekly_xp`, conquistas, amigos, avisos).
- O `saveState` e o `loadState` não mudam. A linha `progress` não ganha campo.
- O site tolera a função ausente: se o banco responder "função não encontrada", o site para de chamar naquela
  sessão, guarda a fila e mostra a aba com o que o aparelho tem, sem mensagem de erro.

### 13.7 Migration, rollback e validação no Staging

1. Postgres local primeiro: aplicar o arquivo, rodar `test_daily_goal.sql` e `test_trava_local.sh` (12.2), aplicar o
   rollback, conferir que sumiu tudo, aplicar de novo.
2. **Pedir autorização à autora** para o Staging (depois da prévia aprovada).
3. `list_migrations` no Staging e na produção: confirmar o número livre.
4. Conferir que as regras de acesso do Staging são iguais às da produção (hash do README do teste IDOR).
5. `apply_migration` no Staging.
6. Conferir: `list_migrations`; tabelas, regras e funções existem; `has_function_privilege('anon', ...)` falso;
   `security definer` e `search_path` certos.
7. `test_daily_goal.sql` no Staging (termina desfazendo tudo, como o IDOR); `idor_staging.sql` → `IDOR_OK`;
   `get_advisors`.
8. `staging_concorrencia.js` (12.3), 10 rodadas; apagar as contas de teste.
9. Registrar em `docs/historico/08-*` e no "Estado atual" do `CLAUDE.md` (versão do Staging).
10. Produção: só com nova autorização, antes do merge do site. **Feito em 2026-12-24** (versão `20261224233146`, histórico 08).

**Rollback** (arquivo próprio, com `DROP`, aplicado pela autora no SQL Editor; o MCP não aplica `DROP`): apaga as 2
funções e as 2 tabelas. Efeito: o site continua funcionando (13.6) e perde só o histórico da meta (a sequência, XP e
progresso estão na linha `progress`, intocada). Voltar para frente = aplicar a migration de novo.

## 14. Teste do site real contra o Staging (2026-12-24, 2ª rodada autorizada)

`tests/metas-jornada/staging_site_playwright.js` (site real; Supabase trocado para o Staging só na cópia servida ao navegador;
0 pedidos à produção). Contas fictícias `zz-metas-site-a`/`zz-metas-site-b`, criadas e apagadas no mesmo dia.

- Parte 1 (francês, chinês, inglês com `?ui=en`, troca de meta, fila sem internet, duas abas, isolamento): **21/21**.
- Parte 2 (meta escolhida no plano da entrada, sem objetivo): **2/4**; parte prep: **3/3**; parte 3 (dois aparelhos, 7/7 no chinês): **8/8**.
- Chip "Lições 0/2" da 1ª rodada: **falha do teste**. O chip mora na trilha e é redesenhado quando a aluna volta da tela
  "Lição concluída" pelo Continuar; o teste concluía a lição por código e lia o chip sem voltar. Contador local e banco
  estavam certos (1 lição, `lesson_keys` com a chave). Com o Continuar de verdade, o chip mostra "3/3 ✓".
- **Achado (consertado no mesmo dia, seção 15):** quem escolhe a meta só no plano da entrada (PR #646) fica sem
  `objective`. A aba Metas exige meta E objetivo (`metasResumo`, `shared/wizard.js`): mostra o convite "Defina sua meta
  diária" junto da semana, não comemora o 7/7 e não reserva a semana, embora o chip do topo mostre a meta. Completar o plano
  pelo assistente resolve na hora (a semana foi reservada e comemorada ao salvar). A regra "meta E objetivo" já existe na
  `main` (mesmo teste em `renderStudyPlanCard`): o convite no lugar do cartão é anterior à Jornada; a falta da comemoração é nova, porque a comemoração é nova.

### 14.1 3ª rodada, com a meta separada do objetivo (2026-12-24, autorizada)

Site da branch no commit `f60d8e8e`, duas contas fictícias, 0 pedidos à produção: **70/70** (soma de fr e zh): meta escolhida na entrada 10/10,
semana 7/7 sem objetivo (comemora uma vez e reserva a semana) 24/24, botões do assistente 30/30 e isolamento entre contas e cursos 6/6.
Contas e linhas apagadas no fim (0 linhas nas 2 tabelas). O roteiro desta rodada não ficou no repositório.

## 15. Meta diária separada do objetivo (decisão da autora, 2026-12-24)

- **Regra**: meta diária = quantas lições por dia; objetivo = motivo + nível-alvo, os dois opcionais. Uma existe sem a outra.
  `metasResumo().temMeta` = `dailyLessonsGoal > 0`. Cartão, calendário e comemoração 7/7 funcionam sem objetivo.
- **Prazo e estimativa** saem do nível-alvo: sem nível, nenhum dos dois aparece (antes o prazo sairia com a data de hoje).
- **Caminhos do assistente** (`STUDY_WIZARD_FLOWS`, `shared/wizard.js`), cada um grava só os próprios campos:
  `lessons` ("Alterar meta diária": só `dailyLessonsGoal`), `objective` ("Definir objetivo" ou "Editar": só `objective` e `levels`),
  `plan` (convite de quem não tem meta e o lápis: as 5 etapas de sempre). Nível nunca vem pré-escolhido nem é gravado sem escolha.
- **Sites**: fr e zh; no pt o código é o mesmo, mas não há aba Metas (decisão de 2026-11-30), então nada muda na tela.
- Sem migration, sem campo novo no progresso, tudo grátis. Entra na janela de novidades da Jornada, sem janela própria.
- **Inglês**: "Learning goal" no lugar do "Goal" proposto, porque "Your goal: 2 lessons" e "Goal: not set yet" juntos se contradiziam.
  Pelo mesmo motivo, "Goal set" embaixo do título virou "Daily goal set" (autora, 2026-12-24).
- **Testes**: `GRUPO=objetivo node tests/metas-jornada/test_playwright.js`. Repetido no Staging em 2026-12-24
  (3ª rodada autorizada, seção 14.1).
