# Cartões da professora na Revisão da aluna: auditoria (2026-12-14)

Origem: avaliação de Nielsen (`docs/historico/47-avaliacao-nielsen-login-banco-premium.md`), item "Banco, aluna, regra 6
(reconhecer em vez de lembrar), gravidade 2". Os cartões da professora ficam em Aluno > Revisão, e não na Revisão do menu de baixo.
Esta auditoria só levanta fatos e opções; nada foi mudado no código.

## Como é hoje

- **Regra de 2026-10-14** (pedido da autora; `.claude/rules/decks-review.md`): os cartões da professora (origem `teacher`) ficam
  FORA da Revisão geral. Não entram no "Estudar tudo", nas contagens, na tabela de Decks, na opção de origem nem nos modos de prática.
  Têm sessão própria (`startClassReviewSession`, rota `#/review/class`). A memória (FSRS) é a mesma.
- **Revisão do menu de baixo** (`renderReviewModeSelect`, `shared/core/revisao-decks.js`): a única ligação é a faixa
  "N cartões da sua professora para hoje" no topo (`buildClassReviewBanner`), que **só aparece com cartões para hoje**. Com zero
  para hoje, nada na Revisão mostra que esses cartões existem. Com a faixa visível, o botão geral vira "Estudar a trilha (N)".
- **Aluno > Revisão** (`renderClassReviewView`, `shared/teacher-panel.js`): Novo, Aprendendo e Revisar, o botão "Revisar (N)"
  e o total de cartões das aulas. Caminho no computador: barra lateral "Aluno", depois "Revisão". No celular: "Mais", depois
  "Aluno", depois "Revisão" (3 toques). A sub-aba não tem endereço próprio (`#/student-panel` só).
- **Estudo (Início)**: a mesma faixa, ao lado do "Continue de onde parou" (no /pt, que não tem trilha, fica no topo).
- **E-mail "cartões novos"**: o botão abre a página inicial do site, não os cartões.

## Problemas encontrados

| # | Problema | Regra de Nielsen | Gravidade |
|---|---|---|---|
| 1 | Sem cartão para hoje, a Revisão não mostra que os cartões da professora existem; para achá-los a aluna precisa lembrar de "Aluno > Revisão" (3 toques no celular). | 6 Reconhecer | 2 |
| 2 | **Volta para o lugar errado**: a sessão aberta pela faixa da Revisão ou do Estudo termina em Aluno > Revisão (`backToClassReviewTab`), e não onde a aluna estava. | 3 Controle e liberdade | 2 |
| 3 | Dois nomes para o mesmo lugar: "Revisão" no menu de baixo e "Revisão" dentro de Aluno, com conteúdos diferentes. | 4 Consistência | 1 |
| 4 | O link "Trazer meu progresso" só existe embaixo da faixa da Revisão, mas o comentário do código diz "Aluno > Revisão"; sem cartão para hoje, ele some junto com a faixa. | 1 Visibilidade | 1 |

Números de uso anotados no projeto: em 2026-10-21, das 9 alunas vinculadas, 4 tinham revisado algum cartão da professora. Em
2026-12-10, das alunas, 4 só revisavam os cartões da professora.

## Opções

- **A. Bloco fixo na Revisão**: quem tem cartões da professora vê sempre, no topo da Revisão, um bloco "Cartões da sua
  professora" com Novo, Aprendendo e Revisar e o botão "Revisar (N)". Com zero para hoje, ele diz "Tudo em dia" e quando vem a
  próxima. Os cartões continuam fora do "Estudar tudo" e da tabela de Decks (a regra de 2026-10-14 fica). Aluno > Revisão
  continua existindo, com o mesmo conteúdo.
- **B. Só um atalho**: a faixa continua aparecendo só com cartões para hoje; nos outros dias, a Revisão ganha uma linha pequena
  "Cartões da sua professora", que leva a Aluno > Revisão.
- **C. Misturar de vez** (não recomendado): os cartões da professora entram no "Estudar tudo" e na tabela de Decks. Desfaz a
  regra de 2026-10-14 e mistura revisão das aulas com a da trilha.

Nos três casos: consertar o problema 2 (voltar para onde a aluna estava) e manter o link "Trazer meu progresso" visível.

**Grátis x Premium**: tudo grátis (os cartões da professora já são).
**Paridade**: o código está todo em `shared/`, então vale para fr, zh e pt de uma vez; o /pt é onde mais pesa (só tem os cartões da professora).
**Janela de novidades**: muda o lugar de uma coisa; pela regra, ganharia janela. Decidir com a dona.
**Testes que mudam**: `tests/banco-revisao/test_banner_professora.js`, `tests/banco-revisao/test_playwright.js` (Revisão geral
sem cartões da professora), `tests/pt-sem-trilha/test_playwright.js`, `tests/mural/test_playwright.js`, `tests/banco-revisao-voltar/`.

## Prévia das opções (2026-12-14)

A dona pediu as prévias das três opções e disse que o e-mail "cartões novos" abrindo a página inicial **precisa ser corrigido**.
Prévia: `docs/banco-revisao-previa-cartoes-professora-opcoes.html` (capturas da tela real com cada opção desenhada por cima; fr claro
em iPhone SE, iPhone 16 Pro Max e computador; zh escuro e /pt claro e escuro). Script das capturas fora do repositório (só prévia). Refeita no mesmo dia a pedido da dona: a 1ª versão tinha a tabela de Decks vazia;
agora a aluna de exemplo tem 4 unidades da trilha concluídas, Meus Decks com 2 decks e cartões para revisar.

Achado ao refazer (já acontece hoje): no /pt, com a faixa da professora na tela, o botão geral diz "Study the path", mas o /pt não tem
trilha (os números são dos Meus Decks). Nas opções, vira "Study my decks" ("Estudar meus decks").

Conserto do e-mail (para qualquer opção): o botão leva ao curso dos cartões (`language_app_key` do cartão) já na sessão dos cartões
da professora (`#/review/class`). Hoje quem não está logada é mandada para a página de entrada (`shared/auth.js`, `location.replace('../')`)
e o destino se perde: o conserto precisa guardar o destino durante a entrada. Muda `teacher-cards-digest` (deploy só com autorização).

## Decisão e entrega: opção A (2026-12-21)

A dona escolheu primeiro a **opção B** e, no mesmo dia (antes de publicar), voltou atrás e escolheu a **opção A**, **sem janela de
novidades**, mantendo as partes comuns (volta certa, /pt, unidades 0 0 0, e-mail, "Trazer meu progresso") e a caixinha do Estudo como
está (só nos dias com cartões para hoje). Junto ela pediu: "não deixe aparecer unidades com 0 0 0" na tabela de Decks (unidade já
estudada sem nada para hoje **continua**; some só a unidade sem nenhum cartão liberado).

O que mudou (tudo em `shared/`, vale para fr, zh e pt):

- **Bloco fixo "Cartões da sua professora"** (`buildClassReviewBlock`, `shared/core/revisao-decks.js`; CSS `.class-review-block` em `shared/review-bank.css`):
  sempre no topo da Revisão para quem tem cartões da professora, com "Feitos a partir das suas aulas (N cartões)", Novo, Aprendendo e Revisar do
  dia e "Revisar (N)". Sem nada para hoje: "Tudo em dia!" e "Próxima revisão: ainda hoje / amanhã / em N dias" (`classReviewNextText`). Com o bloco
  na tela o botão geral diz "Estudar a trilha" (ou "Estudar meus decks"), nunca "Estudar tudo". Quem só tem cartões da professora não vê o resumo
  geral zerado embaixo (repetiria o bloco). Os cartões dela continuam fora do "Estudar tudo" e da tabela de Decks. A linha "nada para hoje" da opção B saiu.
- **"Trazer meu progresso"** fica logo abaixo do bloco.
- **Volta certa** (`startClassReviewSession(from)`, `backToClassReviewTab`, `classReviewBackLabel`): a sessão volta para onde foi aberta (Revisão,
  Estudo ou Aluno, na mesma seção, por exemplo Mural), com o botão dizendo para onde ("← Voltar à Revisão", "← Voltar ao Estudo", "← Voltar ao Aluno").
  O link direto (e-mail, recarregar a página) volta para Aluno > Revisão, como antes. Nada novo no progresso salvo (campos só na memória).
- **/pt**: com o bloco e sem cartão da trilha, o botão geral diz "Study my decks" / "Estudar meus decks" (`review.today.studyMyDecks`).
- **Tabela de Decks** (`deckBrowserUnitVisible`, `shared/deck-browser.js`): unidade da Trilha de Estudo só aparece com ao menos 1 cartão liberado
  (lição concluída), mesmo sem nada para hoje. Antes bastava a unidade estar "começada", e a aberta sem lição feita aparecia com 0 0 0.
- **E-mail "cartões novos"** (`supabase/functions/teacher-cards-digest/`): o botão abre o curso dos cartões novos (o que tiver mais; `pickCourse`) direto
  na sessão dos cartões da professora (`/fr/?utm...#/review/class`). Sem login, o site guarda a rota e o curso (`rememberRouteForLogin` em
  `shared/router.js`, chamado por `goToNeutralGate` em `shared/auth.js`) e o portão (`pendingSiteAfterLogin` em `index.html`, vale 1 hora, lido uma vez)
  devolve a pessoa ao curso, onde a rota abre os cartões. E-mails já enviados continuam abrindo a página inicial. **Precisa de deploy** da função
  (só com autorização da dona; voltar atrás = a versão atual, v8, shim no commit `338ad284`).

Grátis x Premium: tudo grátis. Proteções criadas (para não voltar): verificações novas em `tests/banco-revisao/test_banner_professora.js`
(bloco com e sem cartões para hoje, próxima revisão, botão geral nunca "Estudar tudo" com o bloco, volta certa nos 4 caminhos), `tests/deck-browser/test_playwright.js` (unidade começada sem cartão fica fora),
`tests/pt-sem-trilha/test_playwright.js` ("Study my decks", resumo geral zerado escondido), `tests/email-cartoes-professora/` (link por curso; pastas iguais às de
`languages/registry.json`, então curso novo no registro sem pasta no e-mail faz o teste falhar) e `tests/login-obrigatorio/test_playwright.js`
(e-mail sem login guarda rota e curso).
