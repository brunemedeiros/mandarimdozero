begin;
-- 189: consertos da 187 pedidos pela revisão diária (P-218 a P-222). Só funções; aplicar não muda nenhum dado.
-- P-218 _class_log_join_twin / class_log_join_same_day: a pessoa certa já tinha aula naquele dia e as duas se completam = viram uma.
-- P-219 _notion_split_from_event: "Trocar" um nome do Notion não leva a aula cujo evento do Google é de outra pessoa.
-- P-220 notion_link_preview / notion_link_and_move: "Ligar" leva também as aulas já gravadas com aquele nome.
-- P-221 _notion_name_impact: a conta de comentários do Mural inclui a troca só de idioma.
-- P-222 _mural_auto_post guarda o número da aula em notifications.params; _class_log_move acha a notificação por ele.

-- Notificação "registrou uma aula" de quem recebeu por engano. Nova: pelo número da aula. Antiga (sem número): pelo instante em que o
-- aviso nasceu; se nasceram outros avisos no mesmo instante, também pelo trecho do assunto. p_keep_*: quem continua recebendo.
create or replace function public._class_log_drop_notices(p_log bigint, p_keep_student uuid, p_keep_classroom bigint)
returns void language plpgsql security definer set search_path = public as $$
declare v_post public.mural_posts; l public.teacher_class_logs; v_snip text; v_alone boolean;
begin
  select * into l from public.teacher_class_logs where id = p_log;
  if not found then return; end if;
  v_snip := public._mural_snippet(coalesce(nullif(btrim(l.topic), ''), l.homework));
  for v_post in select * from public.mural_posts where kind = 'lesson' and ref_id = p_log loop
    v_alone := not exists (select 1 from public.mural_posts o where o.id <> v_post.id and o.teacher_id = v_post.teacher_id
                                                                 and o.created_at = v_post.created_at);
    delete from public.notifications n
     where n.event_type = 'mural_post' and n.created_at = v_post.created_at and n.language_app_key = v_post.language_app_key
       and (n.user_id = v_post.student_id
            or n.user_id in (select m.student_id from public.classroom_members m where m.classroom_id = v_post.classroom_id))
       and case when n.params ? 'class_log_id' then n.params ->> 'class_log_id' = p_log::text
                else v_alone or position(v_snip in n.body) > 0 end
       and n.user_id is distinct from p_keep_student
       and not exists (select 1 from public.classroom_members m where m.classroom_id = p_keep_classroom and m.student_id = n.user_id);
  end loop;
end $$;

create or replace function public._class_log_move(p_log bigint, p_student uuid, p_classroom bigint, p_lang text)
returns boolean language plpgsql security definer set search_path = public as $$
declare l public.teacher_class_logs;
begin
  select * into l from public.teacher_class_logs where id = p_log for update;
  if not found or (p_student is null) = (p_classroom is null) or p_lang is null then return false; end if;
  if l.student_id is not distinct from p_student and l.classroom_id is not distinct from p_classroom and l.language_app_key = p_lang then
    return false;
  end if;
  perform public._class_log_drop_notices(l.id, p_student, p_classroom);
  -- Comentário escrito no Mural de um aluno nunca aparece no Mural de outro (quem chama pede a confirmação antes).
  delete from public.mural_comments where post_id in (select id from public.mural_posts where kind = 'lesson' and ref_id = l.id);
  update public.mural_posts set student_id = p_student, classroom_id = p_classroom, language_app_key = p_lang
   where kind = 'lesson' and ref_id = l.id;
  update public.teacher_class_logs set student_id = p_student, classroom_id = p_classroom, bank_student_id = null,
         language_app_key = p_lang, updated_at = now() where id = l.id;
  update public.notion_pages set student_id = p_student, classroom_id = p_classroom, bank_student_id = null, language_app_key = p_lang
   where user_id = l.teacher_id and (class_log_id = l.id or id = l.notion_page_ref);
  return true;
end $$;

-- A aula tem algo escrito, marcado ou vindo do Notion?
create or replace function public._class_log_has_content(l public.teacher_class_logs)
returns boolean language sql immutable set search_path = public as $$
  select l.notion_page_ref is not null or l.attendance_label_id is not null or coalesce(cardinality(l.skills), 0) > 0
      or btrim(concat(l.topic, l.homework, l.observations, l.notes)) <> '';
$$;

-- P-218: junta a aula com a outra do mesmo dono, dia e idioma, quando as duas se completam. Devolve o número da que ficou (ou null).
-- Continuam separadas: duas do Google, duas do Notion, assuntos (ou deveres) diferentes, mais de 2 horas de distância, ou dúvida
-- (aula sem horário e mais de uma candidata).
create or replace function public._class_log_join_twin(p_log bigint)
returns bigint language plpgsql security definer set search_path = public as $$
declare l public.teacher_class_logs; o public.teacher_class_logs; k public.teacher_class_logs; g public.teacher_class_logs;
        v_ids bigint[]; v_kp bigint; v_gp bigint; v_skip text := coalesce(current_setting('app.mural_skip', true), '');
begin
  select * into l from public.teacher_class_logs where id = p_log for update;
  if not found or (l.student_id is null and l.classroom_id is null) then return null; end if;
  select array_agg(x.id order by abs(extract(epoch from (x.start_time - l.start_time))) nulls last, x.id) into v_ids
    from public.teacher_class_logs x
   where x.teacher_id = l.teacher_id and x.id <> l.id and x.class_date = l.class_date and x.language_app_key = l.language_app_key
     and x.student_id is not distinct from l.student_id and x.classroom_id is not distinct from l.classroom_id
     and (x.google_event_ref is null or l.google_event_ref is null)
     and (x.notion_page_ref is null or l.notion_page_ref is null)
     and (coalesce(btrim(x.topic), '') = '' or coalesce(btrim(l.topic), '') = '' or btrim(x.topic) = btrim(l.topic))
     and (coalesce(btrim(x.homework), '') = '' or coalesce(btrim(l.homework), '') = '' or btrim(x.homework) = btrim(l.homework))
     and (x.start_time is null or l.start_time is null or abs(extract(epoch from (x.start_time - l.start_time))) <= 7200)
     and ((x.google_event_ref is not null and l.notion_page_ref is not null) or (l.google_event_ref is not null and x.notion_page_ref is not null)
          or not public._class_log_has_content(x) or not public._class_log_has_content(l));
  if v_ids is null or (l.start_time is null and cardinality(v_ids) > 1) then return null; end if;
  select * into o from public.teacher_class_logs where id = v_ids[1] for update;
  -- Fica a do Google; sem Google, a que tem conteúdo.
  if o.google_event_ref is not null or (l.google_event_ref is null and public._class_log_has_content(o)) then k := o; g := l;
  else k := l; g := o; end if;

  select id into v_kp from public.mural_posts where kind = 'lesson' and ref_id = k.id;
  select id into v_gp from public.mural_posts where kind = 'lesson' and ref_id = g.id;
  if v_gp is not null and v_kp is null then
    update public.mural_posts set ref_id = k.id where id = v_gp;
  elsif v_gp is not null then
    update public.mural_comments set post_id = v_kp where post_id = v_gp;
    delete from public.mural_posts where id = v_gp;
  end if;
  update public.notifications set params = params || jsonb_build_object('class_log_id', k.id)
   where event_type = 'mural_post' and params ->> 'class_log_id' = g.id::text
     and (user_id = k.student_id or user_id in (select m.student_id from public.classroom_members m where m.classroom_id = k.classroom_id));
  update public.notion_pages set class_log_id = k.id where class_log_id = g.id;
  delete from public.teacher_class_logs where id = g.id;
  perform set_config('app.mural_skip', 'on', true);
  update public.teacher_class_logs set
    notion_page_ref = coalesce(k.notion_page_ref, g.notion_page_ref),
    topic = coalesce(nullif(btrim(k.topic), ''), nullif(btrim(g.topic), '')),
    homework = coalesce(nullif(btrim(k.homework), ''), nullif(btrim(g.homework), '')),
    observations = public._join_text(k.observations, g.observations),
    notes = public._join_text(k.notes, g.notes),
    attendance_label_id = case when g.notion_page_ref is not null then coalesce(g.attendance_label_id, k.attendance_label_id)
                               else coalesce(k.attendance_label_id, g.attendance_label_id) end,
    skills = (select coalesce(array_agg(distinct s), '{}') from unnest(coalesce(k.skills, '{}') || coalesce(g.skills, '{}')) s),
    start_time = coalesce(k.start_time, g.start_time), duration_minutes = coalesce(k.duration_minutes, g.duration_minutes),
    time_zone = coalesce(k.time_zone, g.time_zone), updated_at = now()
   where id = k.id;
  perform set_config('app.mural_skip', v_skip, true);
  return k.id;
end $$;

create or replace function public._join_text(a text, b text)
returns text language sql immutable set search_path = public as $$
  select case when coalesce(btrim(a), '') = '' then nullif(btrim(b), '') when coalesce(btrim(b), '') = '' or btrim(a) = btrim(b) then btrim(a)
              else btrim(a) || E'\n' || btrim(b) end;
$$;

-- P-218, lápis: a tela troca o dono, salva o resto do formulário e só então pede para juntar (assim um campo vazio do
-- formulário nunca apaga o que veio da outra aula). Só junta se a aula estiver com um aluno ou turma e houver par.
create or replace function public.class_log_join_same_day(p_log bigint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_id bigint;
begin
  if v_me is null or not public.is_teacher() then return jsonb_build_object('error', 'not_authorized'); end if;
  if not exists (select 1 from public.teacher_class_logs where id = p_log and teacher_id = v_me) then
    return jsonb_build_object('error', 'not_found');
  end if;
  v_id := public._class_log_join_twin(p_log);
  return jsonb_build_object('ok', true, 'joined', v_id is not null, 'id', coalesce(v_id, p_log));
end $$;

-- P-219: o evento do Google desta aula é de outra pessoa (que não a de destino)? Só o idioma diferente não conta.
create or replace function public._class_log_event_of_other(p_event bigint, p_student uuid, p_classroom bigint)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select case
      when e.classroom_id is not null then e.classroom_id is distinct from p_classroom
      when e.student_id is not null then e.student_id is distinct from p_student
      when e.bank_student_id is not null then not exists (select 1 from public.review_bank_students b where b.id = e.bank_student_id
             and (b.linked_student_id = p_student or b.classroom_id = p_classroom))
      else false end
    from public.google_calendar_events e where e.id = p_event), false);
$$;

-- P-219: tira a linha do Notion da aula do Google e cria a aula da pessoa certa. A do Google fica com o dono, sem o que veio do Notion
-- (o que a professora escreveu à mão fica nela). Ninguém recebe notificação nova. Devolve o número da aula nova.
create or replace function public._notion_split_from_event(p_page bigint, p_student uuid, p_classroom bigint, p_lang text)
returns bigint language plpgsql security definer set search_path = public as $$
declare pg public.notion_pages; l public.teacher_class_logs; m jsonb; v_label bigint; v_skills text[]; v_new bigint; v_post bigint;
        v_topic text; v_home text; v_skip text := coalesce(current_setting('app.mural_skip', true), '');
begin
  select * into pg from public.notion_pages where id = p_page;
  select * into l from public.teacher_class_logs where id = pg.class_log_id for update;
  if not found then return null; end if;
  select column_map into m from public.notion_sources where user_id = pg.user_id;
  m := coalesce(m, '{}'::jsonb);
  if m ? 'topic' then v_topic := nullif(btrim(pg.topic), ''); end if;
  if m ? 'homework' then v_home := nullif(btrim(pg.homework), ''); end if;
  if m ? 'attendance' and coalesce(pg.attendance, '') <> '' then v_label := public._notion_label(pg.user_id, pg.attendance); end if;
  v_skills := case when m ? 'skills' then public._notion_skills(pg.skills) else '{}' end;

  perform public._class_log_drop_notices(l.id, p_student, p_classroom);
  perform set_config('app.mural_skip', 'on', true);
  update public.teacher_class_logs set notion_page_ref = null,
         topic = case when btrim(topic) = v_topic then null else topic end,
         homework = case when btrim(homework) = v_home then null else homework end,
         attendance_label_id = case when attendance_label_id = v_label then null else attendance_label_id end,
         skills = case when skills @> v_skills and v_skills @> skills then '{}' else skills end, updated_at = now()
   where id = l.id returning * into l;
  insert into public.teacher_class_logs (teacher_id, student_id, classroom_id, language_app_key, class_date, start_time, time_zone,
                                         topic, homework, attendance_label_id, skills, notion_page_ref)
  values (pg.user_id, p_student, p_classroom, p_lang, pg.class_date, pg.start_time, coalesce(pg.time_zone, 'America/Sao_Paulo'),
          v_topic, v_home, v_label, v_skills, pg.id) returning id into v_new;
  perform set_config('app.mural_skip', v_skip, true);
  update public.notion_pages set student_id = p_student, classroom_id = p_classroom, bank_student_id = null, language_app_key = p_lang,
         class_log_id = v_new where id = pg.id;

  -- Aviso do Mural: vai com o assunto. Se a aula do Google ainda tem assunto ou dever próprio, o aviso dela fica e a nova ganha um.
  select id into v_post from public.mural_posts where kind = 'lesson' and ref_id = l.id;
  if v_post is not null and btrim(concat(l.topic, l.homework)) = '' then
    delete from public.mural_comments where post_id = v_post;
    update public.mural_posts set ref_id = v_new, student_id = p_student, classroom_id = p_classroom, language_app_key = p_lang where id = v_post;
  elsif v_post is not null then
    insert into public.mural_posts (teacher_id, language_app_key, classroom_id, student_id, author_id, body, attachments, kind, ref_id)
    select pg.user_id, p_lang, p_classroom, p_student, pg.user_id, '', '[]'::jsonb, 'lesson', v_new where concat(v_topic, v_home) <> ''
    on conflict do nothing;
  end if;
  return v_new;
end $$;

-- P-220 e P-221: quantas aulas já gravadas com aquele nome mudam de dono (ou de idioma) e quantos comentários do Mural se perdem.
create or replace function public._notion_name_impact(p_teacher uuid, p_key text, p_student uuid, p_classroom bigint, p_lang text)
returns jsonb language sql stable security definer set search_path = public as $$
  with a as (
    select distinct l.id from public.notion_pages p join public.teacher_class_logs l on l.id = p.class_log_id
     where p.user_id = p_teacher and public._notion_key(p.name) = p_key and p.manual_action is null
       and (l.student_id is distinct from p_student or l.classroom_id is distinct from p_classroom or l.language_app_key is distinct from p_lang))
  select jsonb_build_object('lessons', (select count(*) from a),
    'comments', (select count(*) from public.mural_comments c join public.mural_posts m on m.id = c.post_id
                  where m.kind = 'lesson' and m.ref_id in (select id from a)));
$$;

create or replace function public.notion_relink_name(p_id bigint, p_student uuid default null, p_classroom bigint default null,
                                                     p_lang text default null, p_confirm boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); k public.notion_name_links; v_err text; v_comments int; v_id bigint; v_n int := 0; r record; v_log bigint;
begin
  if v_me is null or not public.is_teacher() then return jsonb_build_object('error', 'not_authorized'); end if;
  select * into k from public.notion_name_links where id = p_id and teacher_id = v_me for update;
  if not found then return jsonb_build_object('error', 'not_found'); end if;
  v_err := public._class_target_error(v_me, p_student, p_classroom, p_lang);
  if v_err is not null then return jsonb_build_object('error', v_err); end if;
  v_comments := (public._notion_name_impact(v_me, k.key, p_student, p_classroom, p_lang) ->> 'comments')::int;
  if v_comments > 0 and not coalesce(p_confirm, false) then
    return jsonb_build_object('needs_confirm', true, 'comments', v_comments);
  end if;
  update public.notion_name_links set action = case when p_classroom is null then 'student' else 'classroom' end,
         student_id = p_student, classroom_id = p_classroom, bank_student_id = null, language_app_key = p_lang, history_only = false
   where id = k.id;
  for r in select p.id as page, l.id as log, l.google_event_ref as ev, l.student_id, l.classroom_id, l.language_app_key
             from public.notion_pages p join public.teacher_class_logs l on l.id = p.class_log_id
            where p.user_id = v_me and public._notion_key(p.name) = k.key and p.manual_action is null
            order by p.class_date, p.id loop
    v_log := null;
    if r.ev is not null and (r.student_id is distinct from p_student or r.classroom_id is distinct from p_classroom)
       and public._class_log_event_of_other(r.ev, p_student, p_classroom) then
      v_log := public._notion_split_from_event(r.page, p_student, p_classroom, p_lang);
    elsif public._class_log_move(r.log, p_student, p_classroom, p_lang) then
      v_log := r.log;
    end if;
    if v_log is not null then v_n := v_n + 1; perform public._class_log_join_twin(v_log); end if;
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

-- P-220: a janela do "Ligar" pergunta antes quantas aulas já gravadas mudam.
create or replace function public.notion_link_preview(p_name text, p_student uuid default null, p_classroom bigint default null, p_lang text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_err text;
begin
  if v_me is null or not public.is_teacher() then return jsonb_build_object('error', 'not_authorized'); end if;
  v_err := public._class_target_error(v_me, p_student, p_classroom, p_lang);
  if v_err is not null then return jsonb_build_object('error', v_err); end if;
  return jsonb_build_object('ok', true) || public._notion_name_impact(v_me, public._notion_key(p_name), p_student, p_classroom, p_lang);
end $$;

-- P-220: liga o nome e leva as aulas já gravadas (menos as ligadas à mão). Aluno sem conta e ex-aluno seguem na notion_link_name/_former.
create or replace function public.notion_link_and_move(p_name text, p_student uuid default null, p_classroom bigint default null,
                                                       p_lang text default null, p_confirm boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_pre jsonb := public.notion_link_preview(p_name, p_student, p_classroom, p_lang); r jsonb;
begin
  if v_pre ? 'error' then return v_pre; end if;
  if (v_pre ->> 'comments')::int > 0 and not coalesce(p_confirm, false) then
    return jsonb_build_object('needs_confirm', true, 'comments', (v_pre ->> 'comments')::int);
  end if;
  r := public.notion_link_name(p_name, case when p_classroom is null then 'student' else 'classroom' end, p_student, p_classroom, null, p_lang);
  if r ? 'error' then return r; end if;
  return public.notion_relink_name((select id from public.notion_name_links where teacher_id = auth.uid() and key = public._notion_key(p_name)),
                                   p_student, p_classroom, p_lang, true);
end $$;

-- P-222: igual à versão da 121/122, e a notificação da aula passa a guardar o número dela.
create or replace function public._mural_auto_post(p_kind text, p_ref bigint, p_teacher uuid, p_lang text, p_classroom bigint, p_student uuid, p_title text)
returns void language plpgsql security definer set search_path = public as $$
declare v_id bigint; v_r record; v_name text; v_snip text; v_txt text;
begin
  if p_kind not in ('lesson', 'material') or p_ref is null or p_teacher is null
     or p_lang not in ('frances', 'mandarim', 'portugues') or (p_classroom is null and p_student is null) then
    return;
  end if;
  if p_classroom is null and not public._mural_active_link(p_teacher, p_student, p_lang) then return; end if;
  if exists (select 1 from public.mural_posts where kind = p_kind and ref_id = p_ref) then return; end if;
  insert into public.mural_posts (teacher_id, language_app_key, classroom_id, student_id, author_id, body, attachments, kind, ref_id)
  values (p_teacher, p_lang, p_classroom, case when p_classroom is null then p_student end, p_teacher, '', '[]'::jsonb, p_kind, p_ref)
  on conflict do nothing
  returning id into v_id;
  if v_id is null then return; end if;
  v_name := public._teacher_display_name(p_teacher);
  v_snip := public._mural_snippet(p_title);
  for v_r in
    select p_student as uid where p_classroom is null
    union
    select m.student_id from public.classroom_members m
     where p_classroom is not null and m.classroom_id = p_classroom and public._mural_active_link(p_teacher, m.student_id, p_lang)
  loop
    if public._ui_lang(v_r.uid) = 'en' then
      v_txt := case p_kind when 'lesson' then '📅 ' || v_name || ' logged a lesson on the board: '
                           else '📎 ' || v_name || ' shared a material on the board: ' end || v_snip;
    else
      v_txt := case p_kind when 'lesson' then '📅 ' || v_name || ' registrou uma aula no mural: '
                           else '📎 ' || v_name || ' publicou um material no mural: ' end || v_snip;
    end if;
    perform public._mural_notify(v_r.uid, p_lang, 'mural_post', v_txt, 'my-mural');
    if p_kind = 'lesson' then
      -- A que acabou de nascer: a mais nova desta transação, ainda sem número.
      update public.notifications set params = jsonb_build_object('class_log_id', p_ref)
       where id = (select max(n.id) from public.notifications n where n.user_id = v_r.uid and n.created_at = now()
                      and n.event_type = 'mural_post' and n.action_tab = 'my-mural' and n.params is null);
    end if;
  end loop;
end $$;

revoke all on function public._class_log_drop_notices(bigint, uuid, bigint), public._class_log_move(bigint, uuid, bigint, text),
  public._class_log_has_content(public.teacher_class_logs), public._class_log_join_twin(bigint), public._join_text(text, text),
  public._class_log_event_of_other(bigint, uuid, bigint), public._notion_split_from_event(bigint, uuid, bigint, text),
  public._notion_name_impact(uuid, text, uuid, bigint, text),
  public._mural_auto_post(text, bigint, uuid, text, bigint, uuid, text) from public, anon, authenticated;
revoke all on function public.class_log_join_same_day(bigint), public.notion_relink_name(bigint, uuid, bigint, text, boolean),
  public.notion_link_preview(text, uuid, bigint, text), public.notion_link_and_move(text, uuid, bigint, text, boolean) from public, anon;
grant execute on function public.class_log_join_same_day(bigint), public.notion_relink_name(bigint, uuid, bigint, text, boolean),
  public.notion_link_preview(text, uuid, bigint, text), public.notion_link_and_move(text, uuid, bigint, text, boolean) to authenticated;

commit;
