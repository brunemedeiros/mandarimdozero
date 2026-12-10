-- 176: my_class_links só entrega o caderno com vínculo ativo (P-094/P-098 da revisão diária, 2026-12-10).
-- Antes (166), bastava a ficha do Banco estar ligada à conta (linked_student_id) e ativa: se a professora
-- encerrasse o vínculo da aluna e esquecesse de tirar a ligação da ficha, o link do caderno continuava aparecendo
-- no mural dela. Agora o caderno só sai se houver vínculo ATIVO da aluna com a professora dona da ficha, no idioma.
-- O Meet individual já exigia o vínculo ativo; as turmas continuam pela participação na turma.
-- Só troca o corpo da função (mesma assinatura); nenhum dado muda.

create or replace function public.my_class_links(p_lang text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_nb text; v_meet text; v_rooms jsonb;
begin
  if v_me is null then return jsonb_build_object('error', 'not_authorized'); end if;
  select s.notebook_id into v_nb from public.review_bank_students s
   where s.linked_student_id = v_me and s.language_app_key = p_lang and s.status = 'ativo' and s.notebook_id is not null
     and exists (select 1 from public.teacher_students ts
                  where ts.student_id = v_me and ts.teacher_id = s.teacher_id
                    and ts.language_app_key = p_lang and ts.status = 'active')
   order by s.updated_at desc limit 1;
  select ts.meet_url into v_meet from public.teacher_students ts
   where ts.student_id = v_me and ts.language_app_key = p_lang and ts.status = 'active' and ts.meet_url is not null
   order by ts.created_at desc limit 1;
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'meet_url', c.meet_url) order by c.name), '[]'::jsonb) into v_rooms
    from public.classrooms c join public.classroom_members m on m.classroom_id = c.id
   where m.student_id = v_me and c.language_app_key = p_lang;
  return jsonb_build_object('notebook_url', case when v_nb is null then null
           when v_nb ~ '^https://' then v_nb else 'https://docs.google.com/document/d/' || v_nb || '/edit' end,
         'meet_url', v_meet, 'classrooms', v_rooms);
end $$;
revoke execute on function public.my_class_links(text) from public, anon;
grant execute on function public.my_class_links(text) to authenticated;
