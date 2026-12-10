-- 166 (links da aula: Meet da turma e do aluno, caderno). Transação + ROLLBACK, Postgres local (tests/links-aula/run.sh).
begin;
create temp table r(ok boolean, name text) on commit drop; grant all on r to public;
create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', coalesce(u, ''), true);
      perform set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true); end $$;
grant execute on function pg_temp.as_user(text) to public;
create or replace function pg_temp.try(q text) returns text language plpgsql as $$ begin execute q; return 'ok'; exception when others then return sqlstate; end $$;
grant execute on function pg_temp.try(text) to public;
insert into auth.users(id, email) values
 ('16500000-0000-0000-0000-0000000000a1','t165@x.invalid'), ('16500000-0000-0000-0000-0000000000a2','t2_165@x.invalid'),
 ('16500000-0000-0000-0000-0000000000b1','a165@x.invalid'), ('16500000-0000-0000-0000-0000000000b2','b165@x.invalid'),
 ('16500000-0000-0000-0000-0000000000b9','x165@x.invalid');
insert into profiles(user_id, display_name) values
 ('16500000-0000-0000-0000-0000000000a1','Tereza 165'), ('16500000-0000-0000-0000-0000000000a2','Outra 165'),
 ('16500000-0000-0000-0000-0000000000b1','Ana 165'), ('16500000-0000-0000-0000-0000000000b2','Bia 165'), ('16500000-0000-0000-0000-0000000000b9','Xavier 165')
 on conflict (user_id) do update set display_name = excluded.display_name;
insert into account_roles(user_id, role) values ('16500000-0000-0000-0000-0000000000a1','teacher'), ('16500000-0000-0000-0000-0000000000a2','teacher');
insert into teacher_students(teacher_id, student_id, language_app_key, status) values
 ('16500000-0000-0000-0000-0000000000a1','16500000-0000-0000-0000-0000000000b1','frances','active'),
 ('16500000-0000-0000-0000-0000000000a1','16500000-0000-0000-0000-0000000000b2','frances','active');
insert into classrooms(teacher_id, language_app_key, name) values ('16500000-0000-0000-0000-0000000000a1','frances','Dupla 165');
insert into classroom_members(classroom_id, student_id) select id, '16500000-0000-0000-0000-0000000000b1' from classrooms where name='Dupla 165';
insert into review_bank_students(teacher_id, name, language_app_key, linked_student_id, notebook_id) values
 ('16500000-0000-0000-0000-0000000000a1','Ana 165','frances','16500000-0000-0000-0000-0000000000b1','1AbCdocid');
create temp table ids as select id as cid from classrooms where name='Dupla 165';
grant select on ids to public;
set local role authenticated;
-- professora T põe o Meet da turma e da aluna A
select pg_temp.as_user('16500000-0000-0000-0000-0000000000a1');
insert into r select (mural_set_classroom_meet((select cid from ids), ' https://meet.google.com/abc-defg-hij ')->>'ok') = 'true', 'professora grava o Meet da turma (com espaço em volta)';
insert into r select (mural_set_classroom_meet((select cid from ids), 'javascript:alert(1)')->>'error') = 'invalid_url', 'link que não é https é recusado';
insert into r select (teacher_set_student_meet('16500000-0000-0000-0000-0000000000b1','frances','https://meet.google.com/ana-1')->>'ok') = 'true', 'professora grava o Meet da aluna individual';
insert into r select (teacher_set_student_meet('16500000-0000-0000-0000-0000000000b9','frances','https://meet.google.com/x')->>'error') = 'not_found', 'sem vínculo: não grava';
insert into r select jsonb_array_length(teacher_class_links('frances')->'students') = 2, 'professora lê os links dos alunos dela';
insert into r select (select x->>'notebook_url' from jsonb_array_elements(teacher_class_links('frances')->'students') x where x->>'student_id' = '16500000-0000-0000-0000-0000000000b1') = 'https://docs.google.com/document/d/1AbCdocid/edit', 'professora vê o caderno da aluna';
insert into r select (select x->>'meet_url' from jsonb_array_elements(teacher_class_links('frances')->'classrooms') x) = 'https://meet.google.com/abc-defg-hij', 'professora lê o Meet da turma';
insert into r select (teacher_class_links('frances')->'classrooms'->0) ? 'cover_color', 'professora recebe a cor da capa da turma (167)';
-- outra professora não mexe na turma de T
select pg_temp.as_user('16500000-0000-0000-0000-0000000000a2');
insert into r select (mural_set_classroom_meet((select cid from ids), 'https://meet.google.com/zzz')->>'error') = 'not_found', 'outra professora não altera o Meet da turma';
insert into r select jsonb_array_length(teacher_class_links('frances')->'students') = 0, 'outra professora não vê os links da aluna de T';
-- aluna A lê os dela
select pg_temp.as_user('16500000-0000-0000-0000-0000000000b1');
insert into r select (my_class_links('frances')->>'notebook_url') = 'https://docs.google.com/document/d/1AbCdocid/edit', 'aluna vê o próprio caderno';
insert into r select (my_class_links('frances')->>'meet_url') = 'https://meet.google.com/ana-1', 'aluna vê o próprio Meet';
insert into r select (my_class_links('frances')->'classrooms'->0->>'meet_url') = 'https://meet.google.com/abc-defg-hij', 'aluna vê o Meet da turma dela';
insert into r select (mural_set_classroom_meet((select cid from ids), 'https://meet.google.com/x')->>'error') = 'not_authorized', 'aluna não grava Meet';
insert into r select (teacher_class_links('frances')->>'error') = 'not_authorized', 'aluna não lê os links de todos';
-- aluna B (sem caderno, fora da turma)
select pg_temp.as_user('16500000-0000-0000-0000-0000000000b2');
insert into r select my_class_links('frances')->>'notebook_url' is null and jsonb_array_length(my_class_links('frances')->'classrooms') = 0, 'outra aluna não vê caderno nem turma de A';
-- 176: vínculo encerrado = o caderno some do mural da aluna (a ficha continua ligada à conta)
reset role;
update teacher_students set status = 'removed' where student_id = '16500000-0000-0000-0000-0000000000b1';
select pg_temp.as_user('16500000-0000-0000-0000-0000000000b1');
insert into r select my_class_links('frances')->>'notebook_url' is null and my_class_links('frances')->>'meet_url' is null, '176: sem vínculo ativo, a aluna não vê caderno nem Meet individual';
insert into r select jsonb_array_length(my_class_links('frances')->'classrooms') = 0, '176: desvincular também tira a aluna das turmas (gatilho da 087), então o Meet da turma some junto';
-- sem login
select pg_temp.as_user(null);
insert into r select (my_class_links('frances')->>'error') = 'not_authorized', 'sem login: nada';
reset role;
insert into r select pg_temp.try('set local role anon; select my_class_links(''frances'')') <> 'ok', 'anon não executa a função';
select case when ok then 'ok   ' else 'FALHA' end || ' ' || name from r;
select count(*) filter (where ok) || '/' || count(*) || ' verificações' from r;
rollback;
