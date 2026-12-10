-- 162 + 163 (lembrete escolhido pela professora). Transação + ROLLBACK, Postgres LOCAL (nunca produção).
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

-- ad = admin; a1 = Ana (estudou há 12 dias, sem cartões -> A); a2 = Bia (com cartão ativo -> B); a3 = Cris (nunca estudou -> C);
-- a4 = Duda (e-mail desligado); a5 = Eva (Português); a6 = Fabi (sem vínculo); a7 = Gabi (sem preferência salva)
insert into auth.users(id, email) values
  ('16200000-0000-0000-0000-0000000000ad','ad162@x.invalid'), ('16200000-0000-0000-0000-0000000000a1','a1@x.invalid'),
  ('16200000-0000-0000-0000-0000000000a2','a2@x.invalid'), ('16200000-0000-0000-0000-0000000000a3','a3@x.invalid'),
  ('16200000-0000-0000-0000-0000000000a4','a4@x.invalid'), ('16200000-0000-0000-0000-0000000000a5','a5@x.invalid'),
  ('16200000-0000-0000-0000-0000000000a6','a6@x.invalid'), ('16200000-0000-0000-0000-0000000000a7','a7@x.invalid');
insert into profiles(user_id, display_name) values
  ('16200000-0000-0000-0000-0000000000ad','Admin'), ('16200000-0000-0000-0000-0000000000a1','Ana'), ('16200000-0000-0000-0000-0000000000a2','Bia'),
  ('16200000-0000-0000-0000-0000000000a3','Cris'), ('16200000-0000-0000-0000-0000000000a4','Duda'), ('16200000-0000-0000-0000-0000000000a5','Eva'),
  ('16200000-0000-0000-0000-0000000000a6','Fabi'), ('16200000-0000-0000-0000-0000000000a7','Gabi')
  on conflict (user_id) do update set display_name = excluded.display_name;
insert into account_roles(user_id, role) values ('16200000-0000-0000-0000-0000000000ad','admin');
insert into teacher_students(teacher_id, student_id, language_app_key, status)
  select '16200000-0000-0000-0000-0000000000ad', ('16200000-0000-0000-0000-0000000000' || x)::uuid, l, 'active'
    from (values ('a1','frances'), ('a2','frances'), ('a3','frances'), ('a4','frances'), ('a5','portugues'), ('a7','frances')) v(x, l);
insert into progress(user_id, data) values
  ('16200000-0000-0000-0000-0000000000a1', jsonb_build_object('frances', jsonb_build_object('lastStudyDay', to_char((now() at time zone 'America/Sao_Paulo')::date - 12, 'YYYY-MM-DD')))),
  ('16200000-0000-0000-0000-0000000000a2', jsonb_build_object('frances@en', jsonb_build_object('lastStudyDay', to_char((now() at time zone 'America/Sao_Paulo')::date - 8, 'YYYY-MM-DD')), '_meta', '{"uiLanguage":"en"}'::jsonb)),
  ('16200000-0000-0000-0000-0000000000a4', jsonb_build_object('frances', jsonb_build_object('lastStudyDay', to_char((now() at time zone 'America/Sao_Paulo')::date - 9, 'YYYY-MM-DD'))))
  on conflict (user_id) do update set data = excluded.data;
insert into notification_preferences(user_id, channels)
  select ('16200000-0000-0000-0000-0000000000' || x)::uuid, '{"reengajamento":["in_app","email"]}'::jsonb from unnest(array['a1','a2','a3','a5','a6']) x
  on conflict (user_id) do update set channels = excluded.channels;
insert into notification_preferences(user_id, channels) values ('16200000-0000-0000-0000-0000000000a4', '{"reengajamento":["in_app"]}')
  on conflict (user_id) do update set channels = excluded.channels;
insert into teacher_flashcards(teacher_id, student_id, language_app_key, front, back_trans, status) values
  ('16200000-0000-0000-0000-0000000000ad','16200000-0000-0000-0000-0000000000a2','frances','bonjour','oi','active'),
  ('16200000-0000-0000-0000-0000000000ad','16200000-0000-0000-0000-0000000000a1','frances','merci','obrigado','archived');

-- o site (aluna) não lê nem grava, não chama as funções da admin
select pg_temp.as_user('16200000-0000-0000-0000-0000000000a1'); set local role authenticated;
insert into r select pg_temp.try('select count(*) from teacher_reminders') like '%permission denied%', 'aluna não lê o registro';
insert into r select pg_temp.try('select admin_reminder_context(''16200000-0000-0000-0000-0000000000a2'', ''frances'')') = 'not_authorized', 'aluna não vê o contexto';
insert into r select pg_temp.try('select admin_reminder_claim(''16200000-0000-0000-0000-0000000000a2'', ''frances'', ''oi'')') = 'not_authorized', 'aluna não envia';
insert into r select pg_temp.try('select _reminder_check(''16200000-0000-0000-0000-0000000000ad'', ''16200000-0000-0000-0000-0000000000a2'', ''frances'')') like '%permission denied%', 'função interna fechada';
insert into r select pg_temp.try('select _teacher_reminder_unsubscribe(''16200000-0000-0000-0000-0000000000a1'')') like '%permission denied%', 'sair só pelo service role';
insert into r select pg_temp.try('select teacher_reminder_signing_key()') like '%permission denied%', 'chave só pelo service role';
reset role;
select pg_temp.as_user(null); set local role anon;
insert into r select pg_temp.try('select admin_reminder_context(''16200000-0000-0000-0000-0000000000a2'', ''frances'')') like '%permission denied%', 'sem login: fechado';
reset role;

select pg_temp.as_user('16200000-0000-0000-0000-0000000000ad'); set local role authenticated;
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a1', 'frances') ->> 'variant') = 'A', 'Ana sem cartão ativo: A';
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a1', 'frances') ->> 'days')::int = 12, 'Ana: 12 dias (dia de Brasília)';
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a1', 'frances') ->> 'ui_lang') = 'pt-BR', 'Ana: site em português';
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a2', 'frances') ->> 'variant') = 'B', 'Bia com cartão ativo: B';
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a2', 'frances') ->> 'days')::int = 8, 'Bia: bloco frances@en conta';
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a2', 'frances') ->> 'ui_lang') = 'en', 'Bia: site em inglês';
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a3', 'frances') ->> 'variant') = 'C'
                 and admin_reminder_context('16200000-0000-0000-0000-0000000000a3', 'frances') -> 'days' = 'null'::jsonb, 'Cris nunca estudou: C, sem dias';
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a4', 'frances') ->> 'reason') = 'email_off', 'Duda desligou: não envia';
-- Português (175, P-086, 2026-12-10): liberado, menos o texto A (sem cartões da professora), que fica desativado com 'no_cards'
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a5', 'portugues') ->> 'variant') = 'C'
                 and (admin_reminder_context('16200000-0000-0000-0000-0000000000a5', 'portugues') ->> 'can_send')::boolean, 'Português nunca estudou: C liberado';
reset role;
insert into progress(user_id, data) values ('16200000-0000-0000-0000-0000000000a5', jsonb_build_object('portugues@en', jsonb_build_object('lastStudyDay', to_char((now() at time zone 'America/Sao_Paulo')::date - 10, 'YYYY-MM-DD'))))
  on conflict (user_id) do update set data = excluded.data;
select pg_temp.as_user('16200000-0000-0000-0000-0000000000ad'); set local role authenticated;
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a5', 'portugues') ->> 'reason') = 'no_cards'
                 and not (admin_reminder_context('16200000-0000-0000-0000-0000000000a5', 'portugues') ->> 'can_send')::boolean, 'Português sem cartões (A): desativado, no_cards';
insert into r select (admin_reminder_claim('16200000-0000-0000-0000-0000000000a5', 'portugues', 'oi') ->> 'reason') = 'no_cards', 'Português A: o envio também recusa';
reset role;
insert into teacher_flashcards(teacher_id, student_id, language_app_key, front, back_trans, status) values
  ('16200000-0000-0000-0000-0000000000ad','16200000-0000-0000-0000-0000000000a5','portugues','oi','hi','active');
select pg_temp.as_user('16200000-0000-0000-0000-0000000000ad'); set local role authenticated;
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a5', 'portugues') ->> 'variant') = 'B'
                 and (admin_reminder_context('16200000-0000-0000-0000-0000000000a5', 'portugues') ->> 'can_send')::boolean, 'Português com cartões: B liberado';
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a6', 'frances') ->> 'reason') = 'not_linked'
                 and not (admin_reminder_context('16200000-0000-0000-0000-0000000000a6', 'frances') ? 'display_name'), 'sem vínculo: recusado e sem dados';
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a7', 'frances') ->> 'reason') = 'email_off', 'sem preferência salva: e-mail exige opt-in';
insert into r select not (admin_reminder_context('16200000-0000-0000-0000-0000000000a1', 'frances')::text ~ '@'), 'contexto nunca leva e-mail';
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a1', 'frances') ->> 'can_send')::boolean, 'Ana pode receber';

-- envio: assunto limpo, grava pending, segundo pedido barrado
insert into r select pg_temp.try('select admin_reminder_claim(''16200000-0000-0000-0000-0000000000a1'', ''frances'', ''   '')') = 'invalid_subject', 'assunto vazio recusado';
insert into r select pg_temp.try('select admin_reminder_claim(''16200000-0000-0000-0000-0000000000a1'', ''frances'', repeat(''x'', 121))') = 'invalid_subject', 'assunto longo recusado';
insert into r select (admin_reminder_claim('16200000-0000-0000-0000-0000000000a1', 'frances', E'Ana,\r\n oi\x01\x0b!') ->> 'subject') = 'Ana, oi !', 'quebra de linha e controle somem do assunto (163)';
insert into r select (admin_reminder_claim('16200000-0000-0000-0000-0000000000a1', 'frances', 'de novo') ->> 'reason') = 'weekly_limit', 'pending recente: barra o segundo';
insert into r select (admin_reminder_claim('16200000-0000-0000-0000-0000000000a6', 'frances', 'oi') ->> 'reason') = 'not_linked', 'claim sem vínculo: recusado';
insert into r select (admin_reminder_claim('16200000-0000-0000-0000-0000000000a4', 'frances', 'oi') ->> 'reason') = 'email_off', 'claim com e-mail desligado: recusado';
insert into r select jsonb_array_length(admin_reminders_recent()) = 1 and (admin_reminders_recent() -> 0 ->> 'status') = 'pending', 'lista mostra o envio';
reset role;

-- erro claro libera; unknown e sent contam; pending vencido (mais de 15 min) libera
update teacher_reminders set status = 'error' where student_id = '16200000-0000-0000-0000-0000000000a1';
set local role authenticated;
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a1', 'frances') ->> 'can_send')::boolean, 'erro do envio: pode tentar de novo';
reset role;
update teacher_reminders set status = 'unknown' where student_id = '16200000-0000-0000-0000-0000000000a1';
set local role authenticated;
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a1', 'frances') ->> 'reason') = 'weekly_limit', 'não deu para confirmar: conta no limite';
reset role;
update teacher_reminders set status = 'pending', created_at = now() - interval '20 minutes' where student_id = '16200000-0000-0000-0000-0000000000a1';
set local role authenticated;
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a1', 'frances') ->> 'reason') = 'weekly_limit', 'pending antigo (resultado não gravado) conta no limite (163)';
reset role;
update teacher_reminders set status = 'sent', sent_at = now() - interval '6 days 23 hours', created_at = now() - interval '6 days 23 hours'
 where student_id = '16200000-0000-0000-0000-0000000000a1';
set local role authenticated;
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a1', 'frances') ->> 'reason') = 'weekly_limit'
                 and (admin_reminder_context('16200000-0000-0000-0000-0000000000a1', 'frances') ->> 'next_allowed_at')::timestamptz < now() + interval '2 hours', '6 dias e 23 h: ainda barra, libera em 1 h';
reset role;
update teacher_reminders set created_at = now() - interval '7 days 1 hour' where student_id = '16200000-0000-0000-0000-0000000000a1';
set local role authenticated;
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a1', 'frances') ->> 'can_send')::boolean, '7 dias depois: libera';
reset role;

-- teto de 15 por dia da professora
insert into teacher_reminders(teacher_id, student_id, language_app_key, variant, subject, status)
  select '16200000-0000-0000-0000-0000000000ad', '16200000-0000-0000-0000-0000000000a6', 'frances', 'A', 'x', 'sent' from generate_series(1, 15);
set local role authenticated;
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a2', 'frances') ->> 'reason') = 'daily_cap', '15 no dia: teto';
reset role;

-- aviso automático recente e última aula
insert into notifications(user_id, language_app_key, category, event_type, body, created_at)
  values ('16200000-0000-0000-0000-0000000000a3', 'frances', 'reengajamento', 'user_inactive_9', 'x', now() - interval '1 day');
insert into teacher_class_logs(teacher_id, student_id, language_app_key, class_date)
  values ('16200000-0000-0000-0000-0000000000ad', '16200000-0000-0000-0000-0000000000a3', 'frances', (now() at time zone 'America/Sao_Paulo')::date - 2);
set local role authenticated;
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a3', 'frances') ->> 'auto_recent')::boolean, 'automático há 1 dia: aviso';
insert into r select (admin_reminder_context('16200000-0000-0000-0000-0000000000a3', 'frances') ->> 'last_class_date')
                 = to_char((now() at time zone 'America/Sao_Paulo')::date - 2, 'YYYY-MM-DD'), 'última aula aparece';
reset role;

-- "Parar de receber": tira só o e-mail de lembretes
select _teacher_reminder_unsubscribe('16200000-0000-0000-0000-0000000000a1');
insert into r select (select channels -> 'reengajamento' from notification_preferences where user_id = '16200000-0000-0000-0000-0000000000a1') = '["in_app"]'::jsonb, 'sair: tira só o e-mail';

-- excluir conta apaga o registro junto (on delete cascade)
delete from auth.users where id = '16200000-0000-0000-0000-0000000000a1';
insert into r select not exists (select 1 from teacher_reminders where student_id = '16200000-0000-0000-0000-0000000000a1'), 'conta excluída: registro sai junto';

select (case when ok then 'ok   ' else 'FALHA' end) || ' ' || name from r;
select count(*) filter (where ok) || '/' || count(*) || ' (162)' from r;
rollback;
