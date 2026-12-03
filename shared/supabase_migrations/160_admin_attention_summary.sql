-- 160: Central de Controle, Fase 2 ("Precisa de você" e saúde das rotinas). Plano: docs/central-de-controle-plano.md, seção 6.
-- Só LEITURA: três funções novas (duas internas, fechadas), nenhuma tabela muda. Só a admin chama; o resto recebe not_authorized.
--
-- admin_attention_summary() devolve:
--   counts: reports abertos sem resposta, pedidos de alunas no Banco, itens do Banco pendentes (da semana e total), aulas para
--           conferir (Notion e Google, mesma regra do contador "Para conferir (N)" da aba Aulas) e convites vencidos;
--   routines: uma linha por rotina automática { key, name, source, state, detail, last_run }.
--     state: off (desligada/não ligada) > error > late (atrasada) > ok > unknown (sem informação).
--     source: own (registro da própria rotina), cron_sql (o resultado do pg_cron é o resultado real),
--             cron_http (o pg_cron só prova que o pedido saiu).
--     detail: só CÓDIGOS (a tela traduz; site em inglês sem português): reconnect, sync_failed, stuck, send_failed, disabled,
--             not_connected, cron_failed, late.
-- O esquema cron (pg_cron) só é lido se existir (no Postgres local de teste não existe) e nunca devolve comando nem mensagem do job.

-- Limite para "atrasada" a partir do horário do job (cron de 5 campos).
create or replace function public._aov_cron_limit(p_schedule text)
returns interval language sql immutable set search_path = public as $$
  select case
    when p_schedule ~ '^\*/[0-9]+ \* \* \* \*$' then make_interval(mins => 4 * substring(p_schedule from '^\*/([0-9]+)')::int)
    when p_schedule ~ '^[0-9]+ \* \* \* \*$' then interval '2 hours'
    when p_schedule ~ '^[0-9]+ [0-9]+ \* \* \*$' then interval '26 hours'
    when p_schedule ~ '^[0-9]+ [0-9]+ \* \* [0-9]+$' then interval '8 days'
    else null end;
$$;

-- Uma linha de rotina. Ordem da luz: desligada > erro > sem informação > atrasada > ok.
create or replace function public._aov_routine(p_key text, p_name text, p_source text, p_last timestamptz, p_limit interval,
                                               p_error text, p_off text)
returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object(
    'key', p_key, 'name', p_name, 'source', p_source, 'last_run', p_last,
    'state', case when p_off is not null then 'off'
                  when p_error is not null then 'error'
                  when p_last is null then 'unknown'
                  when p_limit is not null and p_last < now() - p_limit then 'late'
                  else 'ok' end,
    'detail', case when p_off is not null then p_off
                   when p_error is not null then p_error
                   when p_last is not null and p_limit is not null and p_last < now() - p_limit then 'late'
                   else null end);
$$;
revoke all on function public._aov_cron_limit(text), public._aov_routine(text, text, text, timestamptz, interval, text, text)
  from public, anon, authenticated;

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

  -- ---------- Só pelo pg_cron ----------
  foreach v_err in array array['notification-cron-diario:notifications:cron_http', 'rb-agent-sweep:bank_sweep:cron_sql',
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
