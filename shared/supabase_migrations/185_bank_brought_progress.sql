-- 185: estudo ANTES de trazer (P-081; decisão da autora em 2026-12-17, prévia aprovada em docs/banco-revisao-previa-estudo-trazido.html;
-- plano em docs/banco-revisao-estudo-trazido-plano.md).
-- "Trazer meu progresso" leva do artifact, por item, quantas vezes a aluna o viu (`seen`). Essa contagem fica numa tabela PRÓPRIA, separada de
-- review_bank_reviews, para não entrar em "Na aula" nem em "Em casa" (que usam via 'aula'/'casa' e total menos casa).
--   * Só a aluna grava (função log_my_bank_brought), só nos cartões dela, com vínculo ativo; guarda o MAIOR valor por item (colar de novo não soma).
--   * Só a professora dona do item lê. Excluir a conta da aluna apaga as linhas.
-- Aditiva e idempotente; não apaga nada.
-- Desfazer (manual, SQL Editor): apagar a função log_my_bank_brought(jsonb) e a tabela review_bank_brought.

create table if not exists public.review_bank_brought (
  item_id uuid not null references public.review_bank_items(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  teacher_id uuid not null references auth.users(id) on delete cascade,
  bank_student_id uuid not null,
  language_app_key text not null check (language_app_key in ('frances', 'mandarim', 'portugues')),
  seen_before integer not null check (seen_before between 1 and 1000),
  brought_at timestamptz not null default now(),
  primary key (item_id, student_id)
);
create index if not exists review_bank_brought_teacher_idx on public.review_bank_brought (teacher_id, bank_student_id);
alter table public.review_bank_brought enable row level security;
revoke all on public.review_bank_brought from anon;
revoke insert, update, delete on public.review_bank_brought from authenticated;
comment on table public.review_bank_brought is
  'Quantas vezes a aluna viu cada item no estudo antigo (artifact), antes de trazer o progresso para o site (185). Não conta como resposta.';

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'review_bank_brought'
                 and policyname = 'review_bank_brought_teacher_select') then
    create policy review_bank_brought_teacher_select on public.review_bank_brought for select to authenticated
      using (auth.uid() = teacher_id and public.is_teacher() and public.has_permission('review_bank'));
  end if;
end $$;

-- p_items = [{ "card_id": 123, "seen": 5 }, ...]. Devolve quantos itens gravou.
create or replace function public.log_my_bank_brought(p_items jsonb)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := auth.uid();
  v_row jsonb;
  v_card public.teacher_flashcards%rowtype;
  v_item public.review_bank_items%rowtype;
  v_seen integer;
  v_n integer := 0;
begin
  if v_me is null then raise exception 'not_authorized'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then return 0; end if;
  if jsonb_array_length(p_items) > 500 then raise exception 'muitos_itens'; end if;
  for v_row in select * from jsonb_array_elements(p_items) loop
    begin
      v_seen := least(1000, nullif(v_row ->> 'seen', '')::integer);
      if v_seen is null or v_seen < 1 then continue; end if;
      select * into v_card from public.teacher_flashcards
       where id = nullif(v_row ->> 'card_id', '')::bigint and student_id = v_me and bank_item_id is not null;
      if not found then continue; end if;
      if not public.teacher_link_is_active(v_card.teacher_id, v_me, v_card.language_app_key) then continue; end if;
      select * into v_item from public.review_bank_items where id = v_card.bank_item_id and teacher_id = v_card.teacher_id;
      if not found then continue; end if;
      insert into public.review_bank_brought (item_id, student_id, teacher_id, bank_student_id, language_app_key, seen_before)
      values (v_item.id, v_me, v_item.teacher_id, v_item.bank_student_id, v_item.language_app_key, v_seen)
      on conflict (item_id, student_id) do update
        set seen_before = greatest(public.review_bank_brought.seen_before, excluded.seen_before),
            brought_at = case when excluded.seen_before > public.review_bank_brought.seen_before then now() else public.review_bank_brought.brought_at end;
      v_n := v_n + 1;
    exception when invalid_text_representation or numeric_value_out_of_range then
      continue; -- linha com valor que não é número: pula só ela
    end;
  end loop;
  return v_n;
end;
$$;
revoke execute on function public.log_my_bank_brought(jsonb) from public, anon;
grant execute on function public.log_my_bank_brought(jsonb) to authenticated;
