-- 173: cadastro de alunos na aba Alunos (pedido da autora, 2026-12-06; proposta e prévia aprovadas, decisões A e A:
-- docs/alunos-cadastro/proposta.md). A "ficha" continua sendo review_bank_students; muda onde ela é criada e o convite.
-- 1) Convite só daquele aluno: teacher_invite_codes.bank_student_id. O link geral (um por professora e idioma) continua.
--    Quem aceita o link da ficha fica com a conta ligada à ficha na hora (o mesmo que link_review_bank_student faz) e
--    os eventos do Google Agenda e as linhas do Notion que esperavam a conta são relidos.
-- 2) teacher_card_invite_link(ficha): gera (ou dá de novo) o link da ficha.
-- 3) teacher_roster(): fichas da professora com a contagem do que espera a conta (Google e Notion) e se há link vivo.
-- 4) teacher_refresh_waiting(): relê Google e Notion depois de salvar uma ficha (nomes na agenda novos).
-- DROP só do índice antigo de "um link vivo por idioma" (vira dois índices: geral e por ficha). Nenhum dado muda.

alter table public.teacher_invite_codes add column if not exists bank_student_id uuid
  references public.review_bank_students(id) on delete cascade;
drop index if exists public.teacher_invite_codes_one_live;
create unique index if not exists teacher_invite_codes_one_live_general
  on public.teacher_invite_codes (teacher_id, language_app_key) where revoked_at is null and bank_student_id is null;
create unique index if not exists teacher_invite_codes_one_live_card
  on public.teacher_invite_codes (bank_student_id) where revoked_at is null and bank_student_id is not null;

-- Link geral: igual ao de antes, mas nunca mexe nos links de ficha.
create or replace function public.teacher_invite_link(p_lang text, p_reset boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_code text;
begin
  if v_me is null or not public.is_teacher() then return jsonb_build_object('error', 'not_authorized'); end if;
  if p_lang not in ('frances', 'mandarim', 'portugues') then return jsonb_build_object('error', 'invalid_language'); end if;
  perform pg_advisory_xact_lock(hashtextextended('tcode:' || v_me::text || p_lang, 0));
  if p_reset then
    update public.teacher_invite_codes set revoked_at = now()
     where teacher_id = v_me and language_app_key = p_lang and revoked_at is null and bank_student_id is null;
  end if;
  select code into v_code from public.teacher_invite_codes
   where teacher_id = v_me and language_app_key = p_lang and revoked_at is null and bank_student_id is null;
  if v_code is null then
    loop
      v_code := substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
      exit when not exists (select 1 from public.teacher_invite_codes where code = v_code);
    end loop;
    insert into public.teacher_invite_codes (code, teacher_id, language_app_key) values (v_code, v_me, p_lang);
  end if;
  return jsonb_build_object('ok', true, 'code', v_code);
end $$;

-- Link da ficha (aluno sem conta, ativo, sem turma).
create or replace function public.teacher_card_invite_link(p_bank uuid, p_reset boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_s public.review_bank_students%rowtype; v_code text;
begin
  if v_me is null or not public.is_teacher() then return jsonb_build_object('error', 'not_authorized'); end if;
  select * into v_s from public.review_bank_students where id = p_bank and teacher_id = v_me;
  if not found then return jsonb_build_object('error', 'not_found'); end if;
  if v_s.linked_student_id is not null or v_s.classroom_id is not null then return jsonb_build_object('error', 'already_linked'); end if;
  if v_s.status <> 'ativo' then return jsonb_build_object('error', 'archived'); end if;
  perform pg_advisory_xact_lock(hashtextextended('tcard:' || p_bank::text, 0));
  if p_reset then
    update public.teacher_invite_codes set revoked_at = now() where bank_student_id = p_bank and revoked_at is null;
  end if;
  select code into v_code from public.teacher_invite_codes where bank_student_id = p_bank and revoked_at is null;
  if v_code is null then
    loop
      v_code := substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
      exit when not exists (select 1 from public.teacher_invite_codes where code = v_code);
    end loop;
    insert into public.teacher_invite_codes (code, teacher_id, language_app_key, bank_student_id)
    values (v_code, v_me, v_s.language_app_key, p_bank);
  end if;
  return jsonb_build_object('ok', true, 'code', v_code, 'language_app_key', v_s.language_app_key);
end $$;

-- Relê o que espera a conta (Google Agenda e Notion) de uma professora. Interna.
create or replace function public._teacher_reread_waiting(p_teacher uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_id bigint;
begin
  begin
    perform public.gcal_retry_waiting(p_teacher);
  exception when others then raise warning 'reler Google: %', sqlerrm;
  end;
  begin
    for v_id in select id from public.notion_pages where user_id = p_teacher and discarded_at is null and not archived
                   and match_state in ('no_account', 'pending', 'review') loop
      perform public._notion_apply(v_id);
    end loop;
  exception when others then raise warning 'reler Notion: %', sqlerrm;
  end;
end $$;
revoke execute on function public._teacher_reread_waiting(uuid) from public, anon, authenticated;

create or replace function public.teacher_refresh_waiting()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid();
begin
  if v_me is null or not public.is_teacher() then return jsonb_build_object('error', 'not_authorized'); end if;
  perform public._teacher_reread_waiting(v_me);
  return jsonb_build_object('ok', true);
end $$;

-- Aceitar convite: igual ao de antes; link de ficha liga a conta à ficha e relê o que esperava.
create or replace function public.accept_invite_code(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_c public.teacher_invite_codes%rowtype; v_row public.teacher_students%rowtype;
        v_s public.review_bank_students%rowtype; v_card boolean := false;
begin
  if v_me is null then return jsonb_build_object('error', 'not_authenticated'); end if;
  select * into v_c from public.teacher_invite_codes where code = lower(btrim(p_code)) and revoked_at is null;
  if not found then return jsonb_build_object('error', 'invalid_code'); end if;
  if v_c.teacher_id = v_me then return jsonb_build_object('error', 'invalid_target'); end if;
  perform pg_advisory_xact_lock(hashtextextended('tinv:' || v_me::text || v_c.language_app_key, 0));
  if exists (select 1 from public.teacher_students where student_id = v_me and language_app_key = v_c.language_app_key and status = 'active') then
    return jsonb_build_object('error', case when exists (select 1 from public.teacher_students where student_id = v_me
      and language_app_key = v_c.language_app_key and status = 'active' and teacher_id = v_c.teacher_id) then 'already_student' else 'student_has_teacher' end);
  end if;
  select * into v_row from public.teacher_students where teacher_id = v_c.teacher_id and student_id = v_me and language_app_key = v_c.language_app_key;
  if found then
    update public.teacher_students set status = 'active', responded_at = now() where id = v_row.id;
  else
    insert into public.teacher_students (teacher_id, student_id, language_app_key, status, invited_at, responded_at)
    values (v_c.teacher_id, v_me, v_c.language_app_key, 'active', now(), now());
  end if;
  -- 173: link da ficha. Liga a conta à ficha (se ela ainda não tem conta e a conta não está em outra ficha da professora
  -- nesse idioma) e o link deixa de valer (uso único).
  if v_c.bank_student_id is not null then
    select * into v_s from public.review_bank_students where id = v_c.bank_student_id for update;
    if found and v_s.linked_student_id is null and v_s.classroom_id is null
       and not exists (select 1 from public.review_bank_students o where o.teacher_id = v_c.teacher_id and o.linked_student_id = v_me
                         and o.language_app_key = v_c.language_app_key and o.id <> v_s.id) then
      update public.review_bank_students set linked_student_id = v_me, status = 'ativo', updated_at = now() where id = v_s.id;
      update public.review_bank_items set student_id = v_me where bank_student_id = v_s.id and teacher_flashcard_id is null;
      v_card := true;
    end if;
    update public.teacher_invite_codes set revoked_at = now() where code = v_c.code;
  end if;
  perform public._teacher_notify(v_c.teacher_id, v_c.language_app_key, 'supervisao', 'teacher_invite_accepted',
    public._teacher_display_name(v_me) || ' entrou pelo seu link e agora estuda ' || public._lang_label(v_c.language_app_key) || ' com você 🎉', 'teacher-panel');
  if v_card then perform public._teacher_reread_waiting(v_c.teacher_id); end if;
  return jsonb_build_object('ok', true, 'status', 'active', 'language_app_key', v_c.language_app_key, 'card_linked', v_card);
end $$;

-- Fichas da professora para a aba Alunos, com o que espera a conta e se há link de ficha vivo.
create or replace function public.teacher_roster()
returns jsonb language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null or not public.is_teacher() then jsonb_build_object('error', 'not_authorized')
  else jsonb_build_object('data', coalesce((select jsonb_agg(jsonb_build_object(
      'id', s.id, 'name', s.name, 'language_app_key', s.language_app_key, 'reference_language', s.reference_language,
      'status', s.status, 'agent_managed', s.agent_managed, 'notebook_id', s.notebook_id, 'agenda_names', s.agenda_names,
      'linked_student_id', s.linked_student_id, 'classroom_id', s.classroom_id, 'last_entry_read', s.last_entry_read,
      'lesson_dates', s.lesson_dates, 'updated_at', s.updated_at,
      'waiting_google', (select count(*) from public.google_calendar_events e where e.user_id = s.teacher_id
                           and e.bank_student_id = s.id and e.match_state = 'no_account'),
      'waiting_notion', (select count(*) from public.notion_pages p where p.user_id = s.teacher_id
                           and p.bank_student_id = s.id and p.match_state = 'no_account'),
      'lessons', (select count(*) from public.teacher_class_logs l where l.teacher_id = s.teacher_id
                    and (l.bank_student_id = s.id or (s.linked_student_id is not null and l.student_id = s.linked_student_id
                         and l.language_app_key = s.language_app_key))),
      'invite_code', (select c.code from public.teacher_invite_codes c where c.bank_student_id = s.id and c.revoked_at is null))
      order by s.name)
    from public.review_bank_students s where s.teacher_id = auth.uid()), '[]'::jsonb)) end;
$$;

revoke execute on function public.teacher_card_invite_link(uuid, boolean), public.teacher_refresh_waiting(),
  public.teacher_roster() from public, anon;
grant execute on function public.teacher_card_invite_link(uuid, boolean), public.teacher_refresh_waiting(),
  public.teacher_roster() to authenticated;
