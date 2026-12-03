-- 165 -- Selos dados à mão (badge_grants) seguem a privacidade do perfil (revisão diária P-050; autorizado pela autora em
-- 2026-11-30: "do mesmo jeito do P-023"). Par da 159 (earned_badges).
--
-- Antes: badge_grants_public_read (002) deixava QUALQUER conta logada ler os selos dados à mão de todo mundo, com data
-- (granted_at), quem deu (granted_by) e observação (note), inclusive de conta privada. A promessa de Editar perfil diz
-- que, com o perfil privado, as outras pessoas veem só nome, @ e conquista em destaque.
-- Agora: mesma regra das conquistas (função da 159): a própria conta, qualquer conta se o perfil é público, ou quem tem
-- acesso total à conta privada (admin, amiga aceita, professora/aluno com vínculo ativo). Turma sem amizade não entra.
--
-- Não muda: a conquista EM DESTAQUE vem de profiles.featured_badge_id (Ranking, cartões, perfil); o Painel de Admin
-- (admin tem acesso total); o notification-cron (service role); as regras de gravação (só admin).
-- Sem DROP, sem mudança de dado. Idempotente. Desfazer:
--   alter policy badge_grants_public_read on public.badge_grants using (true);

alter policy badge_grants_public_read on public.badge_grants
  to authenticated
  using (public._earned_badges_visible(user_id));
