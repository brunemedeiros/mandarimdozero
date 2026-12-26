-- 186: registro diário da meta de estudo por curso (aba Metas, "Minha jornada de aprendizado").
-- Plano e decisões da autora: docs/metas-jornada-plano.md (v3, aprovado em 2026-12-23), seções 3, 7 e 13.
--
-- Por que tabelas próprias (e não um campo na linha `progress`): o saveState() do site grava a linha `progress` inteira
-- a cada salvamento; uma junção feita pelo banco dentro dela seria apagada pelo próximo salvamento de um aparelho atrasado.
-- Aqui só as funções abaixo gravam, e cada uma junta numa ÚNICA instrução (INSERT ... ON CONFLICT DO UPDATE), com a
-- linha travada pelo Postgres: dois aparelhos gravando ao mesmo tempo nunca apagam o registro um do outro.
--
-- daily_goal_days       uma linha por aluna, curso (blockKey do progresso) e dia local da aluna.
--   lesson_keys         lições que contaram para a meta, pelo id PUBLICADO "<unidade>/<lição>" (<site>/published_ids.json).
--                       União sem repetir.
--   review_done         revisão feita no dia. União = OU.
--   goal                meta de lições que valia no dia. União = a maior.
-- goal_week_celebrations  segunda-feira da última semana com 7/7 comemorada, por aluna e curso. Só avança.
--
-- Segurança: o dono é sempre auth.uid() (as funções não recebem user_id); leitura só das próprias linhas (RLS);
-- ninguém grava direto nas tabelas; `anon` não executa as funções. Sem DROP nem DELETE (o MCP aplica).
-- Retenção: sem poda (decisão da autora, 2026-12-23); some com a conta (on delete cascade).
-- Desfazer: 186_daily_goal_days_rollback.sql (tem DROP: SQL Editor).

create table if not exists public.daily_goal_days (
  user_id     uuid not null references auth.users(id) on delete cascade,
  course_key  text not null check (course_key ~ '^[a-z]{2,20}(@[A-Za-z-]{2,10})?$'),
  day         date not null,
  lesson_keys text[] not null default '{}' check (cardinality(lesson_keys) <= 60),
  review_done boolean not null default false,
  goal        smallint not null default 0 check (goal between 0 and 10),
  updated_at  timestamptz not null default now(),
  primary key (user_id, course_key, day)
);

create table if not exists public.goal_week_celebrations (
  user_id     uuid not null references auth.users(id) on delete cascade,
  course_key  text not null check (course_key ~ '^[a-z]{2,20}(@[A-Za-z-]{2,10})?$'),
  week_start  date not null check (extract(isodow from week_start) = 1),
  updated_at  timestamptz not null default now(),
  primary key (user_id, course_key)
);

alter table public.daily_goal_days enable row level security;
alter table public.goal_week_celebrations enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'daily_goal_days' and policyname = 'daily_goal_days_select_own') then
    create policy daily_goal_days_select_own on public.daily_goal_days
      for select to authenticated using (user_id = (select auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'goal_week_celebrations' and policyname = 'goal_week_celebrations_select_own') then
    create policy goal_week_celebrations_select_own on public.goal_week_celebrations
      for select to authenticated using (user_id = (select auth.uid()));
  end if;
end $$;

revoke all on public.daily_goal_days, public.goal_week_celebrations from anon;
revoke insert, update, delete, truncate on public.daily_goal_days, public.goal_week_celebrations from authenticated;
grant select on public.daily_goal_days, public.goal_week_celebrations to authenticated;

create or replace function public.record_daily_goal(p_course_key text, p_day date, p_lesson_keys text[] default '{}',
                                                    p_review boolean default false, p_goal smallint default 0)
returns public.daily_goal_days
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_me   uuid := auth.uid();
  v_keys text[];
  v_row  public.daily_goal_days;
begin
  if v_me is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if p_course_key is null or p_course_key !~ '^[a-z]{2,20}(@[A-Za-z-]{2,10})?$' then
    raise exception 'invalid_course' using errcode = '22023'; end if;
  if p_day is null or p_day < current_date - 2 or p_day > current_date + 2 then
    raise exception 'invalid_day' using errcode = '22023'; end if;
  if p_goal is null or p_goal < 0 or p_goal > 10 then
    raise exception 'invalid_goal' using errcode = '22023'; end if;
  if cardinality(coalesce(p_lesson_keys, '{}')) > 10 then
    raise exception 'too_many_lessons' using errcode = '22023'; end if;
  if exists (select 1 from unnest(coalesce(p_lesson_keys, '{}')) k
             where k is null or k !~ '^[A-Za-z0-9_-]{1,40}/[A-Za-z0-9_-]{1,60}$') then
    raise exception 'invalid_lesson_key' using errcode = '22023'; end if;

  select coalesce(array_agg(distinct k order by k), '{}') into v_keys from unnest(coalesce(p_lesson_keys, '{}')) k;

  -- A junção usa o valor que ESTÁ na linha (d.*), não o que o aparelho leu antes: a linha fica travada durante a
  -- instrução e uma segunda chamada para o mesmo dia espera e junta com o valor já atualizado.
  insert into public.daily_goal_days as d (user_id, course_key, day, lesson_keys, review_done, goal)
  values (v_me, p_course_key, p_day, v_keys, coalesce(p_review, false), p_goal)
  on conflict (user_id, course_key, day) do update set
    lesson_keys = (select coalesce(array_agg(distinct k order by k), '{}') from unnest(d.lesson_keys || excluded.lesson_keys) k),
    review_done = d.review_done or excluded.review_done,
    goal        = greatest(d.goal, excluded.goal),
    updated_at  = now()
  returning * into v_row;
  return v_row;
end $$;

create or replace function public.claim_goal_week(p_course_key text, p_week_start date)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_me uuid := auth.uid();
  v_ok boolean;
begin
  if v_me is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if p_course_key is null or p_course_key !~ '^[a-z]{2,20}(@[A-Za-z-]{2,10})?$' then
    raise exception 'invalid_course' using errcode = '22023'; end if;
  if p_week_start is null or extract(isodow from p_week_start) <> 1
     or p_week_start < current_date - 13 or p_week_start > current_date + 2 then
    raise exception 'invalid_week' using errcode = '22023'; end if;

  -- Só grava semana MAIS NOVA; quem gravou recebe true. Duas chamadas juntas para a mesma semana: a segunda espera,
  -- reavalia o WHERE com o valor novo e recebe false.
  insert into public.goal_week_celebrations as c (user_id, course_key, week_start)
  values (v_me, p_course_key, p_week_start)
  on conflict (user_id, course_key) do update set week_start = excluded.week_start, updated_at = now()
    where c.week_start < excluded.week_start
  returning true into v_ok;
  return coalesce(v_ok, false);
end $$;

-- Só a aluna logada (authenticated) chama as duas funções. service_role também sai (decisão da dona, 2026-12-24): na produção a
-- regra padrão de funções novas dá execução a anon, authenticated e service_role; no Staging, só ao dono. Tirando os três aqui, o
-- resultado é o mesmo nos dois bancos ({postgres, authenticated}). Ninguém usa as funções pela chave do servidor (só o site chama).
revoke all on function public.record_daily_goal(text, date, text[], boolean, smallint) from public, anon, service_role;
revoke all on function public.claim_goal_week(text, date) from public, anon, service_role;
grant execute on function public.record_daily_goal(text, date, text[], boolean, smallint) to authenticated;
grant execute on function public.claim_goal_week(text, date) to authenticated;
