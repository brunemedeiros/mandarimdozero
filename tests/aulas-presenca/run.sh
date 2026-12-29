#!/bin/bash
source "$(dirname "$0")/../avisa-falha.sh"  # termina com erro se a saída tiver FALHA (tests/avisa-falha.sh)
# 094 (Presença, Competências, aula de turma) -- Postgres LOCAL (nunca produção): banco com 001..092 + 094 (duas vezes:
# idempotente) e o teste. Cluster em /tmp/pg:54329 (ver tests/perfil-privado/run.sh).
set -e
LOG=$(mktemp); exec > >(tee "$LOG") 2>&1
HERE=$(cd "$(dirname "$0")" && pwd); ROOT="$HERE/../.."; MIG="$ROOT/shared/supabase_migrations"
P="psql -h /tmp/pg -p 54329 -U pguser -q -v ON_ERROR_STOP=1"
bash "$ROOT/tests/fase-identity/build_db.sh" aulas94 >/dev/null 2>&1
$P aulas94 -c "create or replace function storage.foldername(name text) returns text[] language sql immutable as \$\$ select string_to_array(name, '/') \$\$" >/dev/null
$P aulas94 -c "do \$\$ begin if not exists (select 1 from pg_policies where policyname='support_materials_owner_insert') then create policy support_materials_owner_insert on storage.objects for insert to authenticated with check (true); end if; end \$\$" >/dev/null
for f in $(ls "$MIG" | sort | grep -E '^(0(59|6[1-9]|7[0-9]|8[0-5]|87|94)|101|103)_'); do
  $P aulas94 -f "$MIG/$f" >/dev/null 2>&1 || { echo "FALHA ao aplicar $f"; $P aulas94 -f "$MIG/$f" 2>&1 | tail -3; exit 1; }
done
$P aulas94 -f "$MIG/094_class_logs_attendance_skills.sql" >/dev/null
$P aulas94 -f "$MIG/101_class_schedule.sql" >/dev/null
echo "migrations aplicadas (094, 101 e 103 duas vezes cada)"
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_094.sql" 2>&1 | grep -v '^\s*$'
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_101.sql" 2>&1 | grep -v '^\s*$'
$P aulas94 -f "$MIG/103_class_calendar_feed.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_103.sql" 2>&1 | grep -v '^\s*$'
# 107 precisa de _ui_lang (102); o 102 inteiro depende de amigos, então só a função aqui.
$P aulas94 -c "create or replace function public._ui_lang(p_user uuid) returns text language sql stable security definer set search_path = public as \$\$ select case when (select g.data #>> '{_meta,uiLanguage}' from progress g where g.user_id = p_user) = 'en' then 'en' else 'pt-BR' end; \$\$" >/dev/null
$P aulas94 -f "$MIG/107_calendar_feed_short_token.sql" >/dev/null
$P aulas94 -f "$MIG/107_calendar_feed_short_token.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_107.sql" 2>&1 | grep -v '^\s*$'
# 117 (Google Agenda): precisa da 096 (Banco ligado a turma).
$P aulas94 -f "$MIG/096_review_bank_classrooms.sql" >/dev/null
$P aulas94 -f "$MIG/117_google_calendar_sync.sql" >/dev/null
$P aulas94 -f "$MIG/117_google_calendar_sync.sql" >/dev/null
$P aulas94 -f "$MIG/118_gcal_retry_review.sql" >/dev/null
$P aulas94 -f "$MIG/119_gcal_review_skip_outside.sql" >/dev/null
$P aulas94 -f "$MIG/119_gcal_review_skip_outside.sql" >/dev/null
$P aulas94 -f "$MIG/120_gcal_outside_tab.sql" >/dev/null
$P aulas94 -f "$MIG/120_gcal_outside_tab.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_117.sql" 2>&1 | grep -v '^\s*$'
# 121 (Mural estilo Classroom): avisos automáticos de aula e material, capa da turma.
$P aulas94 -f "$MIG/121_mural_classroom_style.sql" >/dev/null
$P aulas94 -f "$MIG/121_mural_classroom_style.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_121.sql" 2>&1 | grep -v '^\s*$'
# 122: o aviso da aula conta os cartões do Banco daquela aula.
$P aulas94 -f "$MIG/122_mural_lesson_bank_cards.sql" >/dev/null
$P aulas94 -f "$MIG/122_mural_lesson_bank_cards.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_121.sql" 2>&1 | grep -v '^\s*$' | tail -1
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_122.sql" 2>&1 | grep -v '^\s*$'
# 124: aba Turma no Ranking.
$P aulas94 -f "$MIG/124_classroom_ranking.sql" >/dev/null
$P aulas94 -f "$MIG/124_classroom_ranking.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_124.sql" 2>&1 | grep -v '^\s*$'
# 128: Conectar Notion.
$P aulas94 -f "$MIG/128_notion_sync.sql" >/dev/null
$P aulas94 -f "$MIG/128_notion_sync.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_128.sql" 2>&1 | grep -v '^\s*$'
# 130: trocar coluna/banco/data relê todas as linhas do Notion.
$P aulas94 -f "$MIG/130_notion_remap.sql" >/dev/null
$P aulas94 -f "$MIG/130_notion_remap.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_130.sql" 2>&1 | grep -v '^\s*$'
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_128.sql" 2>&1 | grep -E 'verificações|FALHOU'
# 131: descartar vale para sempre.
$P aulas94 -f "$MIG/131_notion_discard_sticks.sql" >/dev/null
$P aulas94 -f "$MIG/131_notion_discard_sticks.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_131.sql" 2>&1 | grep -v '^\s*$'
# 132: ex-aluna no histórico, linha ligada à mão, Banco arquiva ex-aluna.
$P aulas94 -f "$MIG/132_notion_former_and_manual.sql" >/dev/null
$P aulas94 -f "$MIG/132_notion_former_and_manual.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_132.sql" 2>&1 | grep -v '^\s*$'
# 133: ex-aluna sem linha de vínculo (Notion, Google Agenda, Banco).
$P aulas94 -f "$MIG/133_former_students_history.sql" >/dev/null
$P aulas94 -f "$MIG/133_former_students_history.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_133.sql" 2>&1 | grep -v '^\s*$'
for t in 117 128 130 131 132; do psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_$t.sql" 2>&1 | grep -E 'verificações|FALHOU|ERRO|ERROR'; done
# 134: "Lembrar" pelo e-mail vale também pelo nome do evento.
$P aulas94 -f "$MIG/134_gcal_remember_email_and_title.sql" >/dev/null
$P aulas94 -f "$MIG/134_gcal_remember_email_and_title.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_134.sql" 2>&1 | grep -v '^\s*$'
for t in 117 133; do psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_$t.sql" 2>&1 | grep -E 'verificações|FALHOU|ERRO|ERROR'; done
# 138: aulas de ex-aluno sem conta ligadas ao aluno do Banco (parte do SQL Editor + parte do MCP).
$P aulas94 -f "$MIG/138_bank_former_lessons.sql" >/dev/null
$P aulas94 -f "$MIG/138_bank_former_lessons.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_138.sql" 2>&1 | grep -v '^\s*$' | grep -E 'ok   |FALHOU|verificações|ERROR'
for t in 117 128 132 133 134; do psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_$t.sql" 2>&1 | grep -E 'verificações|FALHOU|ERRO|ERROR'; done
# 173: cadastro de alunos na aba Alunos (link da ficha, roster, reler o que espera).
for f in 089_review_bank_agent.sql 090_review_bank_agent_deck_fix.sql; do $P aulas94 -f "$MIG/$f" >/dev/null 2>&1 || echo "aviso: $f"; done
$P aulas94 -f "$MIG/173_alunos_cadastro.sql" >/dev/null
$P aulas94 -f "$MIG/173_alunos_cadastro.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_173.sql" 2>&1 | grep -v '^\s*$' | grep -E 'ok   |FALHOU|verificações|ERROR'
# 176: o mesmo evento do Google em duas agendas da professora vira UMA aula.
$P aulas94 -f "$MIG/176_gcal_same_event_two_calendars.sql" >/dev/null
$P aulas94 -f "$MIG/176_gcal_same_event_two_calendars.sql" >/dev/null
# (P-153: o test_176 também confere a 180, por isso só roda depois dela, abaixo.)
for t in 117 133 134 138 173; do psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_$t.sql" 2>&1 | grep -E 'verificações|FALHOU|ERRO|ERROR'; done
# 180: a cópia de uma agenda ainda lida assume a aula; cancelamento olha as outras cópias (P-116).
$P aulas94 -f "$MIG/180_gcal_copy_takes_over.sql" >/dev/null
$P aulas94 -f "$MIG/180_gcal_copy_takes_over.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_176.sql" 2>&1 | grep -v '^\s*$' | grep -E 'ok   |FALHOU|verificações|ERROR'
for t in 117 133 134 138 173; do psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_$t.sql" 2>&1 | grep -E 'verificações|FALHOU|ERRO|ERROR'; done
# 181: trava por evento (P-120), link da ficha aceito por conta de outra ficha (P-128), permissão do Banco (P-131).
$P aulas94 -f "$MIG/181_alunos_cadastro_revisao.sql" >/dev/null
$P aulas94 -f "$MIG/181_alunos_cadastro_revisao.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_181.sql" 2>&1 | grep -v '^\s*$' | grep -E 'ok   |FALHOU|verificações|ERROR'
for t in 117 133 134 138 173 176; do psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_$t.sql" 2>&1 | grep -E 'verificações|FALHOU|ERRO|ERROR'; done
bash "$HERE/concorrencia_181/run.sh"
# 182: "Apagar a aula" de evento cancelado no Google.
$P aulas94 -f "$MIG/182_gcal_delete_cancelled_lesson.sql" >/dev/null
$P aulas94 -f "$MIG/182_gcal_delete_cancelled_lesson.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_182.sql" 2>&1 | grep -v '^\s*$' | grep -E 'ok   |FALHOU|verificações|ERROR'
# 183: aviso do link da ficha só com outra ficha de verdade (P-140), juntar ou dispensar (P-141), ordem dos eventos (P-149).
$P aulas94 -f "$MIG/183_alunos_conflito_e_gcal_ordem.sql" >/dev/null
$P aulas94 -f "$MIG/183_alunos_conflito_e_gcal_ordem.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_183.sql" 2>&1 | grep -v '^\s*$' | grep -E 'ok   |FALHOU|verificações|ERROR'
for t in 117 133 134 138 173 176 181 182; do psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_$t.sql" 2>&1 | grep -E 'verificações|FALHOU|ERRO|ERROR'; done
bash "$HERE/concorrencia_181/run.sh"
# 184: releitura em ordem (P-174), Juntar com aula guardada (P-175), Apagar a aula com outra cópia ativa (P-161) ou comentário no Mural (P-162).
# O Juntar fichas precisa das migrations do Banco (114, 137, 145, 176).
for f in 114_review_bank_requests.sql 137_review_bank_manage_students_items.sql 145_review_bank_merge_keep_history.sql 176_merge_review_bank_decision_note.sql; do
  $P aulas94 -f "$MIG/$f" >/dev/null 2>&1 || { echo "FALHA ao aplicar $f"; exit 1; }
done
$P aulas94 -f "$MIG/184_gcal_ordem_juntar_aulas_apagar.sql" >/dev/null
$P aulas94 -f "$MIG/184_gcal_ordem_juntar_aulas_apagar.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_184.sql" 2>&1 | grep -v '^\s*$' | grep -E 'ok   |FALHOU|verificações|ERROR'
for t in 117 133 134 138 173 176 181 182 183; do psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_$t.sql" 2>&1 | grep -E 'verificações|FALHOU|ERRO|ERROR'; done
bash "$HERE/concorrencia_181/run.sh"
# 187: trocar o aluno de uma aula, nomes do Notion ligados (ver, trocar, desfazer).
$P aulas94 -f "$MIG/187_aula_trocar_aluno_e_nomes_ligados.sql" >/dev/null
$P aulas94 -f "$MIG/187_aula_trocar_aluno_e_nomes_ligados.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_187.sql" 2>&1 | grep -v '^\s*$' | grep -E 'ok   |FALHOU|verificações|ERROR'
for t in 121 128 131 132 133 184; do psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_$t.sql" 2>&1 | grep -E 'verificações|FALHOU|ERRO|ERROR'; done
# 188: Juntar com conta leva a aula para a conta (P-183), pergunta só com comentário (P-184), releitura devolve o erro (P-185).
$P aulas94 -f "$MIG/188_juntar_aula_da_conta_reler_erro.sql" >/dev/null
$P aulas94 -f "$MIG/188_juntar_aula_da_conta_reler_erro.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_188.sql" 2>&1 | grep -v '^\s*$' | grep -E 'ok   |FALHOU|verificações|ERROR'
for t in 117 133 134 138 173 176 181 182 183 184 187; do psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_$t.sql" 2>&1 | grep -E 'verificações|FALHOU|ERRO|ERROR'; done
# 189: juntar a aula do mesmo dia (P-218), evento de outra pessoa (P-219), Ligar leva as gravadas (P-220), idioma (P-221), notificação (P-222).
# A coluna params nasceu na 105 (sino da professora), que depende de outras partes: aqui só a coluna.
$P aulas94 -c "alter table public.notifications add column if not exists params jsonb" >/dev/null
$P aulas94 -f "$MIG/189_aula_trocar_juntar_e_ligar.sql" >/dev/null
$P aulas94 -f "$MIG/189_aula_trocar_juntar_e_ligar.sql" >/dev/null
psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_189.sql" 2>&1 | grep -v '^\s*$' | grep -E 'ok   |FALHOU|verificações|ERROR'
for t in 117 121 128 131 132 133 134 138 173 176 181 182 183 184 187 188; do psql -h /tmp/pg -p 54329 -U pguser aulas94 -q -At -f "$HERE/test_$t.sql" 2>&1 | grep -E 'verificações|FALHOU|ERRO|ERROR'; done
# P-153: o resultado do script vale pelo texto inteiro, não pelo último comando.
sleep 0.2
if grep -qE 'FALHOU|ERROR|ERRO' "$LOG"; then echo "RESULTADO: há falhas acima"; exit 1; fi
echo "RESULTADO: tudo ok"
