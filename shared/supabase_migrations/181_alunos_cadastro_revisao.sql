-- 181 (revisão diária de 2026-12-10, conversa do cadastro de alunos): P-120, P-128 e P-131. Base conferida igual no arquivo,
-- no Staging e na produção (173 e 180, comparação sem comentários). Nenhum dado muda.
-- P-120: trava por evento em _gcal_materialize (duas leituras ao mesmo tempo não criam duas aulas).
-- P-128: o link da ficha aceito por uma conta que já está em outra ficha vira vínculo sem ligar a ficha; agora fica guardado quem
--        usou o link (used_by/used_at) e a aba Alunos avisa na ficha ("use Juntar fichas"); accept devolve card_conflict.
-- P-131: link da ficha, roster e reler o que espera passam a exigir a permissão review_bank (como o Banco), além do papel.

alter table public.teacher_invite_codes add column if not exists used_by uuid references auth.users(id) on delete set null;
alter table public.teacher_invite_codes add column if not exists used_at timestamptz;

create or replace function public._gcal_materialize(p_event public.google_calendar_events)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_tz text := coalesce(nullif(p_event.time_zone, ''), 'America/Sao_Paulo');
  v_date date := (p_event.start_at at time zone v_tz)::date;
  v_time time := (p_event.start_at at time zone v_tz)::time;
  v_dur int := greatest(5, least(600, coalesce(round(extract(epoch from (p_event.end_at - p_event.start_at)) / 60)::int, 60)));
  v_log bigint;
  v_ativa boolean;
begin
  -- 181 (P-120): a rotina e o "Sincronizar agora" podem ler as duas cópias do mesmo evento ao mesmo tempo; a trava por evento
  -- faz a segunda esperar a primeira terminar (e então enxergar a aula que ela criou), em vez de criar outra.
  perform pg_advisory_xact_lock(hashtextextended('gcalev:' || p_event.user_id::text || ':' || coalesce(p_event.event_id, p_event.id::text), 0));
  select id into v_log from public.teacher_class_logs where google_event_ref = p_event.id;
  if v_log is null then
    -- 176: outra cópia do mesmo evento (outra agenda da mesma professora) já virou aula: é a mesma aula.
    -- 180 (P-116): se a agenda dessa outra cópia não é mais lida, esta cópia assume a aula (segue para o update abaixo,
    -- que troca o google_event_ref e acerta dia e hora); se ainda é lida, a outra cópia continua cuidando dela.
    select l.id, public._gcal_source_active(o.user_id, o.calendar_id) into v_log, v_ativa from public.teacher_class_logs l
      join public.google_calendar_events o on o.id = l.google_event_ref
     where o.user_id = p_event.user_id and o.event_id = p_event.event_id and o.id <> p_event.id
     order by public._gcal_source_active(o.user_id, o.calendar_id) desc, l.id limit 1;
    if v_log is not null and v_ativa then return v_log; end if;
    if v_log is null then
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

create or replace function public.teacher_card_invite_link(p_bank uuid, p_reset boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_s public.review_bank_students%rowtype; v_code text;
begin
  if v_me is null or not public.is_teacher() or not public.has_permission('review_bank') then return jsonb_build_object('error', 'not_authorized'); end if;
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

create or replace function public.teacher_refresh_waiting()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid();
begin
  if v_me is null or not public.is_teacher() or not public.has_permission('review_bank') then return jsonb_build_object('error', 'not_authorized'); end if;
  perform public._teacher_reread_waiting(v_me);
  return jsonb_build_object('ok', true);
end $$;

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
  -- 173/181: link da ficha. Liga a conta à ficha (se ela ainda não tem conta e a conta não está em outra ficha da professora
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
    update public.teacher_invite_codes set revoked_at = now(), used_by = v_me, used_at = now() where code = v_c.code;
  end if;
  perform public._teacher_notify(v_c.teacher_id, v_c.language_app_key, 'supervisao', 'teacher_invite_accepted',
    public._teacher_display_name(v_me) || ' entrou pelo seu link e agora estuda ' || public._lang_label(v_c.language_app_key) || ' com você 🎉', 'teacher-panel');
  if v_card then perform public._teacher_reread_waiting(v_c.teacher_id); end if;
  return jsonb_build_object('ok', true, 'status', 'active', 'language_app_key', v_c.language_app_key, 'card_linked', v_card,
    'card_conflict', v_c.bank_student_id is not null and not v_card);
end $$;

create or replace function public.teacher_roster()
returns jsonb language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null or not public.is_teacher() or not public.has_permission('review_bank') then jsonb_build_object('error', 'not_authorized')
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
      'invite_code', (select c.code from public.teacher_invite_codes c where c.bank_student_id = s.id and c.revoked_at is null),
      -- 181 (P-128): o link desta ficha foi aceito por uma conta que já estava em outra ficha (a ficha continua sem conta).
      'invite_conflict', (select jsonb_build_object('name', public._teacher_display_name(c.used_by), 'at', c.used_at)
                            from public.teacher_invite_codes c where c.bank_student_id = s.id and c.used_by is not null
                             and s.linked_student_id is null and c.used_by is distinct from s.linked_student_id
                           order by c.used_at desc limit 1))
      order by s.name)
    from public.review_bank_students s where s.teacher_id = auth.uid()), '[]'::jsonb)) end;
$$;
