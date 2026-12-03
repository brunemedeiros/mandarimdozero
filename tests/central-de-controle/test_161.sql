-- 161 (luz "Avisos e push diários" pelo registro da própria rodada). Transação + ROLLBACK, Postgres LOCAL (nunca produção).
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
create or replace function pg_temp.notif() returns jsonb language sql as $$
  select x from jsonb_array_elements(admin_attention_summary() -> 'routines') x where x ->> 'key' = 'notifications' $$;
grant execute on function pg_temp.notif() to public;

insert into auth.users(id, email) values ('16100000-0000-0000-0000-0000000000ad','ad161@x.invalid'), ('16100000-0000-0000-0000-0000000000a1','a161@x.invalid');
insert into profiles(user_id, display_name) values ('16100000-0000-0000-0000-0000000000ad','Admin'), ('16100000-0000-0000-0000-0000000000a1','Ana')
  on conflict (user_id) do update set display_name = excluded.display_name;
insert into account_roles(user_id, role) values ('16100000-0000-0000-0000-0000000000ad','admin');

-- o site (aluna logada) não lê nem grava a tabela
select pg_temp.as_user('16100000-0000-0000-0000-0000000000a1'); set local role authenticated;
insert into r select pg_temp.try('select count(*) from notification_cron_runs') like '%permission denied%', 'aluna não lê o registro das rodadas';
insert into r select pg_temp.try('insert into notification_cron_runs(status) values (''ok'')') like '%permission denied%', 'aluna não grava no registro';
reset role;

select pg_temp.as_user('16100000-0000-0000-0000-0000000000ad'); set local role authenticated;
-- tabela vazia: continua como antes
insert into r select pg_temp.notif() ->> 'source' = 'cron_http', 'sem nenhuma rodada registrada: continua "a ordem foi enviada"';
reset role;

-- rodada boa ontem
insert into notification_cron_runs(started_at, finished_at, status, users_scanned, notifications_created, error_count)
  values (now() - interval '20 hours', now() - interval '20 hours' + interval '30 seconds', 'ok', 40, 12, 0);
set local role authenticated;
insert into r select pg_temp.notif() ->> 'source' = 'own' and pg_temp.notif() ->> 'state' = 'ok', 'rodada boa: registro próprio, Funcionando';
insert into r select (pg_temp.notif() ->> 'last_run')::timestamptz > now() - interval '21 hours', 'última vez = quando terminou bem';
reset role;

-- rodada de hoje terminou com erros em algumas contas
insert into notification_cron_runs(started_at, finished_at, status, error_count) values (now() - interval '2 hours', now() - interval '2 hours', 'ok', 3);
set local role authenticated;
insert into r select pg_temp.notif() ->> 'state' = 'error' and pg_temp.notif() ->> 'detail' = 'some_failed', 'terminou com alguns erros: "a rodada terminou com alguns erros"';
reset role;

-- rodada travada (começou há 2 h e não terminou)
insert into notification_cron_runs(started_at, status) values (now() - interval '90 minutes', 'running');
set local role authenticated;
insert into r select pg_temp.notif() ->> 'detail' = 'stuck', 'ficou em "running" há mais de 1 h: parada';
reset role;

-- rodada em andamento agora não acende vermelho
insert into notification_cron_runs(started_at, status) values (now() - interval '1 minute', 'running');
set local role authenticated;
insert into r select pg_temp.notif() ->> 'state' = 'ok', 'rodada em andamento (1 min): continua Funcionando pela última boa';
reset role;

-- rodada com erro geral
insert into notification_cron_runs(started_at, finished_at, status) values (now(), now(), 'error');
set local role authenticated;
insert into r select pg_temp.notif() ->> 'detail' = 'cron_failed', 'última rodada com erro: "a última rodada falhou"';
reset role;

-- sem rodada boa há 3 dias = atrasada
truncate notification_cron_runs;
insert into notification_cron_runs(started_at, finished_at, status, error_count) values (now() - interval '3 days', now() - interval '3 days', 'ok', 0);
set local role authenticated;
insert into r select pg_temp.notif() ->> 'state' = 'late', 'última rodada boa há 3 dias: atrasada';
reset role;

insert into r select relrowsecurity, 'RLS ligado na tabela' from pg_class where relname = 'notification_cron_runs';

select case when ok then 'ok   ' else 'FALHA' end || ' ' || name from r;
select count(*) filter (where ok) || '/' || count(*) || ' passaram' from r;
rollback;
