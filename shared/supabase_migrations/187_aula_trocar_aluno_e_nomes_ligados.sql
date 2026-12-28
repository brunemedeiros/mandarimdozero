-- 187: aula gravada no aluno errado (caso de 2026-12-24: um nome do Notion ligado à pessoa errada levava todas as aulas dele).
-- 1) class_log_set_target: a professora troca o aluno ou a turma de uma aula (lápis em Aulas registradas).
-- 2) notion_name_links_list / notion_relink_name / notion_unlink_name: ver, trocar e desfazer os nomes ligados do Notion.
-- A troca leva junto o aviso da aula no Mural e a linha do Notion, apaga a notificação de quem recebeu por engano e NÃO avisa ninguém.
-- Google Agenda: a releitura do evento nunca muda o aluno de uma aula já criada (_gcal_materialize), então a troca fica.
-- (O número 186 já estava em uso no Staging por outra entrega.)

create or replace function public._class_log_move(p_log bigint, p_student uuid, p_classroom bigint, p_lang text)
returns boolean language plpgsql security definer set search_path = public as $$
declare l public.teacher_class_logs; v_snip text; v_post public.mural_posts;
begin
  select * into l from public.teacher_class_logs where id = p_log for update;
  if not found or (p_student is null) = (p_classroom is null) or p_lang is null then return false; end if;
  if l.student_id is not distinct from p_student and l.classroom_id is not distinct from p_classroom and l.language_app_key = p_lang then
    return false;
  end if;
  v_snip := public._mural_snippet(coalesce(nullif(btrim(l.topic), ''), l.homework));
  for v_post in select * from public.mural_posts where kind = 'lesson' and ref_id = l.id loop
    -- Notificação "registrou uma aula" de quem não é mais o dono: nasceu na mesma transação do aviso e traz o mesmo trecho.
    delete from public.notifications n
     where n.event_type = 'mural_post' and n.created_at = v_post.created_at and n.language_app_key = v_post.language_app_key
       and position(v_snip in n.body) > 0
       and (n.user_id = v_post.student_id
            or n.user_id in (select m.student_id from public.classroom_members m where m.classroom_id = v_post.classroom_id))
       and n.user_id is distinct from p_student
       and not exists (select 1 from public.classroom_members m where m.classroom_id = p_classroom and m.student_id = n.user_id);
    -- Comentário escrito no Mural de um aluno nunca aparece no Mural de outro (quem chama pede a confirmação antes).
    delete from public.mural_comments where post_id = v_post.id;
    update public.mural_posts set student_id = p_student, classroom_id = p_classroom, language_app_key = p_lang where id = v_post.id;
  end loop;
  update public.teacher_class_logs set student_id = p_student, classroom_id = p_classroom, bank_student_id = null,
         language_app_key = p_lang, updated_at = now() where id = l.id;
  update public.notion_pages set student_id = p_student, classroom_id = p_classroom, bank_student_id = null, language_app_key = p_lang
   where user_id = l.teacher_id and (class_log_id = l.id or id = l.notion_page_ref);
  return true;
end $$;

-- Aluno com vínculo ativo naquele idioma, ou turma da própria professora. null = pode.
create or replace function public._class_target_error(p_teacher uuid, p_student uuid, p_classroom bigint, p_lang text)
returns text language sql stable security definer set search_path = public as $$
  select case
    when (p_student is null) = (p_classroom is null) or p_lang is null then 'invalid'
    when p_student is not null and not public.teacher_link_is_active(p_teacher, p_student, p_lang) then 'not_your_student'
    when p_classroom is not null and not exists (select 1 from public.classrooms c
           where c.id = p_classroom and c.teacher_id = p_teacher and c.language_app_key = p_lang) then 'not_your_classroom'
  end;
$$;

create or replace function public.class_log_set_target(p_log bigint, p_student uuid default null, p_classroom bigint default null,
                                                       p_lang text default null, p_confirm boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); l public.teacher_class_logs; v_err text; v_comments int; v_moved boolean;
begin
  if v_me is null or not public.is_teacher() then return jsonb_build_object('error', 'not_authorized'); end if;
  select * into l from public.teacher_class_logs where id = p_log and teacher_id = v_me;
  if not found then return jsonb_build_object('error', 'not_found'); end if;
  v_err := public._class_target_error(v_me, p_student, p_classroom, p_lang);
  if v_err is not null then return jsonb_build_object('error', v_err); end if;
  select count(*) into v_comments from public.mural_comments c join public.mural_posts p on p.id = c.post_id
   where p.kind = 'lesson' and p.ref_id = l.id;
  if v_comments > 0 and not coalesce(p_confirm, false) then
    return jsonb_build_object('needs_confirm', true, 'comments', v_comments);
  end if;
  v_moved := public._class_log_move(l.id, p_student, p_classroom, p_lang);
  -- Linha do Notion: fica "ligada à mão" (132), para a próxima leitura respeitar a escolha.
  if v_moved then
    update public.notion_pages set manual_action = case when p_classroom is null then 'student' else 'classroom' end,
           manual_student = p_student, manual_classroom = p_classroom, manual_bank = null, manual_lang = p_lang, manual_history = false,
           match_reason = 'ligada à mão'
     where user_id = v_me and (class_log_id = l.id or id = l.notion_page_ref);
  end if;
  return jsonb_build_object('ok', true, 'moved', v_moved);
end $$;

-- Nomes do Notion já ligados: nome, para quem vai, quantas aulas e os outros nomes da pessoa (para a tela marcar nome diferente).
create or replace function public.notion_name_links_list()
returns jsonb language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null or not public.is_teacher() then jsonb_build_object('error', 'not_authorized')
  else jsonb_build_object('data', coalesce((select jsonb_agg(to_jsonb(x) order by x.name) from (
    select k.id, coalesce((select p.name from public.notion_pages p where p.user_id = k.teacher_id and public._notion_key(p.name) = k.key
                            order by p.class_date desc nulls last, p.id desc limit 1), k.key) as name,
           k.action, k.student_id, k.classroom_id, k.bank_student_id, k.language_app_key, k.history_only,
           case k.action when 'student' then coalesce(nullif(pr.display_name, ''), pr.username, '?') when 'classroom' then c.name
                         when 'bank_student' then b.name end as target,
           (select coalesce(jsonb_agg(z.n), '[]'::jsonb) from (
              select pr.display_name as n where pr.display_name is not null union select pr.username where pr.username is not null
              union select c.name where c.name is not null union select b.name where b.name is not null
              union select s.name from public.review_bank_students s where s.teacher_id = k.teacher_id and s.linked_student_id = k.student_id) z) as aka,
           (select count(*) from public.notion_pages p join public.teacher_class_logs l on l.id = p.class_log_id
             where p.user_id = k.teacher_id and public._notion_key(p.name) = k.key and p.manual_action is null) as lessons
      from public.notion_name_links k
      left join public.profiles pr on pr.user_id = k.student_id
      left join public.classrooms c on c.id = k.classroom_id
      left join public.review_bank_students b on b.id = k.bank_student_id
     where k.teacher_id = auth.uid()) x), '[]'::jsonb)) end;
$$;

-- Trocar: muda a ligação e leva as aulas já gravadas daquele nome (menos as que a professora ligou à mão).
create or replace function public.notion_relink_name(p_id bigint, p_student uuid default null, p_classroom bigint default null,
                                                     p_lang text default null, p_confirm boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); k public.notion_name_links; v_err text; v_comments int; v_id bigint; v_n int := 0;
begin
  if v_me is null or not public.is_teacher() then return jsonb_build_object('error', 'not_authorized'); end if;
  select * into k from public.notion_name_links where id = p_id and teacher_id = v_me for update;
  if not found then return jsonb_build_object('error', 'not_found'); end if;
  v_err := public._class_target_error(v_me, p_student, p_classroom, p_lang);
  if v_err is not null then return jsonb_build_object('error', v_err); end if;
  select count(*) into v_comments from public.mural_comments c join public.mural_posts m on m.id = c.post_id and m.kind = 'lesson'
    join public.teacher_class_logs l on l.id = m.ref_id
    join public.notion_pages p on p.class_log_id = l.id
   where p.user_id = v_me and public._notion_key(p.name) = k.key and p.manual_action is null
     and (l.student_id is distinct from p_student or l.classroom_id is distinct from p_classroom);
  if v_comments > 0 and not coalesce(p_confirm, false) then
    return jsonb_build_object('needs_confirm', true, 'comments', v_comments);
  end if;
  update public.notion_name_links set action = case when p_classroom is null then 'student' else 'classroom' end,
         student_id = p_student, classroom_id = p_classroom, bank_student_id = null, language_app_key = p_lang, history_only = false
   where id = k.id;
  for v_id in select p.class_log_id from public.notion_pages p
               where p.user_id = v_me and public._notion_key(p.name) = k.key and p.manual_action is null and p.class_log_id is not null
               order by p.class_date, p.id loop
    if public._class_log_move(v_id, p_student, p_classroom, p_lang) then v_n := v_n + 1; end if;
  end loop;
  -- Linhas que ainda não viraram aula (esperando, para aprovar, nome ignorado): passam pela ligação nova.
  for v_id in select p.id from public.notion_pages p
               where p.user_id = v_me and public._notion_key(p.name) = k.key and p.manual_action is null and p.class_log_id is null
                 and p.discarded_at is null and p.match_state in ('review', 'no_account', 'pending', 'approval', 'ignored')
                 and coalesce(p.match_reason, '') not in ('apagada no Notion', 'antes de importar desde', 'descartada pela professora')
               order by p.class_date, p.id loop
    perform public._notion_apply(v_id);
  end loop;
  return jsonb_build_object('ok', true, 'moved', v_n);
end $$;

-- Desfazer: só esquece a ligação; as aulas já gravadas ficam onde estão.
create or replace function public.notion_unlink_name(p_id bigint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_n int;
begin
  if v_me is null or not public.is_teacher() then return jsonb_build_object('error', 'not_authorized'); end if;
  delete from public.notion_name_links where id = p_id and teacher_id = v_me;
  get diagnostics v_n = row_count;
  return case when v_n = 1 then jsonb_build_object('ok', true) else jsonb_build_object('error', 'not_found') end;
end $$;

revoke all on function public._class_log_move(bigint, uuid, bigint, text), public._class_target_error(uuid, uuid, bigint, text)
  from public, anon, authenticated;
revoke all on function public.class_log_set_target(bigint, uuid, bigint, text, boolean), public.notion_name_links_list(),
  public.notion_relink_name(bigint, uuid, bigint, text, boolean), public.notion_unlink_name(bigint) from public, anon;
grant execute on function public.class_log_set_target(bigint, uuid, bigint, text, boolean), public.notion_name_links_list(),
  public.notion_relink_name(bigint, uuid, bigint, text, boolean), public.notion_unlink_name(bigint) to authenticated;
