# 51. Janela da sequência (🔥) só ao sair da tela de resultado (2026-12-26)

Conversa: branch `claude/brave-dirac-a474d8`. Começou com o teste `tests/conjugacao/test_playwright.js` falhando na `main` (2026-12-24).

## Como começou

- O teste da Conjugação falhava só às vezes: depois do resultado do jogo "Passé composé ou Imparfait?", a janela da sequência abria 500 ms depois
  (`setTimeout` em `maybeShowStreakCelebration`) e, em máquina lenta, cobria o clique seguinte ("Revisar erros" ou o próximo jogo). Reproduzido com
  uma espera de 0,8 s no teste e também numa cópia limpa da `main` rodando dois testes ao mesmo tempo. Mesmo problema do `desafios-etapa-d` em 2026-12-15.
- Ao ver as capturas, a autora notou que a janela cobre o resultado e a aluna mal vê a nota. Na trilha isso já tinha sido resolvido pela Etapa 6
  (janela depois do "Continuar"); nas outras atividades não.

## Decisões da autora (2026-12-26)

1. A janela abre só quando a aluna SAI da tela de resultado, em todas as atividades: Jogos e prática da Conjugação, Revisão (inclusive cartões da
   professora), Revisão rápida, Combinar, História e Revisão de hanzi (zh). Sair = botão da própria tela, ✕ ou menu.
2. "Já sei?" (cartão da palavra nova, dentro da lição) que conclui a unidade no meio da lição: a janela espera a aluna sair da lição.
3. Quem fecha o site sem ver a janela a vê ao abrir de novo, só no mesmo dia e no mesmo aparelho (fica fora do progresso salvo de propósito).
4. Sem janela de novidades.
5. Desafios e Ditados passam a contar para a sequência (antes não contavam; nenhum registro de decisão foi achado). Refazer também conta.
   A prévia da admin não conta.

Grátis x Premium: tudo grátis, nada muda.

## O que mudou

- `shared/core/gamificacao.js`: `maybeShowStreakCelebration()` agora observa a página e só mostra a janela quando nenhuma tela de conclusão
  (`COMPLETION_SCREEN_SELECTOR` de `shared/toast.js`) está visível; sem tela de conclusão, abre 500 ms depois como antes. Comemoração pendente no
  `localStorage` (`pb-sequencia-pendente:<site>:<conta>`, com a data) e `streakPendingRestore()` ao abrir o site (espera outras janelas e nunca abre
  no meio de uma atividade).
- `shared/core/estado-trilha-desafios.js`: `registerStudyToday()` guarda a pendência no aparelho; a carga do progresso chama `streakPendingRestore()`.
- `shared/core/trilha-licao.js`: `markUnitCompleted()` não abre mais a janela na hora (caso do "Já sei?").
- `shared/desafios-telas.js` (`markChallengeCompleted`) e `shared/ditados.js` (`renderDictationResult`): contam para a sequência.
- `zh/app.js`: o botão "Voltar às lições" da tela "Sessão concluída" da Revisão de hanzi não escondia a sessão (a caixa do resultado ficava na tela
  junto da lista de lições); agora esconde, igual ao "Voltar" do topo. Sem isso a janela nunca apareceria ali.

## Testes

- Novo `tests/janela-sequencia/test_playwright.js` (72 verificações): cada lugar acima em fr, celular 375 px, zh (hanzi) e pt (Revisão); Desafios e
  Ditados contam; prévia da admin não; volta ao site no mesmo dia (e não no dia seguinte; espera a atividade terminar).
- `tests/conjugacao/test_playwright.js`: 84 -> 87 (confere que a janela NÃO cobre o resultado e aparece em "Revisar erros").
- `tests/desafios-etapa-d/test_playwright.js`: 612 -> 596. Começa com o dia já contado (o teste não é sobre a janela); as 16 verificações da janela
  no fim da revisão (2 x 8 combinações) foram para `tests/janela-sequencia/`.
- Regressão (agente `regressao`, 60+ suítes): 7 falhas novas, todas por esta mudança, consertadas assim:
  - `tests/jogos-padrao-trilha/`: 224 -> 232 (conferia a janela POR CIMA do resultado; agora confere que ela fica pendente e abre ao sair pelo X).
  - `tests/desafios-conclusao/` 29/29, `tests/desafios-cloze/` 43/43, `tests/desafios-expressoes-passos/` 177/177 e
    `tests/paridade-sites/test_conjugacao_motor.js` 45/45: a janela cobria o clique seguinte; começam com o dia já contado (não são sobre ela).
  - `tests/paridade-sites/test_ditados.js` 807/807 e `test_desafios.js` 2333/2333 ("antes x depois"): o `streak` agora muda de propósito;
    `registerStudyToday` neutralizado nos dois lados (`test_ditados.js` e `desafios-harness.js`, com data e motivo).
  - Falhas antigas, iguais na `main`: `tests/css-comum/capturas.js` (tempo esgotado) e `tests/i18n/scan_pt_literais.js` (sai 1 por desenho).
- Regras: `.claude/rules/frontend-fr-zh.md` (comportamento) e `.claude/rules/testes.md` (como testes lidam com a janela).
