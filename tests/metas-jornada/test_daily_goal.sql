-- 186 (registro diário da meta): testes B1 a B9 e B13 a B15 no Postgres LOCAL (docs/metas-jornada-plano.md, 12.2).
-- B10 a B12 (duas conexões ao mesmo tempo) ficam em test_trava_local.sh. Tudo dentro de uma transação desfeita no fim
-- (ROLLBACK): nada fica gravado. Resultado numa linha: "RESULTADO 186 passou=N falhou=M" + uma linha por falha.
begin;
do $$
declare
  a uuid := '00000000-0000-4000-a000-0000000000a1';
  b uuid := '00000000-0000-4000-a000-0000000000b2';
  ok int := 0; falhou int := 0; falhas text := '';
  r public.daily_goal_days; n int; t1 timestamptz; v boolean; msg text; antes text; depois text;
  hoje date := current_date;
  procedure_dummy int;
begin
  insert into auth.users(id, email) values (a, 'zz-metas-a@example.invalid'), (b, 'zz-metas-b@example.invalid');

  -- helper: agir como aluna A (papel authenticated, auth.uid() = a)
  perform set_config('request.jwt.claim.sub', a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  -- B1: lição nova num dia vazio
  r := public.record_daily_goal('frances', hoje, array['A1-1/ola-e-tchau'], false, 2::smallint);
  if r.user_id = a and r.lesson_keys = array['A1-1/ola-e-tchau'] and r.review_done = false and r.goal = 2 then ok := ok + 1;
  else falhou := falhou + 1; falhas := falhas || ' B1:' || row_to_json(r)::text; end if;

  -- B2: outra lição no mesmo dia (ordem e sem repetir)
  r := public.record_daily_goal('frances', hoje, array['A1-1/informal-agradecer', 'A1-1/ola-e-tchau'], false, 2::smallint);
  if r.lesson_keys = array['A1-1/informal-agradecer', 'A1-1/ola-e-tchau'] then ok := ok + 1;
  else falhou := falhou + 1; falhas := falhas || ' B2:' || r.lesson_keys::text; end if;

  -- B3: a mesma lição 10 vezes: lista igual, updated_at muda
  t1 := r.updated_at;
  for i in 1..10 loop r := public.record_daily_goal('frances', hoje, array['A1-1/ola-e-tchau'], false, 2::smallint); end loop;
  select count(*) into n from public.daily_goal_days where user_id = a;
  if r.lesson_keys = array['A1-1/informal-agradecer', 'A1-1/ola-e-tchau'] and n = 1 and r.updated_at >= t1 then ok := ok + 1;
  else falhou := falhou + 1; falhas := falhas || ' B3:' || r.lesson_keys::text || '/n=' || n; end if;

  -- B4: revisão liga; chamada com revisão falsa não desliga
  r := public.record_daily_goal('frances', hoje, '{}', true, 2::smallint);
  r := public.record_daily_goal('frances', hoje, '{}', false, 2::smallint);
  if r.review_done then ok := ok + 1; else falhou := falhou + 1; falhas := falhas || ' B4'; end if;

  -- B5: meta 3 e depois 1 no mesmo dia -> 3
  r := public.record_daily_goal('frances', hoje, '{}', false, 3::smallint);
  r := public.record_daily_goal('frances', hoje, '{}', false, 1::smallint);
  if r.goal = 3 then ok := ok + 1; else falhou := falhou + 1; falhas := falhas || ' B5:' || r.goal; end if;

  -- B5b: cursos independentes (francês x chinês x francês pelo site em inglês)
  r := public.record_daily_goal('mandarim', hoje, array['1/cumprimentar'], false, 1::smallint);
  r := public.record_daily_goal('frances@en', hoje, array['A1-1/ola-e-tchau'], false, 1::smallint);
  select count(*) into n from public.daily_goal_days where user_id = a and day = hoje;
  if n = 3 and (select lesson_keys from public.daily_goal_days where user_id = a and course_key = 'frances' and day = hoje) = array['A1-1/informal-agradecer', 'A1-1/ola-e-tchau']
  then ok := ok + 1; else falhou := falhou + 1; falhas := falhas || ' B5b:n=' || n; end if;

  -- B6: entradas inválidas recusadas e nada muda
  select md5(string_agg(row_to_json(d)::text, '|' order by course_key, day)) into antes from public.daily_goal_days d where user_id = a;
  declare casos text[] := array[
      $q$select public.record_daily_goal('frances', current_date - 3, '{}', false, 1::smallint)$q$,
      $q$select public.record_daily_goal('frances', current_date + 3, '{}', false, 1::smallint)$q$,
      $q$select public.record_daily_goal('frances', current_date, '{}', false, 11::smallint)$q$,
      $q$select public.record_daily_goal('frances', current_date, '{}', false, (-1)::smallint)$q$,
      $q$select public.record_daily_goal('frances', current_date, array['sem-barra'], false, 1::smallint)$q$,
      $q$select public.record_daily_goal('frances', current_date, array['A1-1/x y'], false, 1::smallint)$q$,
      $q$select public.record_daily_goal('frances', current_date, array[null]::text[], false, 1::smallint)$q$,
      $q$select public.record_daily_goal('frances', current_date, array['a/1','a/2','a/3','a/4','a/5','a/6','a/7','a/8','a/9','a/10','a/11'], false, 1::smallint)$q$,
      $q$select public.record_daily_goal('Frances', current_date, '{}', false, 1::smallint)$q$,
      $q$select public.record_daily_goal('frances;drop', current_date, '{}', false, 1::smallint)$q$,
      $q$select public.record_daily_goal(null, current_date, '{}', false, 1::smallint)$q$,
      $q$select public.claim_goal_week('frances', current_date - extract(isodow from current_date)::int + 2)$q$,
      $q$select public.claim_goal_week('frances', current_date - extract(isodow from current_date)::int + 1 - 21)$q$];
    esperados text[] := array['invalid_day','invalid_day','invalid_goal','invalid_goal','invalid_lesson_key','invalid_lesson_key','invalid_lesson_key','too_many_lessons','invalid_course','invalid_course','invalid_course','invalid_week','invalid_week'];
    recusados int := 0; errados text := '';
  begin
    for i in 1..array_length(casos, 1) loop
      begin
        execute casos[i];
        errados := errados || ' aceitou#' || i;
      exception when others then
        if sqlerrm = esperados[i] then recusados := recusados + 1; else errados := errados || ' #' || i || '=' || sqlerrm; end if;
      end;
    end loop;
    select md5(string_agg(row_to_json(d)::text, '|' order by course_key, day)) into depois from public.daily_goal_days d where user_id = a;
    if recusados = array_length(casos, 1) and antes = depois then ok := ok + 1;
    else falhou := falhou + 1; falhas := falhas || ' B6:' || recusados || errados || case when antes <> depois then ' MUDOU' else '' end; end if;
  end;

  -- B9: escrita direta na tabela por authenticated: recusada (insert, update, delete)
  declare diretos text[] := array[
      format('insert into public.daily_goal_days(user_id, course_key, day) values (%L, %L, current_date - 1)', a, 'frances'),
      format('update public.daily_goal_days set goal = 9 where user_id = %L', a),
      format('delete from public.daily_goal_days where user_id = %L', a),
      format('insert into public.goal_week_celebrations(user_id, course_key, week_start) values (%L, %L, %L)', a, 'frances', current_date - extract(isodow from current_date)::int + 1),
      format('truncate public.daily_goal_days')];
    bloqueados int := 0;
  begin
    for i in 1..array_length(diretos, 1) loop
      begin execute diretos[i]; exception when insufficient_privilege then bloqueados := bloqueados + 1; end;
    end loop;
    if bloqueados = array_length(diretos, 1) then ok := ok + 1; else falhou := falhou + 1; falhas := falhas || ' B9:' || bloqueados; end if;
  end;

  -- B13 + comemoração: semana atual true, repetida false, mais velha false e não muda
  declare seg date := current_date - extract(isodow from current_date)::int + 1; v1 boolean; v2 boolean; v3 boolean; w date;
  begin
    v1 := public.claim_goal_week('frances', seg);
    v2 := public.claim_goal_week('frances', seg);
    v3 := public.claim_goal_week('frances', seg - 7);
    select week_start into w from public.goal_week_celebrations where user_id = a and course_key = 'frances';
    if v1 and not v2 and not v3 and w = seg then ok := ok + 1;
    else falhou := falhou + 1; falhas := falhas || format(' B13:%s/%s/%s/%s', v1, v2, v3, w); end if;
  end;

  -- B8: aluna B não lê nem mexe nas linhas da A
  perform set_config('request.jwt.claim.sub', b::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  select count(*) into n from public.daily_goal_days where user_id = a;
  select count(*) + n into n from public.goal_week_celebrations where user_id = a;
  r := public.record_daily_goal('frances', current_date, array['A1-2/x'], false, 1::smallint);   -- grava na PRÓPRIA conta
  if n = 0 and r.user_id = b then ok := ok + 1; else falhou := falhou + 1; falhas := falhas || ' B8:n=' || n || ' dono=' || r.user_id; end if;
  execute 'reset role';
  select count(*) into n from public.daily_goal_days where user_id = a and 'A1-2/x' = any(lesson_keys);
  if n = 0 then ok := ok + 1; else falhou := falhou + 1; falhas := falhas || ' B8b'; end if;

  -- B7: visitante (anon) não executa as funções nem lê a tabela
  -- Limpar os DOIS lugares de onde o auth.uid() do Supabase lê a conta (claim.sub e claims->>'sub'): no Staging, com só o
  -- primeiro limpo, a conta B do passo anterior continuava "logada" (achado ao aplicar no Staging, 2026-12-24).
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', '', true);
  execute 'set local role anon';
  declare recusas int := 0;
  begin
    begin perform public.record_daily_goal('frances', current_date, '{}', false, 1::smallint); exception when insufficient_privilege then recusas := recusas + 1; end;
    begin perform public.claim_goal_week('frances', current_date); exception when insufficient_privilege then recusas := recusas + 1; end;
    begin perform count(*) from public.daily_goal_days; exception when insufficient_privilege then recusas := recusas + 1; end;
    execute 'reset role';
    -- authenticated sem login (sem sub): not_authenticated
    execute 'set local role authenticated';
    begin perform public.record_daily_goal('frances', current_date, '{}', false, 1::smallint); exception when others then if sqlerrm = 'not_authenticated' then recusas := recusas + 1; end if; end;
    begin perform public.claim_goal_week('frances', current_date); exception when others then if sqlerrm = 'not_authenticated' then recusas := recusas + 1; end if; end;
    execute 'reset role';
    if recusas = 5 then ok := ok + 1; else falhou := falhou + 1; falhas := falhas || ' B7:' || recusas; end if;
  end;
  if not has_function_privilege('anon', 'public.record_daily_goal(text, date, text[], boolean, smallint)', 'execute')
     and not has_function_privilege('anon', 'public.claim_goal_week(text, date)', 'execute')
     and not has_table_privilege('anon', 'public.daily_goal_days', 'select')
     -- service_role também não chama as funções (igual nos dois bancos, 2026-12-24); a aluna logada chama
     and not has_function_privilege('service_role', 'public.record_daily_goal(text, date, text[], boolean, smallint)', 'execute')
     and not has_function_privilege('service_role', 'public.claim_goal_week(text, date)', 'execute')
     and has_function_privilege('authenticated', 'public.record_daily_goal(text, date, text[], boolean, smallint)', 'execute')
     and has_function_privilege('authenticated', 'public.claim_goal_week(text, date)', 'execute')
     and not has_table_privilege('authenticated', 'public.daily_goal_days', 'insert')
     and (select prosecdef from pg_proc where proname = 'record_daily_goal')
     and (select array_to_string(proconfig, ',') from pg_proc where proname = 'record_daily_goal') like '%search_path=public%'
  then ok := ok + 1; else falhou := falhou + 1; falhas := falhas || ' B7b:privilegios'; end if;

  -- B15: recomeçar o curso e desfazer não mexem nas linhas (as funções da 123 não mudaram)
  insert into public.progress(user_id, data) values (a, jsonb_build_object('frances', jsonb_build_object('xp', 50, 'cards', '[]'::jsonb)))
    on conflict (user_id) do update set data = excluded.data;
  select md5(string_agg(row_to_json(d)::text, '|' order by course_key, day)) into antes from public.daily_goal_days d where user_id = a;
  perform set_config('request.jwt.claim.sub', a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated', 'email', 'zz-metas-a@example.invalid')::text, true);
  execute 'set local role authenticated';
  declare res jsonb; res2 jsonb;
  begin
    begin res := public.restart_course('frances'); exception when others then res := jsonb_build_object('erro', sqlerrm); end;
    if res ? 'backup_id' then
      begin res2 := public.undo_restart_course((res->>'backup_id')::bigint); exception when others then res2 := jsonb_build_object('erro', sqlerrm); end;
    end if;
    execute 'reset role';
    select md5(string_agg(row_to_json(d)::text, '|' order by course_key, day)) into depois from public.daily_goal_days d where user_id = a;
    if res ? 'backup_id' and coalesce(res2->>'ok', '') = 'true' and antes = depois then ok := ok + 1;
    else falhou := falhou + 1; falhas := falhas || ' B15:' || coalesce(res::text, 'null') || '/' || coalesce(res2::text, 'null') || case when antes <> depois then ' MUDOU' else '' end; end if;
  end;

  -- B14: excluir a conta apaga as linhas das 2 tabelas (cascade)
  delete from auth.users where id = a;
  select count(*) into n from public.daily_goal_days where user_id = a;
  select count(*) + n into n from public.goal_week_celebrations where user_id = a;
  if n = 0 then ok := ok + 1; else falhou := falhou + 1; falhas := falhas || ' B14:' || n; end if;

  raise notice 'RESULTADO 186 passou=% falhou=% %', ok, falhou, case when falhou > 0 then ' FALHAS:' || falhas else '' end;
end $$;
rollback;
