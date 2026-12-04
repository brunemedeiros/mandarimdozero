-- 168: o cartão da professora nasce com o progresso da AULA (Etapa 4 de docs/i18n/pt-sem-trilha-plano.md; aprovada pela dona
-- em 2026-11-30 para todos os sites). 2026-12-03.
--
-- Problema: "Gerar cartões" cria o cartão do aluno, mas o FSRS dele mora no progresso do próprio aluno (só o dono grava), então o
-- cartão nascia "novo" mesmo quando o item já tinha anos de aula (o aluno do artifact recebia ~100 cartões novos de coisas que já sabe).
-- Esta função entrega ao app do aluno, para cada cartão DELE que veio do Banco, o estado do item no Modo aula (fsrs, ou a escada antiga:
-- nível, próxima data, última revisão e último resultado). O app converte (rbItemFsrsCard) e só aplica em cartão que NUNCA foi estudado
-- no site; o resto (o que já tem histórico) não muda. Quem decide e grava é o app do aluno (FSRS só o dono grava).
--
-- Só conta individual (aluno do Banco ligado a esta conta: linked_student_id = quem chama). Turma fica de fora: o estado do item da turma
-- é da turma inteira, não de cada membro. Mesmo filtro de vínculo ativo da 166.
-- Só leitura: não grava nada, não toca em itens, respostas nem FSRS. Aditiva (create or replace), sem DROP: aplicável pela ferramenta MCP.
-- Desfazer (manual): drop function public.get_my_bank_card_class_state(text);

create or replace function public.get_my_bank_card_class_state(p_language_app_key text)
returns table (teacher_flashcard_id bigint, fsrs jsonb, level integer, due_date date, last_review_date date, last_result text)
language sql stable security definer set search_path = public as $$
  select t.id, i.fsrs, i.level, i.due_date, i.last_review_date, i.last_result
    from public.teacher_flashcards t
    join public.review_bank_items i on i.id = t.bank_item_id
    join public.review_bank_students s on s.id = i.bank_student_id
   where t.student_id = auth.uid()
     and s.linked_student_id = auth.uid()
     and t.status = 'active'
     and i.status = 'aprovado'
     and t.language_app_key = p_language_app_key
     and public.teacher_link_is_active(t.teacher_id, auth.uid(), p_language_app_key);
$$;
revoke all on function public.get_my_bank_card_class_state(text) from public, anon;
grant execute on function public.get_my_bank_card_class_state(text) to authenticated;
