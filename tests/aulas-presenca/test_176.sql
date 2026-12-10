-- 176 (o mesmo evento do Google em duas agendas da professora vira UMA aula). Transação + ROLLBACK, Postgres local.
begin;
create temp table r(ok boolean, name text) on commit drop;
grant all on r to public;
create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', coalesce(u, ''), true);
      perform set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true); end $$;
grant execute on function pg_temp.as_user(text) to public;
create or replace function pg_temp.ev(id text, s text) returns jsonb language sql as $$
  select jsonb_build_object('id', id, 'title', 'Teodoro - Prof', 'start', s, 'end', (s::timestamptz + interval '1 hour')::text, 'time_zone', 'America/Sao_Paulo',
                            'all_day', false, 'status', 'confirmed', 'attendees', '[{"email":"teo176@x.invalid"}]'::jsonb) $$;
grant execute on function pg_temp.ev(text, text) to public;

-- T professora; A aluno ativo (português) com o e-mail convidado no evento
insert into auth.users(id, email) values ('17600000-0000-0000-0000-0000000000a1','t176@x.invalid'), ('17600000-0000-0000-0000-0000000000b1','teo176@x.invalid');
insert into profiles(user_id, display_name) values ('17600000-0000-0000-0000-0000000000a1','Prof'), ('17600000-0000-0000-0000-0000000000b1','Teodoro')
  on conflict (user_id) do update set display_name = excluded.display_name;
insert into account_roles(user_id, role) values ('17600000-0000-0000-0000-0000000000a1','teacher');
insert into teacher_students(teacher_id, student_id, language_app_key, status) values
 ('17600000-0000-0000-0000-0000000000a1','17600000-0000-0000-0000-0000000000b1','portugues','active');

set local role service_role;
select gcal_save_connection('17600000-0000-0000-0000-0000000000a1', 'p@gmail.invalid', 'rf', 'calendar.readonly',
  '[{"id":"aulas@x","summary":"Aulas","primary":false},{"id":"pessoal@x","summary":"Pessoal","primary":true}]');
reset role;
select pg_temp.as_user('17600000-0000-0000-0000-0000000000a1'); set local role authenticated;
select google_calendar_set_source('aulas@x', true, 'all');
select google_calendar_set_source('pessoal@x', true, 'all');
reset role;

-- o mesmo evento (mesmo id) chega pelas duas agendas; um evento diferente no mesmo dia continua sendo outra aula
set local role service_role;
select gcal_ingest('17600000-0000-0000-0000-0000000000a1', 'aulas@x', jsonb_build_array(pg_temp.ev('mesmo1', '2026-12-04T11:00:00-03:00')), 't1', true);
select gcal_ingest('17600000-0000-0000-0000-0000000000a1', 'pessoal@x', jsonb_build_array(pg_temp.ev('mesmo1', '2026-12-04T11:00:00-03:00'),
  pg_temp.ev('outro2', '2026-12-04T15:00:00-03:00')), 't2', true);
reset role;

insert into r select (select count(*) from google_calendar_events where user_id = '17600000-0000-0000-0000-0000000000a1' and event_id = 'mesmo1') = 2,
  'as duas cópias do evento foram lidas';
insert into r select (select count(*) from teacher_class_logs where teacher_id = '17600000-0000-0000-0000-0000000000a1' and class_date = '2026-12-04'
  and start_time = '11:00') = 1, 'o mesmo evento em duas agendas vira UMA aula';
insert into r select (select count(*) from teacher_class_logs where teacher_id = '17600000-0000-0000-0000-0000000000a1' and class_date = '2026-12-04') = 2,
  'evento diferente no mesmo dia continua sendo outra aula';
insert into r select (select count(distinct match_state) = 1 and min(match_state) = 'linked' from google_calendar_events
  where user_id = '17600000-0000-0000-0000-0000000000a1' and event_id = 'mesmo1'), 'as duas cópias ficam ligadas (nenhuma vai para Para conferir)';

-- leitura de novo (sync seguinte) não cria aula nova
set local role service_role;
select gcal_ingest('17600000-0000-0000-0000-0000000000a1', 'pessoal@x', jsonb_build_array(pg_temp.ev('mesmo1', '2026-12-04T11:00:00-03:00')), 't3', false);
select gcal_ingest('17600000-0000-0000-0000-0000000000a1', 'aulas@x', jsonb_build_array(pg_temp.ev('mesmo1', '2026-12-04T11:00:00-03:00')), 't4', false);
reset role;
insert into r select (select count(*) from teacher_class_logs where teacher_id = '17600000-0000-0000-0000-0000000000a1' and start_time = '11:00') = 1,
  'ler as duas agendas de novo não duplica';
insert into r select (select google_event_ref from teacher_class_logs where teacher_id = '17600000-0000-0000-0000-0000000000a1' and start_time = '11:00')
  = (select min(id) from google_calendar_events where user_id = '17600000-0000-0000-0000-0000000000a1' and event_id = 'mesmo1'),
  'a aula continua presa à primeira cópia';

-- 180 (P-116): a agenda da cópia dona deixa de ser lida
create or replace function pg_temp.ev2(id text, s text, st text default 'confirmed') returns jsonb language sql as $$
  select pg_temp.ev(id, s) || jsonb_build_object('status', st) $$;
grant execute on function pg_temp.ev2(text, text, text) to public;
-- com as duas agendas lidas, cancelar só numa cópia não-dona não leva nada à revisão (a dona cuida)
set local role service_role;
select gcal_ingest('17600000-0000-0000-0000-0000000000a1', 'pessoal@x', jsonb_build_array(pg_temp.ev2('outro2', '2026-12-04T15:00:00-03:00', 'cancelled')), 't5', false);
reset role;
insert into r select (select count(*) from teacher_class_logs where teacher_id = '17600000-0000-0000-0000-0000000000a1' and class_date = '2026-12-04') = 2,
  '180: cancelamento nunca apaga aula';
select pg_temp.as_user('17600000-0000-0000-0000-0000000000a1'); set local role authenticated;
select google_calendar_set_source('aulas@x', false, 'all');
reset role;
-- remarcado no Google: só a agenda pessoal é lida agora
set local role service_role;
select gcal_ingest('17600000-0000-0000-0000-0000000000a1', 'pessoal@x', jsonb_build_array(pg_temp.ev('mesmo1', '2026-12-05T09:00:00-03:00')), 't6', false);
reset role;
insert into r select (select count(*) = 1 and min(class_date) = '2026-12-05' and min(start_time) = '09:00' from teacher_class_logs
  where teacher_id = '17600000-0000-0000-0000-0000000000a1' and google_event_ref in (select id from google_calendar_events where event_id = 'mesmo1')),
  '180: remarcação chega pela agenda que ainda é lida (aula muda de dia e hora, sem duplicar)';
insert into r select (select google_event_ref from teacher_class_logs where teacher_id = '17600000-0000-0000-0000-0000000000a1' and class_date = '2026-12-05')
  = (select id from google_calendar_events where user_id = '17600000-0000-0000-0000-0000000000a1' and event_id = 'mesmo1' and calendar_id = 'pessoal@x'),
  '180: a cópia da agenda lida assume a aula';
-- cancelado: a cópia lida vai para revisão (antes virava "ignorado" sem aviso)
set local role service_role;
select gcal_ingest('17600000-0000-0000-0000-0000000000a1', 'aulas@x', jsonb_build_array(pg_temp.ev('mesmo3', '2026-12-08T11:00:00-03:00')), 't7', false);
reset role;
select pg_temp.as_user('17600000-0000-0000-0000-0000000000a1'); set local role authenticated;
select google_calendar_set_source('aulas@x', true, 'all');
reset role;
set local role service_role;
select gcal_ingest('17600000-0000-0000-0000-0000000000a1', 'aulas@x', jsonb_build_array(pg_temp.ev('mesmo3', '2026-12-08T11:00:00-03:00')), 't8', false);
select gcal_ingest('17600000-0000-0000-0000-0000000000a1', 'pessoal@x', jsonb_build_array(pg_temp.ev('mesmo3', '2026-12-08T11:00:00-03:00')), 't9', false);
reset role;
select pg_temp.as_user('17600000-0000-0000-0000-0000000000a1'); set local role authenticated;
select google_calendar_set_source('aulas@x', false, 'all');
reset role;
set local role service_role;
select gcal_ingest('17600000-0000-0000-0000-0000000000a1', 'pessoal@x', jsonb_build_array(pg_temp.ev2('mesmo3', '2026-12-08T11:00:00-03:00', 'cancelled')), 't10', false);
reset role;
insert into r select (select match_state from google_calendar_events where user_id = '17600000-0000-0000-0000-0000000000a1' and event_id = 'mesmo3' and calendar_id = 'pessoal@x') = 'cancelled',
  '180: cancelado com a agenda dona desligada vai para revisão';
insert into r select (select count(*) from teacher_class_logs where teacher_id = '17600000-0000-0000-0000-0000000000a1' and class_date = '2026-12-08') = 1,
  '180: e a aula continua lá (nada se apaga)';

select case when ok then 'ok   ' else 'FALHOU ' end || name from r;
select (select count(*) from r where ok) || '/' || (select count(*) from r) || ' verificações (176)';
rollback;
