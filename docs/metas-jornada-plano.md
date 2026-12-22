# Aba Metas nova ("Minha jornada de aprendizado") e janela do 🔥: plano técnico

Status: **PLANO para a autora revisar. Nada implementado.** (2026-12-22, branch `claude/amazing-mayer-ftkxhn`)

Decisões de origem: proposta de redesenho colada pela autora e duas rodadas de perguntas (Q1 a Q14), todas
aprovadas em 2026-12-22. Antes deste plano já existe na branch a P-138 (commit `37846e3d`, ainda sem PR).

## 1. O que muda para a aluna (resumo)

| Lugar | Antes | Depois |
|---|---|---|
| Título do cartão | "Minha meta de estudo" | "Minha jornada de aprendizado" (en: "My learning journey") |
| Meta de hoje | "2 / 2 lições" grande + "Revisão: a fazer" | Status (Não iniciada / Em andamento / Concluída) + "2 de 3 etapas" com barra + linhas Lições e Revisão + botão da próxima ação |
| Botão | não tinha | Falta lição: "Continuar a lição →". Lições feitas e falta revisão: "Fazer minha revisão →". Tudo feito: "Meta de hoje completa ✓", sem botão |
| Semana | últimos 7 dias, 2 estados | **seg → dom**, 3 estados: Completo (verde ✓), Parcial (amarelo ⏳), Não iniciado (neutro), marca "hoje"; tocar num dia mostra "2 lições · revisão ✓" |
| Círculo | "5 / 7 dias com a meta cumprida" | "**4 de 7 dias com a meta completa**" + frase: 7 "Semana perfeita!", 4 a 6 "Boa frequência!", 1 a 3 "Cada dia conta.", 0 "Que tal começar hoje?" |
| Previsão | "Nesse ritmo, você alcança sua meta até X" (repetia o topo) | Sai. Topo continua "Prazo do plano: até X". Nova linha, com outra cara (etiqueta "Estimativa"): "No seu ritmo atual, você deve concluir seu plano até Y" (ou "...você conclui no prazo do plano" se a diferença for de até 7 dias) |
| Meta não definida | convite | Estado próprio: mostra a semana com **dias com estudo** e o convite "Defina sua meta diária →". Nada de "incompleta", nada amarelo, nada obrigatório |
| 7/7 | nada | Comemoração que já existe, **uma vez por semana por curso**, também entre aparelhos |
| Janela do 🔥 | Cabeçalho vermelho "Hoje pode ser o dia 1", semana, maior sequência, amigos | 1) **Dias de estudo** (total, nunca diminui) em destaque; 2) Esta semana: "6 de 7 dias com estudo" (2 estados); 3) Sequência atual 🔥 e Maior sequência lado a lado; 4) Próxima conquista "Dias de estudo" (que já existe) com barra; 5) Sequências com amigos. O cabeçalho vermelho sai |

Grátis x Premium: **tudo grátis**, como hoje. Vale para fr e zh já; no pt a aba Metas segue escondida, mas o código é o mesmo (em `shared/`).

## 2. Três números que nunca se misturam

| Número | Regra | De onde vem | Escopo | Onde aparece |
|---|---|---|---|---|
| **Dias de estudo** (dias ativos) | dia com qualquer resposta de lição ou revisão | `activityLog` (já existe) | conta (todos os cursos) | janela do 🔥 |
| **Sequência** 🔥 | dias seguidos com qualquer estudo | `streak` / `lastStudyDay` (já existe) | conta | janela do 🔥 |
| **Dias com a meta completa** | lições do dia ≥ meta **e** revisão feita | registro novo por curso (seção 4) | **curso** | aba Metas |

Rótulo sempre junto do número ("dias com estudo", "dias com a meta completa"). Nenhuma função calcula um a partir do outro.

**Não muda nada** (restrição da autora): regra da sequência (`registerStudyToday` em `shared/core/estado-trilha-desafios.js`),
conquistas (`shared/badge-tracks.js`), marcos e sequência dos amigos (`shared/friends.js`), avisos do servidor
(`notification-cron`), push. Nenhuma migration, nenhuma Edge Function, nenhum deploy de servidor.

## 3. Achado que muda o plano: as lições de ontem hoje são da CONTA, não do curso

- A meta (`studyGoal`) já é por curso: mudar a do francês não mexe na do chinês. Isso continua.
- Mas o registro de lições por dia (`dailyLessonsLog`) é da **conta** (`shared/account-progress.js`): ao carregar, o site
  junta os cursos e guarda o **maior** número de cada dia. Hoje, 3 lições de chinês na terça aparecem como "3 lições"
  na terça da aba Metas do **francês**. O "hoje" já é por curso (`STATE.daily.lessonsForGoal`); só o histórico mistura.
- A revisão por dia que a P-138 criou (`dailyReviewLog`) já é por curso.

**Proposta:** trocar o `dailyReviewLog` da P-138 (ainda não publicado, então renomear não quebra ninguém) por um
registro único por curso, `dailyGoalLog`:

```
dailyGoalLog: { "2026-12-22": { l: 2, r: 1 } }   // l = lições que contam para a meta, r = revisão feita (0/1)
```

- Fica no bloco do curso (NÃO entra em `ACCOUNT_FIELDS`), então cada curso tem o seu.
- `dailyLessonsLog` (da conta) continua sendo gravado igual, para não mexer no que já lê ele.
- **Dias antes do primeiro registro** (todo o histórico de hoje para trás): o curso não tem como saber quantas lições
  foram dele. Regra: dia antigo com lição no registro da conta = **Parcial** se não bateu a meta pelo registro da conta,
  **Completo** se bateu (a revisão de dia antigo conta como feita, como na P-138). É a melhor aproximação sem inventar
  dado; some sozinha em 7 dias, porque a semana só mostra seg → dom.

## 4. Fluxo dos dados

```
Lição concluída ──> registerDailyLessonForGoal (exercicios-licao.js)
                       ├─ STATE.daily.lessonsForGoal += 1            (hoje, curso; já existe)
                       ├─ STATE.dailyLessonsLog[hoje] (conta; já existe, intocado)
                       └─ STATE.dailyGoalLog[hoje].l = lessonsForGoal (NOVO, curso)
Cartão revisado  ──> registerDailyReviewCard (revisao-decks.js)
                       └─ STATE.dailyGoalLog[hoje].r = 1             (NOVO, curso)
Qualquer resposta ─> registerStudyToday  -> activityLog / streak     (INTOCADO)

shared/core/meta-diaria.js (NOVO, funções puras, sem tela) = a regra central, usada pela aba Metas e testada sozinha:
  estadoDoDia(dia, meta, registro)      -> 'completo' | 'parcial' | 'vazio' | 'sem-meta'
  semanaSegDom(hoje, ...)               -> 7 dias com estado, rótulo e marca de hoje
  etapasDeHoje(meta, licoesHoje, revOk) -> { feitas, total, status, proximaAcao }
  previsaoRitmo(licoesFaltando, registro, hoje) -> data ou null (regras da seção 6)
  semanaJaComemorada(...)
shared/wizard.js  -> monta o cartão com essas funções
shared/janelas-topo.js -> janela do 🔥 com activityLog/streak/bestStreak + trilha "days" de badge-tracks.js
```

A janela do 🔥 **não** lê o `dailyGoalLog`: ela conta estudo, não meta (Q11).

## 5. Contas antigas e casos de borda

- **Sem meta (`dailyLessonsGoal = 0`, inclui quem pulou o plano):** estado `sem-meta`. A semana mostra
  verde para dia com estudo e neutro sem estudo (não há "parcial" sem meta), o círculo vira "N de 7 dias com estudo",
  sem previsão, com o botão "Defina sua meta diária →" (abre as telas do plano). Nunca aparece "incompleta".
- **Meta trocada no meio da semana:** dias passados são julgados pela meta **de hoje** (não guardamos a meta de cada
  dia). Mais simples; risco pequeno. Alternativa: gravar a meta do dia no registro (`{l, r, m}`). Recomendo gravar `m`
  a partir de agora (custa 1 número) e usar a meta atual só para dias antigos.
- **Fila de revisão vazia hoje:** revisão conta como feita (regra que já existe em `dailyReviewDoneForGoal`).
- **Virada do dia com a aba aberta:** o cartão recalcula ao reabrir a aba Metas (como hoje).
- **Fuso:** tudo usa `todayStr()` (dia local da aluna), igual ao resto do site.

## 6. Previsão pelo ritmo real (regras fechadas pela autora)

- Média diária = lições do **curso** nos últimos 14 dias (`dailyGoalLog`, hoje incluso) ÷ 14.
- Dias estimados = lições que faltam (a função que já existe, `estimateLessonsRemainingForLevels`) ÷ média.
- Só aparece com: pelo menos 5 dias com estudo nos 14, média > 0 e lições faltando.
- Diferença de até 7 dias para o prazo do plano: "No seu ritmo atual, você conclui no prazo do plano.". Mais lento:
  mostra a data como é, sem arredondar para melhor. Mais rápido: mostra a data também.
- Visual: o topo leva o rótulo "Prazo do plano"; a linha nova tem a etiqueta "Estimativa", em letra menor e cor
  secundária. A estimativa nunca substitui o prazo.
- Consequência: como o registro por curso nasce agora, a linha só aparece depois de 5 dias de estudo após a publicação.
  (Usar o registro da conta para trás misturaria cursos; não recomendo.)
- Validação: testes de unidade com datas fixas (seção 8) e uma tabela de exemplos conferida à mão no doc de teste.

## 7. Comemoração 7/7

- Campo novo por curso `goalWeekCelebrated: "2026-12-21"` (a segunda-feira da semana comemorada).
- Dispara quando o 7º dia completo da semana é registrado (ou ao abrir a aba com 7/7 e o campo diferente da semana).
- Gravado no progresso salvo (Supabase), então não repete em outro aparelho depois que o progresso sincroniza.
- Usa a comemoração que já existe (`shared/comemoracoes.css`); com "reduzir movimento" ligado, aparece sem animação.
- A conquista nova "Semana completa" NÃO entra agora (fase de conquistas).

## 8. Arquivos

**Novos**
- `shared/core/meta-diaria.js`: regra central (seção 4), sem tela.
- `tests/metas-jornada/test_calculo.js`: testes de unidade da regra (Node, sem navegador).
- `tests/metas-jornada/test_playwright.js`: cartão e janela no navegador (fr e zh, claro e escuro, 390 e 1200).

**Modificados**
- `shared/wizard.js`: cartão novo, botão, semana, previsão, sem-meta, 7/7; registro `dailyGoalLog` (substitui `dailyReviewLog`).
- `shared/meta-de-estudo.css`: visual do cartão (tokens de cor, `--success-fill`/`--on-success-fill` no verde com texto,
  `--brand-fill` no botão, nada fixo).
- `shared/janelas-topo.js` e `shared/janelas-topo.css`: nova ordem da janela do 🔥.
- `shared/core/exercicios-licao.js`: grava `dailyGoalLog[hoje].l` (1 linha; o resto da função intocado).
- `shared/core/revisao-decks.js`: grava `dailyGoalLog[hoje].r` (troca a chamada da P-138).
- `shared/core/estado-salvar.js`: salvar/carregar `dailyGoalLog` e `goalWeekCelebrated` (carregar com união, maior valor por dia).
- `fr/app.js`, `zh/app.js`, `pt/app.js`: valores iniciais dos dois campos; `pt/index.html` regerado se o fr/index mudar.
- Carregamento do `meta-diaria.js` nos 3 `index.html` + `node scripts/csp-atualizar.js` se algum script em linha mudar.
- `shared/i18n/pt-BR.js` e `shared/i18n/en.js`: textos novos (lista completa na prévia).
- `shared/novidades.js`: janela "Sua aba Metas ficou mais clara" (só contas criadas antes da publicação).
- `ajuda/textos/meta-licao-revisao.html` e `.en.html`, `ajuda/conteudo.js`: 3 estados, os três números, estimativa.
- Testes que mudam **de propósito**: `tests/janelas-topo/*` (cabeçalho vermelho sai, ordem nova), `tests/metas-wizard/`,
  `tests/paridade-sites/` (campos novos), `tests/i18n/test_i18n_unit.js` (chaves novas).
- Ícone: ⏳ (`shared/icons/fluent/23f3.svg`) já existe; nada a acrescentar.

**Não tocados (confirmado pelo subagente da etapa 1):** `estado-trilha-desafios.js` (sequência), `account-progress.js`,
`badge-tracks.js`, `friends.js`, `gamificacao.js` (exceto se a comemoração precisar de um gancho de leitura), `supabase/`.

## 9. Campos salvos e documento do advogado

- Campos novos no progresso: `dailyGoalLog` (troca `dailyReviewLog`) e `goalWeekCelebrated`. Passam pela verificação
  `campos-estado` (neutralização antes x depois e `tests/paridade-sites/campos-novos-do-estado.js`).
- Documento do advogado e Política: a linha "Progresso de estudo (... meta do dia ...)" já cobre os dois (são progresso
  de estudo, sem dado pessoal). **Sem mudança**; confirmo relendo a aba antes do PR.

## 10. Riscos entre aparelhos

- Celular e computador no mesmo dia: cada um salva o bloco do curso. Ao carregar, `dailyGoalLog` junta os dois
  aparelhos pelo **maior** valor de cada dia, então uma lição feita no celular não some ao abrir o computador.
- Risco que já existe no site todo e continua: um aparelho que ficou aberto sem recarregar pode salvar por cima uma
  versão mais velha do bloco. A união no carregamento reduz, mas não elimina. Não é piorado por esta mudança.
- 7/7: se dois aparelhos fecharem a semana ao mesmo tempo antes de sincronizar, a comemoração pode aparecer nos dois
  uma vez. Aceitável; não repete depois.

## 11. Etapas de trabalho

1. **Subagente A (auditoria, só lê; modelo Sonnet):** listar todo lugar que lê ou grava `streak`, `activityLog`,
   `dailyLessonsLog`, `bestStreak` e as trilhas de conquista, e confirmar que o plano não encosta neles.
2. `meta-diaria.js` + `test_calculo.js` primeiro (regra testada antes da tela).
3. Cartão da aba Metas, depois a janela do 🔥.
4. Textos pt-BR/en, Ajuda, janela de novidades.
5. **Prévia para a autora**: capturas fr e zh, claro e escuro, iPhone SE, iPhone 16 Pro Max e computador; janela de
   novidades; estados Não iniciada, Em andamento, Concluída, sem meta, 7/7.
6. **Subagente B (regressão; modelo Haiku, agente `regressao`):** rodar tudo da seção 12 e separar falha nova de antiga.
7. Eu integro, confiro e relato números reais. **Sem push, PR, merge ou publicação** até a autora pedir.

## 12. Testes

- Unidade (novos): estados do dia (tabela da autora: 2/2+rev = completo; 2/2 sem rev, 1/2 sem rev, 0/2 com rev =
  parcial; nada = vazio; meta 0 = sem-meta), semana seg → dom (inclusive domingo e virada de mês/ano), dias antes do
  primeiro registro, meta independente por curso (lição no zh não conta no fr), etapas e botão (prioridade lição antes
  de revisão), previsão (menos de 5 dias = nada; média 0 = nada; até 7 dias = "no prazo"; mais lenta mostra a data real),
  7/7 uma vez por semana.
- Navegador: `tests/metas-jornada/`, `tests/janelas-topo/`, `tests/metas-wizard/`, `tests/onboarding-plano/`, `tests/novidades/`.
- Regressão: conquistas (`tests/conquistas/`), quase-iguais, paridade/campos-estado, i18n, ajuda, CSS compartilhado,
  cores da marca, desafios, ditados, conjugação, módulos/níveis.
- Conhecida: 1 falha antiga em `tests/novidades` ("pt: tem Em palavras simples...") que também falha na `main`.
