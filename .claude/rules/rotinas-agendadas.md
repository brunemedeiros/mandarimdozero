---
paths:
  - "docs/rotina-revisao-diaria/**"
  - "docs/rotina-banco/**"
  - "docs/rotina-bateria-semanal/**"
  - "docs/rotina-mapa-do-codigo/**"
  - "scripts/mapa-do-codigo-defasagem.js"
---
# Tarefas agendadas e a cópia do texto no repositório

Cada tarefa agendada da autora tem o texto guardado no repositório. A tarefa NÃO lê o arquivo: roda com o texto
que está colado nela. As duas cópias precisam ficar iguais (decisão da autora, 2026-12-09, depois que outra
conversa mudou a tarefa da revisão diária e o `tarefa.txt` ficou para trás).

| Tarefa | Id | Cópia no repositório |
|---|---|---|
| Revisão diária do trabalho (madrugada) | `trig_013q9WGnUT6pzoXHGQvSqYnW` | `docs/rotina-revisao-diaria/tarefa.txt` |
| Rotina do Banco de Revisão | `trig_01Ta2vz9PGZktySgX5qMxQj9` | `docs/rotina-banco/tarefa-nova-producao.txt` |
| Bateria semanal de testes | `trig_01DwzMF8pwB5srrdCMQ6UQC5` | `docs/rotina-bateria-semanal/tarefa.txt` |
| Vigia do mapa do código | `trig_01N3N8WEfhBAZXvsiGGB4LBd` | `docs/rotina-mapa-do-codigo/tarefa.txt` |

- Mudou a tarefa agendada (`update_trigger`)? Atualize o arquivo no mesmo PR (ou abra um só para isso) e anote a decisão
  no README da pasta, quando houver.
- Mudou o arquivo? Depois de mesclar, cole o texto inteiro na tarefa (`update_trigger`) e confira que ficou igual.
- Antes de mexer, leia a tarefa ao vivo (`get_trigger`) e compare com o arquivo: se estiverem diferentes, outra conversa
  mudou um lado só. Junte os dois (nunca descarte a mudança da outra conversa) e avise a autora.
- Nada que identifique aluno nesses textos (o repositório é público): só primeiro nome ou iniciais.
