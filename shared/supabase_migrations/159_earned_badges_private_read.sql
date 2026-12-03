-- 159 -- Conquistas (earned_badges) seguem a privacidade do perfil (revisão diária P-023; decisão da autora em 2026-11-28,
-- plano em docs/privacidade-conquistas-plano.md).
--
-- Antes: earned_badges_public_read (017; a 080 só tirou o anon) deixava QUALQUER conta logada ler as conquistas e as
-- datas (earned_at) de todo mundo pela API, inclusive de quem escolheu perfil privado. A promessa de Editar perfil >
-- "Compartilhe sua jornada" diz que, desligado, as outras pessoas veem só nome, @ e conquista em destaque.
-- Agora: lê quem é a própria conta, qualquer conta se o perfil é público, ou quem tem acesso total à conta privada
-- (_profile_full_access da 080: admin, amiga aceita, professora/aluno com vínculo ativo). Colegas de turma sem amizade
-- NÃO entram (decisão da autora, 2026-11-28).
--
-- Não muda: as funções security definer que leem a tabela (friends_activity, friends_badge_feed, congratulate_friend,
-- restart_course, undo_restart_course, purge_expired_course_restart_backups) e a gravação da própria conta
-- (earned_badges_owner_insert/update). A conquista em destaque vem de profiles.featured_badge_id.
-- Sem DROP, sem mudança de dado. Idempotente. Desfazer:
--   alter policy earned_badges_public_read on public.earned_badges using (true);

create or replace function public._earned_badges_visible(p_owner uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and p_owner is not null and (
    auth.uid() = p_owner
    or exists (select 1 from public.profiles p where p.user_id = p_owner and p.public_profile)
    or public._profile_full_access(p_owner))
$$;
revoke execute on function public._earned_badges_visible(uuid) from public, anon;
grant execute on function public._earned_badges_visible(uuid) to authenticated;

alter policy earned_badges_public_read on public.earned_badges
  to authenticated
  using (public._earned_badges_visible(user_id));
