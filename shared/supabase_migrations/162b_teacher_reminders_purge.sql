-- 162b: limpeza dos registros do lembrete da professora (162) com mais de 12 meses (LGPD: guardar só o necessário).
-- Separada da 162 porque tem comando de apagar (a ferramenta de migration trava): aplicar pelo SQL Editor da autora.
-- Idempotente. Agendamento diário às 06:41 UTC, só se o pg_cron existir.

create or replace function public.teacher_reminders_purge()
returns int language plpgsql volatile security definer set search_path = public as $$
declare v_n int;
begin
  delete from public.teacher_reminders where created_at < now() - interval '12 months';
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public.teacher_reminders_purge() from public, anon, authenticated;

-- Limpeza diária às 06:41 UTC (só se o pg_cron existir; não recria se já existe).
do $$
begin
  if to_regclass('cron.job') is not null then
    if not exists (select 1 from cron.job where jobname = 'purge-teacher-reminders') then
      perform cron.schedule('purge-teacher-reminders', '41 6 * * *', 'select public.teacher_reminders_purge()');
    end if;
  end if;
end $$;
