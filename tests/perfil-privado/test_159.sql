-- 159 -- conquistas (earned_badges) seguem a privacidade do perfil. Transação + ROLLBACK, Postgres local
-- (tests/perfil-privado/run.sh). A pública, P privada, F amiga de P, T professora de P, S estranha, D admin.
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
 ('15900000-0000-0000-0000-0000000000a1','a159@x.invalid'), ('15900000-0000-0000-0000-0000000000b1','p159@x.invalid'),
 ('15900000-0000-0000-0000-0000000000c1','f159@x.invalid'), ('15900000-0000-0000-0000-0000000000d1','t159@x.invalid'),
 ('15900000-0000-0000-0000-0000000000e1','s159@x.invalid'), ('15900000-0000-0000-0000-0000000000f1','d159@x.invalid');
insert into profiles(user_id, username, display_name) values
 ('15900000-0000-0000-0000-0000000000a1','pub159','Ana'), ('15900000-0000-0000-0000-0000000000b1','priv159','Paula'),
 ('15900000-0000-0000-0000-0000000000c1','amiga159','Fernanda'), ('15900000-0000-0000-0000-0000000000d1','prof159','Tereza'),
 ('15900000-0000-0000-0000-0000000000e1','estranha159','Sara'), ('15900000-0000-0000-0000-0000000000f1','admin159','Dora')
 on conflict (user_id) do update set display_name = excluded.display_name;
update profiles set public_profile = true where user_id = '15900000-0000-0000-0000-0000000000a1';
update profiles set public_profile = false where user_id = '15900000-0000-0000-0000-0000000000b1';
insert into friendships(requester_id, addressee_id, status) values ('15900000-0000-0000-0000-0000000000b1','15900000-0000-0000-0000-0000000000c1','accepted');
insert into teacher_students(teacher_id, student_id, language_app_key, status) values ('15900000-0000-0000-0000-0000000000d1','15900000-0000-0000-0000-0000000000b1','frances','active');
insert into account_roles(user_id, role) values ('15900000-0000-0000-0000-0000000000f1','admin');
insert into earned_badges(user_id, language_app_key, badge_id, earned_at) values
 ('15900000-0000-0000-0000-0000000000a1','frances','streak.1','2026-11-20'),
 ('15900000-0000-0000-0000-0000000000b1','frances','streak.1','2026-11-20'),
 ('15900000-0000-0000-0000-0000000000b1','frances','review.2', now() - interval '2 days');
-- contagem antes (dono do teste, sem RLS)
create temp table antes as select count(*) n, md5(string_agg(user_id::text || badge_id || earned_at::text, ',' order by user_id, badge_id)) h from earned_badges;
grant all on antes to public;

create or replace function pg_temp.ve(dono text) returns int language sql as $$
  select count(*)::int from public.earned_badges where user_id = dono::uuid $$;
grant execute on function pg_temp.ve(text) to public;

-- ===== estranha logada =====
select pg_temp.as_user('15900000-0000-0000-0000-0000000000e1'); set local role authenticated;
insert into r select pg_temp.ve('15900000-0000-0000-0000-0000000000b1') = 0, 'estranha NÃO lê as conquistas da conta privada';
insert into r select pg_temp.ve('15900000-0000-0000-0000-0000000000a1') = 1, 'estranha lê as conquistas da conta pública';
insert into r select pg_temp.try($$insert into earned_badges(user_id, language_app_key, badge_id) values ('15900000-0000-0000-0000-0000000000e1','frances','xp.1')$$) = 'ok', 'estranha grava a própria conquista';
insert into r select pg_temp.ve('15900000-0000-0000-0000-0000000000e1') = 1, 'estranha lê a própria conquista';
insert into r select pg_temp.try($$insert into earned_badges(user_id, language_app_key, badge_id) values ('15900000-0000-0000-0000-0000000000b1','frances','xp.9')$$) <> 'ok', 'estranha não grava conquista em nome de outra conta';
reset role;
-- ===== a própria conta privada =====
select pg_temp.as_user('15900000-0000-0000-0000-0000000000b1'); set local role authenticated;
insert into r select pg_temp.ve('15900000-0000-0000-0000-0000000000b1') = 2, 'a conta privada lê as próprias conquistas';
reset role;
-- ===== amiga, professora e admin =====
select pg_temp.as_user('15900000-0000-0000-0000-0000000000c1'); set local role authenticated;
insert into r select pg_temp.ve('15900000-0000-0000-0000-0000000000b1') = 2, 'amiga aceita lê as conquistas da conta privada';
-- Atividade dos amigos (friends_activity, 074, security definer): não depende da regra de leitura da tabela.
-- (friends_badge_feed, da 091, segue o mesmo modelo; o banco local deste teste vai só até a 080.)
insert into r select (select count(*) from friends_activity('frances', 20) where user_id = '15900000-0000-0000-0000-0000000000b1') >= 1, 'Atividade dos amigos (friends_activity) continua mostrando a amiga privada';
reset role;
select pg_temp.as_user('15900000-0000-0000-0000-0000000000d1'); set local role authenticated;
insert into r select pg_temp.ve('15900000-0000-0000-0000-0000000000b1') = 2, 'professora com vínculo ativo lê as conquistas da aluna privada';
reset role;
select pg_temp.as_user('15900000-0000-0000-0000-0000000000f1'); set local role authenticated;
insert into r select pg_temp.ve('15900000-0000-0000-0000-0000000000b1') = 2, 'admin lê as conquistas da conta privada';
reset role;
-- ===== vínculo encerrado e sem login =====
update teacher_students set status = 'removed' where teacher_id = '15900000-0000-0000-0000-0000000000d1';
select pg_temp.as_user('15900000-0000-0000-0000-0000000000d1'); set local role authenticated;
insert into r select pg_temp.ve('15900000-0000-0000-0000-0000000000b1') = 0, 'professora sem vínculo ativo deixa de ler';
reset role;
select pg_temp.as_user(null); set local role anon;
insert into r select pg_temp.try('select count(*) from earned_badges') = '42501' or pg_temp.ve('15900000-0000-0000-0000-0000000000a1') = 0, 'sem login não lê nada';
reset role;
-- ===== função e dados =====
insert into r select (select prosecdef and 'search_path=public' = any(proconfig) from pg_proc where proname = '_earned_badges_visible'), 'função security definer com search_path fixo';
insert into r select not has_function_privilege('anon', 'public._earned_badges_visible(uuid)', 'execute'), 'anon não executa a função';
delete from earned_badges where user_id = '15900000-0000-0000-0000-0000000000e1';
insert into r select (select n from antes) = (select count(*) from earned_badges)
  and (select h from antes) = (select md5(string_agg(user_id::text || badge_id || earned_at::text, ',' order by user_id, badge_id)) from earned_badges), 'dados das conquistas iguais aos de antes';

select (case when ok then 'ok|' else 'FALHA|' end) || name from r;
select 'RESULTADO 159 ' || count(*) filter (where ok) || '/' || count(*) from r;
rollback;
