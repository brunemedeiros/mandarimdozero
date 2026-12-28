-- 183 (revisão diária de 2026-12-14, conversa do cadastro de alunos): P-140, P-141 e P-149. Nenhum dado muda.
-- P-140: o aviso "convite aceito por X, que já tem outra ficha" aparecia também quando a ligação deu certo e depois a professora
--        desvinculou. Agora só aparece se quem usou o link está ligado a OUTRA ficha da mesma professora e idioma.
-- P-141: o aviso traz a outra ficha (id e nome), e a tela oferece "Juntar as duas fichas" (merge_review_bank_students, 145) ou
--        "Não é a mesma pessoa" (teacher_invite_conflict_dismiss, abaixo: esquece quem usou o link desta ficha).
-- P-149: gcal_ingest processa os eventos na ordem do id (base: 120, conferida igual no Staging e na produção).

create or replace function public.gcal_ingest(p_user uuid, p_calendar_id text, p_events jsonb, p_next_sync_token text, p_full boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  ev jsonb; v_id bigint; v_res text; v_counts jsonb := '{}'::jsonb; v_old public.google_calendar_events;
begin
  if not exists (select 1 from public.google_calendar_sources where user_id = p_user and calendar_id = p_calendar_id and enabled) then
    return jsonb_build_object('ok', false, 'error', 'source_disabled');
  end if;
  -- 183 (P-149): na ordem do id do evento. A trava por evento da 181 dura até o fim do lote; com a mesma ordem em toda leitura,
  -- a rotina e o "Sincronizar agora" (agendas diferentes, mesmos eventos) pegam as travas na mesma sequência e não se travam.
  for ev in select value from jsonb_array_elements(coalesce(p_events, '[]'::jsonb)) order by value ->> 'id', value ->> 'start' loop
    select * into v_old from public.google_calendar_events where user_id = p_user and calendar_id = p_calendar_id and event_id = ev ->> 'id';
    insert into public.google_calendar_events (user_id, calendar_id, event_id, title, start_at, end_at, time_zone, all_day, status, attendees, updated_at)
    values (p_user, p_calendar_id, ev ->> 'id', left(ev ->> 'title', 300), (ev ->> 'start')::timestamptz, (ev ->> 'end')::timestamptz,
            nullif(ev ->> 'time_zone', ''), coalesce((ev ->> 'all_day')::boolean, false), coalesce(ev ->> 'status', 'confirmed'),
            coalesce(ev -> 'attendees', '[]'::jsonb), now())
    on conflict (user_id, calendar_id, event_id) do update set
      title = coalesce(excluded.title, google_calendar_events.title),
      start_at = coalesce(excluded.start_at, google_calendar_events.start_at),
      end_at = coalesce(excluded.end_at, google_calendar_events.end_at),
      time_zone = coalesce(excluded.time_zone, google_calendar_events.time_zone),
      all_day = excluded.all_day, status = excluded.status, attendees = excluded.attendees, updated_at = now()
    returning id into v_id;
    -- Nada mudou no Google desde a última leitura: não reprocessa (a leitura diária completa reenvia tudo).
    if v_old.id is not null and v_old.match_state <> 'pending'
       and v_old.title is not distinct from left(ev ->> 'title', 300)
       and v_old.start_at is not distinct from (ev ->> 'start')::timestamptz
       and v_old.end_at is not distinct from (ev ->> 'end')::timestamptz
       and v_old.status = coalesce(ev ->> 'status', 'confirmed')
       and v_old.attendees = coalesce(ev -> 'attendees', '[]'::jsonb) then
      v_res := 'same';
    -- Decisão manual para este evento ("ignorar só este" / aluno escolhido à mão): mantém, atualizando o horário.
    elsif v_old.id is not null and v_old.match_reason in ('ignorado pela professora', 'fora do site')
       and coalesce(ev ->> 'status', 'confirmed') <> 'cancelled' then
      v_res := 'kept';
    elsif v_old.id is not null and v_old.match_reason = 'escolhido pela professora'
       and coalesce(ev ->> 'status', 'confirmed') <> 'cancelled' then
      v_res := public._gcal_apply_target(v_id, v_old.student_id, v_old.classroom_id, v_old.bank_student_id, v_old.language_app_key);
    else
      v_res := public._gcal_apply(v_id);
    end if;
    -- Privacidade: evento que não é aula (pessoal, dia inteiro, "não é aula") não guarda título nem convidados.
    -- "Fora do site" é aula de verdade: guarda, para a aba Fora do site mostrar quem é e permitir trazer de volta.
    update public.google_calendar_events set title = null, attendees = '[]'::jsonb
     where id = v_id and match_state = 'ignored'
       and match_reason in ('não reconhecido', 'dia inteiro', 'regra: ignorar', 'ignorado pela professora');
    v_counts := jsonb_set(v_counts, array[coalesce(v_res, 'none')], to_jsonb(coalesce((v_counts ->> coalesce(v_res, 'none'))::int, 0) + 1));
  end loop;
  update public.google_calendar_sources set sync_token = coalesce(p_next_sync_token, sync_token), last_synced_at = now()
   where user_id = p_user and calendar_id = p_calendar_id;
  update public.google_calendar_connections set last_sync_at = now(), last_error = null where user_id = p_user;
  return jsonb_build_object('ok', true, 'counts', v_counts);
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
      -- 181 (P-128) / 183 (P-140, P-141): o link desta ficha foi aceito por uma conta que JÁ ESTÁ em outra ficha desta professora
      -- neste idioma (a ficha continua sem conta). Vai junto a outra ficha, para a tela oferecer "Juntar" ou "Não é a mesma pessoa".
      'invite_conflict', (select jsonb_build_object('name', public._teacher_display_name(c.used_by), 'at', c.used_at,
                                                    'other_id', o.id, 'other_name', o.name)
                            from public.teacher_invite_codes c
                            join public.review_bank_students o on o.teacher_id = s.teacher_id and o.linked_student_id = c.used_by
                                  and o.language_app_key = s.language_app_key and o.id <> s.id
                           where c.bank_student_id = s.id and c.used_by is not null and s.linked_student_id is null
                           order by c.used_at desc limit 1))
      order by s.name)
    from public.review_bank_students s where s.teacher_id = auth.uid()), '[]'::jsonb)) end;
$$;

create or replace function public.teacher_invite_conflict_dismiss(p_bank_student_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_n int;
begin
  if v_me is null or not public.is_teacher() or not public.has_permission('review_bank') then return jsonb_build_object('error', 'not_authorized'); end if;
  if not exists (select 1 from public.review_bank_students where id = p_bank_student_id and teacher_id = v_me) then
    return jsonb_build_object('error', 'not_found');
  end if;
  update public.teacher_invite_codes set used_by = null where bank_student_id = p_bank_student_id and used_by is not null;
  get diagnostics v_n = row_count;
  return jsonb_build_object('ok', true, 'cleared', v_n);
end $$;
revoke execute on function public.teacher_invite_conflict_dismiss(uuid) from public, anon;
grant execute on function public.teacher_invite_conflict_dismiss(uuid) to authenticated;
