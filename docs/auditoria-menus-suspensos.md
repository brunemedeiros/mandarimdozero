# Auditoria dos menus suspensos (2026-11-29)

Origem: vídeo "The perfect dropdown" (@designmotionhq) guardado pela autora. Regras aprovadas em `.claude/rules/menus-suspensos.md`.
Método: leitura do código (subagente) + medição no navegador (fr e zh, 390 px e 1280 px, claro e escuro).

## Já cumpre
- Menus ⋯ do Painel (`.p-menu`, `shared/painel/painel-ui.js`) e combobox de Planos e convite de alunos: teclado completo.
- Itens do "Mais" no celular com 44 px; abre como gaveta (nunca corta).
- Listas grandes do Painel têm busca: Alunos, Banco de Revisão (60 + "mais"), Cartões da professora (10 por página). Nenhuma precisa virtualizar.
- "Reduzir movimento" global em `shared/movimento.css`.
- Seta visível nos menus da janela Configurar da Revisão (o estilo do Painel desenha a seta).

## Etapa 1 (feita em 2026-11-29, branch `claude/zen-thompson-bljpoj`)
| Item | O que mudou | Onde |
|---|---|---|
| Menus da janela Configurar da Revisão no celular | letra 14 → 16 px (evita zoom do iPhone), altura mínima 44 px (era 43); o "Idioma da interface" já tinha 16 px (estilo do Painel) e só ganhou a garantia | `fr/index.html`, `zh/index.html` |
| "Mais" (celular e pílula da conta) | Esc fecha e devolve o foco; setas/Home/End andam; `aria-expanded` | `shared/auth.js` |
| "Mais" da barra lateral (computador) | seta no botão abre e vai ao item; setas/Home/End | `shared/tabs.js` |
| Menus pequenos e janelinhas do topo | abrem em 150 ms (era 180), token `--mov-menu` | `shared/movimento.css` |
| Busca de verbos (Conjugação) | 1º Esc fecha a lista e guarda o texto; 2º Esc apaga | `shared/conjugacao.js` |

Correção da estimativa: a auditoria por leitura do código dizia 35 a 40 px nos menus da Revisão; medido no navegador eram 43 px.

## Etapa 2
Feito em 2026-11-29 (prévia aprovada antes do resto):
- Guia de estilo do Painel: seção "Menu suspenso: as 5 regras" (`#menu-suspenso`).
- ⋯ do Painel (`details.p-menu`) abre para cima quando não cabe embaixo e cabe em cima (`posicionarMenu` em `shared/painel/painel-ui.js`, marca `data-abre="acima"`, CSS em `painel-componentes.css`). Teste em `tests/menus-suspensos/`.

Itens 1, 3 e 4 (aprovados em 2026-11-29):
- Peça comum nova `shared/menus.js` (`MenusSuspensos.setas` e `MenusSuspensos.abrirAcima`) + `shared/menus.css`, ligadas no fr e no zh.
- Abrir para cima: ⋯ do cartão de amigo e ⋯ dos Decks.
- Setas/Home/End: ⋯ dos Decks (seta no botão abre), ⋯ do cartão de amigo, menu da bandeira (seta no botão abre; Esc devolve o foco).
- 44 px no celular: botão e itens do ⋯ do Painel, itens do ⋯ do amigo, botão de idioma da página de entrada.

Item 2 (aprovado em 2026-11-29, só no Painel): `<select data-p-busca>` com mais de 10 opções ganha busca com lista
(`buscaEmSelect` em `shared/painel/painel-ui.js`; o select fica escondido como fonte do valor; "Todos os alunos" vira a 1ª linha e
o texto de ajuda; apagar o texto volta para ele). Ligado em: aluno em Cartões, Material de apoio e Mural; vínculo de conta no Banco.
Fica de fora por decisão da autora: escolha de deck (árvore, poucos itens por aluna). Escolha de conta em Alunos > Vincular (`teacher-students-ui.js`) também, desde 2026-11-29: a opção desabilitada "Selecione uma conta" vira só texto de ajuda e a busca se refaz quando a tela troca as opções (troca de curso).

## Pendências de fora do repositório
- Central de Respostas e Jogo de Conjugações (artefatos): auditar depois.
- Design system da marca fora do site (Canva/artefato): registrar as 5 regras quando a autora disser onde fica.

## "Para quem" (Aulas) como menu suspenso (2026-11-29, pedido da autora; prévia antes de mesclar)
- A lista sempre aberta (filtro de curso, busca, Selecionar todos, Alunos, Turmas) foi para dentro de um `details.p-popover`
  (`[data-classlog-who-menu]`, `shared/admin-class-logs.js`); fechado, o botão mostra os nomes escolhidos ou "Escolher alunos ou turma".
- Botão Pronto fecha e devolve o foco; a lista para antes da barra de abas do celular (altura calculada ao abrir).
- Linhas com 44 px no celular e linha separadora de ponta a ponta (o Pico punha `width: fit-content`). CSS em `shared/aulas-painel.css`.

## Outras listas sempre abertas (levantamento de 2026-11-29, aguarda decisão da autora)
Candidatas a menu suspenso: Mural "Turma ou aluno:" (chips sem limite), Mural "Alunos da turma", Banco de Revisão aba Alunos (lista
que cresce), Painel de cartões "Tags", Google Agenda "Agendas". Ficam abertas: Presença, Competências, tipos de cartão, filtros curtos,
listas de trabalho com ações em lote. Já são suspensas (modelo): "Escolher pessoas" em Cartões e "Quem vai receber" em Material de apoio.

## Artifacts (auditoria de 2026-11-29, sem alterar)
- Jogo de Conjugações: nenhum menu suspenso.
- Central da Prof Brune (a autora confirma se é a "Central de Respostas"): ~35 menus comuns; letra de 15 px (zoom no iPhone);
  escolha de aluno no Financeiro e no lançamento sem busca. Regras 2, 3 e 5 já cumpridas pelo menu do aparelho.
