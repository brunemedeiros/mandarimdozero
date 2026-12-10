begin;
set local role service_role;
select gcal_ingest('18200000-0000-0000-0000-0000000000a1', :'cal', jsonb_build_array(jsonb_build_object('id','conc1','title','Teo','start','2026-12-11T10:00:00-03:00','end','2026-12-11T11:00:00-03:00','time_zone','America/Sao_Paulo','all_day',false,'status','confirmed','attendees','[{"email":"teo182@x.invalid"}]'::jsonb)), null, true);
select pg_sleep(:sl);
commit;
