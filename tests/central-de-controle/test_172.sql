-- 172 (Engajamento em 4 semanas na Visão Geral). Transação + ROLLBACK, Postgres LOCAL (nunca produção).
begin;
create temp table r(ok boolean, name text) on commit drop;
grant all on r to public;
create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', coalesce(u, ''), true);
      perform set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true); end $$;
grant execute on function pg_temp.as_user(text) to public;
create or replace function pg_temp.try(q text) returns text language plpgsql as $$
begin execute q; return 'ok'; exception when others then return coalesce(nullif(sqlerrm, ''), sqlstate); end $$;
grant execute on function pg_temp.try(text) to public;
create or replace function pg_temp.sp(d int, hm text) returns timestamptz language sql as $$
  select (((now() at time zone 'America/Sao_Paulo')::date - d) + hm::time) at time zone 'America/Sao_Paulo' $$;
grant execute on function pg_temp.sp(int, text) to public;

-- AD admin; PR professora; alunos da admin em francês com 0, 1, 5, 6, 13, 14 e 28 dias de estudo; M aluno em mandarim (a1).
insert into auth.users(id, email)
  select ('17200000-0000-0000-0000-0000000000' || x)::uuid, x || '172@x.invalid'
    from unnest(array['ad','f2','00','01','05','06','13','14','28','a1']) x;
insert into profiles(user_id, username, display_name)
  select ('17200000-0000-0000-0000-0000000000' || x)::uuid, 'u172' || x, 'D' || x
    from unnest(array['ad','f2','00','01','05','06','13','14','28','a1']) x
  on conflict (user_id) do update set display_name = excluded.display_name, username = excluded.username;
update profiles set created_at = now() - interval '90 days' where user_id::text like '17200000-%';
update profiles set created_at = now() - interval '3 days' where user_id = '17200000-0000-0000-0000-000000000006';
insert into account_roles(user_id, role) values ('17200000-0000-0000-0000-0000000000ad','admin'), ('17200000-0000-0000-0000-0000000000f2','teacher');
insert into teacher_students(teacher_id, student_id, language_app_key, status)
  select '17200000-0000-0000-0000-0000000000ad', ('17200000-0000-0000-0000-0000000000' || x)::uuid, 'frances', 'active'
    from unnest(array['00','01','05','06','13','14','28']) x;
insert into teacher_students(teacher_id, student_id, language_app_key, status)
  values ('17200000-0000-0000-0000-0000000000ad', '17200000-0000-0000-0000-0000000000a1', 'mandarim', 'active');

-- N dias com estudo, um por dia (d = 0..N-1). Também: o "01" estudou 3 vezes no mesmo dia (conta 1) e há 28 dias (fora da janela);
-- o "00" só abriu o site (tab_switch) e teve class_mode; a professora estudou (fica fora).
insert into usage_events(user_id, language_app_key, event_type, event_name, actor_type, session_id, created_at)
  select ('17200000-0000-0000-0000-0000000000' || x.k)::uuid, 'frances', 'lesson_complete', 'vocab_lesson', 'user', gen_random_uuid(), pg_temp.sp(d, '12:00')
    from (values ('05',5),('06',6),('13',13),('14',14),('28',28)) x(k,n), generate_series(0, x.n - 1) d;
insert into usage_events(user_id, language_app_key, event_type, event_name, actor_type, session_id, created_at) values
 ('17200000-0000-0000-0000-000000000001','frances','review_answer','flashcard','user',gen_random_uuid(), pg_temp.sp(2,'09:00')),
 ('17200000-0000-0000-0000-000000000001','frances','review_answer','flashcard','user',gen_random_uuid(), pg_temp.sp(2,'09:01')),
 ('17200000-0000-0000-0000-000000000001','frances','lesson_complete','vocab_lesson','user',gen_random_uuid(), pg_temp.sp(2,'20:00')),
 ('17200000-0000-0000-0000-000000000001','frances','lesson_complete','vocab_lesson','user',gen_random_uuid(), pg_temp.sp(28,'12:00')),
 ('17200000-0000-0000-0000-000000000000','frances','tab_switch','review','user',gen_random_uuid(), pg_temp.sp(1,'08:00')),
 ('17200000-0000-0000-0000-000000000000','frances','review_answer','class_mode','user',gen_random_uuid(), pg_temp.sp(1,'08:05')),
 ('17200000-0000-0000-0000-0000000000f2','frances','lesson_complete','vocab_lesson','user',gen_random_uuid(), pg_temp.sp(0,'10:00')),
 ('17200000-0000-0000-0000-0000000000a1','mandarim','lesson_complete','hanzi_lesson','user',gen_random_uuid(), pg_temp.sp(3,'10:00'));

create or replace function pg_temp.faixa(j jsonb, who text) returns text language sql as $$
  select b.key from jsonb_each(j->'engagement') b, jsonb_array_elements(b.value) p where p->>'display_name' = who limit 1 $$;
create or replace function pg_temp.dias(j jsonb, who text) returns int language sql as $$
  select (p->>'days')::int from jsonb_each(j->'engagement') b, jsonb_array_elements(b.value) p where p->>'display_name' = who limit 1 $$;
grant execute on function pg_temp.faixa(jsonb, text) to public;
grant execute on function pg_temp.dias(jsonb, text) to public;

-- ---------- permissões ----------
select pg_temp.as_user(null); set local role anon;
insert into r select pg_temp.try('select admin_overview_engagement_4w(''mine'',''all'')') like '%permission denied%', 'anônimo não executa';
reset role;
select pg_temp.as_user('17200000-0000-0000-0000-000000000005'); set local role authenticated;
insert into r select pg_temp.try('select admin_overview_engagement_4w(''mine'',''all'')') = 'not_authorized', 'aluna recebe not_authorized';
reset role;
select pg_temp.as_user('17200000-0000-0000-0000-0000000000f2'); set local role authenticated;
insert into r select pg_temp.try('select admin_overview_engagement_4w(''all'',''all'')') = 'not_authorized', 'professora (não admin) recebe not_authorized';
reset role;

-- ---------- admin ----------
select pg_temp.as_user('17200000-0000-0000-0000-0000000000ad'); set local role authenticated;
insert into r select pg_temp.try('select admin_overview_engagement_4w(''x'',''all'')') = 'invalid_scope', 'categoria fora da lista recusada';
insert into r select pg_temp.try('select admin_overview_engagement_4w(''mine'',''klingon'')') = 'invalid_language', 'idioma fora da lista recusado';
create temp table s on commit drop as select admin_overview_engagement_4w('mine','frances') j;
insert into r select (select count(*) from jsonb_object_keys(j->'engagement')) = 4
  and j->'engagement' ? 'nenhum' and j->'engagement' ? 'alto' and not (j->'engagement' ? 'altissimo'), '4 faixas, sem Altíssimo' from s;
insert into r select pg_temp.faixa(j,'D00') = 'nenhum' and pg_temp.dias(j,'D00') = 0, '0 dia (só abriu o site e class_mode) = Nenhum' from s;
insert into r select pg_temp.faixa(j,'D01') = 'baixo' and pg_temp.dias(j,'D01') = 1, '1 dia (3 estudos no mesmo dia; o de 28 dias atrás fica fora) = Baixo' from s;
insert into r select pg_temp.faixa(j,'D05') = 'baixo' and pg_temp.dias(j,'D05') = 5, '5 dias = Baixo' from s;
insert into r select pg_temp.faixa(j,'D06') = 'medio', '6 dias = Médio' from s;
insert into r select pg_temp.faixa(j,'D13') = 'medio', '13 dias = Médio' from s;
insert into r select pg_temp.faixa(j,'D14') = 'alto', '14 dias = Alto' from s;
insert into r select pg_temp.faixa(j,'D28') = 'alto' and pg_temp.dias(j,'D28') = 28, '28 dias (hoje + 27) = Alto' from s;
insert into r select pg_temp.faixa(j,'Dad') is null and pg_temp.faixa(j,'Df2') is null, 'admin e professora fora' from s;
insert into r select pg_temp.faixa(j,'Da1') is null, 'filtro Francês: aluno de mandarim fora' from s;
insert into r select (j->'engagement'->'medio'->0->>'display_name') = 'D13', 'faixa ordenada por mais dias primeiro' from s;
insert into r select (select bool_and((p->>'new_account')::boolean = (p->>'display_name' = 'D06'))
                        from jsonb_each(j->'engagement') b, jsonb_array_elements(b.value) p), 'conta nova (menos de 28 dias) marcada' from s;
insert into r select (j->>'avg')::numeric = round((0+1+5+6+13+14+28)/7.0, 1), 'média de dias' from s;
insert into r select (j->>'from') = to_char((now() at time zone 'America/Sao_Paulo')::date - 27, 'YYYY-MM-DD'), 'janela começa 27 dias antes de hoje' from s;
insert into r select position('@x.invalid' in j::text) = 0, 'nenhum e-mail na resposta' from s;
insert into r select pg_temp.faixa(admin_overview_engagement_4w('mine','mandarim'),'Da1') = 'baixo', 'filtro Mandarim: aluno de mandarim = Baixo';
insert into r select pg_temp.faixa(admin_overview_engagement_4w('others','all'),'D05') is null, 'Outras contas não traz os alunos da admin';
reset role;

insert into r select p.prosecdef and array_to_string(p.proconfig, ',') like '%search_path=public%', 'security definer com search_path'
  from pg_proc p where p.proname = 'admin_overview_engagement_4w';

select (case when ok then 'ok   ' else 'FALHA' end) || ' ' || name from r;
select count(*) filter (where ok) || '/' || count(*) || ' (172)' from r;
rollback;
