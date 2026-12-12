-- 180 (P-116, revisão diária de 2026-12-10, sobre a 176): a aula de um evento que está em duas agendas da professora ficava presa
-- à cópia lida primeiro. Se a professora deixa de ler a agenda dessa cópia, a remarcação deixava a aula com dia e hora antigos e o
-- cancelamento virava "ignorado" sem aviso. Agora a cópia de uma agenda ainda lida assume a aula (troca o google_event_ref e
-- acerta dia e hora), e o cancelamento olha as outras cópias. Nada se apaga. _gcal_apply = a da 138 (conferida igual no Staging e
-- na produção em 2026-12-10, comparação sem comentários) + o trecho marcado com 180.

-- Agenda ainda lida pelo site (ligada em "Agendas lidas").
create or replace function public._gcal_source_active(p_user uuid, p_calendar text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.google_calendar_sources s where s.user_id = p_user and s.calendar_id = p_calendar and s.enabled);
$$;
revoke execute on function public._gcal_source_active(uuid, text) from public, anon, authenticated;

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

create or replace function public._gcal_apply(p_event_id bigint)
returns text language plpgsql security definer set search_path = public as $$
declare
  e public.google_calendar_events;
  v_mode text;
  v_key text;
  v_emails text[];
  r public.google_calendar_rules;
  v_student uuid; v_classroom bigint; v_bank uuid; v_lang text; v_reason text;
  v_n int;
  v_linked bigint;
  v_history boolean := false;
begin
  select * into e from public.google_calendar_events where id = p_event_id;
  if not found then return null; end if;
  select mode into v_mode from public.google_calendar_sources where user_id = e.user_id and calendar_id = e.calendar_id;
  select id into v_linked from public.teacher_class_logs where google_event_ref = e.id;
  -- 180 (P-116): cancelado numa agenda cuja cópia irmã (mesmo evento, outra agenda) tem a aula, mas essa outra agenda não é mais
  -- lida: esta cópia assume a aula, para o cancelamento ir para revisão em vez de sumir como "ignorado".
  if v_linked is null and e.status = 'cancelled' then
    select l.id into v_linked from public.teacher_class_logs l
      join public.google_calendar_events o on o.id = l.google_event_ref
     where o.user_id = e.user_id and o.event_id = e.event_id and o.id <> e.id
       and not public._gcal_source_active(o.user_id, o.calendar_id)
     order by l.id limit 1;
    if v_linked is not null then
      update public.teacher_class_logs set google_event_ref = e.id, updated_at = now() where id = v_linked;
    end if;
  end if;

  -- Cancelado/apagado: nunca apaga a aula; se havia aula, vai para revisão.
  if e.status = 'cancelled' then
    update public.google_calendar_events set match_state = case when v_linked is null then 'ignored' else 'cancelled' end,
           match_reason = 'cancelado no Google' where id = e.id;
    return 'cancelled';
  end if;
  if e.all_day or e.start_at is null then
    update public.google_calendar_events set match_state = 'ignored', match_reason = 'dia inteiro' where id = e.id;
    return 'ignored';
  end if;

  v_key := public._gcal_key(e.title);
  select coalesce(array_agg(lower(a ->> 'email')), '{}') into v_emails
    from jsonb_array_elements(e.attendees) a where coalesce(a ->> 'email', '') <> '';

  -- 1) regra aprendida: e-mail, depois título
  select * into r from public.google_calendar_rules
   where teacher_id = e.user_id and active and ((key_type = 'email' and key = any(v_emails)) or (key_type = 'title' and key = v_key))
   order by (key_type = 'email') desc limit 1;
  if found then
    if r.action = 'ignore' then
      update public.google_calendar_events set match_state = 'ignored',
             match_reason = case when r.ignore_kind = 'outside' then 'regra: fora do site' else 'regra: ignorar' end,
             student_id = null, classroom_id = null, bank_student_id = null where id = e.id;
      return 'ignored';
    end if;
    v_student := r.student_id; v_classroom := r.classroom_id; v_bank := r.bank_student_id; v_lang := r.language_app_key;
    v_reason := 'regra (' || r.key_type || ')';
    v_history := coalesce(r.history_only, false);
  end if;

  -- 2) e-mail do convidado = aluno com vínculo ativo
  if v_reason is null and array_length(v_emails, 1) > 0 then
    select count(distinct ts.student_id), min(ts.student_id::text)::uuid, min(ts.language_app_key)
      into v_n, v_student, v_lang
      from public.teacher_students ts join auth.users u on u.id = ts.student_id
     where ts.teacher_id = e.user_id and ts.status = 'active' and lower(u.email) = any(v_emails);
    if v_n = 1 then v_reason := 'e-mail do convidado'; else v_student := null; v_lang := null; end if;
  end if;

  -- 3) título = "nome na agenda" do Banco
  if v_reason is null and v_key is not null then
    select count(*), min(s.id::text)::uuid into v_n, v_bank from public.review_bank_students s
     where s.teacher_id = e.user_id and s.status = 'ativo'
       and exists (select 1 from unnest(s.agenda_names || s.name) n where public._gcal_key(n) = v_key);
    if v_n = 1 then
      select s.linked_student_id, s.classroom_id, s.language_app_key into v_student, v_classroom, v_lang
        from public.review_bank_students s where s.id = v_bank;
      v_reason := 'nome na agenda';
    elsif v_n > 1 then
      v_bank := null; v_reason := null;
      update public.google_calendar_events set match_state = 'review', match_reason = 'mais de um aluno com esse nome' where id = e.id;
      return 'review';
    else
      v_bank := null;
    end if;
  end if;

  -- 4) título = primeiro nome de um aluno com vínculo ativo (único)
  if v_reason is null and v_key is not null then
    select count(distinct ts.student_id), min(ts.student_id::text)::uuid, min(ts.language_app_key)
      into v_n, v_student, v_lang
      from public.teacher_students ts join public.profiles p on p.user_id = ts.student_id
     where ts.teacher_id = e.user_id and ts.status = 'active'
       and (public._gcal_key(split_part(p.display_name, ' ', 1)) = v_key or public._gcal_key(p.display_name) = v_key);
    if v_n = 1 then v_reason := 'primeiro nome do aluno'; else v_student := null; v_lang := null; end if;
  end if;

  if v_reason is null then
    update public.google_calendar_events
       set match_state = case when v_mode = 'all' or array_length(v_emails, 1) > 0 or coalesce(v_key, '') like '%agendamento%'
                              then 'review' else 'ignored' end,
           match_reason = 'não reconhecido', student_id = null, classroom_id = null, bank_student_id = null
     where id = e.id;
    return 'unmatched';
  end if;

  -- 138: ex-aluno sem conta (aluno do Banco arquivado, regra "só histórico"): grava a aula ligada ao aluno do Banco.
  if v_history and v_student is null and v_classroom is null and public._teacher_bank_former(e.user_id, v_bank) then
    update public.google_calendar_events
       set match_state = 'linked', student_id = null, classroom_id = null, bank_student_id = v_bank, history_only = true,
           language_app_key = coalesce(v_lang, (select language_app_key from public.review_bank_students where id = v_bank)),
           match_reason = 'ex-aluno sem conta (histórico)'
     where id = e.id returning * into e;
    perform set_config('app.mural_skip', 'on', true);
    perform public._gcal_materialize(e);
    perform set_config('app.mural_skip', '', true);
    return 'linked';
  end if;
  -- Aluno sem conta (só no Banco): guarda e espera o vínculo.
  if v_student is null and v_classroom is null then
    update public.google_calendar_events set match_state = 'no_account', match_reason = v_reason,
           bank_student_id = v_bank, student_id = null, classroom_id = null, language_app_key = v_lang where id = e.id;
    return 'no_account';
  end if;
  -- Idioma: o da regra/Banco; senão o vínculo ativo (precisa ser um só).
  if v_lang is null and v_student is not null then
    select count(*), min(language_app_key) into v_n, v_lang from public.teacher_students
     where teacher_id = e.user_id and student_id = v_student and status = 'active';
    if v_n <> 1 then
      update public.google_calendar_events set match_state = 'review', match_reason = 'aluno com mais de um idioma' where id = e.id;
      return 'review';
    end if;
  end if;
  -- 133: regra de ex-aluna (só histórico) vale se ela já teve história com a professora nesse idioma.
  if v_history and (v_student is null or not public._teacher_had_student(e.user_id, v_student, v_lang)) then
    v_history := false;
  end if;
  -- Aluno com conta mas sem vínculo ativo naquele idioma: espera (não cria aula que ele não poderia ver).
  if v_student is not null and not v_history and not public.teacher_link_is_active(e.user_id, v_student, v_lang) then
    update public.google_calendar_events set match_state = 'no_account', match_reason = 'sem vínculo ativo',
           bank_student_id = v_bank, student_id = v_student, language_app_key = v_lang where id = e.id;
    return 'no_account';
  end if;

  update public.google_calendar_events
     set match_state = 'linked', student_id = case when v_classroom is null then v_student end,
         classroom_id = v_classroom, bank_student_id = v_bank, language_app_key = v_lang, history_only = v_history,
         match_reason = case when v_history then 'ex-aluna (histórico)' else v_reason end
   where id = e.id returning * into e;
  -- Histórico de ex-aluna: sem aviso no Mural.
  if v_history then perform set_config('app.mural_skip', 'on', true); end if;
  perform public._gcal_materialize(e);
  if v_history then perform set_config('app.mural_skip', '', true); end if;
  return 'linked';
end $$;
revoke execute on function public._gcal_apply(bigint) from public, anon, authenticated;
