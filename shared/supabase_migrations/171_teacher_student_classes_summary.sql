-- 171: Ficha do aluno completa (pedido da autora, 2026-12-05, a partir do vídeo do "QUEENS HUB"; financeiro fica fora do site).
-- Resumo das aulas de UMA aluna para a professora dela, num pedido só: aulas feitas, presença, homework da última aula, próxima
-- aula, últimas aulas, link do Meet e do caderno. Junta as aulas individuais (student_id) e as de TURMA (classroom_id sem aluno),
-- estas só a partir do dia em que a aluna entrou na turma (classroom_members.added_at, mesma regra da 170).
-- "Hoje" = dia em São Paulo. Aula de hoje com horário ainda por vir conta como "próxima"; sem horário, conta como feita.
-- Só leitura, sem tabela nova, sem DROP. Rollback: drop function public.teacher_student_classes_summary(uuid, text).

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
                               and l.class_date >= (m.added_at at time zone 'America/Sao_Paulo')::date)))
  ), feitas as (select * from aulas where not futura)
  select jsonb_build_object(
    'done_count', (select count(*) from feitas),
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
