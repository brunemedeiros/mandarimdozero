# Painel de resposta único do site (contrato)

Decisão da autora (2026-11-11): **uma só tela de resposta, certa ou errada, para a trilha, as Expressões, os Jogos e todas
as outras telas de exercício** (Revisão, Desafios, Ditados, Conjugação, Banco...), no estilo da maquete da lição curta
(`docs/i18n/curriculo/maquete-licao-curta/`, branch `claude/confident-brahmagupta-8v7rg0`) e na voz da professora
(`docs/voz-da-professora.md`, decisões 350 a 352). Vale para todos os sites (fr, zh, pt e futuros).

## Como é

```
┌ painel verde (acerto) ou vermelho (erro) ─────────┐
│ (✓) Isso mesmo!   /   (✕) Quase lá!              │  título (✓/✕ pelo CSS)
│ Je suis fatigué après le travail.           [🔊] │  frase CERTA, em negrito
│ Estou cansado depois do trabalho.                │  tradução no idioma do site
│ [extra: no "quase", o desenho letra a letra]     │  opcional
│ (foto) Prof. Brune                               │
│        regra em negrito (opcional)               │  a fala é da professora
│        explicação na voz dela                    │
│ [ Continuar → ] verde ou vermelho, largura toda  │
└───────────────────────────────────────────────────┘
```

- Títulos: "Isso mesmo!" (acerto), "Quase lá!" (erro), "Quase certo!" (erro só de acento ou de uma letra, que conta como
  acerto e fica verde), "Resposta revelada" ("Não sei"). en: "That's right!", "Almost there!", "Almost right!".
- Não repete o que a tela já mostra: a opção marcada já fica vermelha nos botões; o que a aluna digitou já fica no campo.
  Só o "quase" mostra o que ela escreveu (o desenho letra a letra ensina a letra que faltou).
- Foto: `icons/brune-email.jpg`; nome "Prof. Brune" (`answerPanel.teacher`).

## Código

- `shared/core/painel-resposta.js`: `painelRespostaHTML({ estado, frase, traducao, lang, ouvir, extra, regra, explicacao,
  continuar, idContinuar })` devolve o HTML; quem chama liga o clique do botão (`idContinuar`) e o 🔊 (`[data-pr-ouvir]`).
- `shared/painel-resposta.css`: só tokens do site; carregado no `index.html` de cada site (fr e zh).
- Chaves de texto: `answerPanel.right`, `answerPanel.almost`, `answerPanel.wrong`, `answerPanel.teacher`
  (+ `feedback.header.revealed`).

## Adoção (cada área só depois da aprovação da autora, com prévia antes x depois)

| Área | Situação |
|---|---|
| Jogos da Conjugação | **Piloto, feito** (2026-11-11, branch `claude/affectionate-fermi-w2s41y`) |
| Trilha (lição) | Aprovado em 2026-11-23, fica com a conversa da lição curta (texto de passagem no chat desta sessão); a reformulação da lição curta (outra sessão) deve usar este componente |
| Expressões (Desafios) | **Feito** (aprovado em 2026-11-23): significado, Monte a frase e Sua vez; falas `profNote` das 120 Expressões escritas e revisadas (2026-11-24, `docs/voz-falas-jogos-expressoes.md`): no Staging e na produção (2026-11-24), aparecem no site com o PR |
| Revisão (cartões de digitar, completar e múltipla escolha; trilha, próprios e da professora) | **Feito** (2026-12-01, prévia aprovada): cartão Normal não muda |
| Banco, Modo aula (tela da professora) | **Não adota** (decisão da autora, 2026-12-01: a resposta grande projeta melhor); ganhou só o francês colorido na explicação e a marca da correção |
| Ouça e traduza, Acentuação, Complete a frase, Ditados, Conjugação (prática) | A fazer |

Ao adotar numa área: trocar o painel antigo (`.correct-feedback` / `.wrong-feedback`) por `painelRespostaHTML`, manter os
ids dos botões, atualizar os testes da área e registrar a mudança de propósito nos testes de paridade (com data e motivo).

## Ajustes depois da prévia (2026-11-11)

O próprio componente fixa `text-align:left` (a lição centraliza a tela), traz `margin-top:16px` (sem as classes antigas o
painel encostava nas opções) e usa `--on-brand-fill` no ✕ (no escuro o `--on-vivid` é escuro). Script da prévia (fora do
repositório): Playwright que troca o painel antigo pelo `painelRespostaHTML` com o conteúdo do painel antigo.

## Fala com o idioma estudado entre {chaves} (2026-11-23)

`painelRespostaRico(texto, lang)` escapa a fala e pinta de azul (`.pr-fr`) o trecho entre {chaves}, a mesma convenção dos Jogos.
Expressões: `profNote` (pt-BR no desafio; o idioma do site no overlay `challenges.<lang>.js`, campo `profNote`). Sem a fala, a
explicação em francês (`explanation`) continua como linha de apoio e a professora não aparece.

## Relação com a conversa `claude/kind-darwin-fuwjgu` (visual da lição, decisões da autora de 2026-11-15)

Essa conversa (parada desde 2026-11-15, ainda fora da `main`) acertou o VISUAL do painel antigo da trilha (`.correct-feedback` /
`.wrong-feedback`): "Continuar" verde/vermelho fixos com texto branco e degrau no tom do próprio botão (token novo
`--error-fill`/`--on-error-fill`), o mesmo vermelho de erro no fr e no zh, rótulo do painel de erro em cinza, negrito das
explicações na cor de cada site. O painel único segue as mesmas decisões (2026-11-24): o "Continuar" usa
`var(--error-fill, var(--error-red))` e o degrau no tom do botão; quando ela for mesclada, o token passa a valer sozinho.
As duas não mexem nos mesmos arquivos, exceto 2 linhas de `fr/index.html` e `zh/index.html` (o link do CSS do painel).

## Revisão e Modo aula (decisões da autora, 2026-12-01)

- **Revisão** (`reviewAnswerPanelHTML`, `shared/review-answer-extras.js`; chamado em `shared/core/revisao-cartoes.js` e no
  `renderMultipleChoiceCard`): frase certa com 🔊 (se é do idioma estudado), dica do idioma (acento, tom, forma do Brasil) e
  "Você escreveu". Acerto em cheio: Bom e Fácil no lugar do Continuar (parâmetro `rodape` do componente). Ids dos botões mantidos.
  A resposta continua colorida dentro do cartão também (a autora preferiu manter).
  Ajuste da autora (2026-12-01): Bom e Fácil ficam FORA da caixa, logo abaixo (dentro dela só o botão único de Continuar);
  o painel repete a frase certa inteira com a tradução embaixo (no cartão de completar, a tradução do cartão).
- **Observação da professora** vira a fala da Prof. Brune (só "Prof. Brune" por enquanto, mesmo se outra professora entrar).
- **Idioma estudado colorido na fala** (forma A, cor no texto; a forma B "marca-texto" foi vista e descartada):
  automático (`painelRespostaMarcarAuto`: palavras de 4+ letras da fala que aparecem na frase do cartão) + `{chaves}`
  para o resto. As Observações antigas não têm chaves; daqui para frente, marcar o francês com {} (autora e rotina do Banco).
- **"Você escreveu"**: letra a letra no "quase" (`typedAttemptHTML`); por PALAVRA no erro (`typedAttemptWordsHTML`,
  `shared/core/licao-feedback.js`), porque uma frase muito diferente letra a letra vira uma sopa de traços.
  P-072 (2026-12-03): passa pela forma de comparar do idioma (`LANG_HOOKS.typedAttemptForm`: no zh, pinyin numerado vira
  marca de tom), escolhe a forma certa mais parecida e, em hanzi (sem espaços), marca CARACTERE por caractere.
- **Cor automática só do idioma estudado** (P-073, 2026-12-03): o texto-fonte da marcação automática vem só dos campos no
  idioma estudado (`reviewPanelFonte`, `shared/review-answer-extras.js`); no cartão invertido ou com pergunta em português,
  palavras em português da explicação não ficam mais coloridas. Cloze: a frase sem as marcas `{{c1::...}}`.
  Teste: `tests/painel-resposta/test_unit.js`.
- **Sublinhado da letra errada reto** (antes ondulado), no site todo (`.conj-x`, `shared/licao-feedback.css`).
- **Modo aula**: sem painel. Na resposta de um erro corrigido, as letras que mudaram ficam marcadas em verde (`.rb-fix`,
  `rbcAnswerHTML`); a explicação ganha o idioma estudado colorido (`rbcNoteHTML`).


## Pinyin embaixo do hanzi e pinyin com números (2026-12-04, aprovado pela autora)

- Cartões de chinês de digitar e de múltipla escolha: o painel da resposta mostra o pinyin embaixo do hanzi
  (`transcricao` em `painelRespostaHTML`, classe `.pr-transc`, cinza `--ink-soft`: vermelho no painel verde parecia erro).
- Cartão de digitar, depois de responder: no lugar da caixa fica o que se tinha de digitar (`compareAnswerText`; no zh o pinyin),
  não mais o hanzi, que parecia ser o que a aluna escreveu. No fr nada muda (as duas formas são iguais). Só o painel muda; sem janela de novidades
  (decisão da autora). Grátis para todos.
- Conserto do pinyin digitado com números (`zh/app.js`, `pinyinToneVowelIndex` e `convertNumberedPinyin`): "o" sozinho recebe o tom
  ("wo3" -> wǒ; "duo1" -> duō, antes "dūo") e sílabas grudadas convertem ("xue2sheng" -> xuésheng). Antes, "wo3 shi4 xue2sheng" era
  julgado errado. Teste: `zh/scripts/test_answer_validation.js` (48/48).

## P-104 e P-105 (revisão diária, 2026-12-10)

- P-104: em "Você escreveu", o 1º caractere de cada palavra digitada sempre abre peça nova (`typedAttemptWordsHTML`); antes,
  em "我叫 Ana，我是巴西人" o "Ana" grudava no "叫" e o "叫" ficava vermelho sem estar errado.
- P-105: o campo de pinyin (`zh-pinyin`) conta como idioma estudado SÓ na cor automática da explicação (`reviewPanelFonte`);
  não foi de propósito que ficou de fora no PR #615. Mantido: sem nenhum campo do idioma estudado, a fonte fica vazia (voltar
  para a frase recolocaria o português colorido, o erro da P-073). Teste: `tests/painel-resposta/test_unit.js` (21/21).
