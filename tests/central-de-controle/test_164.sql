-- 164 (P-009): "Meus alunos" = vínculo ativo comigo em QUALQUER idioma; o filtro de idioma só decide quem aparece.
-- Transação + ROLLBACK, Postgres LOCAL (nunca produção).
begin;
create temp table r(ok boolean, name text) on commit drop;
grant all on r to public;
create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', coalesce(u, ''), true);
      perform set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true); end $$;
grant execute on function pg_temp.as_user(text) to public;
-- nomes das contas de uma categoria/idioma (pela RPC pública, como a tela)
create or replace function pg_temp.nomes(p_scope text, p_lang text) returns text[] language sql as $$
  select coalesce(array_agg(x ->> 'display_name' order by x ->> 'display_name'), '{}')
    from (select jsonb_array_elements(e.value) x
            from jsonb_each(admin_overview_stats(30, p_scope, p_lang) -> 'engagement') e) y
   where x ->> 'display_name' like 'P9 %' $$;
grant execute on function pg_temp.nomes(text, text) to public;

-- ad = admin; pt = aluna vinculada só em português, estudou francês; fr = aluna vinculada em francês;
-- ex = ex-aluna (vínculo removido) que estudou francês; ou = conta sem vínculo que estudou francês
insert into auth.users(id, email) values
  ('16400000-0000-0000-0000-0000000000ad','ad164@x.invalid'), ('16400000-0000-0000-0000-0000000000a1','pt164@x.invalid'),
  ('16400000-0000-0000-0000-0000000000a2','fr164@x.invalid'), ('16400000-0000-0000-0000-0000000000a3','ex164@x.invalid'),
  ('16400000-0000-0000-0000-0000000000a4','ou164@x.invalid');
insert into profiles(user_id, display_name) values
  ('16400000-0000-0000-0000-0000000000ad','Admin'), ('16400000-0000-0000-0000-0000000000a1','P9 Portuguesa'),
  ('16400000-0000-0000-0000-0000000000a2','P9 Francesa'), ('16400000-0000-0000-0000-0000000000a3','P9 Ex-aluna'),
  ('16400000-0000-0000-0000-0000000000a4','P9 Outra')
  on conflict (user_id) do update set display_name = excluded.display_name;
insert into account_roles(user_id, role) values ('16400000-0000-0000-0000-0000000000ad','admin');
insert into teacher_students(teacher_id, student_id, language_app_key, status) values
  ('16400000-0000-0000-0000-0000000000ad','16400000-0000-0000-0000-0000000000a1','portugues','active'),
  ('16400000-0000-0000-0000-0000000000ad','16400000-0000-0000-0000-0000000000a2','frances','active'),
  ('16400000-0000-0000-0000-0000000000ad','16400000-0000-0000-0000-0000000000a3','frances','removed');
insert into usage_events(user_id, language_app_key, event_type, event_name, actor_type, session_id, created_at)
  select ('16400000-0000-0000-0000-0000000000' || x)::uuid, 'frances', 'lesson_complete', 'vocab_lesson', 'user', gen_random_uuid(), now() - interval '1 day'
    from unnest(array['a1','a2','a3','a4']) x;

select pg_temp.as_user('16400000-0000-0000-0000-0000000000ad'); set local role authenticated;
insert into r select 'P9 Portuguesa' = any(pg_temp.nomes('mine', 'frances')), 'P-009: vínculo só em português + estudo em francês aparece em Meus alunos com o filtro Francês';
insert into r select not ('P9 Portuguesa' = any(pg_temp.nomes('others', 'frances'))), 'P-009: e não aparece em Outras contas';
insert into r select 'P9 Francesa' = any(pg_temp.nomes('mine', 'frances')), 'vínculo em francês continua em Meus alunos';
insert into r select 'P9 Ex-aluna' = any(pg_temp.nomes('others', 'frances')) and not ('P9 Ex-aluna' = any(pg_temp.nomes('mine', 'frances'))), 'ex-aluna (vínculo removido) fica em Outras contas';
insert into r select 'P9 Outra' = any(pg_temp.nomes('others', 'frances')) and not ('P9 Outra' = any(pg_temp.nomes('mine', 'frances'))), 'conta sem vínculo fica em Outras contas';
insert into r select 'P9 Portuguesa' = any(pg_temp.nomes('mine', 'portugues')), 'filtro Português: a aluna aparece pelo vínculo';
insert into r select not ('P9 Francesa' = any(pg_temp.nomes('mine', 'mandarim'))), 'filtro Mandarim: quem não tem nada em mandarim não aparece';
insert into r select (select count(*) from unnest(pg_temp.nomes('mine', 'all')) n) = 2 and (select count(*) from unnest(pg_temp.nomes('others', 'all')) n) = 2, 'Todos os idiomas: 2 minhas e 2 outras';
insert into r select (select count(*) from unnest(pg_temp.nomes('all', 'frances')) n) = 4, 'Todas as contas com Francês: as 4';
insert into r select exists (select 1 from jsonb_array_elements(admin_overview_reviews(30, 'frances') -> 'students') s
                              where s ->> 'display_name' = 'P9 Portuguesa'), 'Revisões (Meus alunos, Francês) também mostram a aluna';
reset role;

select (case when ok then 'ok   ' else 'FALHA' end) || ' ' || name from r;
select count(*) filter (where ok) || '/' || count(*) || ' (164)' from r;
rollback;
