# Aba Metas nova ("Minha jornada de aprendizado") e janela do 🔥: plano técnico

Status: **PLANO v2 para a autora revisar. Nada implementado.** (v1 em 2026-12-22; v2 em 2026-12-23 com os 5 ajustes da
autora; branch `claude/amazing-mayer-ftkxhn`)

Decisões de origem: proposta de redesenho colada pela autora e duas rodadas de perguntas (Q1 a Q14), aprovadas em
2026-12-22. Já existe na branch a P-138 (commit `37846e3d`, sem PR).

## 0. O que mudou da v1 para a v2

| Ajuste da autora | O que o plano faz agora | Seção |
|---|---|---|
| 1. Meta histórica | Cada dia guarda a meta que valia nele (`m`); trocar a meta não muda dias passados | 3, 5 |
| 2. Histórico antigo | **Corrigido**: a v1 usava o registro da CONTA para dias antigos (misturava idiomas). A v2 usa a cópia **do próprio curso** que o site já guarda no progresso desde 2026-10-13. Nenhuma lição de um idioma conta no outro | 3.2 |
| 3. Sincronização | O salvamento passa a **juntar** o registro do dia com o que já está no servidor (antes, o bloco do curso era trocado inteiro). Lições guardadas pelo **nome**, não só pela quantidade, para duas lições diferentes em dois aparelhos virarem 2. Testes com dois aparelhos | 4.2, 10, 12 |
| 4. Estimativa sem dados | A linha simplesmente não existe até ter dados: sem buraco, sem aviso | 6 |
| 5. Comemoração | `goalWeekCelebrated` também é juntado no salvamento (fica a semana mais nova), fora dos campos "que nunca diminuem", e passa pela verificação `campos-estado` | 7, 9 |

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
| Janela do 🔥 | Cabeçalho vermelho "Hoje pode ser o dia 1", semana, maior sequência, amigos | 1) **Dias de estudo** (total, nunca diminui) em destaque; 2) "6 de 7 dias com estudo" (2 estados); 3) Sequência atual 🔥 e Maior sequência lado a lado; 4) Próxima conquista "Dias de estudo" (que já existe) com barra; 5) Sequências com amigos. O cabeçalho vermelho sai |

Grátis x Premium: **tudo grátis**. Vale para fr e zh já; no pt a aba Metas segue escondida, com o mesmo código (`shared/`).

## 2. Três números que nunca se misturam

| Número | Regra | De onde vem | Escopo | Onde aparece |
|---|---|---|---|---|
| **Dias de estudo** (dias ativos) | dia com qualquer resposta de lição ou revisão | `activityLog` (já existe) | conta | janela do 🔥 |
| **Sequência** 🔥 | dias seguidos com qualquer estudo | `streak` / `lastStudyDay` (já existe) | conta | janela do 🔥 |
| **Dias com a meta completa** | lições do dia ≥ meta do dia **e** revisão feita | `dailyGoalLog` (novo) | **curso** | aba Metas |

Rótulo sempre junto do número. Nenhuma função calcula um a partir do outro.

**Não muda nada** (restrição da autora): regra da sequência (`registerStudyToday`), conquistas (`shared/badge-tracks.js`),
amigos (`shared/friends.js`), avisos do servidor (`notification-cron`), push. Nenhuma migration, Edge Function ou deploy
de servidor. O `dailyLessonsLog` e o `activityLog` continuam sendo gravados exatamente como hoje.

## 3. Registro por curso

### 3.1 O registro novo

```
dailyGoalLog: {
  "2026-12-23": { k: ["A1-2:3", "A1-2:4"], r: 1, m: 2 }
}
// k = lições que contaram para a meta naquele dia (pelo identificador; o total é k.length)
// r = revisão feita (0 ou 1)        m = meta de lições que valia naquele dia
```

- Fica no bloco do curso (NÃO entra em `ACCOUNT_FIELDS`): cada curso tem o seu. Substitui o `dailyReviewLog` da P-138,
  que nunca foi publicado.
- Guarda só os **últimos 60 dias** (a semana usa 7 e a estimativa 14); o resto é apagado ao salvar, para não crescer.
- `m` é gravado a cada lição ou revisão do dia, com a meta daquele momento. Dia passado é julgado pelo seu `m`.
  Trocar a meta hoje muda só hoje (e os próximos dias).

### 3.1b Chave da lição (conferido em 2026-12-23)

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

### 3.2 Dias antes do registro existir (limitação documentada)

O registro novo começa no dia da publicação. Para os dias anteriores que ainda aparecem na semana (no máximo 6):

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

## 4. Fluxo dos dados

### 4.1 Gravação no aparelho

```
Lição concluída ──> registerDailyLessonForGoal (exercicios-licao.js)
                       ├─ STATE.daily.lessonsForGoal / goalCountedLessonKeys   (já existe)
                       ├─ STATE.dailyLessonsLog[hoje]                          (conta; já existe, intocado)
                       └─ STATE.dailyGoalLog[hoje] += chave da lição, m = meta  (NOVO, curso)
Cartão revisado  ──> registerDailyReviewCard (revisao-decks.js)
                       └─ STATE.dailyGoalLog[hoje].r = 1, m = meta             (NOVO, curso)
Qualquer resposta ─> registerStudyToday -> activityLog / streak               (INTOCADO)
```

### 4.2 Salvamento e carregamento (sincronização)

Como o site salva hoje (`saveState`, `shared/auth.js`): lê a linha fresca do servidor, confere os campos "que nunca
diminuem" e **troca o bloco do curso inteiro** pelo do aparelho. Para os dois campos novos, isso perderia dado: o
aparelho que salvou por último apagaria o dia do outro.

v2: um passo a mais no `saveState`, igual ao que já se faz com `_account` e com a memória dos cartões (P1):
antes de gravar, junta `dailyGoalLog` e `goalWeekCelebrated` do aparelho com os do servidor.

Regras de união (função pura `MetaDiaria.juntar`, testada sozinha):
- `k` = união das lições dos dois lados (sem repetir) → duas lições diferentes em dois aparelhos viram 2.
- `r` = 1 se qualquer lado tem 1.
- `m` = a maior das duas (caso raro: meta trocada no mesmo dia em dois aparelhos; fica a mais exigente, para nunca
  marcar Completo um dia que não bateu a meta maior).
- Dia que só um lado tem = entra como está. Dias fora dos 60 = saem.
- `goalWeekCelebrated` = a semana mais nova dos dois lados.

No carregamento (`estado-salvar.js`): a mesma união entre o que está no aparelho e o que veio do servidor; e as lições
de hoje (`STATE.daily.goalCountedLessonKeys` e `lessonsForGoal`) passam a ser a união com `dailyGoalLog[hoje].k`, para o
"2 de 3 etapas" mostrar o que foi feito nos dois aparelhos.

Nada disso mexe no guarda-corpo dos campos que nunca diminuem nem no `_account` (sequência e afins).

### 4.3 Regra central

`shared/core/meta-diaria.js` (novo, funções puras, sem tela), usado pela aba Metas e pelos testes:

```
estadoDoDia(dia, registro, espelhoDoCurso, metaAtual) -> 'completo' | 'parcial' | 'vazio' | 'sem-meta'
semanaSegDom(hoje, ...)                     -> 7 dias com estado, rótulo e marca de hoje
etapasDeHoje(meta, licoesHoje, revisaoOk)   -> { feitas, total, status, proximaAcao }
previsaoRitmo(licoesFaltando, registro, hoje, prazoDoPlano) -> { data, noPrazo } | null
juntar(a, b)                                -> registro unido (seção 4.2)
podar(registro, hoje)                       -> só os últimos 60 dias
semanaParaComemorar(registro, meta, hoje, jaComemorada) -> segunda-feira da semana ou null
```

A janela do 🔥 **não** lê o `dailyGoalLog`: ela conta estudo, não meta (Q11).

## 5. Contas antigas e casos de borda

- **Sem meta (`dailyLessonsGoal = 0`, inclui quem pulou o plano):** estado `sem-meta`: semana com verde para dia com
  estudo e neutro sem estudo (sem "parcial"), círculo "N de 7 dias com estudo", sem previsão, botão "Defina sua meta
  diária →". Nunca aparece "incompleta". Dia que tem `m = 0` gravado também é `sem-meta`.
- **Meta trocada:** dias passados pelo seu `m` (3.1). Hoje pela meta atual.
- **Fila de revisão vazia hoje:** revisão conta como feita (regra que já existe em `dailyReviewDoneForGoal`); grava `r = 1`.
- **Virada do dia com a aba aberta:** recalcula ao reabrir a aba Metas.
- **Fuso:** `todayStr()` (dia local), igual ao resto do site.

## 6. Previsão pelo ritmo real

- Média diária = lições do **curso** nos últimos 14 dias (`dailyGoalLog`, hoje incluso) ÷ 14.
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

- Campo novo por curso `goalWeekCelebrated: "2026-12-21"` (a segunda-feira da semana comemorada).
- Dispara quando o 7º dia completo da semana é registrado, ou ao abrir a aba com 7/7 e o campo de outra semana.
  Grava o campo **antes** de mostrar, e salva.
- União no salvamento (4.2): fica a semana mais nova. Um aparelho atrasado não volta o campo para uma semana velha.
- Repetição possível só no caso já documentado: dois aparelhos fechando a mesma semana antes de qualquer um salvar.
  Depois do primeiro salvamento, nenhum dos dois repete.
- É um texto curto: não entra nos campos que nunca diminuem (`MONOTONIC_PROGRESS_FIELDS`), então nunca faz o site
  recusar um salvamento; não mexe em XP, sequência, conquistas nem missões.
- Comemoração que já existe (`shared/comemoracoes.css`); com "reduzir movimento" ligado, sem animação.
- A conquista nova "Semana completa" NÃO entra agora.

## 8. Arquivos

**Novos**
- `shared/core/meta-diaria.js`: regra central e união (4.3).
- `tests/metas-jornada/test_calculo.js`: testes de unidade (Node, sem navegador).
- `tests/metas-jornada/test_sincronizacao.js`: dois aparelhos salvando no mesmo servidor de mentira (seção 12.2).
- `tests/metas-jornada/test_playwright.js`: cartão e janela no navegador (fr e zh, claro e escuro, 390 e 1200).

**Modificados**
- `shared/wizard.js`: cartão novo, botão, semana, previsão, sem-meta, 7/7; troca `dailyReviewLog` por `dailyGoalLog`.
- `shared/meta-de-estudo.css`: visual (tokens; verde com texto = `--success-fill`/`--on-success-fill`; botão =
  `--brand-fill`/`--on-brand-fill`; nada fixo).
- `shared/janelas-topo.js` e `.css`: nova ordem da janela do 🔥.
- `shared/core/exercicios-licao.js`: grava a lição no `dailyGoalLog` (2 linhas; o resto intocado).
- `shared/core/revisao-decks.js`: grava `r` (troca a chamada da P-138).
- `shared/core/estado-salvar.js`: serializar e carregar os dois campos (carregar com união).
- `shared/auth.js` (`saveState`): passo de união dos dois campos com a leitura fresca, ao lado do `_account` e do P1.
  Nada mais da função muda.
- `shared/account-progress.js`: **só leitura**: expor o espelho do curso (`ownDailyLessonsLog`, `ownActivityLog`) para
  a regra de dias antigos, se ainda não houver jeito de ler. Nenhuma regra de união dele muda.
- `fr/app.js`, `zh/app.js`, `pt/app.js`: valores iniciais; carregar `meta-diaria.js` nos 3 `index.html`;
  `pt/index.html` regerado; `node scripts/csp-atualizar.js` se algum script em linha mudar.
- `shared/i18n/pt-BR.js` e `shared/i18n/en.js`: textos novos.
- `shared/novidades.js`: janela "Sua aba Metas ficou mais clara" (contas criadas antes da publicação).
- `ajuda/textos/meta-licao-revisao.html` e `.en.html`, `ajuda/conteudo.js`.
- Testes que mudam **de propósito**: `tests/janelas-topo/*`, `tests/metas-wizard/`, `tests/paridade-sites/`
  (campos novos), `tests/i18n/test_i18n_unit.js`.
- Ícone ⏳ (`shared/icons/fluent/23f3.svg`) já existe.

**Não tocados** (o subagente da etapa 1 confirma): `estado-trilha-desafios.js` (sequência), regras de união do
`account-progress.js`, `badge-tracks.js`, `friends.js`, `gamificacao.js` (no máximo um gancho de leitura para a
comemoração), `supabase/`.

## 9. Campos salvos e documento do advogado

- Campos novos no bloco do curso: `dailyGoalLog` (troca `dailyReviewLog`) e `goalWeekCelebrated`. Passam pela
  verificação `campos-estado` (neutralização antes x depois e `tests/paridade-sites/campos-novos-do-estado.js`).
- Validação de que não interferem no resto do progresso (testes 12.3): o bloco salvo com os campos novos tem
  exatamente os mesmos outros campos e valores que sem eles; um bloco antigo sem os campos carrega sem erro.
- Tamanho: 60 dias × poucas chaves curtas, em torno de 2 a 4 KB por curso no pior caso.
- Documento do advogado e Política: a linha "Progresso de estudo (... meta do dia ...)" já cobre os dois (progresso
  de estudo, sem dado pessoal; os identificadores são de lições, não da aluna). **Sem mudança**; releio a aba antes do PR.

## 10. Riscos entre aparelhos (medido em `tests/metas-jornada/test_concorrencia_prototipo.js`, 2026-12-23)

- Salvamentos um depois do outro (o caso comum): a união não perde nada (T4c, T5, T7, U1 a U3).
- **Janela que sobra (NÃO fechada pelo desenho só no navegador):** se os dois aparelhos LEEM o servidor antes de
  qualquer um GRAVAR, o segundo a gravar apaga do servidor a lição do primeiro (T4). A lição continua no aparelho que a
  fez e volta ao servidor no próximo salvamento dele (T4b). Só se perde de vez se aquele aparelho nunca mais salvar
  naquela sessão (ex.: fechou o site no mesmo segundo). O `upsert` do Supabase troca a linha inteira; não há trava.
- **Aparelho recusado pelo guarda que já existe** (campo que nunca diminui, ex.: `totalReviews` menor): hoje ele não
  grava, recarrega do servidor e só grava de novo na próxima ação. Proposta: depois dessa recarga, se o registro local
  tinha dia ou lição que o servidor não tem, salvar uma vez sozinho (T6b e T8b medem esse passo).
- **Alternativa que fecha a janela (precisa de aprovação, muda o escopo):** uma função no banco (migration, Staging
  antes) que junta o `dailyGoalLog` dentro de um único `UPDATE`, com a linha travada pelo Postgres. É a única forma de
  a união ser atômica de verdade. Impacto: 1 migration nova, o `saveState` passa a chamar essa função para os dois
  campos, teste SQL no Postgres local; nada da sequência, conquistas ou avisos muda. Sem ela, a garantia é "não perde
  enquanto o aparelho que fez a lição salvar de novo".
- Aparelho aberto há dias sem recarregar: com a união, ele não apaga dias que não conhece; só acrescenta os seus.
- Recomeçar o curso (migration 123): recomeço zera a meta e o histórico do curso. O passo de união não pode trazer de
  volta o registro antigo: segue a mesma trava de época do recomeço que já protege o resto do bloco. Teste próprio.

## 11. Etapas de trabalho

1. **Subagente A (auditoria, só lê; Sonnet):** todo lugar que lê ou grava `streak`, `activityLog`, `dailyLessonsLog`,
   `bestStreak`, as trilhas de conquista e o `saveState`; confirmar que o plano não muda nenhum comportamento deles.
2. `meta-diaria.js` + `test_calculo.js` + `test_sincronizacao.js` primeiro (regra e união testadas antes da tela).
3. Passo de união no `saveState` e no carregamento.
4. Cartão da aba Metas, depois a janela do 🔥.
5. Textos pt-BR/en, Ajuda, janela de novidades.
6. **Prévia para a autora**: capturas fr e zh, claro e escuro, iPhone SE, iPhone 16 Pro Max e computador; janela de
   novidades; estados Não iniciada, Em andamento, Concluída, sem meta, sem dados de estimativa, 7/7.
7. **Subagente B (regressão; Haiku, agente `regressao`):** tudo da seção 12, separando falha nova de antiga.
8. Eu integro, confiro e relato números reais. **Sem push, PR, merge ou publicação** até a autora pedir.

## 12. Testes

### 12.1 Regra (unidade, `test_calculo.js`)

| # | Caso | Esperado |
|---|---|---|
| 1 | meta 2: 2 lições + revisão | Completo |
| 2 | meta 2: 2 lições, sem revisão | Parcial |
| 3 | meta 2: 1 lição, sem revisão | Parcial |
| 4 | meta 2: 0 lições, revisão feita | Parcial |
| 5 | nada | Não iniciado |
| 6 | meta 0 (não definida), dia com estudo / sem estudo | sem-meta verde / neutro, nunca Parcial |
| 7 | dia passado com `m: 2` e 1 lição, meta atual 1 | continua Parcial |
| 8 | dia passado com `m: 1` e 1 lição + revisão, meta atual 3 | continua Completo |
| 9 | meta trocada hoje de 2 para 1, 1 lição + revisão | hoje Completo |
| 10 | semana seg → dom num domingo, numa segunda, na virada de mês e de ano | 7 dias certos, hoje marcado |
| 11 | dia antigo (sem registro): 3 lições no espelho do zh, 0 no do fr, aba do fr | fr Não iniciado |
| 12 | dia antigo: 2 lições no espelho do fr, meta 2 | Completo (regra P-138) |
| 13 | dia antigo: atividade no espelho do fr, 0 lições | Parcial |
| 14 | dia antigo sem espelho do curso | Não iniciado (nunca usa o registro da conta) |
| 15 | semana seguinte à publicação | nenhum dia usa a regra antiga |
| 16 | botão: falta lição e revisão / só revisão / nada | Continuar a lição / Fazer minha revisão / sem botão |
| 17 | etapas: meta 2, 1 lição | "1 de 3 etapas", Em andamento |
| 18 | estimativa: 4 dias com estudo nos 14 | null (linha não existe) |
| 19 | estimativa: média 0 ou nenhuma lição faltando | null |
| 20 | estimativa: diferença de 5 dias para o prazo | "no prazo do plano" |
| 21 | estimativa: mais lenta 30 dias | a data real, mais tarde |
| 22 | estimativa ignora dias de antes da publicação e lições de outro curso | conta só o `dailyGoalLog` do curso |
| 23 | poda: registro com 90 dias | ficam 60 |
| 24 | 7/7 na semana já comemorada | não comemora |
| 25 | 7/7 com campo de semana anterior | comemora uma vez e grava a semana |

### 12.2 Sincronização (`test_sincronizacao.js`, dois aparelhos, um servidor de mentira na memória, `saveState` real)

| # | Caso | Esperado no servidor e nos dois aparelhos depois de recarregar |
|---|---|---|
| S1 | celular faz lição A, computador faz lição B, mesmo dia, salvam nessa ordem | `k = [A, B]`, 2 lições |
| S2 | os dois fazem a mesma lição A | `k = [A]`, 1 lição |
| S3 | celular só revisa, computador só faz lição | `r = 1` e a lição, dia Completo se bateu a meta |
| S4 | computador estava aberto desde ontem (sem recarregar) e salva hoje | dias de ontem do celular continuam lá |
| S5 | celular trocou a meta para 1, computador ainda com 2, mesmo dia | `m = 2` (a maior), documentado |
| S6 | dias diferentes em cada aparelho | todos os dias presentes |
| S7 | celular grava `goalWeekCelebrated` desta semana; computador atrasado salva com a semana passada | fica a desta semana; o computador não comemora de novo |
| S8 | os dois fecham 7/7 antes de qualquer salvamento | comemoração no máximo 1 vez em cada; depois, nunca mais |
| S9 | recomeço do curso num aparelho, o outro atrasado salva o registro antigo | registro antigo não volta (trava de época) |
| S10 | salvamento recusado por campo que nunca diminui (aparelho desatualizado) | nada do `dailyGoalLog` se perde; recarrega e junta |
| S11 | 3 salvamentos alternados com lições novas em cada um | nenhuma lição nem revisão some |

### 12.3 Campos salvos sem interferência

| # | Caso | Esperado |
|---|---|---|
| C1 | bloco salvo com e sem os campos novos | todos os outros campos idênticos |
| C2 | bloco antigo, sem `dailyGoalLog`, `dailyReviewLog` nem `goalWeekCelebrated` | carrega, aba Metas funciona (dias antigos pelo espelho) |
| C3 | `goalWeekCelebrated` presente | não entra nos campos que nunca diminuem; salvamento nunca é recusado por ele |
| C4 | `campos-estado` (paridade antes x depois) | verde |
| C5 | sequência, `activityLog`, `dailyLessonsLog`, `_account`, XP e conquistas antes x depois de uma lição | iguais ao comportamento de hoje |

### 12.4 Navegador e regressão

- Navegador: `tests/metas-jornada/test_playwright.js` (inclui: sem dados de estimativa = elemento inexistente e
  sem espaço vazio; "reduzir movimento"), `tests/janelas-topo/`, `tests/metas-wizard/`, `tests/onboarding-plano/`,
  `tests/novidades/`.
- Regressão: conquistas (`tests/conquistas/`), progresso da conta (`tests/curso-progresso/`), quase-iguais,
  paridade/campos-estado, i18n, ajuda, CSS compartilhado, cores da marca, desafios, ditados, conjugação,
  módulos/níveis, banco de revisão (a revisão grava o `r`).
- Falha conhecida: 1 em `tests/novidades` ("pt: tem Em palavras simples...") que também falha na `main`.
