# Modo aula: nota que se perde quando a gravação falha (auditoria, 2026-12-28)

Pedido da dona: "Conserte o Modo aula para não perder a nota quando a gravação falhar, e me mostre a prévia antes."
Prévia (página privada da autora): https://claude.ai/artifact/Gy66vaUN16T1ni1m3BiyFh. **Escolhida pela dona em 2026-12-28: opção A, sem janela de novidades, com os textos da prévia. Implementada (ver o fim).**

## O problema (conferido no código da `main`, commit `ac7b75d`)

`rbcRecord` (`shared/review-bank-class.js`) chama `rbcSave`, que manda ao mesmo tempo:
1. `insert` em `review_bank_reviews` (histórico: Erros, Desempenho, e a nota que o app da aluna aplica no FSRS por `applied_at is null`);
2. `update` em `review_bank_items` (nível, data, FSRS).

Se qualquer um falha: `showToast` (some sozinho) e `return`; `rbcRecord` avança mesmo assim e a tela conta a nota (bolinha e placar).
Na auditoria, um teste com Supabase de mentira confirmou 9/9 comportamentos de perda; ele virou a guarda `tests/banco-revisao-modo-aula-falha/test_fila.js` (exige o contrário).

| Caso | O que acontece hoje |
|---|---|
| Sem internet / servidor fora | as duas falham; cartão passa, placar conta, nada salvo, nada guardado no aparelho |
| Histórico ok, item falha | linha no histórico, item sem a data nova; a tela também não guarda a linha localmente |
| Item ok, histórico falha | data nova no servidor, sem linha: Erros/Desempenho não veem e o app da aluna não recebe a nota |
| Fechar a tela / trocar de aluno | nada pendente existe, então nada é avisado (a nota já se perdeu no momento do erro) |
| Banco sem a 112 (erro de coluna) | reenvia as duas no formato antigo; se o insert tinha passado, o histórico ganha linha repetida (caso raro, a 112 já está na produção) |

## Opções mostradas na prévia

- **A (recomendada)**: fila no aparelho (`localStorage`, por professora), reenvio automático (internet de volta, a cada 20 s, ao reabrir), selo "N notas esperando a internet" no topo, janela ao fechar com pendência. Sem repetição: o id da linha do histórico nasce no aparelho (`crypto.randomUUID()`; a coluna `id` é uuid) e o reenvio usa `upsert ... ignoreDuplicates`; o `update` do item manda valores absolutos (reenviar dá o mesmo resultado). Cada parte é marcada como feita separadamente (histórico ok + item falhou só reenvia o item). O item é atualizado na tela na hora, para a próxima nota do mesmo item partir do estado certo. Notas do mesmo item vão na ordem. Sem migration.
- **B**: trava o cartão até salvar ("Tentar de novo").
- **C**: aviso que fica até clicar e o cartão volta no fim da rodada (a nota ainda pode se perder).
- Futuro, à parte (precisa de migration e autorização): uma função do servidor que grava as duas coisas juntas (tudo ou nada).

Grátis x Premium: tudo grátis (ferramenta da professora). Janela de novidades: sugestão de não ter (só aparece quando algo falha), a confirmar com a dona.

## Implementação (2026-12-28, branch `claude/modo-aula-nota-sem-internet`, sem PR)

- `shared/review-bank-class.js`: `rbcSave` põe a nota na fila (`localStorage` `rbc-notas-pendentes:<professora>`, com cópia em memória se o
  navegador não deixar gravar), aplica no item e no histórico da tela na hora e espera o envio no máximo 2,5 s (com internet nada muda para a
  professora). `rbcFlush` envia na ordem, histórico antes do item, e para na primeira falha (as notas seguintes esperam). Reenvio: evento
  `online`, a cada 20 s, ao voltar para a aba, ao abrir o Modo aula e 3 s depois de carregar a página. Item apagado (23503): a nota sai da fila sem
  aviso. Erro que repetir não resolve (permissão, dado inválido): 3 tentativas e desiste com o aviso `rb.pendDropped`.
- Telas: selo no topo (só depois de uma falha; "Tudo salvo" verde por 3 s), bolinha tracejada, faixa no fim da rodada com "Tentar agora",
  janela ao fechar com nota na fila (Esc fecha só a janela; "Fechar mesmo assim" fecha e a nota fica guardada). A nuvem é um desenho no próprio
  selo (o emoji ☁ não existe na coleção Fluent do site). Cores `--rb-wait-*` nos 3 blocos de tema de `shared/review-bank.css`.
- Textos `rb.pend*` em pt-BR e en (`shared/i18n/*-painel.js`).
- Limite conhecido: se a internet cair de vez, o aviso comum "Você está sem internet" (`shared/sem-internet.js`) cobre o site até ela voltar;
  a nota já está guardada e vai sozinha. O "a aula segue" vale para falhas curtas e erro do servidor.
- Testes: `tests/banco-revisao-modo-aula-falha/test_fila.js` 28/28 (falha no código antigo); `tests/banco-revisao/test_playwright.js` 1122/1122
  (a nota do Modo aula passou a ser reconhecida pela origem `modo_aula`, não pelo id do stub); navegador com a internet caindo, fr claro/escuro e
  zh claro em 1280, 375 (iPhone SE) e 430 (iPhone 16 Pro Max): 135/135.
