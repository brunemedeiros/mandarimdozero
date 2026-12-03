-- 160 (Central de Controle, Fase 2: "Precisa de você" e saúde das rotinas). Transação + ROLLBACK, Postgres LOCAL (nunca produção).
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
-- rotina pela chave (ou pelo nome, para jobs fora do mapa)
create or replace function pg_temp.rot(j jsonb, k text) returns jsonb language sql as $$
  select x from jsonb_array_elements(j -> 'routines') x where x ->> 'key' = k or x ->> 'name' = k limit 1 $$;
grant execute on function pg_temp.rot(jsonb, text) to public;

insert into auth.users(id, email) values
 ('16000000-0000-0000-0000-0000000000ad','ad160@x.invalid'), ('16000000-0000-0000-0000-0000000000f2','t2160@x.invalid'),
 ('16000000-0000-0000-0000-0000000000a1','a160@x.invalid'), ('16000000-0000-0000-0000-0000000000c1','c160@x.invalid'),
 ('16000000-0000-0000-0000-0000000000c2','c2160@x.invalid');
insert into profiles(user_id, display_name) values
 ('16000000-0000-0000-0000-0000000000ad','Admin'), ('16000000-0000-0000-0000-0000000000f2','Outra'),
 ('16000000-0000-0000-0000-0000000000a1','Ana'), ('16000000-0000-0000-0000-0000000000c1','Caio'), ('16000000-0000-0000-0000-0000000000c2','Cris')
 on conflict (user_id) do update set display_name = excluded.display_name;
insert into account_roles(user_id, role) values ('16000000-0000-0000-0000-0000000000ad','admin'), ('16000000-0000-0000-0000-0000000000f2','teacher');

-- reports: conta novo e confirmado sem resposta; não conta em_analise respondido nem resolvido sem resposta
insert into reports(user_id, language_app_key, category, kind, description, status, admin_reply_sent_at) values
 ('16000000-0000-0000-0000-0000000000a1','frances','bug_tecnico','problema','a','novo', null),
 ('16000000-0000-0000-0000-0000000000a1','frances','bug_tecnico','problema','b','confirmado', null),
 ('16000000-0000-0000-0000-0000000000a1','frances','bug_tecnico','problema','c','em_analise', now()),
 ('16000000-0000-0000-0000-0000000000a1','frances','bug_tecnico','problema','d','resolvido', null);

-- Banco: ficha ativa S1 e arquivada S2 da admin; ficha ativa S3 de outra professora
insert into review_bank_students(id, teacher_id, name, language_app_key, status) values
 ('16000000-0000-0000-0000-00000000b501','16000000-0000-0000-0000-0000000000ad','S1','frances','ativo'),
 ('16000000-0000-0000-0000-00000000b502','16000000-0000-0000-0000-0000000000ad','S2','frances','arquivado'),
 ('16000000-0000-0000-0000-00000000b503','16000000-0000-0000-0000-0000000000f2','S3','frances','ativo');
insert into review_bank_items(id, teacher_id, bank_student_id, language_app_key, item_type, question, answer, status, created_at) values
 ('16000000-0000-0000-0000-0000000001e1','16000000-0000-0000-0000-0000000000ad','16000000-0000-0000-0000-00000000b501','frances','vocabulario','q','a','pendente', now()),
 ('16000000-0000-0000-0000-0000000001e2','16000000-0000-0000-0000-0000000000ad','16000000-0000-0000-0000-00000000b501','frances','vocabulario','q','a','pendente', now() - interval '20 days'),
 ('16000000-0000-0000-0000-0000000001e3','16000000-0000-0000-0000-0000000000ad','16000000-0000-0000-0000-00000000b501','frances','vocabulario','q','a','aprovado', now()),
 ('16000000-0000-0000-0000-0000000001e4','16000000-0000-0000-0000-0000000000ad','16000000-0000-0000-0000-00000000b502','frances','vocabulario','q','a','pendente', now()),
 ('16000000-0000-0000-0000-0000000001e5','16000000-0000-0000-0000-0000000000f2','16000000-0000-0000-0000-00000000b503','frances','vocabulario','q','a','pendente', now());
insert into review_bank_requests(item_id, teacher_id, requester_id, bank_student_id, kind, status) values
 ('16000000-0000-0000-0000-0000000001e1','16000000-0000-0000-0000-0000000000ad','16000000-0000-0000-0000-0000000000a1','16000000-0000-0000-0000-00000000b501','cortar','pendente'),
 ('16000000-0000-0000-0000-0000000001e2','16000000-0000-0000-0000-0000000000ad','16000000-0000-0000-0000-0000000000a1','16000000-0000-0000-0000-00000000b501','cortar','recusado'),
 ('16000000-0000-0000-0000-0000000001e4','16000000-0000-0000-0000-0000000000ad','16000000-0000-0000-0000-0000000000a1','16000000-0000-0000-0000-00000000b502','cortar','pendente');

-- aulas para conferir: Notion approval+review da admin contam (no_account e da outra não); Google review+cancelled contam (pulado não)
insert into notion_pages(user_id, page_id, match_state) values
 ('16000000-0000-0000-0000-0000000000ad','p1','approval'), ('16000000-0000-0000-0000-0000000000ad','p2','review'),
 ('16000000-0000-0000-0000-0000000000ad','p3','no_account'), ('16000000-0000-0000-0000-0000000000f2','p4','review');
insert into google_calendar_events(user_id, calendar_id, event_id, match_state, skipped_at) values
 ('16000000-0000-0000-0000-0000000000ad','c','e1','review', null), ('16000000-0000-0000-0000-0000000000ad','c','e2','cancelled', null),
 ('16000000-0000-0000-0000-0000000000ad','c','e3','review', now()), ('16000000-0000-0000-0000-0000000000f2','c','e4','review', null);

-- convites: 14 dias exatos conta (<=); 3 dias não
insert into teacher_students(teacher_id, student_id, language_app_key, status, invited_at) values
 ('16000000-0000-0000-0000-0000000000ad','16000000-0000-0000-0000-0000000000c1','frances','invited', now() - interval '14 days'),
 ('16000000-0000-0000-0000-0000000000ad','16000000-0000-0000-0000-0000000000c2','frances','invited', now() - interval '3 days');

-- rotinas: caixa da madrugada ok, cartões ok, Agenda com erro de reconexão (e last_sync_at de agora), Notion parado há 30 dias,
-- e-mail de cartões ok, dupla sem registro
insert into review_bank_agent_inbox(teacher_id, payload, status, created_at) values ('16000000-0000-0000-0000-0000000000ad','{}','feito', now() - interval '2 hours');
insert into review_bank_agent_runs(teacher_id, ran_at) values ('16000000-0000-0000-0000-0000000000ad', now() - interval '3 hours');
insert into google_calendar_connections(user_id, refresh_token, last_sync_at, last_error) values ('16000000-0000-0000-0000-0000000000ad','x', now(), 'invalid_grant: token revoked');
insert into notion_connections(user_id, access_token, last_sync_at, last_error) values ('16000000-0000-0000-0000-0000000000ad','tok', now() - interval '30 days', null);
insert into teacher_cards_digest_log(teacher_id, student_id, kind, sent_on, status, created_at) values
 ('16000000-0000-0000-0000-0000000000ad','16000000-0000-0000-0000-0000000000a1','novos', current_date, 'sent', now() - interval '4 hours');

-- ---------- permissões ----------
select pg_temp.as_user(null); set local role anon;
insert into r select pg_temp.try('select admin_attention_summary()') like '%permission denied%', 'anônimo não executa';
reset role;
select pg_temp.as_user('16000000-0000-0000-0000-0000000000f2'); set local role authenticated;
insert into r select pg_temp.try('select admin_attention_summary()') = 'not_authorized', 'professora (não admin) recebe not_authorized';
insert into r select pg_temp.try('select _aov_routine(''x'',null,''own'',now(),null,null,null)') like '%permission denied%', 'ajudante interno fechado';
reset role;

-- ---------- sem pg_cron ----------
select pg_temp.as_user('16000000-0000-0000-0000-0000000000ad'); set local role authenticated;
create temp table s1 on commit drop as select admin_attention_summary() j;
insert into r select (j->'counts'->>'reports_unanswered')::int = 2, 'reports: novo e confirmado sem resposta (não conta respondido nem resolvido)' from s1;
insert into r select (j->'counts'->>'bank_requests')::int = 1, 'pedidos: só pendente de ficha ativa' from s1;
insert into r select (j->'counts'->>'bank_items_week')::int = 1 and (j->'counts'->>'bank_items_total')::int = 2, 'itens: 1 da semana, 2 no total (sem arquivada nem de outra professora)' from s1;
insert into r select (j->'counts'->>'classes_notion')::int = 2 and (j->'counts'->>'classes_gcal')::int = 2, 'aulas: 2 do Notion e 2 do Google (sem no_account, pulado nem de outra)' from s1;
insert into r select (j->'counts'->>'invites_expired')::int = 1, 'convite com 14 dias exatos conta; com 3 não' from s1;
insert into r select (j->>'cron_available')::boolean is false, 'sem pg_cron: cron_available falso, sem quebrar' from s1;
insert into r select pg_temp.rot(j,'bank_notebooks')->>'state' = 'ok', 'leitura dos cadernos ok' from s1;
insert into r select pg_temp.rot(j,'bank_cards')->>'state' = 'ok', 'cartões da madrugada ok' from s1;
insert into r select pg_temp.rot(j,'gcal')->>'state' = 'error' and pg_temp.rot(j,'gcal')->>'detail' = 'reconnect', 'Agenda com erro de token = erro "reconnect" mesmo com last_sync_at de agora' from s1;
insert into r select pg_temp.rot(j,'notion')->>'state' = 'late', 'Notion parado há 30 dias = atrasada' from s1;
insert into r select pg_temp.rot(j,'cards_digest')->>'state' = 'ok', 'e-mail de cartões ok pelo registro' from s1;
insert into r select pg_temp.rot(j,'duo_weekly')->>'state' = 'unknown', 'dupla sem registro = sem informação' from s1;
insert into r select pg_temp.rot(j,'notifications')->>'state' = 'unknown' and pg_temp.rot(j,'notifications')->>'source' = 'cron_http', 'avisos diários sem pg_cron = sem informação, origem cron_http' from s1;
insert into r select position('invalid_grant' in j::text) = 0, 'texto do erro nunca sai (só código)' from s1;
reset role;

-- ---------- erros novos na caixa e no e-mail ----------
insert into review_bank_agent_inbox(teacher_id, payload, status, created_at) values ('16000000-0000-0000-0000-0000000000ad','{}','processando', now() - interval '2 hours');
insert into teacher_cards_digest_log(teacher_id, student_id, kind, sent_on, status, created_at) values
 ('16000000-0000-0000-0000-0000000000ad','16000000-0000-0000-0000-0000000000c1','novos', current_date, 'error', now());
update notion_connections set access_token = '' where user_id = '16000000-0000-0000-0000-0000000000ad';
delete from google_calendar_connections where user_id = '16000000-0000-0000-0000-0000000000ad';

-- ---------- pg_cron de mentira (só para o teste) ----------
create schema cron;
create table cron.job(jobid bigint primary key, jobname text, schedule text, active boolean, command text);
create table cron.job_run_details(runid bigint primary key, jobid bigint, start_time timestamptz, status text, return_message text);
insert into cron.job values
 (1,'notification-cron-diario','0 22 * * *', true, 'SEGREDO_CMD'), (2,'rb-agent-sweep','*/5 * * * *', true, 'x'),
 (3,'purge-bank-typed-text','23 7 * * *', true, 'x'), (4,'oauth-pending-purge','17 * * * *', false, 'x'),
 (5,'novo-job','*/10 * * * *', true, 'x'), (6,'rb-agent-nightly','30 5 * * *', true, 'x');
insert into cron.job_run_details values
 (1,1, now() - interval '2 days','succeeded','SEGREDO_MSG'), (2,2, now() - interval '2 minutes','succeeded',''),
 (3,3, now() - interval '5 hours','failed','boom'), (4,4, now() - interval '1 hour','succeeded',''),
 (5,5, now() - interval '3 minutes','succeeded',''), (6,6, now() - interval '3 hours','failed','x');

select pg_temp.as_user('16000000-0000-0000-0000-0000000000ad'); set local role authenticated;
create temp table s2 on commit drop as select admin_attention_summary() j;
insert into r select (j->>'cron_available')::boolean, 'com pg_cron: cron_available' from s2;
insert into r select pg_temp.rot(j,'bank_notebooks')->>'detail' = 'stuck', 'caixa "processando" há 2 h = erro "stuck"' from s2;
insert into r select pg_temp.rot(j,'cards_digest')->>'detail' = 'send_failed', 'e-mail com erro na última rodada = send_failed' from s2;
insert into r select pg_temp.rot(j,'notion')->>'state' = 'off' and pg_temp.rot(j,'notion')->>'detail' = 'not_connected', 'Notion sem token = não ligado' from s2;
insert into r select pg_temp.rot(j,'gcal')->>'detail' = 'not_connected', 'Agenda sem ligação = não ligada' from s2;
insert into r select pg_temp.rot(j,'notifications')->>'state' = 'late', 'avisos diários: última ordem há 2 dias = atrasada' from s2;
insert into r select pg_temp.rot(j,'bank_sweep')->>'state' = 'ok', 'varredura a cada 5 min: ok (limite 20 min)' from s2;
insert into r select pg_temp.rot(j,'purge_typed')->>'detail' = 'cron_failed', 'job que falhou = cron_failed' from s2;
insert into r select pg_temp.rot(j,'oauth_purge')->>'state' = 'off', 'job desligado = cinza' from s2;
insert into r select pg_temp.rot(j,'novo-job')->>'state' = 'ok' and pg_temp.rot(j,'novo-job')->>'key' = 'job', 'job fora do mapa entra pelo nome' from s2;
insert into r select pg_temp.rot(j,'bank_cards')->>'detail' = 'cron_failed', 'cartões da madrugada: cron falhou = erro' from s2;
insert into r select position('SEGREDO' in j::text) = 0, 'nunca devolve comando nem mensagem do job' from s2;
reset role;

insert into r select bool_and(p.prosecdef and array_to_string(p.proconfig, ',') like '%search_path=public%'), 'função principal: security definer com search_path'
  from pg_proc p where p.proname = 'admin_attention_summary';

select case when ok then 'ok   ' else 'FALHA' end || ' ' || name from r;
select count(*) filter (where ok) || '/' || count(*) || ' passaram' from r;
rollback;
