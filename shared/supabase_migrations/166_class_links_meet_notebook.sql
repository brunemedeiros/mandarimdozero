-- 166: links da aula no Mural (decisão da autora, 2026-11-30).
-- A aluna vê no mural dela "Meu caderno" (Google Docs) e "Entrar na aula" (Google Meet); a professora preenche o Meet.
-- Um link de Meet por turma (classrooms.meet_url) e um por aluno individual (teacher_students.meet_url, no vínculo).
-- O caderno já existe: review_bank_students.notebook_id (id do Google Doc que a rotina do Banco lê); aqui só é lido.
-- Tudo por RPC security definer com a checagem de quem chama dentro (classrooms não tem policy; teacher_students tem RLS).
-- Aditiva: duas colunas novas e quatro funções. Nenhum dado muda.

alter table public.classrooms add column if not exists meet_url text;
alter table public.teacher_students add column if not exists meet_url text;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'classrooms_meet_url_chk') then
    alter table public.classrooms add constraint classrooms_meet_url_chk
      check (meet_url is null or (meet_url ~ '^https://[^[:space:]<>"'']+$' and char_length(meet_url) <= 300));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'teacher_students_meet_url_chk') then
    alter table public.teacher_students add constraint teacher_students_meet_url_chk
      check (meet_url is null or (meet_url ~ '^https://[^[:space:]<>"'']+$' and char_length(meet_url) <= 300));
  end if;
end $$;

-- Normaliza o que a professora colou: espaço some; vazio = sem link; só https.
create or replace function public._class_link_clean(p_url text)
returns text language sql immutable set search_path = public as $$
  select case when nullif(btrim(coalesce(p_url, '')), '') is null then null else btrim(p_url) end
$$;
revoke execute on function public._class_link_clean(text) from public, anon;

-- Professora: Meet da turma.
create or replace function public.mural_set_classroom_meet(p_id bigint, p_url text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_url text := public._class_link_clean(p_url);
begin
  if v_me is null or not public.is_teacher() then return jsonb_build_object('error', 'not_authorized'); end if;
  if v_url is not null and (v_url !~ '^https://[^[:space:]<>"'']+$' or char_length(v_url) > 300) then
    return jsonb_build_object('error', 'invalid_url');
  end if;
  update public.classrooms set meet_url = v_url where id = p_id and teacher_id = v_me;
  if not found then return jsonb_build_object('error', 'not_found'); end if;
  return jsonb_build_object('ok', true, 'meet_url', v_url);
end $$;
revoke execute on function public.mural_set_classroom_meet(bigint, text) from public, anon;
grant execute on function public.mural_set_classroom_meet(bigint, text) to authenticated;

-- Professora: Meet de um aluno individual (no vínculo ativo dela com o aluno, naquele idioma).
create or replace function public.teacher_set_student_meet(p_student uuid, p_lang text, p_url text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_url text := public._class_link_clean(p_url);
begin
  if v_me is null or not public.is_teacher() then return jsonb_build_object('error', 'not_authorized'); end if;
  if v_url is not null and (v_url !~ '^https://[^[:space:]<>"'']+$' or char_length(v_url) > 300) then
    return jsonb_build_object('error', 'invalid_url');
  end if;
  update public.teacher_students set meet_url = v_url
   where teacher_id = v_me and student_id = p_student and language_app_key = p_lang and status = 'active';
  if not found then return jsonb_build_object('error', 'not_found'); end if;
  return jsonb_build_object('ok', true, 'meet_url', v_url);
end $$;
revoke execute on function public.teacher_set_student_meet(uuid, text, text) from public, anon;
grant execute on function public.teacher_set_student_meet(uuid, text, text) to authenticated;

-- Aluna: os links dela naquele idioma. Caderno = o do Banco ligado à conta dela (ficha ativa mais recente);
-- Meet individual = o do vínculo ativo; turmas = as turmas dela no idioma, com o Meet de cada uma.
create or replace function public.my_class_links(p_lang text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_nb text; v_meet text; v_rooms jsonb;
begin
  if v_me is null then return jsonb_build_object('error', 'not_authorized'); end if;
  select s.notebook_id into v_nb from public.review_bank_students s
   where s.linked_student_id = v_me and s.language_app_key = p_lang and s.status = 'ativo' and s.notebook_id is not null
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

-- Professora: os Meets das turmas dela e dos alunos dela no idioma (para mostrar e editar no Mural).
create or replace function public.teacher_class_links(p_lang text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_me uuid := auth.uid();
begin
  if v_me is null or not public.is_teacher() then return jsonb_build_object('error', 'not_authorized'); end if;
  return jsonb_build_object(
    'classrooms', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'meet_url', c.meet_url))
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
