-- 176: o mesmo evento do Google em duas agendas da professora vira UMA aula (achado em 2026-12-10 com a autora).
-- Quando a professora manda convite para o e-mail do aluno, o Google põe o mesmo evento (mesmo event_id) também na agenda
-- pessoal dela. As duas agendas são lidas, e cada cópia criava uma aula. Agora, se outra cópia do mesmo evento já tem aula,
-- esta cópia aponta para a mesma aula (não cria outra, não mexe na aula da outra cópia). Igual à 138 no resto.
-- Só troca a função; nenhum dado muda aqui (a limpeza das 2 aulas repetidas foi feita à parte, autorizada).
create or replace function public._gcal_materialize(p_event public.google_calendar_events)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_tz text := coalesce(nullif(p_event.time_zone, ''), 'America/Sao_Paulo');
  v_date date := (p_event.start_at at time zone v_tz)::date;
  v_time time := (p_event.start_at at time zone v_tz)::time;
  v_dur int := greatest(5, least(600, coalesce(round(extract(epoch from (p_event.end_at - p_event.start_at)) / 60)::int, 60)));
  v_log bigint;
begin
  select id into v_log from public.teacher_class_logs where google_event_ref = p_event.id;
  if v_log is null then
    -- 176: outra cópia do mesmo evento (outra agenda da mesma professora) já virou aula: é a mesma aula.
    select l.id into v_log from public.teacher_class_logs l
      join public.google_calendar_events o on o.id = l.google_event_ref
     where o.user_id = p_event.user_id and o.event_id = p_event.event_id and o.id <> p_event.id
     order by l.id limit 1;
    if v_log is not null then return v_log; end if;
    select l.id into v_log from public.teacher_class_logs l
     where l.teacher_id = p_event.user_id and l.google_event_ref is null and l.class_date = v_date
       and l.language_app_key = p_event.language_app_key
       and ((p_event.student_id is not null and l.student_id = p_event.student_id)
            or (p_event.classroom_id is not null and l.classroom_id = p_event.classroom_id)
            or (p_event.student_id is null and p_event.classroom_id is null and p_event.bank_student_id is not null
                and l.bank_student_id = p_event.bank_student_id))
     order by (l.start_time is null) desc, l.start_time, l.id
     limit 1;
  end if;
  if v_log is not null then
    update public.teacher_class_logs
       set google_event_ref = p_event.id, class_date = v_date, start_time = v_time, duration_minutes = v_dur,
           time_zone = v_tz, updated_at = now()
     where id = v_log;
  else
    insert into public.teacher_class_logs (teacher_id, student_id, classroom_id, bank_student_id, language_app_key, class_date, start_time,
                                           duration_minutes, time_zone, google_event_ref)
    values (p_event.user_id, p_event.student_id, p_event.classroom_id,
            case when p_event.student_id is null and p_event.classroom_id is null then p_event.bank_student_id end,
            p_event.language_app_key, v_date, v_time, v_dur, v_tz, p_event.id)
    returning id into v_log;
  end if;
  return v_log;
end $$;
revoke execute on function public._gcal_materialize(public.google_calendar_events) from public, anon, authenticated;
