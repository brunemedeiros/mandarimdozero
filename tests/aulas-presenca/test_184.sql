-- 184 (P-174, P-175, P-161, P-162 da revisão diária de 2026-12-16). Transação + ROLLBACK, Postgres local. Nomes inventados.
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
                            'all_day', false, 'status', st, 'attendees', '[{"email":"teo184@x.invalid"}]'::jsonb) $$;
grant execute on function pg_temp.ev(text, text, text) to public;

insert into auth.users(id, email) values ('18400000-0000-0000-0000-0000000000a1','t184@x.invalid'), ('18400000-0000-0000-0000-0000000000b1','teo184@x.invalid'),
 ('18400000-0000-0000-0000-0000000000c1','ivo184@x.invalid');
insert into profiles(user_id, display_name) values ('18400000-0000-0000-0000-0000000000a1','Prof'), ('18400000-0000-0000-0000-0000000000b1','Teo'),
 ('18400000-0000-0000-0000-0000000000c1','Ivo Lins') on conflict (user_id) do nothing;
insert into account_roles(user_id, role) values ('18400000-0000-0000-0000-0000000000a1','teacher');
insert into permission_catalog(key, kind, label_pt) values ('review_bank', 'bool', 'Banco') on conflict do nothing;
insert into role_permissions(role, permission_key, enabled) values ('teacher', 'review_bank', true) on conflict (role, permission_key) do update set enabled = true;
insert into teacher_students(teacher_id, student_id, language_app_key, status) values ('18400000-0000-0000-0000-0000000000a1','18400000-0000-0000-0000-0000000000b1','frances','active');

-- duas agendas lidas
set local role service_role;
select gcal_save_connection('18400000-0000-0000-0000-0000000000a1', 'p@gmail.invalid', 'rf', 'calendar.readonly',
  '[{"id":"c@x","summary":"Aulas","primary":true},{"id":"d@x","summary":"Trabalho","primary":false}]');
reset role;
select pg_temp.as_user('18400000-0000-0000-0000-0000000000a1'); set local role authenticated;
select google_calendar_set_source('c@x', true, 'all');
select google_calendar_set_source('d@x', true, 'all');
reset role;
set local role service_role;
select gcal_ingest('18400000-0000-0000-0000-0000000000a1', 'c@x', jsonb_build_array(pg_temp.ev('b1', '2026-12-01T18:00:00-03:00'), pg_temp.ev('b2', '2026-12-02T18:00:00-03:00')), 't1', true);
select gcal_ingest('18400000-0000-0000-0000-0000000000a1', 'd@x', jsonb_build_array(pg_temp.ev('b1', '2026-12-01T18:00:00-03:00')), 't1', true);
-- b1 cancelado só na agenda c@x (continua na d@x); b2 cancelado
select gcal_ingest('18400000-0000-0000-0000-0000000000a1', 'c@x', jsonb_build_array(pg_temp.ev('b1', '2026-12-01T18:00:00-03:00', 'cancelled'),
  pg_temp.ev('b2', '2026-12-02T18:00:00-03:00', 'cancelled')), 't2', false);
reset role;
insert into v select calendar_id || ':' || event_id, id::text from google_calendar_events where user_id = '18400000-0000-0000-0000-0000000000a1';
insert into r select (select count(*) from teacher_class_logs where teacher_id = '18400000-0000-0000-0000-0000000000a1' and class_date = '2026-12-01') = 1,
  'base: o evento nas duas agendas é uma aula só';

-- P-161
select pg_temp.as_user('18400000-0000-0000-0000-0000000000a1'); set local role authenticated;
insert into v values ('P161', (select google_calendar_delete_lesson(pg_temp.g('c@x:b1')::bigint, true)::text));
reset role;
insert into r select pg_temp.g('P161')::jsonb ->> 'error' = 'other_copy_active'
  and exists (select 1 from teacher_class_logs where teacher_id = '18400000-0000-0000-0000-0000000000a1' and class_date = '2026-12-01'),
  'P-161: evento ainda ativo em outra agenda lida: a aula não se apaga, nem confirmando';
select pg_temp.as_user('18400000-0000-0000-0000-0000000000a1'); set local role authenticated;
select google_calendar_set_source('d@x', false, 'all');
insert into v values ('P161B', (select google_calendar_delete_lesson(pg_temp.g('c@x:b1')::bigint, true)::text));
reset role;
insert into r select (pg_temp.g('P161B')::jsonb ->> 'deleted')::boolean, 'P-161: com a outra agenda desligada, apaga';

-- P-162: aula vazia com comentário de aluna no aviso do Mural
insert into v select 'L2', id::text from teacher_class_logs where teacher_id = '18400000-0000-0000-0000-0000000000a1' and class_date = '2026-12-02';
insert into mural_posts (teacher_id, language_app_key, student_id, author_id, body, kind, ref_id)
  select '18400000-0000-0000-0000-0000000000a1', 'frances', '18400000-0000-0000-0000-0000000000b1', '18400000-0000-0000-0000-0000000000a1', 'aula', 'lesson', pg_temp.g('L2')::bigint
  where not exists (select 1 from mural_posts where kind = 'lesson' and ref_id = pg_temp.g('L2')::bigint);
insert into mural_comments (post_id, author_id, body)
  select id, '18400000-0000-0000-0000-0000000000b1', 'Obrigada!' from mural_posts where kind = 'lesson' and ref_id = pg_temp.g('L2')::bigint;
select pg_temp.as_user('18400000-0000-0000-0000-0000000000a1'); set local role authenticated;
insert into v values ('P162', (select google_calendar_delete_lesson(pg_temp.g('c@x:b2')::bigint)::text));
reset role;
insert into r select (pg_temp.g('P162')::jsonb ->> 'needs_confirm')::boolean and (pg_temp.g('P162')::jsonb ->> 'comments')::int = 1
  and coalesce(pg_temp.g('P162')::jsonb ->> 'has_content', 'false') = 'false'   -- 187 (P-184): só o comentário, nada registrado
  and exists (select 1 from teacher_class_logs where id = pg_temp.g('L2')::bigint), 'P-162: aula vazia com comentário no Mural pede confirmação';
select pg_temp.as_user('18400000-0000-0000-0000-0000000000a1'); set local role authenticated;
insert into v values ('P162B', (select google_calendar_delete_lesson(pg_temp.g('c@x:b2')::bigint, true)::text));
reset role;
insert into r select (pg_temp.g('P162B')::jsonb ->> 'deleted')::boolean
  and not exists (select 1 from mural_posts where kind = 'lesson' and ref_id = pg_temp.g('L2')::bigint)
  and not exists (select 1 from mural_comments c where c.author_id = '18400000-0000-0000-0000-0000000000b1' and c.body = 'Obrigada!'),
  'P-162: confirmado: aula, aviso e comentário saem juntos (nada órfão)';

-- P-175: juntar ficha sem conta que tem aula guardada (138) com a ficha da conta
insert into review_bank_students(teacher_id, name, language_app_key, reference_language) values ('18400000-0000-0000-0000-0000000000a1', 'Ivo', 'frances', 'pt');
insert into review_bank_students(teacher_id, name, language_app_key, reference_language, linked_student_id)
  values ('18400000-0000-0000-0000-0000000000a1', 'Ivo Lins', 'frances', 'pt', '18400000-0000-0000-0000-0000000000c1');
insert into v select 'SRC', id::text from review_bank_students where name = 'Ivo' and teacher_id = '18400000-0000-0000-0000-0000000000a1';
insert into v select 'DST', id::text from review_bank_students where name = 'Ivo Lins';
insert into teacher_class_logs (teacher_id, bank_student_id, language_app_key, class_date, topic)
  values ('18400000-0000-0000-0000-0000000000a1', pg_temp.g('SRC')::uuid, 'frances', '2026-11-30', 'Aula guardada');
select pg_temp.as_user('18400000-0000-0000-0000-0000000000a1'); set local role authenticated;
insert into v values ('M0', (select merge_review_bank_students(pg_temp.g('SRC')::uuid, pg_temp.g('DST')::uuid, true)::text));
insert into v values ('M1', (select merge_review_bank_students(pg_temp.g('SRC')::uuid, pg_temp.g('DST')::uuid, false)::text));
reset role;
insert into r select (pg_temp.g('M0')::jsonb ->> 'lessons_moved')::int = 1, 'P-175: o ensaio do Juntar conta a aula guardada';
insert into r select (pg_temp.g('M1')::jsonb ->> 'blocked') is null
  and not exists (select 1 from review_bank_students where id = pg_temp.g('SRC')::uuid)
  -- a partir da 187 (P-183) a ficha que fica tem conta, então a aula passa a ser da conta; até a 184, da ficha que fica
  and exists (select 1 from teacher_class_logs where topic = 'Aula guardada' and teacher_id = '18400000-0000-0000-0000-0000000000a1'
               and (bank_student_id = pg_temp.g('DST')::uuid or (student_id = (select linked_student_id from review_bank_students where id = pg_temp.g('DST')::uuid) and bank_student_id is null))),
  'P-175: juntar funciona e a aula passa para a ficha que fica (ou para a conta dela, desde a 187)';

-- P-174
insert into r select pg_get_functiondef('public.gcal_retry_waiting(uuid)'::regprocedure) like '%order by event_id, id%', 'P-174: gcal_retry_waiting em ordem do id do evento';

-- P-186 (a): ordem REAL da releitura: eventos "para revisar" gravados fora de ordem são relidos na ordem do id.
set local role service_role;
select pg_temp.as_user(null);
select gcal_ingest('18400000-0000-0000-0000-0000000000a1', 'c@x', jsonb_build_array(
  jsonb_build_object('id', 'zz9', 'title', 'Fulano Z', 'start', '2026-12-20T10:00:00-03:00', 'end', '2026-12-20T11:00:00-03:00', 'all_day', false, 'status', 'confirmed', 'attendees', '[{"email":"z@x.invalid"}]'::jsonb),
  jsonb_build_object('id', 'aa1', 'title', 'Fulano A', 'start', '2026-12-21T10:00:00-03:00', 'end', '2026-12-21T11:00:00-03:00', 'all_day', false, 'status', 'confirmed', 'attendees', '[{"email":"a@x.invalid"}]'::jsonb),
  jsonb_build_object('id', 'mm5', 'title', 'Fulano M', 'start', '2026-12-22T10:00:00-03:00', 'end', '2026-12-22T11:00:00-03:00', 'all_day', false, 'status', 'confirmed', 'attendees', '[{"email":"m@x.invalid"}]'::jsonb)), 't3', false);
reset role;
create temp table ordem(n serial, ev text) on commit drop;
grant all on ordem to public; grant all on sequence ordem_n_seq to public;
create or replace function pg_temp.anota() returns trigger language plpgsql as $$ begin insert into pg_temp.ordem(ev) values (new.event_id); return new; end $$;
create trigger t184_ordem after update on google_calendar_events for each row when (new.event_id in ('zz9', 'aa1', 'mm5')) execute function pg_temp.anota();
insert into v values ('RV', (select string_agg(event_id, ',') from google_calendar_events where user_id = '18400000-0000-0000-0000-0000000000a1' and event_id in ('zz9','aa1','mm5') and match_state = 'review'));
select gcal_retry_waiting('18400000-0000-0000-0000-0000000000a1');
drop trigger t184_ordem on google_calendar_events;
insert into r select (select string_agg(ev, ',' order by n) from (select distinct on (ev) ev, n from ordem order by ev, n) x) = 'aa1,mm5,zz9',
  'P-186: a releitura percorre os eventos na ordem do id (aa1, mm5, zz9), não na ordem em que entraram';

-- P-186 (b): apagar uma aula não mexe no aviso do Mural de OUTRA aula.
set local role service_role;
select gcal_ingest('18400000-0000-0000-0000-0000000000a1', 'c@x', jsonb_build_array(pg_temp.ev('b3', '2026-12-03T18:00:00-03:00'), pg_temp.ev('b4', '2026-12-04T18:00:00-03:00')), 't4', false);
select gcal_ingest('18400000-0000-0000-0000-0000000000a1', 'c@x', jsonb_build_array(pg_temp.ev('b3', '2026-12-03T18:00:00-03:00', 'cancelled')), 't5', false);
reset role;
insert into v select 'L3', id::text from teacher_class_logs where teacher_id = '18400000-0000-0000-0000-0000000000a1' and class_date = '2026-12-03';
insert into v select 'L4', id::text from teacher_class_logs where teacher_id = '18400000-0000-0000-0000-0000000000a1' and class_date = '2026-12-04';
insert into mural_posts (teacher_id, language_app_key, student_id, author_id, body, kind, ref_id)
  select '18400000-0000-0000-0000-0000000000a1', 'frances', '18400000-0000-0000-0000-0000000000b1', '18400000-0000-0000-0000-0000000000a1', 'aula 4', 'lesson', pg_temp.g('L4')::bigint
  where not exists (select 1 from mural_posts where kind = 'lesson' and ref_id = pg_temp.g('L4')::bigint);
insert into mural_comments (post_id, author_id, body)
  select id, '18400000-0000-0000-0000-0000000000b1', 'Até quinta!' from mural_posts where kind = 'lesson' and ref_id = pg_temp.g('L4')::bigint;
insert into v select 'C4', id::text from mural_posts where kind = 'lesson' and ref_id = pg_temp.g('L4')::bigint;
insert into v select 'E3', id::text from google_calendar_events where user_id = '18400000-0000-0000-0000-0000000000a1' and calendar_id = 'c@x' and event_id = 'b3';
select pg_temp.as_user('18400000-0000-0000-0000-0000000000a1'); set local role authenticated;
insert into v values ('D3', (select google_calendar_delete_lesson(pg_temp.g('E3')::bigint, true)::text));
reset role;
insert into r select (pg_temp.g('D3')::jsonb ->> 'deleted')::boolean
  and exists (select 1 from mural_posts where id = pg_temp.g('C4')::bigint)
  and exists (select 1 from mural_comments where post_id = pg_temp.g('C4')::bigint and body = 'Até quinta!')
  and exists (select 1 from teacher_class_logs where id = pg_temp.g('L4')::bigint),
  'P-186: apagar a aula de 03/12 deixa intactos a aula de 04/12, o aviso dela e o comentário';

select case when ok then 'ok   ' else 'FALHOU ' end || name from r;
select (select count(*) from r where ok) || '/' || (select count(*) from r) || ' verificações (184)';
rollback;
