-- 170 (escrita como 167; no Staging gravada com o nome 167_admin_overview_class_reviews_fix, versão 20261203135735): P-004 e P-011 (revisão diária, 2026-12-03). Contagem "Na aula" do bloco Revisões da Visão Geral (admin_overview_reviews, da 146).
-- P-004: revisão do Modo aula de uma TURMA só conta para a aluna a partir do dia em que ela entrou na turma (`since` de _rb_recipients,
--        que é classroom_members.added_at); antes, uma aluna nova herdava as revisões de aulas anteriores à entrada dela.
-- P-011: revisão do Modo aula de aluno INDIVIDUAL feita antes de a ficha do Banco ter conta ligada (student_id nulo) passa a contar para a
--        conta ligada à ficha (review_bank_students.linked_student_id).
-- Só substitui a função (create or replace); "Em casa" e o resto não mudam. Nada é apagado.

create or replace function public.admin_overview_reviews(p_days int default 30, p_language text default 'all')
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_since timestamptz;
  v_result jsonb;
begin
  if not public.is_admin() then raise exception 'not_authorized' using errcode = '42501'; end if;
  if p_days is null or p_days not in (7, 30, 90) then raise exception 'invalid_days' using errcode = '22023'; end if;
  if p_language is null or p_language not in ('all', 'frances', 'mandarim', 'portugues') then
    raise exception 'invalid_language' using errcode = '22023';
  end if;
  v_since := (v_today - (p_days - 1))::timestamp at time zone 'America/Sao_Paulo';

  with alunos as (
    select * from public._admin_overview_accounts('mine', p_language)
  ), casa as (
    select e.user_id, count(*)::int as n
      from public.usage_events e join alunos a on a.user_id = e.user_id
     where e.created_at >= v_since and e.event_type = 'review_answer' and e.event_name <> 'class_mode'
       and e.actor_type in ('user', 'student')
       and (p_language = 'all' or e.language_app_key = p_language)
     group by e.user_id
  ), aula_linhas as (
    -- P-011: revisão de aluno individual feita antes de a ficha ter conta ligada (student_id nulo) conta para a conta ligada à ficha
    select r.id, r.bank_student_id, coalesce(r.student_id, s.linked_student_id) as student_id, s.classroom_id, r.created_at
      from public.review_bank_reviews r
      left join public.review_bank_students s on s.id = r.bank_student_id
     where r.created_at >= v_since and r.via = 'aula' and r.source = 'modo_aula' and r.teacher_id = auth.uid()
       and (p_language = 'all' or r.language_app_key = p_language)
  ), aula as (
    select x.student_id, count(*)::int as n from (
      select l.id, l.student_id from aula_linhas l where l.classroom_id is null
      union
      select l.id, rc.student_id from aula_linhas l
        cross join lateral public._rb_recipients(l.bank_student_id) rc
       where l.classroom_id is not null and l.created_at >= rc.since) x  -- P-004: só aulas a partir da entrada da aluna na turma
     group by x.student_id
  )
  select jsonb_build_object(
    'days', p_days, 'language', p_language,
    'totals', jsonb_build_object(
      'home', coalesce((select sum(n) from casa), 0),
      'class', coalesce((select sum(a.n) from aula a join alunos al on al.user_id = a.student_id), 0)),
    'students', coalesce((select jsonb_agg(jsonb_build_object(
        'user_id', al.user_id, 'display_name', al.display_name, 'username', al.username,
        'home', coalesce(c.n, 0), 'class', coalesce(a.n, 0))
        order by coalesce(c.n, 0) + coalesce(a.n, 0) desc, al.display_name)
      from alunos al left join casa c on c.user_id = al.user_id left join aula a on a.student_id = al.user_id), '[]'::jsonb)
  ) into v_result;
  return v_result;
end $$;

revoke all on function public.admin_overview_reviews(int, text) from public, anon;
grant execute on function public.admin_overview_reviews(int, text) to authenticated;
