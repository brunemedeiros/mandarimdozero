-- 183 (P-140, P-141, P-149 da revisão diária de 2026-12-14). Transação + ROLLBACK, Postgres local. Nomes inventados.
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
create or replace function pg_temp.ros(ficha text) returns jsonb language sql as $$
  select e from jsonb_array_elements(teacher_roster() -> 'data') e where e ->> 'id' = ficha $$;
grant execute on function pg_temp.ros(text) to public;

insert into auth.users(id, email) values ('18300000-0000-0000-0000-0000000000a1','t183@x.invalid'), ('18300000-0000-0000-0000-0000000000a2','t183b@x.invalid'),
  ('18300000-0000-0000-0000-0000000000b1','nina183@x.invalid'), ('18300000-0000-0000-0000-0000000000c1','theo183@x.invalid');
insert into profiles(user_id, username, display_name) values ('18300000-0000-0000-0000-0000000000a1','prof183','Prof'), ('18300000-0000-0000-0000-0000000000a2','prof183b','Prof B'),
  ('18300000-0000-0000-0000-0000000000b1','nina183','Nina Prado'), ('18300000-0000-0000-0000-0000000000c1','theo183','Theo Lins')
 on conflict (user_id) do update set username = excluded.username, display_name = excluded.display_name;
insert into account_roles(user_id, role) values ('18300000-0000-0000-0000-0000000000a1','teacher'), ('18300000-0000-0000-0000-0000000000a2','teacher');
insert into permission_catalog(key, kind, label_pt) values ('review_bank', 'bool', 'Banco') on conflict do nothing;
insert into role_permissions(role, permission_key, enabled) values ('teacher', 'review_bank', true) on conflict (role, permission_key) do update set enabled = true;
insert into review_bank_students(teacher_id, name, language_app_key, reference_language) values
 ('18300000-0000-0000-0000-0000000000a1', 'Nina', 'portugues', 'en'), ('18300000-0000-0000-0000-0000000000a1', 'Theo', 'portugues', 'en');
insert into review_bank_students(teacher_id, name, language_app_key, reference_language, linked_student_id) values
 ('18300000-0000-0000-0000-0000000000a1', 'Theo (antiga)', 'portugues', 'en', '18300000-0000-0000-0000-0000000000c1');
insert into v select 'N', id::text from review_bank_students where name = 'Nina' and teacher_id = '18300000-0000-0000-0000-0000000000a1';
insert into v select 'T', id::text from review_bank_students where name = 'Theo' and teacher_id = '18300000-0000-0000-0000-0000000000a1';
insert into v select 'TA', id::text from review_bank_students where name = 'Theo (antiga)';

-- P-140: Nina aceita o link da própria ficha (ligação certa) e depois a professora desvincula: nada de aviso.
select pg_temp.as_user('18300000-0000-0000-0000-0000000000a1'); set local role authenticated;
insert into v values ('CN', (select teacher_card_invite_link(pg_temp.g('N')::uuid) ->> 'code'));
insert into v values ('CT', (select teacher_card_invite_link(pg_temp.g('T')::uuid) ->> 'code'));
reset role;
select pg_temp.as_user('18300000-0000-0000-0000-0000000000b1'); set local role authenticated;
insert into v values ('AN', (select accept_invite_code(pg_temp.g('CN'))::text));
reset role;
insert into r select (pg_temp.g('AN')::jsonb ->> 'card_linked')::boolean, 'P-140: link da própria ficha liga a conta';
update review_bank_students set linked_student_id = null where id = pg_temp.g('N')::uuid;   -- "Desvincular"
select pg_temp.as_user('18300000-0000-0000-0000-0000000000a1'); set local role authenticated;
insert into v values ('RN', (select pg_temp.ros(pg_temp.g('N'))::text));
reset role;
insert into r select pg_temp.g('RN') is not null and (pg_temp.g('RN')::jsonb -> 'invite_conflict') = 'null'::jsonb,
  'P-140: depois de desvincular, a ficha volta sem o aviso falso';

-- P-141: Theo já está na ficha "Theo (antiga)" e usa o link da ficha "Theo": aviso com a outra ficha.
select pg_temp.as_user('18300000-0000-0000-0000-0000000000c1'); set local role authenticated;
insert into v values ('AT', (select accept_invite_code(pg_temp.g('CT'))::text));
reset role;
select pg_temp.as_user('18300000-0000-0000-0000-0000000000a1'); set local role authenticated;
insert into v values ('RT', (select pg_temp.ros(pg_temp.g('T'))::text));
reset role;
insert into r select (pg_temp.g('RT')::jsonb -> 'invite_conflict' ->> 'other_id') = pg_temp.g('TA')
  and (pg_temp.g('RT')::jsonb -> 'invite_conflict' ->> 'other_name') = 'Theo (antiga)'
  and (pg_temp.g('RT')::jsonb -> 'invite_conflict' ->> 'name') = 'Theo Lins', 'P-141: o aviso traz a outra ficha (para juntar)';

-- Dispensar: outra professora não consegue; a dona consegue, e o aviso some.
select pg_temp.as_user('18300000-0000-0000-0000-0000000000a2'); set local role authenticated;
insert into v values ('D2', (select teacher_invite_conflict_dismiss(pg_temp.g('T')::uuid) ->> 'error'));
reset role;
insert into r select pg_temp.g('D2') = 'not_found', 'P-141: outra professora não dispensa o aviso';
select pg_temp.as_user(null); set local role anon;
insert into v values ('D0', (select has_function_privilege('anon', 'public.teacher_invite_conflict_dismiss(uuid)', 'execute')::text));
reset role;
insert into r select pg_temp.g('D0') = 'false', 'P-141: sem login não executa';
select pg_temp.as_user('18300000-0000-0000-0000-0000000000a1'); set local role authenticated;
insert into v values ('D1', (select teacher_invite_conflict_dismiss(pg_temp.g('T')::uuid)::text));
insert into v values ('RT2', (select pg_temp.ros(pg_temp.g('T'))::text));
reset role;
insert into r select (pg_temp.g('D1')::jsonb ->> 'cleared')::int = 1 and (pg_temp.g('RT2')::jsonb -> 'invite_conflict') = 'null'::jsonb,
  'P-141: "Não é a mesma pessoa" tira o aviso';

-- P-149: gcal_ingest percorre os eventos na ordem do id.
insert into r select pg_get_functiondef('public.gcal_ingest(uuid, text, jsonb, text, boolean)'::regprocedure) like '%order by value ->> ''id''%',
  'P-149: gcal_ingest em ordem do id do evento';

select case when ok then 'ok   ' else 'FALHOU ' end || name from r;
select (select count(*) from r where ok) || '/' || (select count(*) from r) || ' verificações (183)';
rollback;
