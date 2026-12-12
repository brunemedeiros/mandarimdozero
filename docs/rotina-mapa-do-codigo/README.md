# Vigia do mapa do código (tarefa agendada)

Pedido da autora em 2026-12-12: um aviso no celular, uma vez por semana, dizendo se o mapa do código
(`docs/mapa-do-codigo.md` e o mapa visual privado dela) ficou muito desatualizado, e se o ritmo das mudanças
pede para a tarefa rodar mais vezes (a cada 3 dias) ou menos (a cada 15 dias ou uma vez por mês).

- Texto da tarefa: `tarefa.txt` (igual ao da tarefa agendada; regra em `.claude/rules/rotinas-agendadas.md`).
- A conta é feita pelo script `scripts/mapa-do-codigo-defasagem.js` (só lê o git e o mapa), para o número sair igual
  toda semana, sem depender da opinião de quem roda. A IA da tarefa só traduz o resultado e dá exemplos.
- Quando o mapa for refeito, basta trocar a data e o commit no cabeçalho de `docs/mapa-do-codigo.md` ("Foto do código
  tirada em AAAA-MM-DD (commit `xxxxxxxx`)"): o script lê de lá e a contagem recomeça do zero.

## Como a defasagem é medida

Compara o commit da foto com a `main` de hoje, só nos arquivos que o mapa cobre (o mesmo recorte do cabeçalho do mapa).

| O que aconteceu | Peso | Por quê |
|---|---|---|
| Arquivo de código novo (o mapa não mostra) | 1 | quem procura não acha |
| Arquivo apagado ou que mudou de nome | 1 | o mapa aponta para o lugar errado |
| Arquivo muito modificado (40+ linhas e 25%+ do arquivo) | 0,5 | a descrição pode estar velha |
| Texto/conteúdo novo ou apagado (artigos da Ajuda, `content*.js`, `shared/i18n/*.js`) | 0,25 | não muda a estrutura do código |
| Mudança pequena, ou só de conteúdo num arquivo que já existe | 0 | não estraga o mapa |

Defasagem = soma dos pesos ÷ arquivos do mapa. Níveis: **Em dia** abaixo de 5%; **Envelhecendo** de 5% a 15%;
**Muito desatualizado** a partir de 15% ou com 15+ arquivos de código novos (sugere refazer o mapa).

## Como a frequência é sugerida

Ritmo = a mesma conta feita só nos últimos 7 dias (% do mapa por semana). Com ele, o script estima em quantas semanas o
mapa chega aos 15%: menos de 1,5 semana → a cada 3 dias; 1,5 a 6 → semanal; 6 a 12 → a cada 15 dias; mais de 12 (ou
quase nada mudou) → uma vez por mês. Não sugere mudar quando a foto tem menos de 7 dias (cedo para medir) nem quando o
mapa já está "muito desatualizado" (aí o que resolve é refazer, não checar mais vezes). A tarefa pede para só mudar se a
mesma sugestão se repetir duas semanas seguidas.

Para mudar: `update_trigger` com o novo `cron_expression` (3 dias: `CRON_TZ=America/Sao_Paulo 13 7 */3 * *`; 15 dias:
`... 13 7 1,16 * *`; mensal: `... 13 7 1 * *`) e trocar "Frequência atual" e o `--frequencia` (3dias, semanal, 15dias,
mensal) em `tarefa.txt` e na tarefa, no mesmo PR.

## Calibragem (2026-12-12)

Simulando a foto em datas passadas: o código mudou cerca de 4% a 6% do mapa por semana nas duas semanas antes de
2026-12-11. Nesse ritmo, o mapa passa de "Em dia" para "Muito desatualizado" em 2 a 3 semanas.
