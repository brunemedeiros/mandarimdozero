-- 178: pendências P-109 e P-110 da revisão diária (decisões da autora, 2026-12-10).
-- P-109: a aula registrada numa ficha do Banco ANTES de a ficha ser ligada à conta da aluna (teacher_class_logs.bank_student_id, 138:
--        sem aluno e sem turma) passa a aparecer na ficha do aluno (bloco Aulas) e na "Última aula registrada" do lembrete, quando a
--        ficha é da mesma professora, do mesmo idioma e está ligada à aluna (review_bank_students.linked_student_id).
-- P-110: "Aulas feitas" da ficha conta só aula já passada com presença "Presente" ou sem presença marcada; Faltou, cancelada e
--        remarcada saem da conta (continuam na presença e nas últimas aulas).
-- Substitui teacher_student_classes_summary (cópia fiel da 171) e _reminder_check (cópia fiel da 177). Sem DROP, nada é apagado.

create or replace function public.teacher_student_classes_summary(p_student uuid, p_lang text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_me uuid := auth.uid();
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_meet text;
  v_out jsonb;
begin
  if v_me is null or p_student is null or not public.is_teacher()
     or not exists (select 1 from public.teacher_students ts
                     where ts.teacher_id = v_me and ts.student_id = p_student
                       and ts.language_app_key = p_lang and ts.status = 'active') then
    return jsonb_build_object('error', 'not_authorized');
  end if;

  select coalesce(ts.meet_url,
                  (select c.meet_url from public.classroom_members m join public.classrooms c on c.id = m.classroom_id
                    where m.student_id = p_student and c.teacher_id = v_me and c.language_app_key = p_lang and c.meet_url is not null
                    order by m.added_at desc limit 1))
    into v_meet
    from public.teacher_students ts
   where ts.teacher_id = v_me and ts.student_id = p_student and ts.language_app_key = p_lang and ts.status = 'active';

  with aulas as (
    select l.id, l.class_date, l.start_time, l.duration_minutes, l.time_zone, l.topic, l.homework, l.skills,
           l.classroom_id, c.name as classroom_name, a.name as att_name, a.color as att_color, a.counts_as,
           (l.class_date > v_today
            or (l.class_date = v_today and l.start_time is not null
                and ((l.class_date + l.start_time) at time zone coalesce(l.time_zone, 'America/Sao_Paulo')) > now())) as futura
      from public.teacher_class_logs l
      left join public.classrooms c on c.id = l.classroom_id
      left join public.class_attendance_labels a on a.id = l.attendance_label_id
     where l.teacher_id = v_me and l.language_app_key = p_lang
       and (l.student_id = p_student
            or (l.student_id is null and l.classroom_id is not null
                and exists (select 1 from public.classroom_members m
                             where m.classroom_id = l.classroom_id and m.student_id = p_student
                               and l.class_date >= (m.added_at at time zone 'America/Sao_Paulo')::date))
            -- 178 (P-109): aula de ficha do Banco (138: sem aluno e sem turma) cuja ficha é desta professora e está ligada à aluna
            or (l.student_id is null and l.classroom_id is null and l.bank_student_id is not null
                and exists (select 1 from public.review_bank_students b
                             where b.id = l.bank_student_id and b.teacher_id = v_me
                               and b.linked_student_id = p_student and b.language_app_key = p_lang)))
  ), feitas as (select * from aulas where not futura)
  select jsonb_build_object(
    -- 178 (P-110): "Aulas feitas" = já passou e teve aula (Presente ou sem presença marcada). Faltou, cancelada e remarcada não contam;
    -- elas continuam na presença e nas últimas aulas, com o rótulo.
    'done_count', (select count(*) from feitas where counts_as is null or counts_as = 'present'),
    'present_count', (select count(*) from feitas where counts_as = 'present'),
    'absent_count', (select count(*) from feitas where counts_as = 'absent'),
    'attendance', coalesce((select jsonb_agg(jsonb_build_object('name', x.att_name, 'color', x.att_color, 'count', x.n) order by x.n desc, x.att_name)
                              from (select att_name, att_color, count(*) n from feitas where att_name is not null group by att_name, att_color) x), '[]'::jsonb),
    'last', (select jsonb_build_object('class_date', f.class_date, 'topic', f.topic, 'homework', f.homework)
               from feitas f order by f.class_date desc, f.start_time desc nulls last, f.id desc limit 1),
    'next', (select jsonb_build_object('class_date', a.class_date, 'start_time', a.start_time, 'duration_minutes', a.duration_minutes,
                                       'time_zone', a.time_zone, 'topic', a.topic, 'classroom_name', a.classroom_name)
               from aulas a where a.futura order by a.class_date, a.start_time nulls last, a.id limit 1),
    'recent', coalesce((select jsonb_agg(y.r order by y.ord) from (
                select row_number() over (order by f.class_date desc, f.start_time desc nulls last, f.id desc) as ord,
                       jsonb_build_object('class_date', f.class_date, 'topic', f.topic, 'skills', f.skills,
                                          'attendance_name', f.att_name, 'attendance_color', f.att_color,
                                          'classroom_name', f.classroom_name) as r
                  from feitas f) y where y.ord <= 5), '[]'::jsonb),
    'meet_url', v_meet,
    'notebook_url', (select case when s.notebook_id ~ '^https://' then s.notebook_id
                                 else 'https://docs.google.com/document/d/' || s.notebook_id || '/edit' end
                       from public.review_bank_students s
                      where s.teacher_id = v_me and s.linked_student_id = p_student
                        and s.language_app_key = p_lang and s.status = 'ativo' and s.notebook_id is not null
                      order by s.updated_at desc limit 1))
    into v_out;
  return v_out;
end $$;
revoke execute on function public.teacher_student_classes_summary(uuid, text) from public, anon;
grant execute on function public.teacher_student_classes_summary(uuid, text) to authenticated;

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
                             and l.class_date >= (m.added_at at time zone 'America/Sao_Paulo')::date))
          -- 178 (P-109): aula de ficha do Banco ligada à aluna, como na ficha do aluno
          or (l.student_id is null and l.classroom_id is null and l.bank_student_id is not null
              and exists (select 1 from public.review_bank_students b
                           where b.id = l.bank_student_id and b.teacher_id = p_teacher
                             and b.linked_student_id = p_student and b.language_app_key = p_language)))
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
