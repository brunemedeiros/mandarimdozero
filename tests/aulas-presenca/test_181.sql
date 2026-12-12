-- 181 (P-128 e P-131 da revisão diária de 2026-12-10). Transação + ROLLBACK, Postgres local. A P-120 (trava) está no _gcal_materialize.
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

insert into auth.users(id, email) values ('18100000-0000-0000-0000-0000000000a1','t181@x.invalid'), ('18100000-0000-0000-0000-0000000000b1','lia181@x.invalid');
insert into profiles(user_id, username, display_name) values ('18100000-0000-0000-0000-0000000000a1','prof181','Prof'), ('18100000-0000-0000-0000-0000000000b1','lia181','Lia Souza')
 on conflict (user_id) do update set username = excluded.username, display_name = excluded.display_name;
insert into account_roles(user_id, role) values ('18100000-0000-0000-0000-0000000000a1','teacher');
insert into permission_catalog(key, kind, label_pt) values ('review_bank', 'bool', 'Banco') on conflict do nothing;
insert into role_permissions(role, permission_key, enabled) values ('teacher', 'review_bank', true) on conflict (role, permission_key) do update set enabled = true;
-- a Lia já tem vínculo antigo removido e uma ficha ligada à conta; e existe uma 2ª ficha "Lia" sem conta (cadastrada de novo)
insert into teacher_students(teacher_id, student_id, language_app_key, status) values
 ('18100000-0000-0000-0000-0000000000a1','18100000-0000-0000-0000-0000000000b1','portugues','removed');
insert into review_bank_students(teacher_id, name, language_app_key, reference_language, linked_student_id) values
 ('18100000-0000-0000-0000-0000000000a1', 'Lia (antiga)', 'portugues', 'en', '18100000-0000-0000-0000-0000000000b1');
insert into review_bank_students(teacher_id, name, language_app_key, reference_language) values
 ('18100000-0000-0000-0000-0000000000a1', 'Lia', 'portugues', 'en');
insert into v select 'F', id::text from review_bank_students where name = 'Lia' and teacher_id = '18100000-0000-0000-0000-0000000000a1';

select pg_temp.as_user('18100000-0000-0000-0000-0000000000a1'); set local role authenticated;
insert into v values ('CODE', (select teacher_card_invite_link(pg_temp.g('F')::uuid) ->> 'code'));
reset role;
select pg_temp.as_user('18100000-0000-0000-0000-0000000000b1'); set local role authenticated;
insert into v values ('ACC', (select accept_invite_code(pg_temp.g('CODE'))::text));
reset role;
insert into r select (pg_temp.g('ACC')::jsonb ->> 'card_conflict')::boolean and not (pg_temp.g('ACC')::jsonb ->> 'card_linked')::boolean,
  'P-128: conta já em outra ficha: vínculo feito, ficha não ligada e o aceite avisa (card_conflict)';
select pg_temp.as_user('18100000-0000-0000-0000-0000000000a1'); set local role authenticated;
insert into v values ('ROS', (select (select e from jsonb_array_elements(teacher_roster() -> 'data') e where e ->> 'id' = pg_temp.g('F'))::text));
reset role;
insert into r select (pg_temp.g('ROS')::jsonb -> 'invite_conflict' ->> 'name') = 'Lia Souza', 'P-128: a ficha mostra quem usou o link (para juntar as fichas)';
insert into r select (select used_by from teacher_invite_codes where code = pg_temp.g('CODE')) = '18100000-0000-0000-0000-0000000000b1', 'P-128: o link guarda quem usou';

-- P-131: sem a permissão review_bank, nada responde
update role_permissions set enabled = false where role = 'teacher' and permission_key = 'review_bank';
select pg_temp.as_user('18100000-0000-0000-0000-0000000000a1'); set local role authenticated;
insert into v values ('NP1', (select teacher_roster() ->> 'error'));
insert into v values ('NP2', (select teacher_card_invite_link(pg_temp.g('F')::uuid) ->> 'error'));
insert into v values ('NP3', (select teacher_refresh_waiting() ->> 'error'));
reset role;
insert into r select pg_temp.g('NP1') = 'not_authorized' and pg_temp.g('NP2') = 'not_authorized' and pg_temp.g('NP3') = 'not_authorized',
  'P-131: roster, link da ficha e reler exigem a permissão do Banco';

select case when ok then 'ok   ' else 'FALHOU ' end || name from r;
select (select count(*) from r where ok) || '/' || (select count(*) from r) || ' verificações (181)';
rollback;
