-- 187 (P-183, P-185 e P-186 "aula levada pelo Juntar continua editável", revisão diária de 2026-12-18). Transação + ROLLBACK. Nomes inventados.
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

insert into auth.users(id, email) values ('18500000-0000-0000-0000-0000000000a1','t187@x.invalid'), ('18500000-0000-0000-0000-0000000000c1','ivo187@x.invalid');
insert into profiles(user_id, display_name) values ('18500000-0000-0000-0000-0000000000a1','Prof'), ('18500000-0000-0000-0000-0000000000c1','Ivo Lins') on conflict (user_id) do nothing;
insert into account_roles(user_id, role) values ('18500000-0000-0000-0000-0000000000a1','teacher');
insert into permission_catalog(key, kind, label_pt) values ('review_bank', 'bool', 'Banco') on conflict do nothing;
insert into role_permissions(role, permission_key, enabled) values ('teacher', 'review_bank', true) on conflict (role, permission_key) do update set enabled = true;

-- ficha antiga arquivada sem conta, com aula guardada (138); ficha nova com a conta
insert into review_bank_students(teacher_id, name, language_app_key, reference_language, status) values ('18500000-0000-0000-0000-0000000000a1', 'Ivo', 'frances', 'pt', 'arquivado');
insert into review_bank_students(teacher_id, name, language_app_key, reference_language, linked_student_id)
  values ('18500000-0000-0000-0000-0000000000a1', 'Ivo Lins', 'frances', 'pt', '18500000-0000-0000-0000-0000000000c1');
insert into v select 'SRC', id::text from review_bank_students where name = 'Ivo' and teacher_id = '18500000-0000-0000-0000-0000000000a1';
insert into v select 'DST', id::text from review_bank_students where name = 'Ivo Lins' and teacher_id = '18500000-0000-0000-0000-0000000000a1';
insert into teacher_class_logs (teacher_id, bank_student_id, language_app_key, class_date, topic)
  values ('18500000-0000-0000-0000-0000000000a1', pg_temp.g('SRC')::uuid, 'frances', '2026-11-30', 'Aula guardada');
insert into v select 'L', id::text from teacher_class_logs where teacher_id = '18500000-0000-0000-0000-0000000000a1' and class_date = '2026-11-30';
insert into v values ('MP0', (select count(*)::text from mural_posts where kind = 'lesson' and ref_id = pg_temp.g('L')::bigint));

select pg_temp.as_user('18500000-0000-0000-0000-0000000000a1'); set local role authenticated;
insert into v values ('M', (select merge_review_bank_students(pg_temp.g('SRC')::uuid, pg_temp.g('DST')::uuid, false)::text));
reset role;
insert into r select (pg_temp.g('M')::jsonb ->> 'blocked') is null
  and (select student_id = '18500000-0000-0000-0000-0000000000c1' and bank_student_id is null from teacher_class_logs where id = pg_temp.g('L')::bigint),
  'P-183: com conta na ficha que fica, a aula passa a ser da conta e deixa de ser aula guardada';
insert into r select (select count(*) from mural_posts where kind = 'lesson' and ref_id = pg_temp.g('L')::bigint)::text = pg_temp.g('MP0'),
  'P-183: juntar não cria aviso novo no Mural para a aula antiga';

-- P-186: a professora consegue editar a aula levada pelo Juntar (regra de acesso da tabela)
select pg_temp.as_user('18500000-0000-0000-0000-0000000000a1'); set local role authenticated;
update teacher_class_logs set notes = 'editada depois do Juntar' where id = pg_temp.g('L')::bigint;
reset role;
insert into r select (select notes from teacher_class_logs where id = pg_temp.g('L')::bigint) = 'editada depois do Juntar',
  'P-186: a aula levada pelo Juntar continua editável';

-- P-185: falha na releitura volta como erro (antes a tela dizia que deu certo)
select pg_temp.as_user('18500000-0000-0000-0000-0000000000a1'); set local role authenticated;
insert into v values ('OK', (select teacher_refresh_waiting()::text));
reset role;
insert into r select (pg_temp.g('OK')::jsonb ->> 'ok')::boolean, 'P-185: releitura sem falha devolve ok';
create or replace function public.gcal_retry_waiting(p_user uuid) returns int language plpgsql as $$ begin raise exception 'falha simulada'; end $$;
select pg_temp.as_user('18500000-0000-0000-0000-0000000000a1'); set local role authenticated;
insert into v values ('ER', (select teacher_refresh_waiting()::text));
reset role;
insert into r select pg_temp.g('ER')::jsonb ->> 'error' = 'reread_failed' and pg_temp.g('ER')::jsonb -> 'parts' = '["google"]'::jsonb,
  'P-185: falha no Google volta como reread_failed (parte google)';

-- P-184: o caso de verdade (aula vazia com comentário = has_content false) roda no test_184 depois da 187; aqui, que a função devolve o campo
insert into r select pg_get_functiondef('public.google_calendar_delete_lesson(bigint, boolean)'::regprocedure) like '%''has_content'', v_has%',
  'P-184: a pergunta de apagar diz se há algo além dos comentários';

select case when ok then 'ok   ' else 'FALHOU ' end || name from r;
select (select count(*) from r where ok) || '/' || (select count(*) from r) || ' verificações (187)';
rollback;
