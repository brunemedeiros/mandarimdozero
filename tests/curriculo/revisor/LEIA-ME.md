# Casos de teste do revisor de conteúdo

Decisão 382 (a dona, 2026-12-07): o `revisor-conteudo` (`.claude/agents/revisor-conteudo.md`) precisa pegar problemas que nem a dona
pegaria, sobretudo nos idiomas que ela não fala. Não há treino de modelo: o "treino" é este conjunto de casos. Cada caso é um **erro
real** do módulo 1 do francês (a tela, a nota ou o diálogo como estava, tirado do git) e, quase sempre, o **controle**: o mesmo trecho
já corrigido, como está hoje, para medir o alarme falso. A cada mudança no revisor (instruções, `checklist-verificacao-licao-curta.md`,
fichas do `docs/i18n/curriculo/aprendizados.md`), rode a avaliação e compare os números.

**Meta:** pegar 100% dos erros, com o mínimo de alarme falso.

## Arquivos

- `casos.json`: os casos. Campos: `id`, `unidade`, `decisoes`, `ficha` (código do `aprendizados.md`), `tipo` (`erro` ou `controle`),
  `contexto` (o mínimo para julgar, sem a resposta), `material` (o trecho, reduzido aos campos que a tela mostra), `fonte` (commit e arquivo)
  e `esperado` (`problema` e `palavras_chave` no erro; `problema: null` no controle). `"reconstruido": true` quando o antes não está no git.
- `montar_lote.js`: monta `lote.md` (o que o revisor lê, com códigos neutros `C01`, `C02`...) e `gabarito.json`.
- `pontuar.js`: lê a resposta do revisor e o gabarito e imprime o resumo.
- Teste: `node tests/curriculo/test_casos_revisor.js`.

## Como rodar uma avaliação

1. Monte o lote. O recomendado é em duas partes, para o revisor nunca ver o erro e o corrigido do mesmo trecho no mesmo lote:
   ```
   node tests/curriculo/revisor/montar_lote.js <pasta>/a --semente=1 --parte=a
   node tests/curriculo/revisor/montar_lote.js <pasta>/b --semente=1 --parte=b
   ```
   Sem `--parte` sai tudo num lote só; `--so=erro` ou `--so=controle` filtra. Mesma semente, mesmo lote.
2. Peça ao `revisor-conteudo` (um subagente novo para cada parte) que leia `<pasta>/a/lote.md` e responda como o lote pede: uma linha
   JSON por item (`{ "id": "C01", "tem_problema": true, "ficha": "E2", "problema": "..." }`). Salve a resposta num arquivo de texto.
   Não mostre o `gabarito.json` ao revisor.
3. Pontue:
   ```
   node tests/curriculo/revisor/pontuar.js <pasta>/a <pasta>/a/resposta.txt
   ```
   **Pegou** = erro marcado como problema e com uma palavra-chave no texto ou a ficha certa. **Marcou outra coisa** = marcou, mas por
   outro motivo. **Deixou passar** = erro não marcado. **Alarme falso** = controle marcado. A lista dos que passaram e dos alarmes vem
   com o `id` real do caso. Leia os "marcou outra coisa" à mão: às vezes o revisor acertou com outras palavras.

Limite conhecido: as fichas do `aprendizados.md` citam no "Antes" muitos destes erros (ex.: *Ils sont de Paris*), e o revisor lê as fichas.
Parte da nota mede memória. Os casos do módulo 2 em diante, que as fichas ainda não citam, são o teste de verdade.

## Como acrescentar um caso

Todo erro novo achado pela dona ou pela verificação independente vira caso (ver "Como manter" do `aprendizados.md`):

1. Ache no git o trecho como estava (`git log --oneline -- docs/i18n/curriculo/piloto-m1/<id>/<id>.json` e `git show <commit>:<caminho>`).
2. Acrescente no `casos.json` o erro (material de antes, `fonte` com o commit) e o controle com o id `<id>--controle` (material de hoje).
   Só casos reais; sem o antes no git, descreva a partir da decisão e marque `"reconstruido": true`.
3. `contexto`: o que o revisor precisa saber (lição, o que veio logo antes, o que já foi ensinado), sem dizer o problema.
4. `ficha`: a ficha que o caso exercita (crie a ficha antes, se não houver). `palavras_chave`: 2 a 4 termos que uma resposta certa usaria.
5. O controle não pode ter outro problema conhecido: corte o trecho até sobrar só o que foi corrigido.
6. Rode `node tests/curriculo/test_casos_revisor.js`. Ids não mudam depois de usados (as avaliações antigas citam o id).
