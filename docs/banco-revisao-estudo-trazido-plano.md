# Estudo antes de trazer (P-081) -- plano da migration

Decisão da autora (2026-12-17): ela quer o número real do estudo da aluna, mesmo o anterior ao "Trazer meu progresso". Os registros trazidos ficam
MARCADOS como trazidos; o que a aluna estudar no site continua sendo gravado como hoje (`via = 'casa'`). Grátis, todos os sites.
Prévia visual: `docs/banco-revisao-previa-estudo-trazido.html` (aguarda aprovação).

## O que o código do artifact leva
Por item: caixa (0 a 5), próxima data e `seen` (quantas vezes ela viu). Não leva o dia de cada vez nem se acertou. Portanto o número é
"vezes que viu cada item antes de trazer", não uma lista de respostas. (Conferido no artifact em 2026-12-21, P-195: `rmark` soma 1 em `seen` a cada resposta, acerto ou erro, no máximo uma vez por cartão por sessão; o número vive só no `localStorage` do navegador da aluna.)

## Por que uma tabela própria e não `via = 'trazido'`
`via` hoje só aceita 'aula' e 'casa', e várias contas (Desempenho `inClass = total - atHome`, filtros `via = 'aula'` das 096/112, Visão Geral da 146)
tratam "o que não é casa" como aula. Uma terceira opção em `via` entraria no "Na aula" sem ninguém ver. Tabela própria não toca em nenhuma
conta existente.

## Migration `185_bank_brought_progress` (Staging primeiro; produção só com autorização)
- Tabela `review_bank_brought`: `item_id` (FK `review_bank_items`, on delete cascade), `student_id` (FK auth.users, on delete cascade; excluir a
  conta apaga), `teacher_id`, `bank_student_id`, `language_app_key`, `seen_before int check (seen_before between 1 and 1000)`, `brought_at timestamptz`;
  chave única (`item_id`, `student_id`). RLS ligada. Leitura: só a professora dona do item (mesma regra de `review_bank_reviews`). Escrita: nenhuma
  direta; só pela função.
- Função `log_my_bank_brought(p_items jsonb)` (security definer, `search_path` fixo): recebe `[{card_id, seen}]`; para cada um confere que o cartão é da
  própria aluna, tem `bank_item_id` e vínculo ativo (mesmas conferências da `log_my_bank_review`); grava com `on conflict do update` guardando o MAIOR
  `seen_before`, então colar o código de novo não soma nem duplica. Devolve quantos itens gravou. Máximo de 500 itens por chamada.
- Função de leitura `bank_brought_for_student(p_bank_student_id)` (ou leitura direta pela RLS) para a professora; sem dado pessoal além do que o Banco já mostra.
- Aditiva, sem DROP. Desfazer (manual): apagar as duas funções e a tabela.

## Site
- `shared/progresso-trazer.js`: depois da gravação confirmada (`bankProgressVerifySaved`), envia `log_my_bank_brought` com `seen` de TODOS os itens do
  código casados com cartão da aluna (inclusive os que já tinham histórico no site e os de caixa 0), porque a contagem é histórica e não mexe no
  agendamento. Falha de rede não trava o "Pronto": o envio repete na próxima vez que ela colar o código (é idempotente). O código decodificado já traz `seen`.
- Banco da professora: caixa "Antes de trazer" no Desempenho e a etiqueta "Antes de trazer: N vezes" na linha do item (prévia aprovada antes), com a nota
  explicativa. pt-BR e en. "Na aula" e "Em casa" não mudam.
- Janela de novidades: NÃO tem (decisão da autora, 2026-12-18, P-198): sem janelinha e sem artigo na Ajuda para esta mudança.

## Testes
Banco local (`tests/banco-revisao-trazido/run.sh`, molde de `tests/banco-revisao-compartilhado/`): função grava, repete sem duplicar, mantém o maior,
recusa cartão de outra aluna e vínculo inativo, professora de outro aluno não lê. Navegador: envio depois do "Pronto", falha de rede não trava,
caixa e etiqueta nos 2 temas e em fr/zh/pt. Regressão de `tests/banco-revisao/`.

## Pendências suas
Aprovar a prévia; autorizar a migration no Staging e, depois, na produção. Os números anteriores ao dia em que cada aluna trouxer o progresso só
aparecem depois que ela trouxer (o código só existe no aparelho dela).

## Estado (2026-12-18)
- Prévia aprovada pela autora (2026-12-17). Migration `185_bank_brought_progress` (a 184 já era `184_gcal_ordem_juntar_aulas_apagar`, de outra conversa) aplicada no STAGING em 2026-12-18 (versão `20261218181010`, autorizada); teste local `tests/banco-revisao-trazido/run.sh` 14/14; conferido: RLS ligada, `security definer` com `search_path=public`, `anon` sem execução, 0 linhas.
- Aplicada na PRODUÇÃO em 2026-12-18 (versão `20261218201429`, autorizada pela autora); conferido: RLS ligada, `security definer` com `search_path=public`, `anon` sem execução, 0 linhas, e as 1865 respostas e o hash dos itens iguais aos de antes.
- Site pronto na branch (2026-12-18, sem janela de novidades por decisão da autora): `bankProgressSendSeen` em `shared/progresso-trazer.js` (manda depois do "Pronto" e também quando nada entra no agendamento), leitura em `rbLoadStudentData`, caixa "Antes de trazer" no Desempenho e etiqueta no item (`shared/review-bank.js`, CSS e textos pt-BR e en). Testes: `test_banner_professora` 136/136, `test_playwright` 1110/1110, `tests/banco-revisao-trazido` 14/14. Sem a migration na produção, a leitura falha em silêncio (sem caixa) e o envio é ignorado.
