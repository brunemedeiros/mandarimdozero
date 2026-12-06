-- 166: "Trazer meu progresso" (artifact do Banco de Revisão -> site). 2026-12-02.
-- A aluna cola no site o código gerado pelo artifact; o site precisa saber, para cada cartão da professora DELA, a chave do item
-- (import_key) e o texto (pergunta e resposta) para casar com o código. Função só de leitura, só dos cartões da própria aluna com
-- vínculo ativo; não grava nada, não toca em FSRS, itens nem respostas. Aditiva (create or replace), sem DROP.
-- Desfazer (manual): drop function public.get_my_bank_item_keys(text);

create or replace function public.get_my_bank_item_keys(p_language_app_key text)
returns table (teacher_flashcard_id bigint, import_key text, question text, answer text)
language sql stable security definer set search_path = public as $$
  select t.id, i.import_key, i.question, i.answer
    from public.teacher_flashcards t
    join public.review_bank_items i on i.id = t.bank_item_id
   where t.student_id = auth.uid()
     and t.status = 'active'
     and t.language_app_key = p_language_app_key
     and public.teacher_link_is_active(t.teacher_id, auth.uid(), p_language_app_key);
$$;
revoke all on function public.get_my_bank_item_keys(text) from public, anon;
grant execute on function public.get_my_bank_item_keys(text) to authenticated;
