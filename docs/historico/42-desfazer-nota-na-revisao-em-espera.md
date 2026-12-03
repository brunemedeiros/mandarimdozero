# Desfazer a nota na Revisão (Ctrl+Z e Ctrl+Y): IDEIA EM ESPERA (2026-12-01)

Decisão da autora (2026-12-01): **arquivar por enquanto**. Nada foi implementado. Este arquivo guarda o que foi levantado, para retomar sem refazer.

## A ideia
Depois de dar uma nota no cartão da Revisão (Errei, Difícil, Bom, Fácil), poder voltar atrás: **Ctrl+Z (Cmd+Z no Mac) desfaz** a última nota e **Ctrl+Y (ou Ctrl/Cmd+Shift+Z) refaz**, como o "desfazer" de qualquer programa. Motivo: o teclado (1 a 4, entregue em 2026-11-13/14, `docs/historico/33-teclado-na-revisao.md`) deixa errar a nota com mais facilidade. A autora descartou a tecla `z` sozinha e pediu o Ctrl+Z, que já é o atalho conhecido de desfazer. Em 2026-11-13 ela disse que não era necessidade na hora; depois pediu para fazer e, ao ver as perguntas abaixo, mandou arquivar.

## O que existe hoje (lido no código em 2026-12-01)
- **"‹ Voltar" só nos cartões da professora** (`STATE.reviewSessionClassReview`): `shared/core/revisao-decks.js`, funções `reviewCardSnapshot`, `reviewGoBack`, `regradeReviewEntry`, `reviewEntryLocked`, `renderReviewPeek`. Guarda uma pilha da sessão (`STATE.reviewHistory`: cartão, foto do cartão antes da nota, nota, XP, se voltou como reforço, estado local). Abre o cartão anterior e deixa TROCAR a nota (não é um desfazer). Já sabe tirar/devolver o XP (`subtractReviewXP`), refazer o reforço do Errei e gravar no Banco uma linha "correção" (`logBankHomeStudy(..., { correction: true })`). Fora dos cartões da professora (Revisão geral, trilha, Decks, cartões próprios) não existe nada: a nota é definitiva.
- **O que uma nota grava** (`gradeCurrentCard`): memória FSRS do cartão (`applyMemoryGrade`), análise (`trackReviewAnswer`), Banco de Revisão (só cartão da professora, `logBankHomeStudy`, grava no banco de dados), `STATE.totalReviews`, contador do dia (`registerDailyReviewCard`) e de atrasadas (`registerDailyOverdueReviewCard`), XP (`addXP`: total, semana, dia), reforço do Errei (`reviewQueue`/`reviewRequeued`) e `saveState()` (servidor). Um desfazer de verdade tem de reverter tudo isso, não só a nota.

## Perguntas que ficaram abertas (com a recomendação do Claude)
1. **Onde vale?** Recomendado: todas as Revisões (geral, trilha, Decks, próprios, professora). Fora: Revisão rápida (nota automática com cronômetro), Combinar e Modo aula.
2. **O que a tela mostra depois do Ctrl+Z?** Recomendado: o cartão volta **como estava antes da nota** (resposta à mostra, botões prontos; no digitar, o resultado já corrigido), usando o estado local que já se guarda (`histLocal`). Alternativas: abrir o cartão anterior para trocar a nota (como o Voltar de hoje) ou voltar sem resposta.
3. **Quantas notas?** Recomendado: várias, até o começo da sessão (pilha), com Ctrl+Y refazendo na mesma ordem; a pilha some ao sair da Revisão.
4. **O que devolve?** Recomendado: tudo o que a nota deu (XP total/semana/dia, contadores do dia, atrasadas, memória do cartão); Ctrl+Y devolve de novo; aviso "Nota desfeita" sem toast de XP negativo.
5. **Cartões da professora e o Banco?** Recomendado: como o Voltar de hoje, gravar uma "correção" e nunca apagar histórico do Banco.
6. **Botão na tela e o "‹ Voltar"?** Recomendado: botão "↶ Desfazer" (e "↷ Refazer" só depois de desfazer) abaixo do cartão, para o celular, no estilo do Voltar atual, que seria substituído por ele. Ctrl+Z dentro de campo de texto continua sendo do campo (desfaz a digitação), como as outras teclas da Revisão.

## Para retomar
Grilling com as 6 perguntas acima, prévia do botão e da linha nova na janela de atalhos (`ui.kbd.*`), implementação em `shared/core/revisao-decks.js` (aproveitar a pilha e o `regradeReviewEntry`), testes de XP e contadores (`tests/xp/`, `tests/revisao-ajustes/`, `tests/banco-revisao/`) e regressão da Revisão. Tudo grátis; XP não muda. Só com a autorização da autora.
