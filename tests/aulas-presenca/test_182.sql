-- 182 ("Apagar a aula" de evento cancelado no Google). Transação + ROLLBACK, Postgres local.
begin;
create temp table r(ok boolean, name text) on commit drop;
grant all on r to public;
create temp table v(k text primary key, val text) on commit drop;
grant all on v to public;
create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', coalesce(u, ''), true);
      perform set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true); end $$;
grant execute on function pg_temp.as_user(text) to public;
create or replace function pg_temp.g(key text) returns text language sql as $$ select val from v where k = key $$;
grant execute on function pg_temp.g(text) to public;
create or replace function pg_temp.ev(id text, s text, st text default 'confirmed') returns jsonb language sql as $$
  select jsonb_build_object('id', id, 'title', 'Teo', 'start', s, 'end', (s::timestamptz + interval '1 hour')::text, 'time_zone', 'America/Sao_Paulo',
                            'all_day', false, 'status', st, 'attendees', '[{"email":"teo182@x.invalid"}]'::jsonb) $$;
grant execute on function pg_temp.ev(text, text, text) to public;

insert into auth.users(id, email) values ('18200000-0000-0000-0000-0000000000a9','t182b@x.invalid'), ('18200000-0000-0000-0000-0000000000b9','teo182@x.invalid'),
 ('18200000-0000-0000-0000-0000000000c9','outra182@x.invalid');
insert into profiles(user_id, display_name) values ('18200000-0000-0000-0000-0000000000a9','Prof'), ('18200000-0000-0000-0000-0000000000b9','Teo'),
 ('18200000-0000-0000-0000-0000000000c9','Outra') on conflict (user_id) do nothing;
insert into account_roles(user_id, role) values ('18200000-0000-0000-0000-0000000000a9','teacher'), ('18200000-0000-0000-0000-0000000000c9','teacher');
insert into teacher_students(teacher_id, student_id, language_app_key, status) values ('18200000-0000-0000-0000-0000000000a9','18200000-0000-0000-0000-0000000000b9','frances','active');
set local role service_role;
select gcal_save_connection('18200000-0000-0000-0000-0000000000a9', 'p@gmail.invalid', 'rf', 'calendar.readonly', '[{"id":"c@x","summary":"Aulas","primary":true}]');
reset role;
select pg_temp.as_user('18200000-0000-0000-0000-0000000000a9'); set local role authenticated;
select google_calendar_set_source('c@x', true, 'all');
reset role;
set local role service_role;
select gcal_ingest('18200000-0000-0000-0000-0000000000a9', 'c@x', jsonb_build_array(pg_temp.ev('a1', '2026-11-20T18:00:00-03:00'), pg_temp.ev('a2', '2026-11-27T18:00:00-03:00'),
  pg_temp.ev('a3', '2026-12-04T18:00:00-03:00'), pg_temp.ev('a4', '2026-12-11T18:00:00-03:00')), 't1', true);
reset role;
insert into v select event_id, id::text from google_calendar_events where user_id = '18200000-0000-0000-0000-0000000000a9';
-- a2 tem assunto; a3 está ligada a uma linha do Notion (simulada pela coluna notion_page_ref)
update teacher_class_logs set topic = 'Aula 9' where google_event_ref = pg_temp.g('a2')::bigint;
insert into notion_pages(user_id, page_id, match_state) values ('18200000-0000-0000-0000-0000000000a9', 'pag182', 'linked');
update teacher_class_logs set notion_page_ref = (select id from notion_pages where page_id = 'pag182') where google_event_ref = pg_temp.g('a3')::bigint;
-- cancelados no Google (feriado, remarcada)
set local role service_role;
select gcal_ingest('18200000-0000-0000-0000-0000000000a9', 'c@x', jsonb_build_array(pg_temp.ev('a1', '2026-11-20T18:00:00-03:00', 'cancelled'),
  pg_temp.ev('a2', '2026-11-27T18:00:00-03:00', 'cancelled'), pg_temp.ev('a3', '2026-12-04T18:00:00-03:00', 'cancelled')), 't2', false);
reset role;
insert into r select (select count(*) from google_calendar_events where user_id = '18200000-0000-0000-0000-0000000000a9' and match_state = 'cancelled') = 3,
  'os 3 cancelados vão para Para conferir';

select pg_temp.as_user('18200000-0000-0000-0000-0000000000c9'); set local role authenticated;
insert into v values ('X', (select google_calendar_delete_lesson(pg_temp.g('a1')::bigint) ->> 'error'));
reset role;
insert into r select pg_temp.g('X') = 'not_found', 'outra professora não apaga';

select pg_temp.as_user('18200000-0000-0000-0000-0000000000a9'); set local role authenticated;
insert into v values ('R1', (select google_calendar_delete_lesson(pg_temp.g('a1')::bigint)::text));
insert into v values ('R2', (select google_calendar_delete_lesson(pg_temp.g('a2')::bigint)::text));
insert into v values ('R2B', (select google_calendar_delete_lesson(pg_temp.g('a2')::bigint, true)::text));
insert into v values ('R3', (select google_calendar_delete_lesson(pg_temp.g('a3')::bigint)::text));
insert into v values ('R3B', (select google_calendar_delete_lesson(pg_temp.g('a3')::bigint, true)::text));
insert into v values ('R4', (select google_calendar_delete_lesson(pg_temp.g('a4')::bigint)::text));
reset role;
insert into r select (pg_temp.g('R1')::jsonb ->> 'deleted')::boolean and not exists (select 1 from teacher_class_logs where class_date = '2026-11-20' and teacher_id = '18200000-0000-0000-0000-0000000000a9'),
  'aula vazia de evento cancelado: apagada';
insert into r select (select match_state from google_calendar_events where id = pg_temp.g('a1')::bigint) = 'ignored', 'o evento sai de Para conferir';
insert into r select (pg_temp.g('R2')::jsonb ->> 'needs_confirm')::boolean, 'aula com assunto: pede confirmação antes';
insert into r select (pg_temp.g('R2B')::jsonb ->> 'deleted')::boolean and not exists (select 1 from teacher_class_logs where class_date = '2026-11-27' and teacher_id = '18200000-0000-0000-0000-0000000000a9'),
  'confirmado: apagada';
insert into r select (pg_temp.g('R3')::jsonb ->> 'needs_confirm')::boolean, 'aula ligada ao Notion: pede confirmação antes';
insert into r select (pg_temp.g('R3B')::jsonb ->> 'deleted')::boolean
  and (select discarded_at is not null and class_log_id is null from notion_pages where page_id = 'pag182'),
  'confirmado: apagada e a linha do Notion fica descartada (não recria a aula)';
insert into r select pg_temp.g('R4')::jsonb ->> 'error' = 'not_cancelled' and exists (select 1 from teacher_class_logs where class_date = '2026-12-11' and teacher_id = '18200000-0000-0000-0000-0000000000a9'),
  'evento que não foi cancelado: nada apagado';
insert into r select not has_function_privilege('anon', 'public.google_calendar_delete_lesson(bigint, boolean)', 'execute'), 'fechada para quem não entrou';

select case when ok then 'ok   ' else 'FALHOU ' end || name from r;
select (select count(*) from r where ok) || '/' || (select count(*) from r) || ' verificações (182)';
rollback;
