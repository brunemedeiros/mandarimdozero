-- 172: Central de Controle, bloco "Engajamento" com o seletor "7 dias | 4 semanas" (pedido da autora, 2026-12-07).
-- Só LEITURA: uma função nova, nenhuma tabela muda, nenhuma linha é gravada. A admin_overview_stats (7 dias, 5 faixas) não muda.
-- Regras iguais às da 146: contas de _admin_overview_accounts (admin e professora fora), "dia com estudo" = _is_study_event
-- (abrir o site não conta), só eventos de actor_type 'user'/'student', dia contado em America/Sao_Paulo.
-- Janela: os últimos 28 dias (hoje + 27). Faixas da autora: Nenhum 0, Baixo 1 a 5, Médio 6 a 13, Alto 14 ou mais.
-- Rollback: drop function public.admin_overview_engagement_4w(text, text).

create or replace function public.admin_overview_engagement_4w(p_scope text default 'mine', p_language text default 'all')
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_from date := (now() at time zone 'America/Sao_Paulo')::date - 27;
  v_since timestamptz;
  v_result jsonb;
begin
  if not public.is_admin() then raise exception 'not_authorized' using errcode = '42501'; end if;
  if p_scope is null or p_scope not in ('mine', 'others', 'all') then raise exception 'invalid_scope' using errcode = '22023'; end if;
  if p_language is null or p_language not in ('all', 'frances', 'mandarim', 'portugues') then
    raise exception 'invalid_language' using errcode = '22023';
  end if;
  v_since := v_from::timestamp at time zone 'America/Sao_Paulo';

  with contas as (
    select * from public._admin_overview_accounts(p_scope, p_language)
  ), dias as (
    select c.user_id, c.display_name, c.username, c.created_at,
           (select count(distinct (e.created_at at time zone 'America/Sao_Paulo')::date)
              from public.usage_events e
             where e.user_id = c.user_id and e.created_at >= v_since
               and e.actor_type in ('user', 'student')
               and (p_language = 'all' or e.language_app_key = p_language)
               and public._is_study_event(e.event_type, e.event_name))::int as dias
      from contas c
  ), faixas as (
    select d.*, case when d.dias = 0 then 'nenhum' when d.dias <= 5 then 'baixo' when d.dias <= 13 then 'medio'
                     else 'alto' end as faixa
      from dias d
  )
  select jsonb_build_object(
    'today', to_char(v_today, 'YYYY-MM-DD'),
    'from', to_char(v_from, 'YYYY-MM-DD'),
    'avg', (select round(avg(dias)::numeric, 1) from dias),
    'engagement', (select coalesce(jsonb_object_agg(b.faixa, b.contas), '{}'::jsonb) from (
        select k.faixa, coalesce((select jsonb_agg(jsonb_build_object(
                   'user_id', f.user_id, 'display_name', f.display_name, 'username', f.username, 'days', f.dias,
                   'new_account', f.created_at >= v_since) order by f.dias desc, f.display_name)
                 from faixas f where f.faixa = k.faixa), '[]'::jsonb) as contas
          from unnest(array['nenhum', 'baixo', 'medio', 'alto']) as k(faixa)) b)
  ) into v_result;
  return v_result;
end $$;
revoke execute on function public.admin_overview_engagement_4w(text, text) from public, anon;
grant execute on function public.admin_overview_engagement_4w(text, text) to authenticated;
