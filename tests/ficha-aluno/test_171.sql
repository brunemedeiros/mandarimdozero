-- 171: resumo das aulas de uma aluna para a ficha da professora. Transação + ROLLBACK, Postgres LOCAL (nunca produção).
begin;
create temp table r(ok boolean, name text) on commit drop;
grant all on r to public;
create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', coalesce(u, ''), true);
      perform set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true); end $$;
grant execute on function pg_temp.as_user(text) to public;

-- pr = professora; p2 = outra professora; a1 = aluna (individual + turma); a2 = aluna sem vínculo com pr
insert into auth.users(id, email) values
  ('17100000-0000-0000-0000-0000000000f1','pr171@x.invalid'), ('17100000-0000-0000-0000-0000000000f2','p2171@x.invalid'),
  ('17100000-0000-0000-0000-0000000000a1','a1171@x.invalid'), ('17100000-0000-0000-0000-0000000000a2','a2171@x.invalid');
insert into profiles(user_id, display_name) values
  ('17100000-0000-0000-0000-0000000000f1','Prof'), ('17100000-0000-0000-0000-0000000000f2','Prof 2'),
  ('17100000-0000-0000-0000-0000000000a1','Aluna Teste'), ('17100000-0000-0000-0000-0000000000a2','Outra Teste')
  on conflict (user_id) do update set display_name = excluded.display_name;
insert into account_roles(user_id, role) values ('17100000-0000-0000-0000-0000000000f1','teacher'), ('17100000-0000-0000-0000-0000000000f2','teacher');
insert into teacher_students(teacher_id, student_id, language_app_key, status, meet_url) values
  ('17100000-0000-0000-0000-0000000000f1','17100000-0000-0000-0000-0000000000a1','frances','active', null),
  ('17100000-0000-0000-0000-0000000000f2','17100000-0000-0000-0000-0000000000a2','frances','active', 'https://meet.google.com/zzz-zzzz-zzz');
insert into classrooms(id, teacher_id, language_app_key, name, meet_url) overriding system value values
  (917101, '17100000-0000-0000-0000-0000000000f1', 'frances', 'Turma 171', 'https://meet.google.com/aaa-bbbb-ccc');
-- entrou na turma há 10 dias
insert into classroom_members(classroom_id, student_id, added_at) values (917101, '17100000-0000-0000-0000-0000000000a1', now() - interval '10 days');
insert into class_attendance_labels(id, teacher_id, name, color, counts_as) overriding system value values
  (917111, '17100000-0000-0000-0000-0000000000f1', 'Presente 171', 'green', 'present'),
  (917112, '17100000-0000-0000-0000-0000000000f1', 'Faltou 171', 'red', 'absent');
insert into review_bank_students(teacher_id, name, language_app_key, linked_student_id, notebook_id) values
  ('17100000-0000-0000-0000-0000000000f1', 'Aluna Teste', 'frances', '17100000-0000-0000-0000-0000000000a1', 'DOCINVENTADO171');

-- hoje em São Paulo
create temp table d as select (now() at time zone 'America/Sao_Paulo')::date as hoje;
grant all on d to public;
insert into teacher_class_logs(teacher_id, student_id, classroom_id, language_app_key, class_date, topic, homework, attendance_label_id, start_time, time_zone)
select '17100000-0000-0000-0000-0000000000f1'::uuid, s, c, 'frances', hoje + dd, t, hw, lab, st, tz from d, (values
  ('17100000-0000-0000-0000-0000000000a1'::uuid, null::bigint, -20, 'Aula 1', null,            917111::bigint, null::time, null::text),
  ('17100000-0000-0000-0000-0000000000a1'::uuid, null,         -12, 'Aula 2', null,            917112, null, null),
  ('17100000-0000-0000-0000-0000000000a1'::uuid, null,          -3, 'Aula 3', 'Ler o texto 3', 917111, null, null),
  (null,                                         917101,       -30, 'Turma antes', null,         917111, null, null),   -- antes de entrar: fora
  (null,                                         917101,        -5, 'Turma depois', null,        917111, null, null),   -- depois de entrar: conta
  ('17100000-0000-0000-0000-0000000000a1'::uuid, null,           9, 'Futura longe', null,        null, '10:00'::time, 'America/Sao_Paulo'),
  ('17100000-0000-0000-0000-0000000000a1'::uuid, null,           2, 'Futura perto', null,        null, '08:30'::time, 'America/Sao_Paulo')
) v(s, c, dd, t, hw, lab, st, tz);
-- aula de OUTRA professora com a mesma aluna não pode aparecer
insert into teacher_class_logs(teacher_id, student_id, language_app_key, class_date, topic)
  select '17100000-0000-0000-0000-0000000000f2', '17100000-0000-0000-0000-0000000000a1', 'frances', hoje - 1, 'Da outra' from d;

select pg_temp.as_user('17100000-0000-0000-0000-0000000000f1'); set local role authenticated;
create temp table j as select teacher_student_classes_summary('17100000-0000-0000-0000-0000000000a1', 'frances') as v;
insert into r select (v ->> 'done_count')::int = 4, 'aulas feitas: 3 individuais + 1 de turma depois da entrada (não conta a de antes nem a de outra professora)' from j;
insert into r select (v ->> 'present_count')::int = 3 and (v ->> 'absent_count')::int = 1, 'presença: 3 presentes, 1 falta' from j;
insert into r select v -> 'attendance' -> 0 ->> 'name' = 'Presente 171' and (v -> 'attendance' -> 0 ->> 'count')::int = 3
                 and v -> 'attendance' -> 1 ->> 'color' = 'red', 'rótulos contados, o mais usado primeiro' from j;
insert into r select v -> 'last' ->> 'topic' = 'Aula 3' and v -> 'last' ->> 'homework' = 'Ler o texto 3', 'última aula com homework' from j;
insert into r select v -> 'next' ->> 'topic' = 'Futura perto' and v -> 'next' ->> 'start_time' = '08:30:00', 'próxima aula = a primeira data futura' from j;
insert into r select jsonb_array_length(v -> 'recent') = 4 and v -> 'recent' -> 0 ->> 'topic' = 'Aula 3'
                 and v -> 'recent' -> 1 ->> 'classroom_name' = 'Turma 171', 'últimas aulas em ordem, com o nome da turma' from j;
insert into r select v ->> 'meet_url' = 'https://meet.google.com/aaa-bbbb-ccc', 'sem Meet individual: usa o Meet da turma' from j;
insert into r select v ->> 'notebook_url' = 'https://docs.google.com/document/d/DOCINVENTADO171/edit', 'caderno vira link do Google Docs' from j;
insert into r select teacher_student_classes_summary('17100000-0000-0000-0000-0000000000a2', 'frances') ->> 'error' = 'not_authorized', 'aluna de outra professora: not_authorized';
insert into r select teacher_student_classes_summary('17100000-0000-0000-0000-0000000000a1', 'mandarim') ->> 'error' = 'not_authorized', 'idioma sem vínculo: not_authorized';
reset role;
update teacher_students set meet_url = 'https://meet.google.com/ind-ivid-ual' where student_id = '17100000-0000-0000-0000-0000000000a1';
select pg_temp.as_user('17100000-0000-0000-0000-0000000000f1'); set local role authenticated;
insert into r select teacher_student_classes_summary('17100000-0000-0000-0000-0000000000a1', 'frances') ->> 'meet_url' = 'https://meet.google.com/ind-ivid-ual', 'Meet individual tem prioridade';
reset role;
select pg_temp.as_user('17100000-0000-0000-0000-0000000000a1'); set local role authenticated;
insert into r select teacher_student_classes_summary('17100000-0000-0000-0000-0000000000a1', 'frances') ->> 'error' = 'not_authorized', 'a própria aluna (não é professora): not_authorized';
reset role;
select pg_temp.as_user(null); set local role anon;
do $$ begin perform teacher_student_classes_summary('17100000-0000-0000-0000-0000000000a1', 'frances'); insert into r values (false, 'anon não pode chamar');
exception when insufficient_privilege then insert into r values (true, 'anon não pode chamar'); end $$;
reset role;
-- aluna sem nada: vazios
reset role;
insert into teacher_students(teacher_id, student_id, language_app_key, status) values ('17100000-0000-0000-0000-0000000000f1','17100000-0000-0000-0000-0000000000a2','mandarim','active');
select pg_temp.as_user('17100000-0000-0000-0000-0000000000f1'); set local role authenticated;
insert into r select (v ->> 'done_count')::int = 0 and v -> 'last' = 'null'::jsonb and v -> 'next' = 'null'::jsonb and v -> 'recent' = '[]'::jsonb
                 and v -> 'attendance' = '[]'::jsonb and v -> 'notebook_url' = 'null'::jsonb and v -> 'meet_url' = 'null'::jsonb, 'aluna sem aulas: tudo vazio'
  from (select teacher_student_classes_summary('17100000-0000-0000-0000-0000000000a2', 'mandarim') v) x;
reset role;

select (case when ok then 'ok   ' else 'FALHA' end) || ' ' || name from r;
select count(*) filter (where ok) || '/' || count(*) || ' (171)' from r;
rollback;
