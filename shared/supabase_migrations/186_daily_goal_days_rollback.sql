-- DESFAZ a 186 (docs/metas-jornada-plano.md, seção 13.7). Tem DROP: aplicar pelo SQL Editor (o MCP não aplica DROP).
-- Remove SOMENTE os objetos criados pela 186. Efeito: o site continua funcionando (sem a função, a aba Metas mostra o que
-- o aparelho tem) e perde só o histórico da meta diária; sequência, XP e progresso ficam na linha `progress`, intocada.
-- Voltar para frente = aplicar a 186 de novo.
-- As permissões das funções (authenticated sim; public, anon e service_role não) somem junto com o DROP: não há REVOKE a
-- desfazer, e reaplicar a 186 refaz as mesmas permissões (conferido em test_rollback_local.sh, 2026-12-24).
drop function if exists public.claim_goal_week(text, date);
drop function if exists public.record_daily_goal(text, date, text[], boolean, smallint);
drop table if exists public.goal_week_celebrations;
drop table if exists public.daily_goal_days;
