-- Teste da 174 (gcal_save_calendars tira da lista só a agenda DESMARCADA que sumiu do Google).
-- Rodar no Staging (SQL Editor ou MCP execute_sql). Termina com "RESULTADO ..." e desfaz tudo (raise exception).
-- Esperado: 1) lista vazia: 5 de 5 ficaram; 2) A=t B=t C=f D=t E=t X(outra conta)=t; 3) conta logada consegue chamar: f
do $$
declare u1 uuid; u2 uuid; r text := ''; n_before int; function_ok boolean;
begin
  select id into u1 from auth.users order by created_at limit 1;
  select id into u2 from auth.users where id <> u1 order by created_at limit 1;
  insert into public.google_calendar_sources(user_id, calendar_id, summary, enabled) values
    (u1,'zz-a','A marcada e na lista',true), (u1,'zz-b','B desmarcada e na lista',false),
    (u1,'zz-c','C desmarcada e apagada no Google',false), (u1,'zz-d','D marcada e apagada no Google',true),
    (u2,'zz-x','X de outra conta, desmarcada',false);
  select count(*) into n_before from public.google_calendar_sources where calendar_id like 'zz-%';
  perform public.gcal_save_calendars(u1, '[]'::jsonb);
  r := r || format('1) lista vazia: %s de %s ficaram; ', (select count(*) from public.google_calendar_sources where calendar_id like 'zz-%'), n_before);
  perform public.gcal_save_calendars(u1, '[{"id":"zz-a","summary":"A"},{"id":"zz-b","summary":"B"},{"id":"zz-e","summary":"E nova"}]'::jsonb);
  r := r || format('2) A=%s B=%s C=%s D=%s E=%s X(outra conta)=%s; ',
    exists(select 1 from public.google_calendar_sources where user_id=u1 and calendar_id='zz-a'),
    exists(select 1 from public.google_calendar_sources where user_id=u1 and calendar_id='zz-b'),
    exists(select 1 from public.google_calendar_sources where user_id=u1 and calendar_id='zz-c'),
    exists(select 1 from public.google_calendar_sources where user_id=u1 and calendar_id='zz-d'),
    exists(select 1 from public.google_calendar_sources where user_id=u1 and calendar_id='zz-e'),
    exists(select 1 from public.google_calendar_sources where user_id=u2 and calendar_id='zz-x'));
  begin
    set local role authenticated;
    perform public.gcal_save_calendars(u1, '[{"id":"zz-a"}]'::jsonb);
    function_ok := true;
  exception when insufficient_privilege then function_ok := false; end;
  reset role;
  r := r || format('3) conta logada consegue chamar: %s', function_ok);
  raise exception 'RESULTADO %', r;
end $$;
