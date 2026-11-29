-- 161: Central de Controle, luz "Avisos e push diários" confiável (pedido da autora, 2026-11-28). Plano: docs/central-de-controle-plano.md.
-- 1) Tabela notification_cron_runs: a Edge Function notification-cron grava "running" ao começar e "ok"/"error" ao terminar, com as
--    contagens (sem nenhum dado pessoal). Só o service role grava; ninguém lê pelo site (a leitura é pela função da admin abaixo).
-- 2) admin_attention_summary() (da 160) passa a ler esse registro: última rodada que terminou bem; erro se a última deu erro; "parada"
--    se ficou em "running" por mais de 1 hora; "algumas contas deram erro" se terminou com erros por conta. Enquanto a tabela estiver
--    vazia (função ainda sem o registro), continua como antes ("a ordem foi enviada", pelo pg_cron).
-- Nada é apagado nem removido. O resto da 160 não muda.

create table if not exists public.notification_cron_runs (
  id bigint generated always as identity primary key,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null default 'running' check (status in ('running', 'ok', 'error')),
  users_scanned int,
  notifications_created int,
  error_count int
);
create index if not exists notification_cron_runs_started_idx on public.notification_cron_runs (started_at desc);
alter table public.notification_cron_runs enable row level security;
revoke all on public.notification_cron_runs from public, anon, authenticated;

create or replace function public.admin_attention_summary()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_cron jsonb;            -- { jobname: { schedule, active, last, status } } ou null sem pg_cron
  v_counts jsonb;
  v_r jsonb := '[]'::jsonb;
  j jsonb;
  v_last timestamptz;
  v_err text;
  v_off text;
  v_conn record;
  v_run record;
  v_mapped text[] := array['rb-agent-nightly', 'rb-agent-sweep', 'gcal-sync', 'notion-sync', 'notification-cron-diario',
                           'teacher-cards-digest-diario', 'duo-pair-weekly', 'purge-course-restart-backups',
                           'purge-bank-typed-text', 'oauth-pending-purge'];
  v_job record;
begin
  if not public.is_admin() then raise exception 'not_authorized' using errcode = '42501'; end if;

  -- ---------- contagens ----------
  select jsonb_build_object(
    'reports_unanswered', (select count(*) from public.reports r
                            where r.status in ('novo', 'em_analise', 'confirmado', 'em_desenvolvimento') and r.admin_reply_sent_at is null),
    'bank_requests', (select count(*) from public.review_bank_requests q
                        join public.review_bank_students s on s.id = q.bank_student_id and s.status = 'ativo'
                       where q.status = 'pendente' and q.teacher_id = v_uid),
    'bank_items_week', (select count(*) from public.review_bank_items i
                          join public.review_bank_students s on s.id = i.bank_student_id and s.status = 'ativo' and s.teacher_id = v_uid
                         where i.status = 'pendente' and i.created_at > now() - interval '7 days'),
    'bank_items_total', (select count(*) from public.review_bank_items i
                           join public.review_bank_students s on s.id = i.bank_student_id and s.status = 'ativo' and s.teacher_id = v_uid
                          where i.status = 'pendente'),
    'classes_notion', (select count(*) from public.notion_pages n where n.user_id = v_uid and n.match_state in ('approval', 'review')),
    'classes_gcal', (select count(*) from public.google_calendar_events g
                      where g.user_id = v_uid and g.match_state in ('review', 'cancelled') and g.skipped_at is null),
    'invites_expired', (select count(*) from public.teacher_students ts
                         where ts.teacher_id = v_uid and ts.status = 'invited' and ts.invited_at <= now() - interval '14 days')
  ) into v_counts;

  -- ---------- pg_cron (só se existir; só nome, horário, ligado, última rodada e status) ----------
  v_cron := null;
  if to_regclass('cron.job') is not null and to_regclass('cron.job_run_details') is not null then
    begin
      execute $q$
        select coalesce(jsonb_object_agg(j.jobname, jsonb_build_object('schedule', j.schedule, 'active', j.active,
                                                                       'last', d.start_time, 'status', d.status)), '{}'::jsonb)
          from cron.job j
          left join lateral (select r.start_time, r.status from cron.job_run_details r
                              where r.jobid = j.jobid and r.start_time > now() - interval '9 days'
                              order by r.start_time desc limit 1) d on true
         where j.jobname is not null
      $q$ into v_cron;
    exception when insufficient_privilege or undefined_table or undefined_column then
      v_cron := null;
    end;
  end if;

  -- ---------- Banco: leitura dos cadernos (caixa de entrada da tarefa da madrugada, 1 por dia) ----------
  select max(created_at) into v_last from public.review_bank_agent_inbox;
  v_err := case
    when exists (select 1 from public.review_bank_agent_inbox where status = 'erro' and created_at > now() - interval '7 days') then 'send_failed'
    when exists (select 1 from public.review_bank_agent_inbox where status in ('pendente', 'processando') and created_at < now() - interval '1 hour') then 'stuck'
    else null end;
  v_r := v_r || public._aov_routine('bank_notebooks', null, 'own', v_last, interval '26 hours', v_err, null);

  -- ---------- Banco: cartões da madrugada (review_bank_agent_runs + cron rb-agent-nightly) ----------
  j := v_cron -> 'rb-agent-nightly';
  select max(ran_at) into v_last from public.review_bank_agent_runs;
  v_r := v_r || public._aov_routine('bank_cards', null, 'own', v_last, interval '26 hours',
           case when j ->> 'status' = 'failed' then 'cron_failed' end,
           case when j is not null and (j ->> 'active')::boolean is false then 'disabled' end);

  -- ---------- Google Agenda (o erro também grava last_sync_at: last_error decide primeiro) ----------
  j := v_cron -> 'gcal-sync';
  select c.last_sync_at, c.last_error into v_conn from public.google_calendar_connections c where c.user_id = v_uid;
  if not found then
    v_r := v_r || public._aov_routine('gcal', null, 'own', null, null, null, 'not_connected');
  else
    v_r := v_r || public._aov_routine('gcal', null, 'own', v_conn.last_sync_at, coalesce(public._aov_cron_limit(j ->> 'schedule'), interval '1 hour'),
             case when v_conn.last_error is null then null
                  when v_conn.last_error ~* '(reconnect|invalid_grant|revoked|unauthori)' then 'reconnect'
                  else 'sync_failed' end,
             case when j is not null and (j ->> 'active')::boolean is false then 'disabled' end);
  end if;

  -- ---------- Notion (token vazio = desligado; o erro não mexe em last_sync_at) ----------
  j := v_cron -> 'notion-sync';
  select c.last_sync_at, c.last_error, coalesce(c.access_token, '') = '' as sem_token into v_conn
    from public.notion_connections c where c.user_id = v_uid;
  if not found or v_conn.sem_token then
    v_r := v_r || public._aov_routine('notion', null, 'own', null, null, null, 'not_connected');
  else
    v_r := v_r || public._aov_routine('notion', null, 'own', v_conn.last_sync_at, coalesce(public._aov_cron_limit(j ->> 'schedule'), interval '2 hours'),
             case when v_conn.last_error is null then null
                  when v_conn.last_error ~* '(reconnect|unauthori|invalid_grant|401)' then 'reconnect'
                  else 'sync_failed' end,
             case when j is not null and (j ->> 'active')::boolean is false then 'disabled' end);
  end if;

  -- ---------- E-mail "cartões novos": atrasada pelo cron (dia sem destinatário não grava nada); erro só na última rodada ----------
  j := v_cron -> 'teacher-cards-digest-diario';
  v_err := case when exists (select 1 from public.teacher_cards_digest_log l
                              where l.sent_on = (select max(sent_on) from public.teacher_cards_digest_log)
                                and (l.status = 'error' or (l.status = 'pending' and l.created_at < now() - interval '1 hour')))
                then 'send_failed'
                when j ->> 'status' = 'failed' then 'cron_failed' end;
  v_r := v_r || public._aov_routine('cards_digest', null, 'own',
           coalesce((j ->> 'last')::timestamptz, (select max(created_at) from public.teacher_cards_digest_log)),
           coalesce(public._aov_cron_limit(j ->> 'schedule'), interval '26 hours'), v_err,
           case when j is not null and (j ->> 'active')::boolean is false then 'disabled' end);

  -- ---------- Dupla da semana (registro próprio duo_pairing_runs) ----------
  j := v_cron -> 'duo-pair-weekly';
  select max(ran_at) into v_last from public.duo_pairing_runs;
  v_r := v_r || public._aov_routine('duo_weekly', null, 'own', v_last, interval '8 days',
           case when j ->> 'status' = 'failed' then 'cron_failed' end,
           case when j is not null and (j ->> 'active')::boolean is false then 'disabled' end);

  -- ---------- Avisos e push diários: registro próprio da rodada (161); sem nenhuma linha ainda, só o pg_cron ("a ordem foi enviada") ----------
  j := v_cron -> 'notification-cron-diario';
  if exists (select 1 from public.notification_cron_runs) then
    select r.status, r.started_at, r.error_count into v_run from public.notification_cron_runs r order by r.started_at desc limit 1;
    select max(finished_at) into v_last from public.notification_cron_runs where status = 'ok';
    v_r := v_r || public._aov_routine('notifications', null, 'own', v_last,
             coalesce(public._aov_cron_limit(j ->> 'schedule'), interval '26 hours'),
             case when v_run.status = 'error' then 'cron_failed'
                  when v_run.status = 'running' and v_run.started_at < now() - interval '1 hour' then 'stuck'
                  when v_run.status = 'ok' and coalesce(v_run.error_count, 0) > 0 then 'some_failed'
                  when j ->> 'status' = 'failed' then 'cron_failed' end,
             case when j is not null and (j ->> 'active')::boolean is false then 'disabled' end);
  else
    v_r := v_r || public._aov_routine('notifications', null, 'cron_http', (j ->> 'last')::timestamptz,
             public._aov_cron_limit(j ->> 'schedule'),
             case when j ->> 'status' = 'failed' then 'cron_failed' end,
             case when j is not null and (j ->> 'active')::boolean is false then 'disabled' end);
  end if;

  -- ---------- Só pelo pg_cron ----------
  foreach v_err in array array['rb-agent-sweep:bank_sweep:cron_sql',
                                'purge-course-restart-backups:purge_restart:cron_sql', 'purge-bank-typed-text:purge_typed:cron_sql',
                                'oauth-pending-purge:oauth_purge:cron_sql'] loop
    j := v_cron -> split_part(v_err, ':', 1);
    v_r := v_r || public._aov_routine(split_part(v_err, ':', 2), null, split_part(v_err, ':', 3), (j ->> 'last')::timestamptz,
             public._aov_cron_limit(j ->> 'schedule'),
             case when j ->> 'status' = 'failed' then 'cron_failed' end,
             case when j is not null and (j ->> 'active')::boolean is false then 'disabled' end);
  end loop;

  -- ---------- Jobs que não estão no mapa entram pelo nome ----------
  if v_cron is not null then
    for v_job in select key as jobname, value as info from jsonb_each(v_cron) where not (key = any(v_mapped)) order by key loop
      v_r := v_r || public._aov_routine('job', v_job.jobname, 'cron_sql', (v_job.info ->> 'last')::timestamptz,
               public._aov_cron_limit(v_job.info ->> 'schedule'),
               case when v_job.info ->> 'status' = 'failed' then 'cron_failed' end,
               case when (v_job.info ->> 'active')::boolean is false then 'disabled' end);
    end loop;
  end if;

  return jsonb_build_object('counts', v_counts, 'routines', v_r, 'cron_available', v_cron is not null, 'generated_at', now());
end $$;

revoke all on function public.admin_attention_summary() from public, anon;
grant execute on function public.admin_attention_summary() to authenticated;
