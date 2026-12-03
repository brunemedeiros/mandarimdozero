-- 165 -- selos dados à mão (badge_grants) seguem a privacidade do perfil (P-050). Transação + ROLLBACK, Postgres local
-- (tests/perfil-privado/run.sh, depois da 159). A pública, P privada, F amiga de P, T professora de P, S estranha, D admin.
begin;
create temp table r(ok boolean, name text) on commit drop;
grant all on r to public;
create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', coalesce(u, ''), true);
      perform set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true); end $$;
grant execute on function pg_temp.as_user(text) to public;
create or replace function pg_temp.try(q text) returns text language plpgsql as $$
begin execute q; return 'ok'; exception when others then return sqlstate; end $$;
grant execute on function pg_temp.try(text) to public;

insert into auth.users(id, email) values
 ('16500000-0000-0000-0000-0000000000a1','a165@x.invalid'), ('16500000-0000-0000-0000-0000000000b1','p165@x.invalid'),
 ('16500000-0000-0000-0000-0000000000c1','f165@x.invalid'), ('16500000-0000-0000-0000-0000000000d1','t165@x.invalid'),
 ('16500000-0000-0000-0000-0000000000e1','s165@x.invalid'), ('16500000-0000-0000-0000-0000000000f1','d165@x.invalid');
insert into profiles(user_id, username, display_name) values
 ('16500000-0000-0000-0000-0000000000a1','pub165','Ana'), ('16500000-0000-0000-0000-0000000000b1','priv165','Paula'),
 ('16500000-0000-0000-0000-0000000000c1','amiga165','Fernanda'), ('16500000-0000-0000-0000-0000000000d1','prof165','Tereza'),
 ('16500000-0000-0000-0000-0000000000e1','estranha165','Sara'), ('16500000-0000-0000-0000-0000000000f1','admin165','Dora')
 on conflict (user_id) do update set display_name = excluded.display_name;
update profiles set public_profile = true where user_id = '16500000-0000-0000-0000-0000000000a1';
update profiles set public_profile = false, featured_badge_id = 'founder' where user_id = '16500000-0000-0000-0000-0000000000b1';
insert into friendships(requester_id, addressee_id, status) values ('16500000-0000-0000-0000-0000000000b1','16500000-0000-0000-0000-0000000000c1','accepted');
insert into teacher_students(teacher_id, student_id, language_app_key, status) values ('16500000-0000-0000-0000-0000000000d1','16500000-0000-0000-0000-0000000000b1','frances','active');
insert into account_roles(user_id, role) values ('16500000-0000-0000-0000-0000000000f1','admin');
insert into badge_grants(user_id, badge_id, granted_by, note) values
 ('16500000-0000-0000-0000-0000000000a1','beta_tester','admin','pública'),
 ('16500000-0000-0000-0000-0000000000b1','beta_tester','admin','nota secreta'),
 ('16500000-0000-0000-0000-0000000000b1','founder','admin',null);
-- o vínculo com a professora dá à aluna, sozinho, o selo da professora (trigger da 077): por isso os totais são contados aqui
create temp table total as select (select count(*) from badge_grants where user_id = '16500000-0000-0000-0000-0000000000b1') p,
  (select count(*) from badge_grants where user_id::text like '16500000-%') todos;
grant all on total to public;
create temp table antes as select count(*) n, md5(string_agg(user_id::text || badge_id || coalesce(note,''), ',' order by user_id, badge_id)) h from badge_grants;
grant all on antes to public;

create or replace function pg_temp.ve(dono text) returns int language sql as $$
  select count(*)::int from public.badge_grants where user_id = dono::uuid $$;
grant execute on function pg_temp.ve(text) to public;

-- ===== estranha logada =====
select pg_temp.as_user('16500000-0000-0000-0000-0000000000e1'); set local role authenticated;
insert into r select pg_temp.ve('16500000-0000-0000-0000-0000000000b1') = 0, 'estranha NÃO lê os selos dados à mão da conta privada';
insert into r select pg_temp.ve('16500000-0000-0000-0000-0000000000a1') = 1, 'estranha lê os selos da conta pública';
insert into r select (select featured_badge_id = 'founder' from profile_cards(array['16500000-0000-0000-0000-0000000000b1']::uuid[])), 'estranha continua vendo a conquista EM DESTAQUE da privada (profile_cards)';
insert into r select pg_temp.try($$insert into badge_grants(user_id, badge_id) values ('16500000-0000-0000-0000-0000000000e1','beta_tester')$$) <> 'ok', 'estranha não concede selo';
reset role;
-- ===== a própria conta, amiga, professora, admin =====
select pg_temp.as_user('16500000-0000-0000-0000-0000000000b1'); set local role authenticated;
insert into r select pg_temp.ve('16500000-0000-0000-0000-0000000000b1') = (select p from total) and (select p from total) >= 2, 'a conta privada lê os próprios selos';
reset role;
select pg_temp.as_user('16500000-0000-0000-0000-0000000000c1'); set local role authenticated;
insert into r select pg_temp.ve('16500000-0000-0000-0000-0000000000b1') = (select p from total), 'amiga aceita lê os selos da conta privada';
reset role;
select pg_temp.as_user('16500000-0000-0000-0000-0000000000d1'); set local role authenticated;
insert into r select pg_temp.ve('16500000-0000-0000-0000-0000000000b1') = (select p from total), 'professora com vínculo ativo lê os selos da aluna privada';
reset role;
select pg_temp.as_user('16500000-0000-0000-0000-0000000000f1'); set local role authenticated;
insert into r select (select count(*) from badge_grants where user_id::text like '16500000-%') = (select todos from total), 'admin lê todos os selos (Painel de Badges)';
reset role;
-- ===== sem login =====
select pg_temp.as_user(null); set local role anon;
insert into r select pg_temp.try('select count(*) from badge_grants') = '42501' or pg_temp.ve('16500000-0000-0000-0000-0000000000a1') = 0, 'sem login não lê nada';
reset role;
-- ===== regra e dados =====
insert into r select (select qual from pg_policies where tablename = 'badge_grants' and policyname = 'badge_grants_public_read') = '_earned_badges_visible(user_id)', 'regra de leitura usa a mesma função das conquistas (159)';
insert into r select (select n from antes) = (select count(*) from badge_grants)
  and (select h from antes) = (select md5(string_agg(user_id::text || badge_id || coalesce(note,''), ',' order by user_id, badge_id)) from badge_grants), 'dados dos selos iguais aos de antes';

select (case when ok then 'ok|' else 'FALHA|' end) || name from r;
select 'RESULTADO 165 ' || count(*) filter (where ok) || '/' || count(*) from r;
rollback;
