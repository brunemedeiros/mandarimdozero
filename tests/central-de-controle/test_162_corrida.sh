#!/bin/bash
# 162: dois pedidos de envio AO MESMO TEMPO para a mesma aluna (dois cliques, duas abas): só um grava. Postgres LOCAL.
DB=${1:-overview146}; P="psql -h /tmp/pg -p 54329 -U pguser -q -At"
ADM=16200000-0000-0000-0000-0000000000cd; ALU=16200000-0000-0000-0000-0000000000c1
$P $DB >/dev/null <<SQL
insert into auth.users(id, email) values ('$ADM','adc@x.invalid'), ('$ALU','c1@x.invalid') on conflict do nothing;
insert into profiles(user_id, display_name) values ('$ADM','Admin'), ('$ALU','Corrida') on conflict (user_id) do nothing;
insert into account_roles(user_id, role) values ('$ADM','admin') on conflict do nothing;
insert into teacher_students(teacher_id, student_id, language_app_key, status) values ('$ADM','$ALU','frances','active');
insert into notification_preferences(user_id, channels) values ('$ALU','{"reengajamento":["email"]}') on conflict (user_id) do update set channels = excluded.channels;
SQL
CLAIM="begin; select set_config('request.jwt.claim.sub','$ADM',true), set_config('request.jwt.claims','{\"sub\":\"$ADM\",\"role\":\"authenticated\"}',true);
set local role authenticated; select admin_reminder_claim('$ALU','frances','oi') ->> 'ok'; select pg_sleep(1); commit;"
( $P $DB -c "$CLAIM" > /tmp/claude-0/c1.txt 2>&1 ) & ( $P $DB -c "$CLAIM" > /tmp/claude-0/c2.txt 2>&1 ) & wait
N=$($P $DB -c "select count(*) from teacher_reminders where student_id='$ALU'")
$P $DB -c "delete from auth.users where id in ('$ADM','$ALU')" >/dev/null
if [ "$N" = "1" ]; then echo "ok    corrida: 2 pedidos juntos, 1 envio"; echo "1/1 (162 corrida)"; else echo "FALHA corrida: $N envios"; echo "0/1 (162 corrida)"; fi
