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

insert into auth.users(id, email) values ('18900000-0000-0000-0000-0000000000a1','t189@x.invalid'), ('18900000-0000-0000-0000-0000000000c1','ivo189@x.invalid');
insert into profiles(user_id, display_name) values ('18900000-0000-0000-0000-0000000000a1','Prof'), ('18900000-0000-0000-0000-0000000000c1','Ivo Lins') on conflict (user_id) do nothing;
insert into account_roles(user_id, role) values ('18900000-0000-0000-0000-0000000000a1','teacher');
insert into permission_catalog(key, kind, label_pt) values ('review_bank', 'bool', 'Banco') on conflict do nothing;
insert into role_permissions(role, permission_key, enabled) values ('teacher', 'review_bank', true) on conflict (role, permission_key) do update set enabled = true;
insert into auth.users(id, email) values ('18900000-0000-0000-0000-0000000000a2','t189b@x.invalid');
insert into profiles(user_id, display_name) values ('18900000-0000-0000-0000-0000000000a2','Outra') on conflict (user_id) do nothing;
insert into account_roles(user_id, role) values ('18900000-0000-0000-0000-0000000000a2','teacher');

-- ficha arquivada sem conta com aula guardada (138) + ficha ATIVA sem conta (sugestão padrão da tela de repetidos)
insert into review_bank_students(teacher_id, name, language_app_key, reference_language, status) values
  ('18900000-0000-0000-0000-0000000000a1', 'Lia', 'frances', 'pt', 'arquivado'),
  ('18900000-0000-0000-0000-0000000000a1', 'Lia Prado', 'frances', 'pt', 'ativo');
insert into v select 'SRC', id::text from review_bank_students where name = 'Lia' and teacher_id = '18900000-0000-0000-0000-0000000000a1';
insert into v select 'DST', id::text from review_bank_students where name = 'Lia Prado' and teacher_id = '18900000-0000-0000-0000-0000000000a1';
insert into teacher_class_logs (teacher_id, bank_student_id, language_app_key, class_date, topic)
  values ('18900000-0000-0000-0000-0000000000a1', pg_temp.g('SRC')::uuid, 'frances', '2026-11-20', 'Aula guardada');
insert into v select 'L', id::text from teacher_class_logs where teacher_id = '18900000-0000-0000-0000-0000000000a1' and class_date = '2026-11-20';

select pg_temp.as_user('18900000-0000-0000-0000-0000000000a1'); set local role authenticated;
insert into v values ('M', (select merge_review_bank_students(pg_temp.g('SRC')::uuid, pg_temp.g('DST')::uuid, false)::text));
do $$ begin
  update teacher_class_logs set notes = 'editada na ficha ativa' where id = (select val::bigint from pg_temp.v where k = 'L');
exception when insufficient_privilege then null;   -- antes da 189: a regra da 138 recusava (P-234)
end $$;
reset role;
insert into r select (pg_temp.g('M')::jsonb ->> 'blocked') is null
  and (select bank_student_id = pg_temp.g('DST')::uuid and student_id is null from teacher_class_logs where id = pg_temp.g('L')::bigint),
  'base: juntar leva a aula guardada para a ficha ativa sem conta';
insert into r select (select notes from teacher_class_logs where id = pg_temp.g('L')::bigint) = 'editada na ficha ativa',
  'P-234: a aula guardada na ficha ATIVA sem conta continua editável';

-- outra professora continua sem poder mexer
select pg_temp.as_user('18900000-0000-0000-0000-0000000000a2'); set local role authenticated;
update teacher_class_logs set notes = 'intrusa' where id = pg_temp.g('L')::bigint;
reset role;
insert into r select (select notes from teacher_class_logs where id = pg_temp.g('L')::bigint) = 'editada na ficha ativa',
  'P-234: outra professora não edita a aula guardada';

-- ficha COM conta: aula guardada nela continua recusada (deve ser aula da conta)
update review_bank_students set linked_student_id = '18900000-0000-0000-0000-0000000000c1' where id = pg_temp.g('DST')::uuid;
select pg_temp.as_user('18900000-0000-0000-0000-0000000000a1'); set local role authenticated;
do $$ begin
  begin
    insert into teacher_class_logs (teacher_id, bank_student_id, language_app_key, class_date, topic)
      values ('18900000-0000-0000-0000-0000000000a1', (select val::uuid from pg_temp.v where k = 'DST'), 'frances', '2026-11-21', 'x');
    insert into pg_temp.v values ('INS', 'passou');
  exception when insufficient_privilege then insert into pg_temp.v values ('INS', 'recusado');
  end;
end $$;
reset role;
insert into r select pg_temp.g('INS') = 'recusado', 'P-234: aula guardada nova em ficha com conta continua recusada';

select case when ok then 'ok   ' else 'FALHOU ' end || name from r;
select (select count(*) from r where ok) || '/' || (select count(*) from r) || ' verificações (189)';
rollback;
