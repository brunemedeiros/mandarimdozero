#!/bin/bash
source "$(dirname "$0")/../avisa-falha.sh"  # termina com erro se a saída tiver FALHA (tests/avisa-falha.sh)
# 146, 160, 161, 162, 163, 164 e 170 (Central de Controle, Fases 1 e 2 e registro dos avisos diários): Postgres LOCAL (nunca produção) com todas as migrations do repositório, 146 aplicada 2 vezes.
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT="$HERE/../.."; MIG="$ROOT/shared/supabase_migrations"
bash "$ROOT/tests/banco-local.sh" >/dev/null
DB=overview146; P="psql -h /tmp/pg -p 54329 -U pguser -q"
$P postgres -c "drop database if exists $DB" -c "create database $DB" >/dev/null 2>&1
$P $DB -f "$ROOT/tests/fase-identity/stub_auth_storage.sql" >/dev/null 2>&1
$P $DB -c "create or replace function storage.foldername(name text) returns text[] language sql immutable as \$\$ select string_to_array(name, '/') \$\$" >/dev/null 2>&1
for f in $(ls "$MIG" | sort | grep -E '^[01][0-9][0-9]_' | grep -v -E "^(146|160|161|162|162b|163|164|170|172|175|177)_"); do $P $DB -f "$MIG/$f" >/dev/null 2>&1 || true; done
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/146_admin_overview.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/146_admin_overview.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/160_admin_attention_summary.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/160_admin_attention_summary.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/161_notification_cron_runs.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/161_notification_cron_runs.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/162_teacher_reminders.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/162_teacher_reminders.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/162b_teacher_reminders_purge.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/162b_teacher_reminders_purge.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/163_teacher_reminders_fixes.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/163_teacher_reminders_fixes.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/175_teacher_reminders_portugues.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/175_teacher_reminders_portugues.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/177_reminder_last_class_past.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/177_reminder_last_class_past.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/164_admin_overview_mine_any_language.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/164_admin_overview_mine_any_language.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/170_admin_overview_class_reviews_fix.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/170_admin_overview_class_reviews_fix.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/172_admin_overview_engagement_4w.sql" >/dev/null
$P -v ON_ERROR_STOP=1 $DB -f "$MIG/172_admin_overview_engagement_4w.sql" >/dev/null
echo "146, 160, 161, 162, 162b, 163, 164, 170, 172, 175 e 177 aplicadas (duas vezes cada)"
$P $DB -At -f "$HERE/test_146.sql" 2>&1 | grep -v '^\s*$'
$P $DB -At -f "$HERE/test_160.sql" 2>&1 | grep -v '^\s*$'
$P $DB -At -f "$HERE/test_161.sql" 2>&1 | grep -v '^\s*$'
$P $DB -At -f "$HERE/test_170.sql" 2>&1 | grep -v '^\s*$'
$P $DB -At -f "$HERE/test_172.sql" 2>&1 | grep -v '^\s*$'
$P $DB -At -f "$HERE/test_164.sql" 2>&1 | grep -v '^\s*$'
$P $DB -At -f "$HERE/test_162.sql" 2>&1 | grep -v '^\s*$'
$P $DB -At -f "$HERE/test_177.sql" 2>&1 | grep -v '^\s*$'
bash "$HERE/test_162_corrida.sh" "$DB"
