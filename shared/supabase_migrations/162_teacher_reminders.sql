-- 162: Central de Controle, "Escrever lembrete" (decisões da autora, 2026-11-29). Plano: docs/central-de-controle-plano.md, seção 9.3.
-- A admin escreve um e-mail para uma aluna parada e a Edge Function admin-send-reminder envia pelo Resend.
-- 1) Tabela teacher_reminders: só o REGISTRO do envio (quem, quando, A/B/C, assunto, situação). Nunca o texto nem o e-mail da aluna.
--    RLS ligada sem nenhuma policy: o site não lê nem grava; tudo pelas funções abaixo (e o service role da Edge Function marca o resultado).
-- 2) _reminder_check (interna): a MESMA conta para a prévia da janela e para o envio (a tela e o servidor nunca divergem).
--    Texto A = sem cartões da professora; B = com cartão ativo dela no idioma; C = nunca estudou pelo site (sem "faz N dias").
--    Dias sem estudar = mesma fonte da Situação (lastStudyDay do bloco do idioma em progress), contados no dia de Brasília.
--    Recusa com motivo: sem vínculo ativo; Português (site ainda não abriu); conta sem e-mail; e-mail de lembretes desligado
--    (channels.reengajamento sem 'email', opt-in explícito como no notification-cron); 1 por aluna a cada 7 x 24 h (qualquer idioma;
--    contam sent, unknown e pending de menos de 15 min; error não conta); teto de 15 por dia da professora.
-- 3) admin_reminder_context (prévia), admin_reminder_claim (trava por aluna + reconfere + grava pending numa transação só),
--    admin_reminders_recent (para a lista mostrar "Lembrete enviado em DD/MM").
-- 4) Chave própria para assinar o link "Parar de receber" (Vault teacher_reminder_signing_key) e _teacher_reminder_unsubscribe
--    (tira 'email' de channels.reengajamento), as duas só para o service role.
-- 5) Limpeza de 12 meses: arquivo à parte 162b (tem comando de apagar, vai pelo SQL Editor da autora).
-- Aditiva e idempotente. Desfazer: pelo SQL Editor da autora (tabela, funções, segredo do Vault e agendamento).

create table if not exists public.teacher_reminders (
  id bigint generated always as identity primary key,
  teacher_id uuid not null references auth.users(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  language_app_key text not null check (language_app_key in ('frances', 'mandarim', 'portugues')),
  variant text not null check (variant in ('A', 'B', 'C')),
  subject text not null check (char_length(subject) between 1 and 120),
  status text not null default 'pending' check (status in ('pending', 'sent', 'unknown', 'error')),
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  resend_id text
);
create index if not exists teacher_reminders_student_idx on public.teacher_reminders (student_id, created_at desc);
create index if not exists teacher_reminders_teacher_idx on public.teacher_reminders (teacher_id, created_at desc);
alter table public.teacher_reminders enable row level security;
revoke all on public.teacher_reminders from public, anon, authenticated;

create or replace function public._reminder_check(p_teacher uuid, p_student uuid, p_language text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_linked boolean;
  v_name text;
  v_last date;
  v_days int;
  v_cards boolean;
  v_variant text;
  v_has_email boolean;
  v_email_on boolean;
  v_last_manual timestamptz;
  v_next timestamptz;
  v_today_count int;
  v_last_auto timestamptz;
  v_last_class date;
  v_reason text;
begin
  select exists (select 1 from public.teacher_students ts
                  where ts.teacher_id = p_teacher and ts.student_id = p_student
                    and ts.language_app_key = p_language and ts.status = 'active') into v_linked;
  if not v_linked then
    return jsonb_build_object('can_send', false, 'reason', 'not_linked');
  end if;

  select coalesce(nullif(p.display_name, ''), p.username) into v_name from public.profiles p where p.user_id = p_student;

  -- último dia de estudo do idioma (bloco 'frances' ou 'frances@en'...), o mais recente
  select max(d) into v_last from (
    select (g.data -> k ->> 'lastStudyDay') as s from public.progress g, jsonb_object_keys(g.data) k
     where g.user_id = p_student and (k = p_language or k like p_language || '@%')
  ) x, lateral (select case when x.s ~ '^\d{4}-\d{2}-\d{2}$' then x.s::date end as d) y;
  v_days := case when v_last is null then null else greatest(0, v_today - v_last) end;

  select exists (select 1 from public.teacher_flashcards f
                  where f.student_id = p_student and f.language_app_key = p_language and f.status = 'active') into v_cards;
  v_variant := case when v_last is null then 'C' when v_cards then 'B' else 'A' end;

  select coalesce(u.email, '') <> '' into v_has_email from auth.users u where u.id = p_student;
  v_has_email := coalesce(v_has_email, false);
  select coalesce(np.channels -> 'reengajamento' ? 'email', false) into v_email_on
    from public.notification_preferences np where np.user_id = p_student;
  v_email_on := coalesce(v_email_on, false);

  select max(r.created_at) into v_last_manual from public.teacher_reminders r
   where r.student_id = p_student
     and (r.status in ('sent', 'unknown') or (r.status = 'pending' and r.created_at > now() - interval '15 minutes'))
     and r.created_at > now() - interval '7 days';
  v_next := v_last_manual + interval '7 days';

  select count(*) into v_today_count from public.teacher_reminders r
   where r.teacher_id = p_teacher and r.status <> 'error'
     and (r.created_at at time zone 'America/Sao_Paulo')::date = v_today;

  -- aviso automático "sentimos sua falta" com e-mail (dias 9, 15, 20 e 30 do notification-cron)
  select max(n.created_at) into v_last_auto from public.notifications n
   where n.user_id = p_student and n.event_type in ('user_inactive_9', 'user_inactive_15', 'user_inactive_20', 'user_inactive_30');

  select max(l.class_date) into v_last_class from public.teacher_class_logs l
   where l.teacher_id = p_teacher and l.language_app_key = p_language
     and (l.student_id = p_student
          or (l.classroom_id is not null and exists (select 1 from public.classroom_members m
                                                      where m.classroom_id = l.classroom_id and m.student_id = p_student)));

  v_reason := case
    when p_language = 'portugues' then 'language_unavailable'
    when not v_has_email then 'no_email'
    when not v_email_on then 'email_off'
    when v_last_manual is not null then 'weekly_limit'
    when v_today_count >= 15 then 'daily_cap'
    else null end;

  return jsonb_build_object(
    'can_send', v_reason is null, 'reason', v_reason,
    'display_name', v_name, 'ui_lang', public._ui_lang(p_student), 'language', p_language,
    'last_study_day', to_char(v_last, 'YYYY-MM-DD'), 'days', v_days, 'variant', v_variant, 'has_teacher_cards', v_cards,
    'last_manual_at', v_last_manual, 'next_allowed_at', v_next,
    'last_auto_at', v_last_auto, 'auto_recent', v_last_auto is not null and v_last_auto > now() - interval '3 days',
    'last_class_date', to_char(v_last_class, 'YYYY-MM-DD'));
end $$;
revoke all on function public._reminder_check(uuid, uuid, text) from public, anon, authenticated;

create or replace function public.admin_reminder_context(p_student uuid, p_language text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not_authorized' using errcode = '42501'; end if;
  return public._reminder_check(auth.uid(), p_student, p_language);
end $$;
revoke all on function public.admin_reminder_context(uuid, text) from public, anon;
grant execute on function public.admin_reminder_context(uuid, text) to authenticated;

-- Chamada pela Edge Function com o token de quem clicou (auth.uid() = a admin). Trava por aluna: dois cliques ao mesmo tempo
-- esperam um pelo outro e o segundo já encontra o pending do primeiro.
create or replace function public.admin_reminder_claim(p_student uuid, p_language text, p_subject text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_subject text := btrim(regexp_replace(coalesce(p_subject, ''), '[\r\n\t]+', ' ', 'g'));
  v_check jsonb;
  v_id bigint;
begin
  if not public.is_admin() then raise exception 'not_authorized' using errcode = '42501'; end if;
  if char_length(v_subject) < 1 or char_length(v_subject) > 120 then raise exception 'invalid_subject' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('teacher_reminder:' || p_student::text));
  v_check := public._reminder_check(auth.uid(), p_student, p_language);
  if not (v_check ->> 'can_send')::boolean then
    return jsonb_build_object('ok', false, 'reason', v_check ->> 'reason', 'next_allowed_at', v_check -> 'next_allowed_at');
  end if;
  insert into public.teacher_reminders (teacher_id, student_id, language_app_key, variant, subject)
    values (auth.uid(), p_student, p_language, v_check ->> 'variant', v_subject)
    returning id into v_id;
  return v_check || jsonb_build_object('ok', true, 'id', v_id, 'subject', v_subject);
end $$;
revoke all on function public.admin_reminder_claim(uuid, text, text) from public, anon;
grant execute on function public.admin_reminder_claim(uuid, text, text) to authenticated;

-- Para a lista: último lembrete de cada aluna nos últimos 30 dias (só os desta professora; sem e-mail, sem texto).
create or replace function public.admin_reminders_recent()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not_authorized' using errcode = '42501'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('student_id', x.student_id, 'language', x.language_app_key, 'status', x.status,
                                        'at', coalesce(x.sent_at, x.created_at), 'subject', x.subject, 'variant', x.variant)
                     order by x.created_at desc)
      from (select distinct on (r.student_id) r.* from public.teacher_reminders r
             where r.teacher_id = auth.uid() and r.created_at > now() - interval '30 days'
             order by r.student_id, r.created_at desc) x), '[]'::jsonb);
end $$;
revoke all on function public.admin_reminders_recent() from public, anon;
grant execute on function public.admin_reminders_recent() to authenticated;

-- "Parar de receber" (link assinado do e-mail): tira 'email' de channels.reengajamento. Só o service role.
create or replace function public._teacher_reminder_unsubscribe(p_user uuid)
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare v_ch jsonb;
begin
  select channels into v_ch from public.notification_preferences where user_id = p_user for update;
  if not found then return false; end if;
  if jsonb_typeof(v_ch -> 'reengajamento') <> 'array' then return true; end if;
  update public.notification_preferences
     set channels = jsonb_set(channels, '{reengajamento}',
                              coalesce((select jsonb_agg(c) from jsonb_array_elements_text(channels -> 'reengajamento') c where c <> 'email'), '[]'::jsonb)),
         updated_at = now()
   where user_id = p_user;
  return true;
end $$;
revoke all on function public._teacher_reminder_unsubscribe(uuid) from public, anon, authenticated;
grant execute on function public._teacher_reminder_unsubscribe(uuid) to service_role;

-- Chave de assinatura (gerada aqui; nunca aparece no repositório). Só onde o Vault existe.
do $$
begin
  if to_regclass('vault.decrypted_secrets') is not null then
    if not exists (select 1 from vault.decrypted_secrets where name = 'teacher_reminder_signing_key') then
      perform vault.create_secret(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'teacher_reminder_signing_key',
        'Chave de assinatura do link "Parar de receber" do lembrete da professora');
    end if;
  end if;
end $$;
create or replace function public.teacher_reminder_signing_key()
returns text language plpgsql stable security definer set search_path = public as $$
begin
  return public._rb_agent_secret('teacher_reminder_signing_key');
end $$;
revoke all on function public.teacher_reminder_signing_key() from public, anon, authenticated;
grant execute on function public.teacher_reminder_signing_key() to service_role;
