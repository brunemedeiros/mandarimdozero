-- 178 (P-109 e P-110): aula de ficha do Banco ligada à aluna entra na ficha e no lembrete; "Aulas feitas" sem Faltou/cancelada.
-- Transação + ROLLBACK, Postgres LOCAL (nunca produção). Nomes inventados.
begin;
create temp table r(ok boolean, name text) on commit drop;
grant all on r to public;
create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', coalesce(u, ''), true);
      perform set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true); end $$;
grant execute on function pg_temp.as_user(text) to public;

-- pr = professora (admin, para o lembrete); p2 = outra professora; a1 = aluna
insert into auth.users(id, email) values
  ('17800000-0000-0000-0000-0000000000f1','pr178@x.invalid'), ('17800000-0000-0000-0000-0000000000f2','p2178@x.invalid'),
  ('17800000-0000-0000-0000-0000000000a1','a1178@x.invalid');
insert into profiles(user_id, display_name) values
  ('17800000-0000-0000-0000-0000000000f1','Prof'), ('17800000-0000-0000-0000-0000000000f2','Prof 2'), ('17800000-0000-0000-0000-0000000000a1','Aluna Inventada')
  on conflict (user_id) do update set display_name = excluded.display_name;
insert into account_roles(user_id, role) values ('17800000-0000-0000-0000-0000000000f1','admin'), ('17800000-0000-0000-0000-0000000000f2','teacher');
insert into teacher_students(teacher_id, student_id, language_app_key, status) values
  ('17800000-0000-0000-0000-0000000000f1','17800000-0000-0000-0000-0000000000a1','frances','active');
insert into class_attendance_labels(id, teacher_id, name, color, counts_as) overriding system value values
  (917811, '17800000-0000-0000-0000-0000000000f1', 'Presente 178', 'green', 'present'),
  (917812, '17800000-0000-0000-0000-0000000000f1', 'Faltou 178', 'red', 'absent'),
  (917813, '17800000-0000-0000-0000-0000000000f1', 'Cancelada 178', 'gray', 'other');
-- ficha do Banco desta professora ligada à aluna; ficha de OUTRA professora também ligada a ela; ficha de outro idioma
insert into review_bank_students(id, teacher_id, name, language_app_key, linked_student_id) values
  ('17800000-0000-0000-0000-0000000000b1', '17800000-0000-0000-0000-0000000000f1', 'Ficha 1', 'frances', '17800000-0000-0000-0000-0000000000a1'),
  ('17800000-0000-0000-0000-0000000000b2', '17800000-0000-0000-0000-0000000000f2', 'Ficha 2', 'frances', '17800000-0000-0000-0000-0000000000a1'),
  ('17800000-0000-0000-0000-0000000000b3', '17800000-0000-0000-0000-0000000000f1', 'Ficha 3', 'mandarim', '17800000-0000-0000-0000-0000000000a1');
create temp table d as select (now() at time zone 'America/Sao_Paulo')::date as hoje;
grant all on d to public;
-- individuais: presente (-10), faltou (-8), cancelada (-6), sem presença (-4); ficha: presente (-2); ficha de outra prof (-1); futura de ficha (+3)
insert into teacher_class_logs(teacher_id, student_id, bank_student_id, language_app_key, class_date, topic, attendance_label_id)
select t, s, b, l, hoje + dd, tp, lab from d, (values
  ('17800000-0000-0000-0000-0000000000f1'::uuid, '17800000-0000-0000-0000-0000000000a1'::uuid, null::uuid, 'frances', -10, 'Presente', 917811::bigint),
  ('17800000-0000-0000-0000-0000000000f1'::uuid, '17800000-0000-0000-0000-0000000000a1'::uuid, null::uuid, 'frances', -8, 'Faltou', 917812),
  ('17800000-0000-0000-0000-0000000000f1'::uuid, '17800000-0000-0000-0000-0000000000a1'::uuid, null::uuid, 'frances', -6, 'Cancelada', 917813),
  ('17800000-0000-0000-0000-0000000000f1'::uuid, '17800000-0000-0000-0000-0000000000a1'::uuid, null::uuid, 'frances', -4, 'Sem presenca', null),
  ('17800000-0000-0000-0000-0000000000f1'::uuid, null::uuid, '17800000-0000-0000-0000-0000000000b1'::uuid, 'frances', -2, 'Da ficha', 917811),
  ('17800000-0000-0000-0000-0000000000f2'::uuid, null::uuid, '17800000-0000-0000-0000-0000000000b2'::uuid, 'frances', -1, 'Ficha da outra', null),
  ('17800000-0000-0000-0000-0000000000f1'::uuid, null::uuid, '17800000-0000-0000-0000-0000000000b3'::uuid, 'mandarim', -1, 'Ficha mandarim', null),
  ('17800000-0000-0000-0000-0000000000f1'::uuid, null::uuid, '17800000-0000-0000-0000-0000000000b1'::uuid, 'frances', 3, 'Ficha futura', null)
) v(t, s, b, l, dd, tp, lab);

select pg_temp.as_user('17800000-0000-0000-0000-0000000000f1'); set local role authenticated;
create temp table j as select teacher_student_classes_summary('17800000-0000-0000-0000-0000000000a1', 'frances') as v;
insert into r select (v ->> 'done_count')::int = 3, 'aulas feitas = Presente + sem presença + da ficha (sem Faltou e Cancelada)' from j;
insert into r select (v ->> 'present_count')::int = 2 and (v ->> 'absent_count')::int = 1, 'presença continua contando a falta' from j;
insert into r select jsonb_array_length(v -> 'recent') = 5, 'últimas aulas mostram as 5 (com Faltou e Cancelada), sem a da outra professora e a de mandarim' from j;
insert into r select v -> 'recent' -> 0 ->> 'topic' = 'Da ficha', 'aula da ficha ligada aparece como a última' from j;
insert into r select v -> 'last' ->> 'topic' = 'Da ficha', 'última aula = a da ficha' from j;
insert into r select v -> 'next' ->> 'topic' = 'Ficha futura', 'próxima aula vem também da ficha' from j;
insert into r select (admin_reminder_context('17800000-0000-0000-0000-0000000000a1', 'frances') ->> 'last_class_date')
                 = to_char((select hoje from d) - 2, 'YYYY-MM-DD'), 'lembrete: última aula inclui a da ficha (e não a futura)';
reset role;
insert into r select not has_function_privilege('authenticated', 'public._reminder_check(uuid,uuid,text)', 'execute'), 'função interna do lembrete continua fechada';
insert into r select not has_function_privilege('anon', 'public.teacher_student_classes_summary(uuid,text)', 'execute'), 'anon não chama a ficha';
insert into r select position('no_cards' in prosrc) > 0 and position('JÁ ACONTECEU' in prosrc) > 0, 'lembrete mantém 175 e 177' from pg_proc where proname = '_reminder_check';

select (case when ok then 'ok   ' else 'FALHA' end) || ' ' || name from r;
select count(*) filter (where ok) || '/' || count(*) || ' (178)' from r;
rollback;
