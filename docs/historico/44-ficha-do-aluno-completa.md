# 44. Ficha do aluno completa (bloco "Aulas")

Pedido da autora em 2026-12-05, a partir do vídeo do "QUEENS HUB" (painel de escola de idiomas feito com o Claude).
Escolha dela: começar pela ficha do aluno. O **financeiro fica fora do site** (nada de mensalidade ou pagamento na ficha).
Os outros dois pedidos do vídeo ficam para depois: a aba "Progresso" com conquistas da aluna e o funil nivelamento → proposta → contrato.

## O que mudou
- Na ficha (Professora > Alunos > nome), o bloco "Aulas recentes" (3 aulas, só data e assunto) virou o bloco **"Aulas"**, em
  largura cheia logo abaixo dos indicadores. Ele mostra:
  - quantas aulas foram feitas e a presença (contagem por rótulo e a porcentagem, que conta só os rótulos com `counts_as` presente ou falta);
  - a próxima aula (dia, horário no fuso de quem vê, assunto e turma);
  - o homework da última aula;
  - os botões "Entrar no Meet" e "Abrir caderno";
  - as 5 últimas aulas, com as etiquetas de presença e competências.
- O bloco aparece também para a aluna que nunca estudou pelo site. Antes, nesse caso, as aulas sumiam da ficha.
- Dados: uma RPC só, `teacher_student_classes_summary(p_student, p_lang)` (migration **171**), só leitura e sem tabela nova.
  - Quem pode chamar: só a professora com vínculo ativo naquele idioma. Qualquer outra conta recebe `not_authorized`, e o `anon` não tem acesso.
  - Aula de turma conta a partir do dia em que a aluna entrou na turma (`classroom_members.added_at`), a mesma regra da 170.
  - Aula de hoje com horário ainda por vir conta como "próxima".
  - Meet: usa o link do vínculo e, se ele não existir, o da turma.
  - Caderno: usa o `notebook_id` do Banco de Revisão, com a mesma regra da `teacher_class_links` (166).
- Janela de novidades `ficha-aulas-2026-12`: só para a professora, aparece ao abrir a ficha.
- Artigo "A ficha do aluno com as aulas" na Central de Ajuda, em pt-BR e en (`ajuda/textos/ficha-do-aluno*.html`).
- Grátis x Premium: é recurso da professora e não depende do plano da aluna. A aluna não vê nada novo, porque o homework e as
  próximas aulas ela já via na área dela.

## Onde ficou cada peça
- Busca: `fetchStudentClassesSummary` em `shared/student-metrics.js`, junto das outras buscas da ficha.
- HTML: `tsuClassesHTML`/`tsuClassesBlockHTML` em `shared/teacher-students-ui.js`. Reaproveitam `classLogViewerSlot`,
  `attendancePillHTML` e `classLogBadgesHTML` de `shared/teacher-class-logs.js`.
- CSS: `shared/painel/painel-componentes.css` (classes `.tsu-aulas-*`).
- Desenho da novidade: `cenaFichaAulas` em `shared/novidades.js` e `.nvd-ficha*` em `shared/novidades.css`.

## Testes (2026-12-05)
- `tests/ficha-aluno/run.sh`: 14/14 (SQL local com ROLLBACK).
- `tests/painel-alunos/test_students_ui_unit.js`: 72/72.
- `tests/painel-alunos/test_playwright.js`: 292/292 (fr/zh, claro/escuro, celular a 390 px).
- `tests/painel-alunos/run.sh`: 25/25.
- `tests/k10`: 114/114.
- `tests/painel-professora`: 913/913.
- `tests/painel-ds`: tudo ok.
- `tests/novidades`: 86/86.
- `tests/ajuda`: 723/723.
- `tests/i18n`: 2340/2359, as mesmas 19 falhas da `main` (progImp.*, answerPanel.*, painel.busca.vazio, de outras conversas).

## Banco
- 171 no Staging em 2026-12-05 (`20261205233327`).
  - Conferido: o `anon` não executa a função e o `authenticated` executa.
  - O Staging não tem aluna com vínculo e aula registrada, então a conferência com dado real fica para a produção.
- Produção: pendente da autorização da autora.
