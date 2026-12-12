-- 177: "Última aula registrada" do lembrete só com aula que JÁ ACONTECEU (e turma só depois da entrada). Transação + ROLLBACK, Postgres LOCAL.
begin;
create temp table r(ok boolean, name text) on commit drop;
grant all on r to public;
create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', coalesce(u, ''), true);
      perform set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true); end $$;
grant execute on function pg_temp.as_user(text) to public;
create or replace function pg_temp.lc(s text) returns text language sql as $$
  select public.admin_reminder_context(s::uuid, 'frances') ->> 'last_class_date' $$;
grant execute on function pg_temp.lc(text) to public;
create or replace function pg_temp.d(n int) returns text language sql as $$
  select to_char((now() at time zone 'America/Sao_Paulo')::date + n, 'YYYY-MM-DD') $$;
grant execute on function pg_temp.d(int) to public;

-- ad = admin; b1 passada + futura; b2 só futuras; b3 hoje 00:00 (já passou); b4 hoje 23:59 (ainda não); b5 turma (entrou há 5 dias)
insert into auth.users(id, email) values
  ('17700000-0000-0000-0000-0000000000ad','ad177@x.invalid'), ('17700000-0000-0000-0000-0000000000b1','b1@x.invalid'),
  ('17700000-0000-0000-0000-0000000000b2','b2@x.invalid'), ('17700000-0000-0000-0000-0000000000b3','b3@x.invalid'),
  ('17700000-0000-0000-0000-0000000000b4','b4@x.invalid'), ('17700000-0000-0000-0000-0000000000b5','b5@x.invalid');
insert into profiles(user_id, display_name)
  select ('17700000-0000-0000-0000-0000000000' || x)::uuid, x from unnest(array['ad','b1','b2','b3','b4','b5']) x
  on conflict (user_id) do update set display_name = excluded.display_name;
insert into account_roles(user_id, role) values ('17700000-0000-0000-0000-0000000000ad','admin');
insert into teacher_students(teacher_id, student_id, language_app_key, status)
  select '17700000-0000-0000-0000-0000000000ad', ('17700000-0000-0000-0000-0000000000' || x)::uuid, 'frances', 'active'
    from unnest(array['b1','b2','b3','b4','b5']) x;
insert into teacher_class_logs(teacher_id, student_id, language_app_key, class_date, start_time) values
  ('17700000-0000-0000-0000-0000000000ad','17700000-0000-0000-0000-0000000000b1','frances', pg_temp.d(-3)::date, null),
  ('17700000-0000-0000-0000-0000000000ad','17700000-0000-0000-0000-0000000000b1','frances', pg_temp.d(60)::date, null),
  ('17700000-0000-0000-0000-0000000000ad','17700000-0000-0000-0000-0000000000b2','frances', pg_temp.d(2)::date, null),
  ('17700000-0000-0000-0000-0000000000ad','17700000-0000-0000-0000-0000000000b2','frances', pg_temp.d(90)::date, null),
  ('17700000-0000-0000-0000-0000000000ad','17700000-0000-0000-0000-0000000000b3','frances', pg_temp.d(-10)::date, null),
  ('17700000-0000-0000-0000-0000000000ad','17700000-0000-0000-0000-0000000000b3','frances', pg_temp.d(0)::date, '00:00'),
  ('17700000-0000-0000-0000-0000000000ad','17700000-0000-0000-0000-0000000000b4','frances', pg_temp.d(-10)::date, null),
  ('17700000-0000-0000-0000-0000000000ad','17700000-0000-0000-0000-0000000000b4','frances', pg_temp.d(0)::date, '23:59:59');
-- turma: aula antes da entrada (-8), depois da entrada (-2) e futura (+5)
with c as (insert into classrooms(teacher_id, language_app_key, name) values ('17700000-0000-0000-0000-0000000000ad','frances','Turma 177') returning id),
     m as (insert into classroom_members(classroom_id, student_id, added_at) select id, '17700000-0000-0000-0000-0000000000b5', now() - interval '5 days' from c)
insert into teacher_class_logs(teacher_id, classroom_id, language_app_key, class_date)
  select '17700000-0000-0000-0000-0000000000ad', c.id, 'frances', pg_temp.d(n)::date from c, unnest(array[-8, -2, 5]) n;

select pg_temp.as_user('17700000-0000-0000-0000-0000000000ad');
set local role authenticated;
insert into r select pg_temp.lc('17700000-0000-0000-0000-0000000000b1') = pg_temp.d(-3), 'passada + futura: mostra a passada';
insert into r select pg_temp.lc('17700000-0000-0000-0000-0000000000b2') is null, 'só futuras: fica vazio (a janela esconde a linha)';
insert into r select pg_temp.lc('17700000-0000-0000-0000-0000000000b3') = pg_temp.d(0), 'hoje com horário que já passou conta';
insert into r select pg_temp.lc('17700000-0000-0000-0000-0000000000b4') = pg_temp.d(-10), 'hoje às 23:59:59 ainda não conta';
insert into r select pg_temp.lc('17700000-0000-0000-0000-0000000000b5') = pg_temp.d(-2), 'turma: só depois da entrada e não a futura';
insert into r select (public.admin_reminder_context('17700000-0000-0000-0000-0000000000b1'::uuid, 'frances') ->> 'can_send') is not null, 'context continua respondendo';
reset role;
insert into r select not has_function_privilege('authenticated', 'public._reminder_check(uuid,uuid,text)', 'execute'), 'função interna fechada para authenticated';
insert into r select not has_function_privilege('anon', 'public._reminder_check(uuid,uuid,text)', 'execute'), 'função interna fechada para anon';
insert into r select position('no_cards' in prosrc) > 0, 'regra do Português da 175 preservada' from pg_proc where proname = '_reminder_check';

select case when ok then 'OK   ' else 'FALHA' end || ' 177 ' || name from r;
select '177: ' || count(*) filter (where ok) || '/' || count(*) || ' ok' from r;
rollback;
