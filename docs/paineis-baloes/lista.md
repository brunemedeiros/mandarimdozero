# Balões nos painéis da Professora e do Admin: a lista

Pedido da autora (2026-12-28): levar o balão com mola do "Vincular aluno" a todos os menus do mesmo tipo, com lista e prévia antes.
**Nada desta lista vai ao site sem a aprovação dela.** Prévia para clicar: `docs/paineis-baloes/previa.html`.
Movimento: cresce do botão, de 80% a 100%, com uma mola leve (440 ms); com "reduzir movimento" no aparelho, abre na hora.

## Já feito

| Onde | O quê |
|---|---|
| Professora > Alunos | "Vincular aluno" (só a admin vê): de janela para balão (PR #762, no ar em 2026-12-28) |

## Grupo A: já abrem do botão, só ganham o movimento

| Onde | Menu | O que tem dentro |
|---|---|---|
| Professora > Alunos > ficha | "Mais" | Remover vínculo |
| Professora > Banco de Revisão | ⋯ de cada item | Editar, Ver prévia, Mover, Apagar |
| Professora > Cartões | "Ações" de cada cartão | Ver prévia, Editar, Mover, Reativar, Apagar |
| Professora > Cartões | "Escolher pessoas" | Lista de alunos com caixinhas |
| Professora > Aulas | "Para quem" | Alunos e turmas |
| Professora > Aulas | ⋯ do Google Agenda | Atualizar a lista, conectar de novo, desconectar |
| Professora > Aulas | ⋯ do Notion | Colunas, outra base, conectar de novo, desconectar |
| Professora > Materiais | "Ações" de cada material | Editar, Apagar |
| Professora > Materiais | "Quem vai receber" | Lista de alunos com caixinhas |
| Admin > Notificações | "Ações" de cada aviso | Editar, Desativar, Apagar |
| Badges (sem aba no Admin hoje) | "Ações" de cada badge | Editar e outras ações |

## Grupo B: hoje são janelas curtas, viram balão

| Onde | Janela de hoje | De onde o balão nasce |
|---|---|---|
| Professora > Alunos | "+ Novo aluno" | do próprio botão |
| Professora > Alunos | "Editar ficha" | do botão da linha ou da ficha |
| Professora > Alunos | Link de convite da ficha | do botão "Convidar" |
| Professora > Cartões | "Mover cartão" | do ⋯ do cartão |
| Professora > Materiais | "Editar material" | do ⋯ do material |
| Admin > Notificações | "Editar variante" | do ⋯ do aviso |
| Badges (sem aba no Admin hoje) | "Editar badge" | do ⋯ do badge |

- Quando sai do ⋯, o menu fecha e o balão abre preso ao mesmo botão.
- Tocar fora, Esc ou puxar a folha não apaga o que foi digitado: ao abrir de novo, o texto está lá. "Cancelar" apaga (também no "Vincular aluno").
- "Salvar e convidar" do "+ Novo aluno" troca o conteúdo do mesmo balão pelo link de convite.

## Grupo C: continuam como janela

| Janela | Por quê |
|---|---|
| Confirmações (apagar, remover, ligar) | precisam parar a pessoa antes de algo sem volta |
| "Editar cartão" | formulário longo, com mídia; já não fecha ao tocar fora |
| Detalhe do report | muito texto e resposta por e-mail |
| "Escrever lembrete" | texto longo, com prévia |
| Pessoas de um badge | lista comprida |
| Editar no Modo aula | acontece no meio da aula, por cima do cartão |
| Gaveta de compartilhar | já decidida em 2026-12-19 |

## Fora da lista

- Sugestões ao digitar (busca de aluno, Planos) e as listas comuns do aparelho (idioma, situação): são usadas o tempo todo e a mola atrapalharia.
- Menus das alunas (bandeira, 🔥, ⭐, "Mais", ⋯ dos Decks): continuam sem mola.

## Três escolhas da autora (na prévia, 3 opções cada)

**Decidido em 2026-12-28: Aparência 2, celular 2, "+ Novo aluno" 1.** Grupo A aprovado e publicado em 2026-12-28 (prévia do código real:
`docs/paineis-baloes/previa-grupo-a.html`); depois vem o grupo B, começando pelo "+ Novo aluno"
(prévia aprovada em 2026-12-28: `docs/paineis-baloes/previa-novo-aluno.html`; "Cancelar" limpa). "+ Novo aluno", "Editar", "Editar ficha" e
"Convidar" com o código real vistos em `docs/paineis-baloes/previa-ficha-e-convite.html` e aprovados para publicar em 2026-12-28.
"Mover cartão", "Editar material" e "Editar variante": prévia com o código real em `docs/paineis-baloes/previa-cartoes-materiais-admin.html`
(2026-12-29), aguardando a autora. "Editar badge" fica de fora: não tem aba no Admin hoje. Peça comum: `PainelUI.abrirCaixa`, `rascunho` e
`doMenu` (`shared/painel/painel-ui.js`), usada também pelo cadastro de alunos; teste `tests/painel-ds/test_balao_do_menu.js`.

| Escolha | 1 | 2 | 3 |
|---|---|---|---|
| Aparência | como hoje (fundo cheio) **(recomendada)** | fundo cheio com pontinha | vidro com pontinha (Design System) |
| No celular | balão na largura da tela **(recomendada)** | folha que sobe de baixo (Design System) | janela no centro, como hoje |
| "+ Novo aluno" | balão **(recomendada)** | painel que entra pela direita (Design System) | janela de hoje |

## Ordem sugerida, um PR por leva

1. Grupo A inteiro (só movimento, sem mudar nenhuma tela).
2. Alunos: "+ Novo aluno", "Editar ficha" e convite.
3. Cartões e Materiais.
4. Admin.
