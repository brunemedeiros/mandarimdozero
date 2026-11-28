-- 157: regras da admin com `(select public.is_admin())` em vez de `is_admin()` (revisão diária, 2026-11-28, sobre a 150).
--
-- Por quê: escrita assim, a regra chama is_admin() uma vez POR LINHA lida. Em tabela grande (usage_events, do Analytics) e em
-- tabela lida por todo mundo (decks: a regra da admin entra no OU com as regras da própria conta), isso deixa a leitura lenta.
-- Com `(select ...)` o Postgres calcula uma vez por consulta (recomendação do Supabase, "initPlan"). Quem pode ler/escrever
-- não muda: a função é a mesma.
--
-- Só as regras do schema public cujo USING/WITH CHECK é exatamente `is_admin()` (18 na produção em 2026-11-28).
-- A regra `report_screenshots_admin_read` (storage.objects) fica como está: ALTER POLICY em storage.objects dá
-- "must be owner" pela ferramenta, e a pasta tem 16 arquivos. ALTER POLICY no lugar, sem DROP.

do $$
declare r record; v_sql text; n int := 0;
begin
  for r in
    select tablename, policyname, qual, with_check from pg_policies
     where schemaname = 'public'
       and (qual = 'is_admin()' or with_check = 'is_admin()')
       and coalesce(qual, 'is_admin()') = 'is_admin()' and coalesce(with_check, 'is_admin()') = 'is_admin()'
  loop
    v_sql := format('alter policy %I on public.%I', r.policyname, r.tablename);
    if r.qual is not null then v_sql := v_sql || ' using ((select public.is_admin()))'; end if;
    if r.with_check is not null then v_sql := v_sql || ' with check ((select public.is_admin()))'; end if;
    execute v_sql;
    n := n + 1;
  end loop;
  raise notice '157: % regras ajustadas', n;
end $$;

-- Voltar atrás: o mesmo laço trocando `(select public.is_admin())` por `public.is_admin()` (sem DROP).
