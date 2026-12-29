---
paths:
  - "tests/**"
---

# Testes

Procedimento de teste no navegador: skill `teste-navegador`. Para rodar regressão em lote: agente `regressao`.

- Cada área tem pasta em `tests/<tema>/` (unit Node/VM, `test_playwright.js`, `.sql` com ROLLBACK, `run.sh`).
- Carregar arquivos de PRODUÇÃO no teste (nunca cópias); stubar só a rede (Supabase, CDN, fetch de mídia).
- Testes de banco usam um Postgres LOCAL (`/tmp/pg`, porta 54329, `pguser`): `bash tests/banco-local.sh` liga (cria se não existir;
  `status`/`desligar` também). `build_db.sh` e `fase-grants/run.sh` já chamam sozinhos. O clone vem raso: teste que pede commit antigo
  (`git show <hash>`) precisa de `git fetch --unshallow origin` antes.
- O sandbox bloqueia o CDN do Supabase: `ERR_TUNNEL_CONNECTION_FAILED` no console é esperado; qualquer outro erro é real.
- Relatar números reais (`N/N`) e separar falhas pré-existentes (confirmadas com `git stash`) de falhas novas.
- Teste com mais de uma parte (um `run.sh` que imprime vários resultados, ex.: `RESULTADO 137` e `RESULTADO 145`): relatar o número de CADA parte,
  nunca só a última linha, e procurar `FALHA`/`falhou` na saída inteira (pedido da autora, 2026-12-10, depois do P-106).
- Ao mudar comportamento de propósito, atualizar o teste antigo e dizer qual e por quê.
- **Todo `tests/<tema>/run.sh` liga `tests/avisa-falha.sh` na 2ª linha** (bateria de 2026-12-27: `k8` e `perfil-privado` imprimiam
  `FALHA|...` e `RESULTADO 47/48` e terminavam com 0): com `FALHA`/`FALHOU`, `RESULTADO N/M` diferente ou `falhou=N`, o run.sh termina com 1.
  O banco local nasce em `C.UTF-8` (`tests/banco-local.sh`; em `C`, `lower('É')` não muda e dá falha falsa). Guarda: `node tests/avisa-falha/test_run_sh.js`.
- **Campo novo no progresso salvo da aluna** (pedido da autora, 2026-12-12; o `studyGoal.blocker` deixou 4 testes vermelhos de 10/12 a 12/12
  sem ninguém ver): quem acrescenta, renomeia ou tira um campo do estado salvo (`STATE`/`progress.data`, ex.: `studyGoal`, `reminders`,
  `studySettings`) roda NO MESMO PR os testes "antes x depois" de `tests/paridade-sites/` (`test_desafios`, `test_ditados`, `test_conjugacao`,
  `test_modulos_niveis`; precisam de `git fetch --unshallow origin`) e, se a mudança é aprovada, põe o campo na neutralização dos dois lados
  com data e motivo (molde: `tests/paridade-sites/plano-entrada-neutro.js`), nunca apagando a comparação, e registra o campo em
  `tests/paridade-sites/campos-novos-do-estado.js` (com a marca da neutralização em cada teste). Guarda rápida (~5 s):
  `node tests/paridade-sites/test_campos_estado.js` falha dizendo o NOME do campo novo ou removido; roda sozinha em todo PR no GitHub
  (`.github/workflows/guarda-campos-estado.yml`, "Guarda do progresso salvo"; desde 2026-12-15 a `main` só aceita PR com ela verde, ver `CLAUDE.md`).
  Registro: `docs/historico/40-*`.
- **A verificação obrigatória `campos-estado` tem 5 passos** (desde 2026-12-24, P-208; o 4º desde 2026-12-28; o 5º desde 2026-12-29): além dos campos do progresso salvo, roda
  `tests/css-comum/test_sem_repeticao.js` (CSS igual de 30+ linhas no fr e no zh: levar para `shared/`) e `tests/pt-sem-trilha/test_gerador.js`
  (mudou o `fr/index.html` e não gerou o `pt/index.html`: `python3 scripts/gerar-pt-index.py` e `node scripts/csp-atualizar.js`) e
  `tests/avisa-falha/test_run_sh.js` (um `tests/<tema>/run.sh` sem o `avisa-falha.sh` na 2ª linha) e
  `tests/css-comum/test_fixo_sem_fundo.js` (barra fixa na rolagem com fundo transparente). O nome do passo vermelho no GitHub
  diz qual foi; os cinco rodam mesmo que um falhe.
- **Janela da sequência (🔥) só abre quando a aluna SAI da tela de resultado** da 1ª atividade do dia (desde 2026-12-26, `maybeShowStreakCelebration`,
  `shared/core/gamificacao.js`): teste que segue clicando depois de um resultado (jogo, Revisão, Conjugação, Desafio, Ditado) e sai dele vai ver a janela
  na tela seguinte. Ou espera a janela (`waitForFunction`, 3 s) e fecha pelo `#streak-modal-continue-btn`, ou começa com o dia já contado
  (`STATE.lastStudyDay = todayStr()`, molde `tests/desafios-etapa-d/`), ou esconde por CSS (`tests/jogos-progresso/`); nunca "fecha se estiver
  aberta" na hora (falha só em máquina lenta: `desafios-etapa-d` em 2026-12-15, `conjugacao` em 2026-12-24). Guarda do comportamento: `tests/janela-sequencia/`.
- Biblioteca de terceiros no teste (sql.js, JSZip...) vem de `shared/vendor/`, nunca de pasta temporária (`/tmp`). Medir tamanho de janela com
  `offsetWidth` (o `getBoundingClientRect` pega a animação de entrada) e lembrar do fantasma `.mov-fantasma` (0,15 s) ao reabrir janela (2026-11-27).
