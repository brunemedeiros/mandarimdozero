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
   No celular, o "fim da tela" é o topo da barra fixa de baixo (`MenusSuspensos.abrirAcima` desconta a barra; 2026-12-29). Guarda: ⋯ dos Decks de verdade
   a 12 e 90 px da barra em `tests/deck-browser/`, ⋯ do amigo de verdade em `tests/amigos/` e cópias do ⋯ em `tests/menus-suspensos/`.
   Também não abre para cima se a lista entrar atrás do topo parado (🔥 ⭐ sino). O "para cima" de cada menu sai do BOTÃO, não do pé do
   cartão (o ⋯ do amigo fica no alto do cartão; o `bottom:40px` antigo, da lista de linhas baixas, deixava a lista atrás da barra).
3. **Teclado**: setas andam entre os itens (Home/End nas pontas), Enter escolhe, Esc fecha e devolve o foco ao botão que abriu;
   `aria-expanded` no botão. Painel: `.p-menu` em `shared/painel/painel-ui.js`; app: `MenusSuspensos.setas` e `.abrirAcima`
   (`shared/menus.js` + `shared/menus.css`), nunca código próprio de setas/posição em cada menu.
4. **Busca**: lista que CRESCE (alunos, cartões, decks, países) com mais de ~10 itens ganha busca (combobox `.p-combo` do Painel).
   Lista fixa e curta não precisa. Lista virtualizada só se uma lista medir lenta de verdade.
5. **Tempo** (Brune, 2026-12-16, "Movimento e resposta" do Design System): menu e balãozinho abrem a partir do botão, de 95% a 100% em
   `var(--mov-menu-abre)` (200 ms, `--mov-ease-out`) e fecham em `var(--mov-menu-fecha)` (150 ms, `--mov-ease-in`), voltando para o botão; gaveta e janela
   em `var(--mov-janela)` (300 ms, decisão de 2026-12-15); a gaveta do celular fecha em `var(--mov-gaveta-fecha)` (200 ms, mais rápido que abrir,
   como os menus; opção A da autora, 2026-12-28, prévia em `docs/movimento-gaveta-fecha-previa.html`); "reduzir movimento" do aparelho zera tudo (global em `shared/movimento.css`). Nunca número solto.
   O ⋯ (`details`) fecha animado por `MenusSuspensos.fechar(caixa)` (`shared/menus.js`; classe `.mov-fechando` em `shared/movimento.css`, o `open` sai depois de 150 ms; com "reduzir movimento" fecha na hora). Menu novo feito com `details` usa essa função em vez de `m.open = false`. Conferido no Design System (Movimento e resposta, regra 8 e tabela, 2026-12-17).
   **Exceção, só nos painéis da Professora e do Admin** (autora, 2026-12-28): o balão com formulário (`.p-balao-form`, `data-abrir-balao`, `painel-ui.js`) abre e
   fecha com mola, de 80% a 100%, em `--mov-balao`/`--mov-mola`. Também os menus `details.p-menu` e `details.p-popover` (grupo A), com pontinha no computador; até 600 px
   viram folha que sobe de baixo em `--mov-janela`, sem mola. Fechar por código: `PainelUI.fecharMenu(details)`, nunca `open = false`. Balão montado por código: `PainelUI.abrirBalao(el, botao, { achar })`;
   "Cancelar" leva `data-fechar-balao="limpar"` (apaga) e tocar fora guarda; formulário longo usa `--largo` com `.p-balao-corpo`. Janela que vira balão (grupo B) só com prévia
   aprovada (`docs/paineis-baloes/lista.md`); menus das alunas ficam sem mola.

6. **Menu flutua, nunca estica o quadro** (2026-12-10, o ⋯ do Banco empurrava o item): a lista do menu é `position:absolute` por cima da tela.
   Não inventar menu novo: Painel e telas da professora usam o "Menu de ações" do Design System (`details.p-menu` + `.p-menu-lista` +
   `.p-menu-item`, dentro de um `.painel`; `data-alinhar="fim"` abre para a esquerda); telas da aluna usam `.deck-more-menu` (`shared/menus.*`).
   Ao testar, abrir o menu e conferir que a altura do quadro não mudou e que a lista cabe na largura da tela (ex.: `tests/banco-revisao/test_playwright.js`, "⋯: abre por cima").

Números são regra prática do projeto; mudar só com a autora.
