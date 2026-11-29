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
5. **Tempo**: menu pequeno abre em `var(--mov-menu)` (150 ms, `shared/movimento.css`) e fecha um pouco mais rápido; gaveta e janela
   200 a 300 ms; "reduzir movimento" do aparelho zera tudo (já é global em `shared/movimento.css`). Nunca número solto.

Números são regra prática do projeto; mudar só com a autora.
