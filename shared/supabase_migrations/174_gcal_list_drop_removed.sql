-- 174: "Atualizar lista de agendas" passa a tirar da lista as agendas que não existem mais no Google (pedido da autora,
-- 2026-12-09, opção B). Antes, gcal_save_calendars (117) só acrescentava e renomeava: a agenda "Aulas · Prof. Brune",
-- apagada pela autora no Google, continuava na tela.
--
-- Só sai da lista a agenda DESMARCADA (enabled = false) que não veio na lista nova. Agenda marcada que sumiu do Google
-- continua na lista (a leitura dela dá erro e a tela avisa), para a professora decidir. Lista vazia não tira nada (proteção
-- contra uma resposta incompleta do Google). Os eventos já lidos dessa agenda e as aulas não mudam.
--
-- Volta atrás: recriar a função como na 117 (sem o bloco de baixo).

create or replace function public.gcal_save_calendars(p_user uuid, p_calendars jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.google_calendar_sources (user_id, calendar_id, summary, is_primary)
  select p_user, c ->> 'id', c ->> 'summary', coalesce((c ->> 'primary')::boolean, false)
    from jsonb_array_elements(coalesce(p_calendars, '[]'::jsonb)) c where coalesce(c ->> 'id', '') <> ''
  on conflict (user_id, calendar_id) do update set summary = excluded.summary, is_primary = excluded.is_primary;

  if jsonb_typeof(p_calendars) = 'array' and jsonb_array_length(p_calendars) > 0 then
    delete from public.google_calendar_sources s
     where s.user_id = p_user
       and not s.enabled
       and not exists (select 1 from jsonb_array_elements(p_calendars) c where c ->> 'id' = s.calendar_id);
  end if;
end $$;

revoke all on function public.gcal_save_calendars(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.gcal_save_calendars(uuid, jsonb) to service_role;
