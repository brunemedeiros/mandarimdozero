-- 164: P-009 (revisão diária, 2026-11-30). Na Visão Geral, "Meus alunos" = vínculo ativo comigo em QUALQUER idioma (decisão 5.6 do plano,
-- docs/central-de-controle-plano.md). Antes, o teste de "é minha aluna" exigia o vínculo no mesmo idioma do filtro: com o filtro "Francês",
-- uma aluna vinculada só em português mas com estudo no francês caía em "Outras contas". Agora o filtro de idioma decide só QUEM aparece na
-- lista (vínculo, evento ou bloco de progresso naquele idioma), e a categoria (minha / outras) vem do vínculo ativo em qualquer idioma.
-- Ex-aluna (sem vínculo ativo) continua em "Outras contas". Só substitui a função interna da 146 (admin_overview_stats e
-- admin_overview_reviews passam a usar a regra nova sem mudar). Nada é apagado.

create or replace function public._admin_overview_accounts(p_scope text, p_language text)
returns table (user_id uuid, created_at timestamptz, display_name text, username text, plan_tier text)
language sql stable security definer set search_path = public as $$
  select p.user_id, p.created_at, p.display_name, p.username, coalesce(p.plan_tier, 'free')
    from public.profiles p
   where not public._is_admin_uid(p.user_id)
     and not ('teacher' = any(public._account_role_keys(p.user_id)))
     and (p_scope = 'all'
          or (p_scope = 'mine') = exists (select 1 from public.teacher_students ts
                                           where ts.teacher_id = auth.uid() and ts.student_id = p.user_id and ts.status = 'active'))
     and (p_language = 'all'
          or exists (select 1 from public.teacher_students ts
                      where ts.student_id = p.user_id and ts.status = 'active' and ts.language_app_key = p_language)
          or exists (select 1 from public.usage_events e where e.user_id = p.user_id and e.language_app_key = p_language)
          or exists (select 1 from public.progress pr, jsonb_object_keys(pr.data) k
                      where pr.user_id = p.user_id and (k = p_language or k like p_language || '@%')));
$$;
revoke all on function public._admin_overview_accounts(text, text) from public, anon, authenticated;
