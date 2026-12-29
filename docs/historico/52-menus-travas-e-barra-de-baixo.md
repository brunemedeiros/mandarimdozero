# Histórico: menus, travas de tempo e teclado e a barra de baixo do celular (2026-12-28 e 29)

Regras: `.claude/rules/menus-suspensos.md` (regras 2, 3 e 5). Conversa: `session_01W7mkF5Q3CDtpNsCptTzbKM`.
Design System da marca (artifact) atualizado nas regras 2 e 5 de "Menus suspensos".

## PR #771 (mesclado e no ar em 2026-12-29): Esc do sino, gaveta pelo token e travas nos testes

- Ponto de partida: na `main`, o teste dos menus dava 111/113 ("Mais" lateral abre em 150 ms; o real era 0,2 s). Decisão da autora: não mudar
  a duração do menu, só o teste. As duas garantias travadas: o menu usa o token `--mov-menu-abre` e o token vale 200 ms (regra 5).
- **Sino:** o Esc fecha a lista e devolve o foco ao sino, e o botão diz se a lista está aberta (`aria-expanded`), em `shared/notifications.js`.
  Sem janela de novidades (decisão da autora).
- **Gaveta do celular ("Mais"):** fecha em 200 ms pelo token novo `--mov-gaveta-fecha` (`shared/movimento.css`). É a opção A da autora, escolhida
  numa prévia lado a lado (`docs/movimento-gaveta-fecha-previa.html`).
- **Travas no teste** (`tests/menus-suspensos/test_playwright.js`, nos 3 sites):
  - abrir e fechar pelo token no idioma, sino, 🔥 e ⭐, no computador e no celular;
  - gaveta do celular;
  - teclado nos 4 menus (Enter abre, Esc fecha e devolve o foco, `aria-expanded`);
  - `aria-expanded` do "Mais" lateral;
  - ⋯ dos Decks no /pt (`tests/deck-browser/`).
- **Testes de mutação** (código estragado de propósito e depois restaurado), todos pegos pelo teste:
  - sino sem o conserto: 12 falhas;
  - gaveta com tempo fixo: 3;
  - idioma e balões sem Esc: 12;
  - "Mais" sem `aria-expanded`: 3.

## PR #773 (mesclado e no ar em 2026-12-29): o fim da tela é o topo da barra de baixo

- **Achado:** com o ⋯ a uns 70 a 110 px da barra fixa de baixo do celular, a lista abria para baixo e o último item ficava atrás da barra.
  Isso quebrava a regra 2.
- **Conserto:** `MenusSuspensos.abrirAcima` (`shared/menus.js`) passou a usar o topo da barra de baixo, quando ela aparece, como fim da tela.
- **Travas:**
  - ⋯ dos Decks de verdade a 12 e 90 px da barra (fr, zh, pt) em `tests/deck-browser/`;
  - cópias do ⋯ em `tests/menus-suspensos/`.

## PR #779 (mesclado e no ar em 2026-12-29; conferido pela autora no S23 Ultra)

- **Teste da autora no celular (Android, S23 Ultra):** o ⋯ do cartão de amigo continuava cortado. O ⋯ da Revisão fica no alto da tela, logo
  abaixo do título, e não dá para levá-lo até a barra de baixo, então ali o caso não acontece.
- **Causa:** a peça decidia certo, mas o CSS do "para cima" do amigo (`bottom:40px`, em `shared/menus.css`) era da lista antiga de linhas baixas.
  No cartão alto de hoje, o ⋯ fica no alto e a lista caía embaixo do botão. O teste do #773 usava uma cópia num cartão de 40 px e não pegou.
- **Conserto:**
  - o "para cima" do ⋯ do amigo termina logo acima do botão (`bottom: calc(100% + 2px)`);
  - abrir para cima também exige que a lista não fique atrás do topo parado (🔥 ⭐ sino), com `inicioDaTela()` em `shared/menus.js`.
- **Travas:**
  - ⋯ do amigo de verdade a 10, 40 e 90 px da barra, numa tela de 384×824, no fr e no zh (`tests/amigos/`);
  - lista que só caberia em cima entrando atrás do topo (`tests/menus-suspensos/`).

  Sem o conserto: 6 e 3 falhas.
- **Números finais:**
  - Amigos 234/234;
  - Menus 273/273;
  - Decks 255/255;
  - Mural 712/712;
  - "Mais" 89/89;
  - movimento do Banco e da Revisão 42/42;
  - verificações obrigatórias 29/29, 1/1 e 7/7.
- **Telas:** iPhone SE, iPhone 16 Pro Max, 384×824 e computador, no Chromium e no WebKit, todas sem nada cortado. Para o WebKit abrir aqui,
  foi preciso rodar `npx playwright install-deps webkit`: o script `instalar-webkit.sh` pula esse passo quando o download já existe.
- **Lição:** teste de menu perto de borda precisa usar a peça de verdade, no tamanho real, e não uma cópia simplificada.

Tudo grátis. Nenhum desses ajustes tem janela de novidades (comportamento e acabamento, decisão da autora).
