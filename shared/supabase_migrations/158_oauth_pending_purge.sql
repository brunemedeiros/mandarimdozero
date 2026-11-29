-- 158: limpeza agendada das ligações pendentes do Google Agenda/Notion que venceram (revisão diária, 2026-11-28, sobre a 156).
--
-- Por quê: a 156 só apagava o token de uma pendência vencida quando alguém começava uma ligação nova (oauth_pending_save) ou
-- tentava confirmar aquela mesma. Se a professora desistisse no meio, o token do Google/Notion ficava guardado na tabela
-- (fechada, só o servidor lê) até a próxima ligação. Agora uma rotina de hora em hora apaga os tokens vencidos.
--
-- Sem apagar linhas (a pendência fica como registro, payload = null, outcome = 'expired'), igual à 156. Aditiva.

create or replace function public.oauth_pending_purge()
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update public.oauth_pending_links set payload = null, consumed_at = now(), outcome = 'expired'
   where consumed_at is null and expires_at <= now();
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function public.oauth_pending_purge() from public, anon, authenticated;
grant execute on function public.oauth_pending_purge() to service_role;

-- De hora em hora, no minuto 17 (fora do :00, mais concorrido). Reaplicar não duplica: cron.schedule com nome atualiza o job.
select cron.schedule('oauth-pending-purge', '17 * * * *', 'select public.oauth_pending_purge()');

-- Voltar atrás: select cron.unschedule('oauth-pending-purge'); (a função pode ficar.)
