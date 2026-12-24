-- Rodar no SQL Editor: primeiro no Staging (ilfjzizjfcmhibkhwber), depois na produção (eigjocalzwamisgqilhg).
-- É a migration shared/supabase_migrations/188_juntar_aula_da_conta_reler_erro.sql inteira; não muda nenhum dado.
-- A última consulta mostra os códigos esperados: _teacher_reread_waiting 13cdf14b..., _teacher_reread_waiting_report 9f676f51...,
-- google_calendar_delete_lesson aaa9fbb8..., merge_review_bank_students 3e7f4f87..., teacher_refresh_waiting d3a05786...
begin;
-- 188 (revisão diária de 2026-12-18): P-183, P-184 e P-185. Nenhum dado muda ao aplicar (na produção, 0 aulas no estado do P-183, conferido
-- em 2026-12-24).
-- P-183: "Juntar fichas" (merge_review_bank_students, base: 184): com conta na ficha que fica, a aula guardada vira aula da conta.
-- P-184: "Apagar a aula" (google_calendar_delete_lesson, base: 184) devolve has_content: a pergunta muda quando só há comentário no Mural.
-- P-185: teacher_refresh_waiting devolve o erro quando a releitura do Google Agenda ou do Notion falha (antes só um aviso no log do
--        banco e a tela dizia que deu certo). _teacher_reread_waiting continua igual por fora (sem retorno, usada no aceite do convite).

create or replace function public._teacher_reread_waiting_report(p_teacher uuid)
returns text[] language plpgsql security definer set search_path = public as $$
declare v_id bigint; v_err text[] := '{}';
begin
  begin
    perform public.gcal_retry_waiting(p_teacher);
  exception when others then raise warning 'reler Google: %', sqlerrm; v_err := array_append(v_err, 'google');
  end;
  begin
    for v_id in select id from public.notion_pages where user_id = p_teacher and discarded_at is null and not archived
                   and match_state in ('no_account', 'pending', 'review') loop
      perform public._notion_apply(v_id);
    end loop;
  exception when others then raise warning 'reler Notion: %', sqlerrm; v_err := array_append(v_err, 'notion');
  end;
  return v_err;
end $$;
revoke execute on function public._teacher_reread_waiting_report(uuid) from public, anon, authenticated;

create or replace function public._teacher_reread_waiting(p_teacher uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public._teacher_reread_waiting_report(p_teacher);
end $$;
revoke execute on function public._teacher_reread_waiting(uuid) from public, anon, authenticated;

create or replace function public.teacher_refresh_waiting()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_err text[];
begin
  if v_me is null or not public.is_teacher() or not public.has_permission('review_bank') then return jsonb_build_object('error', 'not_authorized'); end if;
  v_err := public._teacher_reread_waiting_report(v_me);
  if coalesce(array_length(v_err, 1), 0) > 0 then
    return jsonb_build_object('error', 'reread_failed', 'parts', to_jsonb(v_err));
  end if;
  return jsonb_build_object('ok', true);
end $$;
revoke execute on function public.teacher_refresh_waiting() from public, anon;
grant execute on function public.teacher_refresh_waiting() to authenticated;

create or replace function public.merge_review_bank_students(p_from uuid, p_into uuid, p_dry_run boolean default true)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  src public.review_bank_students%rowtype; dst public.review_bank_students%rowtype;
  it record; kept public.review_bank_items%rowtype; rq record; rc record;
  has_card boolean;
  eff_link uuid; eff_class bigint; link_moves boolean := false;
  moved int := 0; dup int := 0; reviews_moved int := 0; requests_moved int := 0;
  recaps_moved int := 0; recaps_merged int := 0; blocked text := null; lessons_moved int := 0;
  map_from uuid[] := '{}'; map_to uuid[] := '{}'; new_ids uuid[]; j int; x uuid; y uuid;
begin
  src := public._rb_mine(p_from);
  dst := public._rb_mine(p_into);
  if src.id = dst.id then raise exception 'same_student'; end if;
  if src.language_app_key <> dst.language_app_key then raise exception 'language_mismatch'; end if;

  -- destino efetivo: o da ficha que fica; se ela não tem, o da que sai passa para ela
  eff_link := coalesce(dst.linked_student_id, case when dst.classroom_id is null then src.linked_student_id end);
  eff_class := coalesce(dst.classroom_id, case when dst.linked_student_id is null then src.classroom_id end);
  link_moves := (dst.linked_student_id is null and dst.classroom_id is null) and (src.linked_student_id is not null or src.classroom_id is not null);
  if (src.linked_student_id is not null or src.classroom_id is not null) and (dst.linked_student_id is not null or dst.classroom_id is not null)
     and not public._rb_same_target(src, dst) then
    blocked := 'different_targets';
  end if;

  for it in select * from public.review_bank_items where bank_student_id = src.id order by created_at loop
    has_card := it.teacher_flashcard_id is not null or exists (select 1 from public.teacher_flashcards where bank_item_id = it.id);
    select * into kept from public.review_bank_items where bank_student_id = dst.id and import_key = it.import_key and it.import_key is not null;
    if found then
      if has_card then blocked := coalesce(blocked, 'duplicate_has_card'); end if;
      dup := dup + 1;
      reviews_moved := reviews_moved + (select count(*) from public.review_bank_reviews where item_id = it.id);
      requests_moved := requests_moved + (select count(*) from public.review_bank_requests where item_id = it.id);
    else
      if has_card and not (public._rb_same_target(src, dst) or link_moves) then blocked := coalesce(blocked, 'has_card_other_recipient'); end if;
      moved := moved + 1;
    end if;
  end loop;
  select count(*) filter (where not exists (select 1 from public.review_bank_recaps d where d.bank_student_id = dst.id and d.class_date = r.class_date)),
         count(*) filter (where exists (select 1 from public.review_bank_recaps d where d.bank_student_id = dst.id and d.class_date = r.class_date))
    into recaps_moved, recaps_merged
    from public.review_bank_recaps r where r.bank_student_id = src.id;

  select count(*) into lessons_moved from public.teacher_class_logs where bank_student_id = src.id;
  if p_dry_run or blocked is not null then
    return jsonb_build_object('dry_run', p_dry_run, 'blocked', blocked, 'keep', dst.name, 'remove', src.name,
      'items_moved', moved, 'items_duplicate', dup, 'recaps_moved', recaps_moved, 'recaps_duplicate', recaps_merged,
      'recaps_merged', recaps_merged, 'reviews_moved', reviews_moved, 'requests_moved', requests_moved, 'link_moves', link_moves, 'lessons_moved', lessons_moved);
  end if;

  -- 1) itens: repetido -> histórico e memória vão para o item que fica, só depois o repetido sai; os outros passam para a ficha que fica
  for it in select * from public.review_bank_items where bank_student_id = src.id order by created_at loop
    select * into kept from public.review_bank_items where bank_student_id = dst.id and import_key = it.import_key and it.import_key is not null;
    if found then
      update public.review_bank_reviews set item_id = kept.id, bank_student_id = dst.id where item_id = it.id;
      for rq in select * from public.review_bank_requests where item_id = it.id loop
        if rq.status = 'pendente' and exists (select 1 from public.review_bank_requests o where o.item_id = kept.id and o.requester_id = rq.requester_id and o.status = 'pendente') then
          update public.review_bank_requests set item_id = kept.id, bank_student_id = dst.id, status = 'recusado', decided_at = now(),
            decision_note = 'pedido repetido ao juntar as fichas' where id = rq.id;
        else
          update public.review_bank_requests set item_id = kept.id, bank_student_id = dst.id where id = rq.id;
        end if;
      end loop;
      -- memória: fica a do item revisado mais recentemente (a do que fica, se empatar)
      if (it.last_review_date is not null and (kept.last_review_date is null or it.last_review_date > kept.last_review_date))
         or (kept.last_review_date is null and it.last_review_date is null and it.fsrs is not null and kept.fsrs is null) then
        update public.review_bank_items set fsrs = it.fsrs, level = it.level, due_date = it.due_date, last_result = it.last_result,
          last_review_date = it.last_review_date, last_source = it.last_source, updated_at = now() where id = kept.id;
      end if;
      map_from := array_append(map_from, it.id); map_to := array_append(map_to, kept.id);
      delete from public.review_bank_items where id = it.id;
    else
      update public.review_bank_items set bank_student_id = dst.id, student_id = eff_link, updated_at = now() where id = it.id;
      update public.review_bank_reviews set bank_student_id = dst.id where item_id = it.id;
      update public.review_bank_requests set bank_student_id = dst.id where item_id = it.id;
    end if;
  end loop;
  -- itens que já estavam na ficha que fica também passam a apontar para a conta efetiva (se ela veio da ficha que sai)
  if link_moves then
    update public.review_bank_items set student_id = eff_link where bank_student_id = dst.id and teacher_flashcard_id is null and student_id is distinct from eff_link;
  end if;

  -- 2) Récaps: ids de itens repetidos apagados viram os que ficaram; mesma data = une os itens, data nova = traz o Récap inteiro
  for rc in select * from public.review_bank_recaps where bank_student_id = src.id loop
    new_ids := '{}';
    foreach x in array coalesce(rc.item_ids, '{}') loop
      j := array_position(map_from, x);
      y := case when j is null then x else map_to[j] end;
      if not (y = any(new_ids)) then new_ids := array_append(new_ids, y); end if;
    end loop;
    if exists (select 1 from public.review_bank_recaps d where d.bank_student_id = dst.id and d.class_date = rc.class_date) then
      update public.review_bank_recaps d set item_ids = (select coalesce(array_agg(distinct u), '{}') from unnest(coalesce(d.item_ids, '{}') || new_ids) u)
       where d.bank_student_id = dst.id and d.class_date = rc.class_date;
      delete from public.review_bank_recaps where id = rc.id;
    else
      update public.review_bank_recaps set bank_student_id = dst.id, item_ids = new_ids where id = rc.id;
    end if;
  end loop;

  -- 3) regras do Google Agenda e do Notion seguem a ficha que fica
  update public.google_calendar_events set bank_student_id = dst.id where bank_student_id = src.id;
  update public.google_calendar_rules set bank_student_id = dst.id where bank_student_id = src.id;
  update public.notion_name_links set bank_student_id = dst.id where bank_student_id = src.id;
  update public.notion_pages set bank_student_id = dst.id where bank_student_id = src.id;
  update public.notion_pages set manual_bank = dst.id where manual_bank = src.id;
  -- 184 (P-175): aulas guardadas da ficha que sai (aula de quem ainda não tinha conta, 138) passam para a ficha que fica.
  -- Antes, a ligação "restrict" da 138 impedia apagar a ficha e o "Juntar" falhava inteiro.
  -- 188 (P-183): se a ficha que fica tem conta (ou vai ganhar a da que sai), a aula passa a ser da CONTA (student_id) e deixa de ser
  -- "aula guardada" (bank_student_id nulo). A regra de acesso da 138 só deixa editar aula guardada de ficha arquivada e sem conta:
  -- sem isso, a aula levada pelo Juntar ficava travada. O aviso do Mural não nasce aqui (o gatilho só reage a assunto/dever novos).
  if eff_link is not null then
    update public.teacher_class_logs set student_id = eff_link, bank_student_id = null, updated_at = now()
     where bank_student_id in (src.id, dst.id) and student_id is null and classroom_id is null;
  else
    update public.teacher_class_logs set bank_student_id = dst.id, updated_at = now() where bank_student_id = src.id;
  end if;

  -- 4) ficha que fica: junta datas e nomes de agenda; última leitura = a mais recente; caderno NÃO muda
  update public.review_bank_students d set
    lesson_dates = (select coalesce(array_agg(distinct x2 order by x2), '{}') from unnest(coalesce(d.lesson_dates, '{}') || coalesce(src.lesson_dates, '{}')) x2),
    agenda_names = (select coalesce(array_agg(distinct x2), '{}') from unnest(coalesce(d.agenda_names, '{}') || coalesce(src.agenda_names, '{}') || array[src.name]) x2),
    last_entry_read = greatest(d.last_entry_read, src.last_entry_read),
    updated_at = now()
   where d.id = dst.id;
  -- a ficha que sai apaga (sobra só o que já foi movido ou unido); depois a conta/turma passa para a que fica (índice único por conta)
  delete from public.review_bank_students where id = src.id and teacher_id = auth.uid();
  if link_moves then
    update public.review_bank_students set linked_student_id = eff_link, classroom_id = eff_class, updated_at = now() where id = dst.id;
  end if;

  return jsonb_build_object('dry_run', false, 'blocked', null, 'keep', dst.name, 'remove', src.name,
    'items_moved', moved, 'items_duplicate', dup, 'recaps_moved', recaps_moved, 'recaps_duplicate', recaps_merged,
    'recaps_merged', recaps_merged, 'reviews_moved', reviews_moved, 'requests_moved', requests_moved, 'link_moves', link_moves, 'lessons_moved', lessons_moved);
end;
$$;
revoke execute on function public.merge_review_bank_students(uuid, uuid, boolean) from public, anon;
grant execute on function public.merge_review_bank_students(uuid, uuid, boolean) to authenticated;

create or replace function public.google_calendar_delete_lesson(p_event_id bigint, p_confirm boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); e public.google_calendar_events; l public.teacher_class_logs; v_has boolean; v_comments int;
begin
  if v_me is null or not public.is_teacher() then return jsonb_build_object('error', 'not_authorized'); end if;
  select * into e from public.google_calendar_events where id = p_event_id and user_id = v_me;
  if not found then return jsonb_build_object('error', 'not_found'); end if;
  if e.status <> 'cancelled' then return jsonb_build_object('error', 'not_cancelled'); end if;
  perform pg_advisory_xact_lock(hashtextextended('gcalev:' || e.user_id::text || ':' || coalesce(e.event_id, e.id::text), 0));
  -- 184 (P-161): o mesmo evento continua marcado em outra agenda que o site ainda lê: a aula é dessa cópia, não se apaga.
  if exists (select 1 from public.google_calendar_events o
              where o.user_id = e.user_id and o.event_id = e.event_id and o.id <> e.id and o.status <> 'cancelled'
                and public._gcal_source_active(o.user_id, o.calendar_id)) then
    return jsonb_build_object('error', 'other_copy_active');
  end if;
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
  -- 184 (P-162): comentário de aluna no aviso da aula no Mural também pede confirmação (e sai junto com o aviso).
  select count(*) into v_comments from public.mural_comments c join public.mural_posts p on p.id = c.post_id
   where p.kind = 'lesson' and p.ref_id = l.id;
  -- 188 (P-184): has_content diz se há algo além dos comentários, para a pergunta não falar em "assunto, presença..." à toa.
  if (v_has or v_comments > 0) and not p_confirm then
    return jsonb_build_object('needs_confirm', true, 'class_date', l.class_date, 'comments', v_comments, 'has_content', v_has);
  end if;
  update public.notion_pages set discarded_at = now(), class_log_id = null, match_state = 'ignored', match_reason = 'descartada pela professora'
   where user_id = v_me and (class_log_id = l.id or id = l.notion_page_ref);
  delete from public.mural_posts where kind = 'lesson' and ref_id = l.id;   -- aviso da aula e seus comentários (sem sobrar nada escondido)
  delete from public.teacher_class_logs where id = l.id;
  update public.google_calendar_events set match_state = 'ignored', match_reason = 'aula apagada pela professora'
   where user_id = e.user_id and event_id = e.event_id and status = 'cancelled';
  return jsonb_build_object('ok', true, 'deleted', true, 'class_date', l.class_date);
end $$;
revoke execute on function public.google_calendar_delete_lesson(bigint, boolean) from public, anon;
grant execute on function public.google_calendar_delete_lesson(bigint, boolean) to authenticated;
commit;

select p.proname, md5(regexp_replace(regexp_replace(pg_get_functiondef(p.oid), '--[^\n]*', '', 'g'), '\s+', '', 'g'))
from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in
('merge_review_bank_students','google_calendar_delete_lesson','teacher_refresh_waiting','_teacher_reread_waiting','_teacher_reread_waiting_report') order by 1;
