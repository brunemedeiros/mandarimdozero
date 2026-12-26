---
paths:
  - "fr/index.html"
  - "zh/index.html"
  - "shared/**/*.css"
  - "shared/**/*.js"
  - "shared/painel/**"
  - "index.html"
---
# Menus suspensos (vale para TODOS os sites e para o Painel)

Decisão da autora (2026-11-29, a partir do vídeo "The perfect dropdown"). Vale para `<select>` e para menu feito à mão
(⋯, "Mais", combobox). Auditoria e o que falta: `docs/auditoria-menus-suspensos.md`.

1. **Gatilho óbvio**: no celular (só em `@media`), alvo >= 44 px e letra >= 16 px em `<select>`/campo (com menos, o iPhone dá zoom
   ao tocar); seta ou ícone visível; estado de hover e de foco. No computador, 40 px basta.
2. **Vira na borda**: menu perto do fim da tela abre para cima; nunca cortar o último item. Gaveta que sobe do rodapé já cumpre.
3. **Teclado**: setas andam entre os itens (Home/End nas pontas), Enter escolhe, Esc fecha e devolve o foco ao botão que abriu;
   `aria-expanded` no botão. Painel: `.p-menu` em `shared/painel/painel-ui.js`; app: `MenusSuspensos.setas` e `.abrirAcima`
   (`shared/menus.js` + `shared/menus.css`), nunca código próprio de setas/posição em cada menu.
4. **Busca**: lista que CRESCE (alunos, cartões, decks, países) com mais de ~10 itens ganha busca (combobox `.p-combo` do Painel).
   Lista fixa e curta não precisa. Lista virtualizada só se uma lista medir lenta de verdade.
5. **Tempo** (Brune, 2026-12-16, "Movimento e resposta" do Design System): menu e balãozinho abrem a partir do botão, de 95% a 100% em
   `var(--mov-menu-abre)` (200 ms, `--mov-ease-out`) e fecham em `var(--mov-menu-fecha)` (150 ms, `--mov-ease-in`), voltando para o botão; gaveta e janela
   em `var(--mov-janela)` (300 ms, decisão de 2026-12-15); "reduzir movimento" do aparelho zera tudo (global em `shared/movimento.css`). Nunca número solto.
   O ⋯ (`details`) fecha na hora, sem a cópia de saída (só o que passa por `shared/janelas-movimento.js` fecha animado).

6. **Menu flutua, nunca estica o quadro** (2026-12-10, o ⋯ do Banco empurrava o item): a lista do menu é `position:absolute` por cima da tela.
   Não inventar menu novo: Painel e telas da professora usam o "Menu de ações" do Design System (`details.p-menu` + `.p-menu-lista` +
   `.p-menu-item`, dentro de um `.painel`; `data-alinhar="fim"` abre para a esquerda); telas da aluna usam `.deck-more-menu` (`shared/menus.*`).
   Ao testar, abrir o menu e conferir que a altura do quadro não mudou e que a lista cabe na largura da tela (ex.: `tests/banco-revisao/test_playwright.js`, "⋯: abre por cima").
7. **Fechou o menu, some o fundo escuro** (2026-12-26, o "Mais" do celular travava o site): menu com fundo (`#mais-backdrop`) fecha por
   `closeUserMenuDropdown()` (`shared/auth.js`), que apaga os dois; nunca tirar só o `.open` da lista em código novo. Item novo no "Mais":
   rodar `node tests/menu-mais/test_veu_celular.js`, que toca em todos os itens no fr, zh e pt.

Números são regra prática do projeto; mudar só com a autora.
