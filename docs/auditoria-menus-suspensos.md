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

Falta (aguarda a autora aprovar a prévia):
- Abrir para cima: ⋯ do cartão de amigo (`.friend-card-menu`), `.deck-more-menu`.
- Busca nos `<select>` que crescem: aluno em Cartões (`teacher-cards-ui.js`), Material de apoio (`teacher-materials-ui.js`) e Mural (`mural.js`); decks (`deck-browser.js`, `my-flashcards.js`); vínculo no Banco (`review-bank.js`); contas (`teacher-students-ui.js`).
- 44 px no celular: ⋯ do Painel (~30 px, itens ~36 px), botão de idioma da página inicial (38 px).
- Setas do teclado: `.deck-more-menu`, `.friend-card-menu`, `.lang-switcher-dropdown`.

## Pendências de fora do repositório
- Central de Respostas e Jogo de Conjugações (artefatos): auditar depois.
- Design system da marca fora do site (Canva/artefato): registrar as 5 regras quando a autora disser onde fica.
