-- 177: "Última aula registrada" na janela do lembrete mostrava data FUTURA (ex.: 08/03/2027), porque o max(class_date) incluía as
-- aulas futuras que a sincronização do Google Agenda já grava. Agora conta só aula que já aconteceu e, em turma, só do dia em que a
-- aluna entrou em diante (mesma regra da ficha do aluno, 171). Achado em 2026-12-09 (docs/historico/45-engajamento-4-semanas.md).
-- Só substitui _reminder_check: cópia fiel da 175 (que já libera o Português), muda só a consulta da última aula. Travas, textos e
-- envio iguais. Nada é apagado.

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

  -- 177: só aula que JÁ ACONTECEU (a sincronização do Google Agenda grava as futuras) e, em turma, só do dia da entrada da aluna
  -- em diante. Mesma regra da ficha do aluno (171, bloco "feitas").
  select max(l.class_date) into v_last_class from public.teacher_class_logs l
   where l.teacher_id = p_teacher and l.language_app_key = p_language
     and (l.student_id = p_student
          or (l.student_id is null and l.classroom_id is not null
              and exists (select 1 from public.classroom_members m
                           where m.classroom_id = l.classroom_id and m.student_id = p_student
                             and l.class_date >= (m.added_at at time zone 'America/Sao_Paulo')::date)))
     and not (l.class_date > v_today
              or (l.class_date = v_today and l.start_time is not null
                  and ((l.class_date + l.start_time) at time zone coalesce(l.time_zone, 'America/Sao_Paulo')) > now()));

  v_reason := case
    when p_language = 'portugues' and v_variant = 'A' then 'no_cards'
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
