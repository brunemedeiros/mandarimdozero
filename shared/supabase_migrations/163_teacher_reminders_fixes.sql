-- 163: ajustes do lembrete escolhido pela professora (162), pedidos pela revisão de segurança (2026-11-29). Plano: docs/central-de-controle-plano.md 9.3.
-- 1) Registro que ficou em "pending" (a função caiu ou não conseguiu gravar o resultado depois de chamar o Resend) conta no limite da
--    semana em qualquer idade, como "não deu para confirmar": melhor segurar um lembrete do que mandar dois. O teto diário usa o MESMO
--    critério (sent, unknown e pending; só error não conta).
-- 2) Teto de 15 por dia com trava própria da professora (antes só havia a trava por aluna; dois envios juntos para alunas diferentes
--    podiam passar de 15). Ordem fixa das travas: primeiro a do dia, depois a da aluna.
-- 3) Assunto sem nenhum caractere de controle (antes só \r \n \t).
-- Só substitui as duas funções (create or replace). Nada é apagado.

create or replace function public._reminder_check(p_teacher uuid, p_student uuid, p_language text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_linked boolean;
  v_name text;
  v_last date;
  v_days int;
  v_cards boolean;
  v_variant text;
  v_has_email boolean;
  v_email_on boolean;
  v_last_manual timestamptz;
  v_next timestamptz;
  v_today_count int;
  v_last_auto timestamptz;
  v_last_class date;
  v_reason text;
begin
  select exists (select 1 from public.teacher_students ts
                  where ts.teacher_id = p_teacher and ts.student_id = p_student
                    and ts.language_app_key = p_language and ts.status = 'active') into v_linked;
  if not v_linked then
    return jsonb_build_object('can_send', false, 'reason', 'not_linked');
  end if;

  select coalesce(nullif(p.display_name, ''), p.username) into v_name from public.profiles p where p.user_id = p_student;

  select max(d) into v_last from (
    select (g.data -> k ->> 'lastStudyDay') as s from public.progress g, jsonb_object_keys(g.data) k
     where g.user_id = p_student and (k = p_language or k like p_language || '@%')
  ) x, lateral (select case when x.s ~ '^\d{4}-\d{2}-\d{2}$' then x.s::date end as d) y;
  v_days := case when v_last is null then null else greatest(0, v_today - v_last) end;

  select exists (select 1 from public.teacher_flashcards f
                  where f.student_id = p_student and f.language_app_key = p_language and f.status = 'active') into v_cards;
  v_variant := case when v_last is null then 'C' when v_cards then 'B' else 'A' end;

  select coalesce(u.email, '') <> '' into v_has_email from auth.users u where u.id = p_student;
  v_has_email := coalesce(v_has_email, false);
  select coalesce(np.channels -> 'reengajamento' ? 'email', false) into v_email_on
    from public.notification_preferences np where np.user_id = p_student;
  v_email_on := coalesce(v_email_on, false);

  -- contam no limite: sent, unknown e pending (qualquer idade); só error libera
  select max(r.created_at) into v_last_manual from public.teacher_reminders r
   where r.student_id = p_student and r.status <> 'error' and r.created_at > now() - interval '7 days';
  v_next := v_last_manual + interval '7 days';

  select count(*) into v_today_count from public.teacher_reminders r
   where r.teacher_id = p_teacher and r.status <> 'error'
     and (r.created_at at time zone 'America/Sao_Paulo')::date = v_today;

  select max(n.created_at) into v_last_auto from public.notifications n
   where n.user_id = p_student and n.event_type in ('user_inactive_9', 'user_inactive_15', 'user_inactive_20', 'user_inactive_30');

  select max(l.class_date) into v_last_class from public.teacher_class_logs l
   where l.teacher_id = p_teacher and l.language_app_key = p_language
     and (l.student_id = p_student
          or (l.classroom_id is not null and exists (select 1 from public.classroom_members m
                                                      where m.classroom_id = l.classroom_id and m.student_id = p_student)));

  v_reason := case
    when p_language = 'portugues' then 'language_unavailable'
    when not v_has_email then 'no_email'
    when not v_email_on then 'email_off'
    when v_last_manual is not null then 'weekly_limit'
    when v_today_count >= 15 then 'daily_cap'
    else null end;

  return jsonb_build_object(
    'can_send', v_reason is null, 'reason', v_reason,
    'display_name', v_name, 'ui_lang', public._ui_lang(p_student), 'language', p_language,
    'last_study_day', to_char(v_last, 'YYYY-MM-DD'), 'days', v_days, 'variant', v_variant, 'has_teacher_cards', v_cards,
    'last_manual_at', v_last_manual, 'next_allowed_at', v_next,
    'last_auto_at', v_last_auto, 'auto_recent', v_last_auto is not null and v_last_auto > now() - interval '3 days',
    'last_class_date', to_char(v_last_class, 'YYYY-MM-DD'));
end $$;
revoke all on function public._reminder_check(uuid, uuid, text) from public, anon, authenticated;

create or replace function public.admin_reminder_claim(p_student uuid, p_language text, p_subject text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_subject text := btrim(regexp_replace(regexp_replace(coalesce(p_subject, ''), '[[:cntrl:]\u0085  ]+', ' ', 'g'), '\s{2,}', ' ', 'g'));
  v_check jsonb;
  v_id bigint;
begin
  if not public.is_admin() then raise exception 'not_authorized' using errcode = '42501'; end if;
  if char_length(v_subject) < 1 or char_length(v_subject) > 120 then raise exception 'invalid_subject' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('teacher_reminder_day:' || auth.uid()::text));
  perform pg_advisory_xact_lock(hashtext('teacher_reminder:' || p_student::text));
  v_check := public._reminder_check(auth.uid(), p_student, p_language);
  if not (v_check ->> 'can_send')::boolean then
    return jsonb_build_object('ok', false, 'reason', v_check ->> 'reason', 'next_allowed_at', v_check -> 'next_allowed_at');
  end if;
  insert into public.teacher_reminders (teacher_id, student_id, language_app_key, variant, subject)
    values (auth.uid(), p_student, p_language, v_check ->> 'variant', v_subject)
    returning id into v_id;
  return v_check || jsonb_build_object('ok', true, 'id', v_id, 'subject', v_subject);
end $$;
revoke all on function public.admin_reminder_claim(uuid, text, text) from public, anon;
grant execute on function public.admin_reminder_claim(uuid, text, text) to authenticated;
