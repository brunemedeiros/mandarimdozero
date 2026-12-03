-- 167 (P-004 e P-011): "Na aula" do bloco Revisões. Transação + ROLLBACK, Postgres LOCAL (nunca produção).
begin;
create temp table r(ok boolean, name text) on commit drop;
grant all on r to public;
create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', coalesce(u, ''), true);
      perform set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true); end $$;
grant execute on function pg_temp.as_user(text) to public;
create or replace function pg_temp.aula(nome text) returns int language sql as $$
  select coalesce((select (s ->> 'class')::int from jsonb_array_elements(admin_overview_reviews(30, 'frances') -> 'students') s
                    where s ->> 'display_name' = nome), -1) $$;
grant execute on function pg_temp.aula(text) to public;

-- ad = admin; t1 e t2 = alunas da turma (t2 entrou há 3 dias); in = aluna individual cuja ficha só ganhou conta depois
insert into auth.users(id, email) values
  ('16700000-0000-0000-0000-0000000000ad','ad167@x.invalid'), ('16700000-0000-0000-0000-0000000000a1','t1167@x.invalid'),
  ('16700000-0000-0000-0000-0000000000a2','t2167@x.invalid'), ('16700000-0000-0000-0000-0000000000a3','in167@x.invalid');
insert into profiles(user_id, display_name) values
  ('16700000-0000-0000-0000-0000000000ad','Admin'), ('16700000-0000-0000-0000-0000000000a1','P4 Antiga'),
  ('16700000-0000-0000-0000-0000000000a2','P4 Nova'), ('16700000-0000-0000-0000-0000000000a3','P11 Individual')
  on conflict (user_id) do update set display_name = excluded.display_name;
insert into account_roles(user_id, role) values ('16700000-0000-0000-0000-0000000000ad','admin');
insert into teacher_students(teacher_id, student_id, language_app_key, status)
  select '16700000-0000-0000-0000-0000000000ad', ('16700000-0000-0000-0000-0000000000' || x)::uuid, 'frances', 'active' from unnest(array['a1','a2','a3']) x;
insert into classrooms(id, teacher_id, language_app_key, name) overriding system value
  values (916700, '16700000-0000-0000-0000-0000000000ad', 'frances', 'Turma 167');
insert into classroom_members(classroom_id, student_id, added_at) values
  (916700, '16700000-0000-0000-0000-0000000000a1', now() - interval '20 days'),
  (916700, '16700000-0000-0000-0000-0000000000a2', now() - interval '3 days');
-- fichas do Banco: uma da turma; uma individual, hoje ligada à conta in
insert into review_bank_students(id, teacher_id, name, language_app_key, classroom_id) values
  ('16700000-0000-0000-0000-00000000b501','16700000-0000-0000-0000-0000000000ad','Turma 167 banco','frances', 916700);
insert into review_bank_students(id, teacher_id, name, language_app_key, linked_student_id) values
  ('16700000-0000-0000-0000-00000000b502','16700000-0000-0000-0000-0000000000ad','Individual banco','frances','16700000-0000-0000-0000-0000000000a3');
insert into review_bank_items(id, teacher_id, bank_student_id, language_app_key, item_type, question, answer) values
  ('16700000-0000-0000-0000-0000000001e1','16700000-0000-0000-0000-0000000000ad','16700000-0000-0000-0000-00000000b501','frances','vocabulario','q','a'),
  ('16700000-0000-0000-0000-0000000001e2','16700000-0000-0000-0000-0000000000ad','16700000-0000-0000-0000-00000000b502','frances','vocabulario','q','a');
-- turma: 3 revisões há 10 dias (antes da Nova entrar) e 2 há 1 dia
insert into review_bank_reviews(item_id, teacher_id, student_id, bank_student_id, language_app_key, outcome, source, via, created_at)
  select '16700000-0000-0000-0000-0000000001e1','16700000-0000-0000-0000-0000000000ad', null,'16700000-0000-0000-0000-00000000b501','frances','acertou','modo_aula','aula', now() - (d || ' days')::interval
    from unnest(array[10,10,10,1,1]) d;
-- individual: 2 revisões com student_id nulo (antes de a ficha ter conta) e 1 com a conta
insert into review_bank_reviews(item_id, teacher_id, student_id, bank_student_id, language_app_key, outcome, source, via, created_at) values
  ('16700000-0000-0000-0000-0000000001e2','16700000-0000-0000-0000-0000000000ad', null,'16700000-0000-0000-0000-00000000b502','frances','acertou','modo_aula','aula', now() - interval '12 days'),
  ('16700000-0000-0000-0000-0000000001e2','16700000-0000-0000-0000-0000000000ad', null,'16700000-0000-0000-0000-00000000b502','frances','errou','modo_aula','aula', now() - interval '12 days'),
  ('16700000-0000-0000-0000-0000000001e2','16700000-0000-0000-0000-0000000000ad','16700000-0000-0000-0000-0000000000a3','16700000-0000-0000-0000-00000000b502','frances','acertou','modo_aula','aula', now() - interval '2 days');

select pg_temp.as_user('16700000-0000-0000-0000-0000000000ad'); set local role authenticated;
insert into r select pg_temp.aula('P4 Antiga') = 5, 'P-004: quem estava na turma desde antes conta as 5 revisões da turma';
insert into r select pg_temp.aula('P4 Nova') = 2, 'P-004: quem entrou há 3 dias só conta as 2 revisões depois da entrada (não as 3 de antes)';
insert into r select pg_temp.aula('P11 Individual') = 3, 'P-011: revisões de antes de a ficha ter conta (student_id nulo) contam para a conta ligada';
insert into r select (admin_overview_reviews(30, 'frances') -> 'totals' ->> 'class')::int = 10, 'total "Na aula" = 5 + 2 + 3';
reset role;

select (case when ok then 'ok   ' else 'FALHA' end) || ' ' || name from r;
select count(*) filter (where ok) || '/' || count(*) || ' (167)' from r;
rollback;
