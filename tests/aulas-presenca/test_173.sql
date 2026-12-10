-- 173 (cadastro de alunos na aba Alunos: link da ficha, roster, reler o que espera). Transação + ROLLBACK, Postgres local.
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
create or replace function pg_temp.ev(id text, title text, s text) returns jsonb language sql as $$
  select jsonb_build_object('id', id, 'title', title, 'start', s, 'end', (s::timestamptz + interval '1 hour')::text, 'time_zone', 'America/Sao_Paulo',
                            'all_day', false, 'status', 'confirmed', 'attendees', '[]'::jsonb) $$;
grant execute on function pg_temp.ev(text, text, text) to public;

insert into auth.users(id, email) values ('17300000-0000-0000-0000-0000000000a1','t173@x.invalid'),
 ('17300000-0000-0000-0000-0000000000b1','teo173@x.invalid'), ('17300000-0000-0000-0000-0000000000c1','outra173@x.invalid');
insert into profiles(user_id, username, display_name) values ('17300000-0000-0000-0000-0000000000a1','prof173','Prof'),
 ('17300000-0000-0000-0000-0000000000b1','teo173','Teodoro'), ('17300000-0000-0000-0000-0000000000c1','outra173','Outra')
 on conflict (user_id) do update set username = excluded.username, display_name = excluded.display_name;
insert into account_roles(user_id, role) values ('17300000-0000-0000-0000-0000000000a1','teacher');
insert into permission_catalog(key, kind, label_pt) values ('review_bank', 'bool', 'Banco') on conflict do nothing;
insert into role_permissions(role, permission_key, enabled) values ('teacher', 'review_bank', true) on conflict (role, permission_key) do update set enabled = true;
insert into v values ('T','17300000-0000-0000-0000-0000000000a1'), ('M','17300000-0000-0000-0000-0000000000b1'), ('O','17300000-0000-0000-0000-0000000000c1');

-- Eventos do Google do "Teodoro" antes da ficha existir: ficam para revisar
set local role service_role;
select gcal_save_connection(pg_temp.g('T')::uuid, 'p@gmail.invalid', 'rf', 'calendar.readonly', '[{"id":"c@x","summary":"Aulas","primary":true}]');
reset role;
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
select google_calendar_set_source('c@x', true, 'all');
-- 1) a professora cadastra a ficha pela aba Alunos (insert direto, como a tela faz) e relê o que espera
insert into review_bank_students(teacher_id, name, language_app_key, reference_language, agenda_names)
values (pg_temp.g('T')::uuid, 'Teodoro', 'portugues', 'en', array['Teodoro']);
reset role;
insert into v select 'F', id::text from review_bank_students where name = 'Teodoro' and teacher_id = pg_temp.g('T')::uuid;
set local role service_role;
select gcal_ingest(pg_temp.g('T')::uuid, 'c@x', jsonb_build_array(
  pg_temp.ev('m1', 'Teodoro - Prof. Brune', '2026-11-20T10:00:00-03:00'), pg_temp.ev('m2', 'Teodoro', '2026-11-27T10:00:00-03:00')), 't1', true);
reset role;
insert into r select (select count(*) from google_calendar_events where user_id = pg_temp.g('T')::uuid and match_state = 'no_account' and bank_student_id = pg_temp.g('F')::uuid) = 2,
  'eventos com o nome da ficha esperam a conta';

select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
insert into v values ('RF', (select teacher_refresh_waiting()::text));
insert into v values ('ROS', (select teacher_roster()::text));
insert into v values ('L1', (select teacher_card_invite_link(pg_temp.g('F')::uuid)::text));
insert into v values ('L2', (select teacher_card_invite_link(pg_temp.g('F')::uuid)::text));
insert into v values ('G1', (select teacher_invite_link('portugues')::text));
reset role;
insert into r select (pg_temp.g('RF')::jsonb ->> 'ok')::boolean, 'reler o que espera funciona';
insert into r select exists (select 1 from jsonb_array_elements(pg_temp.g('ROS')::jsonb -> 'data') e
  where e ->> 'name' = 'Teodoro' and (e ->> 'waiting_google')::int = 2 and (e ->> 'linked_student_id') is null), 'roster: ficha com 2 eventos esperando a conta';
insert into r select pg_temp.g('L1')::jsonb ->> 'code' = pg_temp.g('L2')::jsonb ->> 'code' and pg_temp.g('G1')::jsonb ->> 'code' <> pg_temp.g('L1')::jsonb ->> 'code',
  'link da ficha é único e convive com o link geral do idioma';

-- 2) outra professora não gera link da ficha
select pg_temp.as_user(pg_temp.g('O')); set local role authenticated;
insert into v values ('LX', (select teacher_card_invite_link(pg_temp.g('F')::uuid)::text));
reset role;
insert into r select pg_temp.g('LX')::jsonb ->> 'error' in ('not_authorized', 'not_found'), 'só a dona da ficha gera o link';

-- 3) o Teodoro aceita o link: vínculo ativo, ficha ligada, eventos viram aulas, link deixa de valer
select pg_temp.as_user(pg_temp.g('M')); set local role authenticated;
insert into v values ('AC', (select accept_invite_code(pg_temp.g('L1')::jsonb ->> 'code')::text));
reset role;
insert into r select (pg_temp.g('AC')::jsonb ->> 'card_linked')::boolean
  and exists (select 1 from teacher_students where teacher_id = pg_temp.g('T')::uuid and student_id = pg_temp.g('M')::uuid and status = 'active' and language_app_key = 'portugues')
  and (select linked_student_id from review_bank_students where id = pg_temp.g('F')::uuid) = pg_temp.g('M')::uuid,
  'aceitar o link da ficha liga a conta à ficha';
insert into r select (select count(*) from teacher_class_logs where teacher_id = pg_temp.g('T')::uuid and student_id = pg_temp.g('M')::uuid and google_event_ref is not null) = 2,
  'os 2 eventos que esperavam viram aulas dele';
insert into r select (select revoked_at is not null from teacher_invite_codes where code = pg_temp.g('L1')::jsonb ->> 'code')
  and (select revoked_at is null from teacher_invite_codes where code = pg_temp.g('G1')::jsonb ->> 'code'), 'link da ficha é de uso único; o geral continua';

-- 4) o link geral continua funcionando como antes (sem ficha)
select pg_temp.as_user(pg_temp.g('O')); set local role authenticated;
insert into v values ('AG', (select accept_invite_code(pg_temp.g('G1')::jsonb ->> 'code')::text));
reset role;
insert into r select pg_temp.g('AG')::jsonb ->> 'status' = 'active' and not (pg_temp.g('AG')::jsonb ->> 'card_linked')::boolean, 'link geral aceita como antes, sem ficha';
insert into r select not has_function_privilege('anon', 'teacher_roster()', 'execute') and not has_function_privilege('authenticated', '_teacher_reread_waiting(uuid)', 'execute'),
  'funções fechadas para quem não deve';

select case when ok then 'ok   ' else 'FALHOU ' end || name from r;
select (select count(*) from r where ok) || '/' || (select count(*) from r) || ' verificações (173)';
rollback;
