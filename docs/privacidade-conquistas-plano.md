# Conquistas de perfis privados no banco (plano, 2026-11-28; APLICADO no Staging e na produção em 2026-11-28)

**Status:** autorizado pela autora em 2026-11-28 ("Turma não vê"); migration `shared/supabase_migrations/159_earned_badges_private_read.sql`
no Staging (`20261128173856`) e na produção (`20261128173955`). Registro e conferências: `docs/historico/08-*`, seção 159.

Origem: revisão diária P-023 (2026-11-28). A tela já foi consertada pelo PR #561 (perfil privado visto por estranho não mostra
a lista de conquistas nem as datas). Falta o banco: hoje a regra `earned_badges_public_read` (017, alterada pela 080 só para
"precisa estar logado") deixa **qualquer conta logada** ler, direto pela API, as conquistas e as datas (`earned_at`) de todo mundo,
inclusive de quem escolheu perfil privado. A promessa de Editar perfil > "Compartilhe sua jornada" diz que, desligado, "as outras
pessoas veem só seu nome, seu @ e sua conquista em destaque".

## Proposta: migration `159_earned_badges_private_read`
Trocar a condição de leitura da tabela `earned_badges` (sem `DROP`: `alter policy ... using (...)`, então dá para aplicar pelo
MCP, sem SQL Editor) para: **a própria conta, OU perfil público, OU quem já tem acesso total à conta privada** (a admin, amiga
aceita, professora/aluno com vínculo ativo; é a função `_profile_full_access` da 080, a mesma regra que já libera foto, bio,
idiomas e Decks).

```sql
-- 159 -- conquistas (earned_badges) seguem a privacidade do perfil (P-023, decisão da autora em 2026-11-28).
create or replace function public._earned_badges_visible(p_owner uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and p_owner is not null and (
    auth.uid() = p_owner
    or exists (select 1 from public.profiles p where p.user_id = p_owner and p.public_profile)
    or public._profile_full_access(p_owner))
$$;
revoke execute on function public._earned_badges_visible(uuid) from public, anon;
grant execute on function public._earned_badges_visible(uuid) to authenticated;
alter policy earned_badges_public_read on public.earned_badges using (public._earned_badges_visible(user_id));
```

## O que NÃO muda (conferido na produção em 2026-11-28)
- As 6 funções do banco que leem conquistas já fazem a própria checagem (`security definer`) e não dependem desta regra:
  `friends_activity`, `friends_badge_feed` (Atividade dos amigos), `congratulate_friend` (parabéns), `restart_course`,
  `undo_restart_course` e `purge_expired_course_restart_backups` (recomeçar o curso).
- A própria conta continua lendo e gravando as suas (semear, comemorar, perfil com datas).
- A conquista **em destaque** vem do perfil (`featured_badge_id`), não desta tabela: continua aparecendo para todos.
- Perfil público e amigas/professora: veem tudo como hoje.

## O que muda
- Estranho logado que pedir pela API as conquistas de uma conta privada recebe lista vazia (igual ao que a tela já mostra).

## Testes (antes do Staging)
- SQL no Postgres local (`tests/perfil-privado/test_159.sql`, transação + ROLLBACK): A pública, P privada, F amiga de P,
  T professora de P, S estranha, admin. Esperado: P lê as suas; A, F, T e admin leem as de P; S lê as de A e NÃO lê as de P;
  sem login não lê nada; gravação da própria conta continua; as 6 funções acima continuam funcionando para S/F.
- Regressão: `tests/perfil-privado/run.sh` (080, Deck público, amigos), Playwright do perfil privado, selos, Conquistas, Amigos.

## Aplicação
Staging primeiro (conferir as consultas acima com contas de teste), depois produção, com `list_migrations` e registro em
`docs/historico/08-*`. Desfazer: `alter policy earned_badges_public_read on public.earned_badges using (true);`.

## Perguntas para a autora
1. (Respondida em 2026-11-28: **não**.) Colegas da mesma **turma** (sem amizade) devem ver as conquistas de uma conta privada? Na proposta, não (turma não entra
   em `_profile_full_access`; a aba Turma do Ranking usa funções próprias e não muda).
2. (Respondida: sim, Staging e, passando, produção na mesma rodada.) Aplicar no Staging e, se os testes passarem, já na produção na mesma rodada?
