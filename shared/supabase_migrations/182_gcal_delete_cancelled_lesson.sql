-- 182: "Apagar a aula" em "Para conferir", para evento cancelado no Google (pedido da autora, 2026-12-10, caso da Rachel 20/11 e 27/11).
-- Antes só existiam "Manter a aula" e "Soltar do Google": a aula de um evento cancelado nunca saía do site.
-- google_calendar_delete_lesson(evento, confirmado):
--   * só a professora dona do evento; só evento cancelado no Google;
--   * a aula é a ligada a este evento ou a outra cópia do mesmo evento (outra agenda dela, 176/180);
--   * aula com algo registrado (assunto, dever, anotações, observações, presença, competências) ou ligada a uma linha do Notion só com
--     p_confirm = true; a linha do Notion fica descartada (como o "Descartar" do Notion, 131), para a sincronização não recriar a aula;
--   * o aviso da aula no Mural some sozinho (o Mural só mostra aviso cuja aula existe);
--   * o evento sai de "Para conferir" (ignorado, "aula apagada pela professora").
create or replace function public.google_calendar_delete_lesson(p_event_id bigint, p_confirm boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); e public.google_calendar_events; l public.teacher_class_logs; v_has boolean;
begin
  if v_me is null or not public.is_teacher() then return jsonb_build_object('error', 'not_authorized'); end if;
  select * into e from public.google_calendar_events where id = p_event_id and user_id = v_me;
  if not found then return jsonb_build_object('error', 'not_found'); end if;
  if e.status <> 'cancelled' then return jsonb_build_object('error', 'not_cancelled'); end if;
  perform pg_advisory_xact_lock(hashtextextended('gcalev:' || e.user_id::text || ':' || coalesce(e.event_id, e.id::text), 0));
  select x.* into l from public.teacher_class_logs x
   where x.teacher_id = v_me and (x.google_event_ref = e.id or x.google_event_ref in (
           select o.id from public.google_calendar_events o where o.user_id = e.user_id and o.event_id = e.event_id and o.id <> e.id))
   order by (x.google_event_ref = e.id) desc limit 1;
  if not found then
    update public.google_calendar_events set match_state = 'ignored', match_reason = 'aula apagada pela professora' where id = e.id;
    return jsonb_build_object('ok', true, 'deleted', false);
  end if;
  v_has := l.notion_page_ref is not null or exists (select 1 from public.notion_pages n where n.class_log_id = l.id) or coalesce(btrim(l.topic), '') <> '' or coalesce(btrim(l.homework), '') <> '' or coalesce(btrim(l.notes), '') <> ''
        or coalesce(btrim(l.observations), '') <> '' or l.attendance_label_id is not null or coalesce(array_length(l.skills, 1), 0) > 0;
  if v_has and not p_confirm then return jsonb_build_object('needs_confirm', true, 'class_date', l.class_date); end if;
  update public.notion_pages set discarded_at = now(), class_log_id = null, match_state = 'ignored', match_reason = 'descartada pela professora'
   where user_id = v_me and (class_log_id = l.id or id = l.notion_page_ref);
  delete from public.teacher_class_logs where id = l.id;
  update public.google_calendar_events set match_state = 'ignored', match_reason = 'aula apagada pela professora'
   where user_id = e.user_id and event_id = e.event_id and status = 'cancelled';
  return jsonb_build_object('ok', true, 'deleted', true, 'class_date', l.class_date);
end $$;
revoke execute on function public.google_calendar_delete_lesson(bigint, boolean) from public, anon;
grant execute on function public.google_calendar_delete_lesson(bigint, boolean) to authenticated;
