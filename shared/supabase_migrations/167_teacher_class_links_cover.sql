-- 167: teacher_class_links (166) devolve também a cor da capa de cada turma, para os cartões da tela Início do Mural
-- (mural_list não devolve a capa, e mural_feed marca os recados como lidos). Só troca o corpo da função; nenhum dado muda.
create or replace function public.teacher_class_links(p_lang text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_me uuid := auth.uid();
begin
  if v_me is null or not public.is_teacher() then return jsonb_build_object('error', 'not_authorized'); end if;
  return jsonb_build_object(
    'classrooms', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'meet_url', c.meet_url, 'cover_color', c.cover_color))
                              from public.classrooms c where c.teacher_id = v_me and c.language_app_key = p_lang), '[]'::jsonb),
    'students', coalesce((select jsonb_agg(jsonb_build_object('student_id', ts.student_id, 'meet_url', ts.meet_url,
                              'notebook_url', (select case when s.notebook_id ~ '^https://' then s.notebook_id
                                                 else 'https://docs.google.com/document/d/' || s.notebook_id || '/edit' end
                                                 from public.review_bank_students s
                                                where s.teacher_id = v_me and s.linked_student_id = ts.student_id
                                                  and s.language_app_key = p_lang and s.status = 'ativo' and s.notebook_id is not null
                                                order by s.updated_at desc limit 1)))
                            from public.teacher_students ts
                           where ts.teacher_id = v_me and ts.language_app_key = p_lang and ts.status = 'active'), '[]'::jsonb));
end $$;
revoke execute on function public.teacher_class_links(text) from public, anon;
grant execute on function public.teacher_class_links(text) to authenticated;
