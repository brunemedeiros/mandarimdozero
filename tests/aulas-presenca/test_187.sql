-- 187 (aula no aluno errado: trocar pelo lápis, trocar e desfazer nome ligado do Notion). Transação + ROLLBACK, Postgres local. Nomes inventados.
begin;
create temp table r(ok boolean, name text) on commit drop; grant all on r to public;
create temp table v(k text primary key, val text) on commit drop; grant all on v to public;
create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', coalesce(u, ''), true);
      perform set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true); end $$;
create or replace function pg_temp.g(key text) returns text language sql as $$ select val from v where k = key $$;
create or replace function pg_temp.today() returns date language sql as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;
create or replace function pg_temp.row(p_page text, p_name text, p_topic text, p_edited text) returns jsonb language sql as $$
  select jsonb_build_object('page_id', p_page, 'name', p_name, 'date', pg_temp.today(), 'start_time', null, 'time_zone', 'America/Sao_Paulo',
    'topic', p_topic, 'homework', null, 'attendance', null, 'skills', '[]'::jsonb, 'archived', false, 'last_edited', p_edited) $$;
create or replace function pg_temp.dono(p_page text) returns text language sql as $$
  select coalesce(l.student_id::text, 'turma ' || l.classroom_id) from teacher_class_logs l join notion_pages p on p.class_log_id = l.id where p.page_id = p_page $$;
grant execute on function pg_temp.as_user(text), pg_temp.g(text), pg_temp.today(), pg_temp.row(text, text, text, text), pg_temp.dono(text) to public;

insert into v values ('T','18700000-0000-0000-0000-0000000000a1'), ('U','18700000-0000-0000-0000-0000000000a2'), ('M','18700000-0000-0000-0000-0000000000b1'),
 ('N','18700000-0000-0000-0000-0000000000b2'), ('X','18700000-0000-0000-0000-0000000000b3');
insert into auth.users(id, email) select val::uuid, k || '187@x.invalid' from v;
insert into profiles(user_id, username, display_name) values (pg_temp.g('T')::uuid,'prof187','Prof'), (pg_temp.g('U')::uuid,'outra187','Outra'),
 (pg_temp.g('M')::uuid,'milo187','Milo Santos'), (pg_temp.g('N')::uuid,'nadia187','Nadia Vento'), (pg_temp.g('X')::uuid,'xavi187','Xavi')
 on conflict (user_id) do update set username = excluded.username, display_name = excluded.display_name;
insert into account_roles(user_id, role) values (pg_temp.g('T')::uuid,'teacher'), (pg_temp.g('U')::uuid,'teacher');
insert into teacher_students(teacher_id, student_id, language_app_key, status) values
 (pg_temp.g('T')::uuid, pg_temp.g('M')::uuid, 'portugues', 'active'), (pg_temp.g('T')::uuid, pg_temp.g('N')::uuid, 'portugues', 'active');
insert into classrooms(teacher_id, language_app_key, name) values (pg_temp.g('T')::uuid, 'portugues', 'Dupla 187');
insert into v select 'K', id::text from classrooms where name = 'Dupla 187';
insert into classroom_members(classroom_id, student_id) values (pg_temp.g('K')::bigint, pg_temp.g('M')::uuid);

-- O caso real: o nome da Nadia ligado ao Milo por engano; duas aulas dela vão para ele.
select notion_save_connection(pg_temp.g('T')::uuid, 'secret_tok', 'w1', 'Workspace', 'bot1');
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
select notion_save_source('0123456789abcdef0123456789abcdef', 'Aulas', '{"date":"a","student":"b","topic":"c"}', pg_temp.today() - 20);
reset role;
select notion_ingest(pg_temp.g('T')::uuid, jsonb_build_array(pg_temp.row('n1', 'Zadia Vento', 'Aula um', '2026-12-05T10:00:00Z')), '2026-12-05T10:00:00Z');
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
select notion_link_name('Zadia Vento', 'student', pg_temp.g('M')::uuid, null, null, 'portugues');
reset role;
select notion_ingest(pg_temp.g('T')::uuid, jsonb_build_array(pg_temp.row('n2', 'Zadia Vento', 'Aula dois', '2026-12-05T11:00:00Z'),
  pg_temp.row('m1', 'Milo Santos', 'Aula do Milo', '2026-12-05T11:00:00Z')), '2026-12-05T11:00:00Z');
insert into r select pg_temp.dono('n1') = pg_temp.g('M') and pg_temp.dono('n2') = pg_temp.g('M'), 'base: as aulas da Nadia foram para o Milo';
insert into r select (select count(*) from notifications where user_id = pg_temp.g('M')::uuid and event_type = 'mural_post') = 3, 'base: Milo recebeu 3 notificações';
insert into v select 'LK', id::text from notion_name_links where key = 'zadia vento';
insert into v select 'H', md5(string_agg(concat_ws('~', id, class_date, start_time, topic, homework, notes, observations), '|' order by id)) from teacher_class_logs where teacher_id = pg_temp.g('T')::uuid;

-- Lista
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
insert into v select 'LISTA', notion_name_links_list()::text;
reset role;
insert into r select (pg_temp.g('LISTA')::jsonb -> 'data' -> 0) @> '{"name":"Zadia Vento","target":"Milo Santos","lessons":2}'::jsonb
  and pg_temp.g('LISTA')::jsonb -> 'data' -> 0 -> 'aka' ? 'Milo Santos', 'lista: nome, para quem vai, 2 aulas e os outros nomes';

-- Quem não pode
select pg_temp.as_user(pg_temp.g('U')); set local role authenticated;
insert into r select notion_name_links_list() -> 'data' = '[]'::jsonb, 'outra professora não vê os nomes ligados';
insert into r select notion_relink_name(pg_temp.g('LK')::bigint, pg_temp.g('N')::uuid, null, 'portugues') ->> 'error' = 'not_found', 'outra professora não troca';
insert into r select notion_unlink_name(pg_temp.g('LK')::bigint) ->> 'error' = 'not_found', 'outra professora não desfaz';
insert into r select class_log_set_target(0::bigint, pg_temp.g('N')::uuid, null, 'portugues') ->> 'error' = 'not_found', 'aula que não existe: not_found';
reset role;
insert into v select 'L1', class_log_id::text from notion_pages where page_id = 'n1';
insert into v select 'LM', class_log_id::text from notion_pages where page_id = 'm1';
select pg_temp.as_user(pg_temp.g('U')); set local role authenticated;
insert into r select class_log_set_target(pg_temp.g('L1')::bigint, pg_temp.g('N')::uuid, null, 'portugues') ->> 'error' = 'not_found', 'outra professora não mexe na aula';
reset role;
select pg_temp.as_user(pg_temp.g('M')); set local role authenticated;
insert into r select class_log_set_target(pg_temp.g('L1')::bigint, pg_temp.g('N')::uuid, null, 'portugues') ->> 'error' = 'not_authorized', 'aluno não troca o dono da aula';
reset role;
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
insert into r select class_log_set_target(pg_temp.g('L1')::bigint, pg_temp.g('X')::uuid, null, 'portugues') ->> 'error' = 'not_your_student', 'aluno sem vínculo recusado';
insert into r select class_log_set_target(pg_temp.g('L1')::bigint, pg_temp.g('N')::uuid, null, 'frances') ->> 'error' = 'not_your_student', 'idioma em que ela não é aluna recusado';
insert into r select class_log_set_target(pg_temp.g('L1')::bigint, null, pg_temp.g('K')::bigint, 'frances') ->> 'error' = 'not_your_classroom', 'turma de outro idioma recusada';
insert into r select class_log_set_target(pg_temp.g('L1')::bigint) ->> 'error' = 'invalid', 'sem destino: invalid';
reset role;
insert into r select not has_function_privilege('anon', 'public.class_log_set_target(bigint,uuid,bigint,text,boolean)', 'execute')
  and not has_function_privilege('anon', 'public.notion_relink_name(bigint,uuid,bigint,text,boolean)', 'execute')
  and not has_function_privilege('anon', 'public.notion_name_links_list()', 'execute')
  and not has_function_privilege('authenticated', 'public._class_log_move(bigint,uuid,bigint,text)', 'execute'), 'permissões: anon fora, função interna fechada';

-- Trocar o nome ligado leva as 2 aulas
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
insert into r select notion_relink_name(pg_temp.g('LK')::bigint, pg_temp.g('N')::uuid, null, 'portugues') @> '{"ok":true,"moved":2}', 'trocar: 2 aulas mudam';
reset role;
insert into r select pg_temp.dono('n1') = pg_temp.g('N') and pg_temp.dono('n2') = pg_temp.g('N') and pg_temp.dono('m1') = pg_temp.g('M'), 'trocar: as da Nadia vão, a do Milo fica';
insert into r select (select count(*) from mural_posts where kind = 'lesson' and student_id = pg_temp.g('N')::uuid) = 2
  and (select count(*) from mural_posts where kind = 'lesson' and student_id = pg_temp.g('M')::uuid) = 1, 'trocar: os avisos do Mural vão junto';
insert into r select (select count(*) from notifications where user_id = pg_temp.g('M')::uuid and event_type = 'mural_post' and body like '%Aula do Milo%') = 1
  and (select count(*) from notifications where user_id = pg_temp.g('M')::uuid and event_type = 'mural_post') = 1, 'trocar: Milo perde só as notificações da Nadia';
insert into r select not exists (select 1 from notifications where user_id = pg_temp.g('N')::uuid), 'trocar: ninguém recebe notificação nova';
insert into r select pg_temp.g('H') = (select md5(string_agg(concat_ws('~', id, class_date, start_time, topic, homework, notes, observations), '|' order by id)) from teacher_class_logs where teacher_id = pg_temp.g('T')::uuid), 'trocar: o conteúdo das aulas não muda';
-- releitura com a página editada e uma aula nova
select notion_ingest(pg_temp.g('T')::uuid, jsonb_build_array(pg_temp.row('n1', 'Zadia Vento', 'Aula um editada', '2026-12-06T10:00:00Z'),
  pg_temp.row('n3', 'Zadia Vento', 'Aula três', '2026-12-06T10:00:00Z')), '2026-12-06T10:00:00Z');
insert into r select pg_temp.dono('n1') = pg_temp.g('N') and pg_temp.dono('n3') = pg_temp.g('N')
  and (select topic from teacher_class_logs where id = pg_temp.g('L1')::bigint) = 'Aula um editada', 'releitura do Notion: mantém a troca e a aula nova já vai certo';

-- Lápis: a aula do Milo vai para a turma, com comentário no Mural
insert into mural_comments(post_id, author_id, body) select id, pg_temp.g('M')::uuid, 'oi' from mural_posts where ref_id = pg_temp.g('L1')::bigint and kind = 'lesson';
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
insert into r select class_log_set_target(pg_temp.g('L1')::bigint, null, pg_temp.g('K')::bigint, 'portugues') @> '{"needs_confirm":true,"comments":1}', 'lápis: com comentário no Mural, pede confirmação';
reset role;
insert into r select pg_temp.dono('n1') = pg_temp.g('N'), 'lápis: sem confirmar, nada muda';
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
insert into r select class_log_set_target(pg_temp.g('L1')::bigint, null, pg_temp.g('K')::bigint, 'portugues', true) @> '{"ok":true,"moved":true}', 'lápis: confirmado, muda para a turma';
insert into r select class_log_set_target(pg_temp.g('L1')::bigint, null, pg_temp.g('K')::bigint, 'portugues', true) @> '{"ok":true,"moved":false}', 'lápis: mesmo dono, nada a fazer';
reset role;
insert into r select pg_temp.dono('n1') = 'turma ' || pg_temp.g('K') and not exists (select 1 from mural_comments c join mural_posts p on p.id = c.post_id where p.ref_id = pg_temp.g('L1')::bigint)
  and (select classroom_id::text from mural_posts where ref_id = pg_temp.g('L1')::bigint and kind = 'lesson') = pg_temp.g('K'), 'lápis: aviso na turma e comentário apagado';
select notion_ingest(pg_temp.g('T')::uuid, jsonb_build_array(pg_temp.row('n1', 'Zadia Vento', 'Aula um de novo', '2026-12-07T10:00:00Z')), '2026-12-07T10:00:00Z');
insert into r select pg_temp.dono('n1') = 'turma ' || pg_temp.g('K') and (select count(*) from teacher_class_logs where notion_page_ref = (select id from notion_pages where page_id = 'n1')) = 1,
  'lápis: a releitura do Notion respeita a escolha';
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
insert into r select notion_relink_name(pg_temp.g('LK')::bigint, pg_temp.g('M')::uuid, null, 'portugues') @> '{"ok":true,"moved":2}', 'trocar de novo: leva só as 2 não ligadas à mão';
insert into r select notion_unlink_name(pg_temp.g('LK')::bigint) @> '{"ok":true}', 'desfazer: ok';
reset role;
insert into r select pg_temp.dono('n1') = 'turma ' || pg_temp.g('K') and pg_temp.dono('n2') = pg_temp.g('M') and not exists (select 1 from notion_name_links where key = 'zadia vento'),
  'desfazer: a ligação some e as aulas ficam';

-- Aula do Google: a releitura do evento não devolve ao aluno antigo
set local role service_role;
select gcal_save_connection(pg_temp.g('T')::uuid, 'p@gmail.invalid', 'rf', 'calendar.readonly', '[{"id":"c@x","summary":"Aulas","primary":true}]');
reset role;
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
select google_calendar_set_source('c@x', true, 'all');
reset role;
create or replace function pg_temp.ev(h text) returns jsonb language sql as $$ select jsonb_build_array(jsonb_build_object('id', 'g1', 'title', 'Milo', 'start', '2026-12-02T' || h || ':00-03:00',
  'end', '2026-12-02T20:00:00-03:00', 'time_zone', 'America/Sao_Paulo', 'all_day', false, 'status', 'confirmed', 'attendees', '[]'::jsonb)) $$;
select gcal_ingest(pg_temp.g('T')::uuid, 'c@x', pg_temp.ev('18:00'), 't1', true);
insert into v select 'LG', l.id::text from teacher_class_logs l join google_calendar_events e on e.id = l.google_event_ref where e.event_id = 'g1' and l.teacher_id = pg_temp.g('T')::uuid;
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
insert into r select class_log_set_target(pg_temp.g('LG')::bigint, pg_temp.g('N')::uuid, null, 'portugues') @> '{"moved":true}', 'Google: troca a aula que veio da agenda';
reset role;
select gcal_ingest(pg_temp.g('T')::uuid, 'c@x', pg_temp.ev('19:00'), 't2', false);
insert into r select (select count(*) from teacher_class_logs where teacher_id = pg_temp.g('T')::uuid and class_date = '2026-12-02') = 1
  and (select student_id::text || start_time from teacher_class_logs where id = pg_temp.g('LG')::bigint) = pg_temp.g('N') || '19:00:00', 'Google: releitura muda o horário, mantém o aluno e não duplica';

select case when ok then 'ok   ' else 'FALHOU ' end || name from r;
select '187: ' || count(*) filter (where ok) || '/' || count(*) || ' verificações' from r;
rollback;
