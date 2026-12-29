-- 189 (juntar aulas do mesmo dia, evento de outra pessoa, Ligar leva as gravadas, idioma, notificação pelo número da aula). Transação + ROLLBACK, Postgres local. Nomes inventados.
begin;
create temp table r(ok boolean, name text) on commit drop; grant all on r to public;
create temp table v(k text primary key, val text) on commit drop; grant all on v to public;
create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', coalesce(u, ''), true);
      perform set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true); end $$;
create or replace function pg_temp.g(key text) returns text language sql as $$ select val from v where k = key $$;
create or replace function pg_temp.today() returns date language sql as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;
create or replace function pg_temp.row(p_page text, p_name text, p_topic text, p_edited text, p_date date default pg_temp.today(), p_time text default null) returns jsonb language sql as $$
  select jsonb_build_object('page_id', p_page, 'name', p_name, 'date', p_date, 'start_time', p_time, 'time_zone', 'America/Sao_Paulo',
    'topic', p_topic, 'homework', null, 'attendance', null, 'skills', '[]'::jsonb, 'archived', false, 'last_edited', p_edited) $$;
create or replace function pg_temp.dono(p_page text) returns text language sql as $$
  select coalesce(l.student_id::text, 'turma ' || l.classroom_id) from teacher_class_logs l join notion_pages p on p.class_log_id = l.id where p.page_id = p_page $$;
grant execute on function pg_temp.as_user(text), pg_temp.g(text), pg_temp.today(), pg_temp.row(text, text, text, text, date, text), pg_temp.dono(text) to public;

insert into v values ('T','18900000-0000-0000-0000-0000000000a1'), ('U','18900000-0000-0000-0000-0000000000a2'), ('M','18900000-0000-0000-0000-0000000000b1'),
 ('N','18900000-0000-0000-0000-0000000000b2'), ('X','18900000-0000-0000-0000-0000000000b3');
insert into auth.users(id, email) select val::uuid, k || '189@x.invalid' from v;
insert into profiles(user_id, username, display_name) values (pg_temp.g('T')::uuid,'prof189','Prof'), (pg_temp.g('U')::uuid,'outra189','Outra'),
 (pg_temp.g('M')::uuid,'milo189','Milo Santos'), (pg_temp.g('N')::uuid,'nadia189','Nadia Vento'), (pg_temp.g('X')::uuid,'xavi189','Xavi')
 on conflict (user_id) do update set username = excluded.username, display_name = excluded.display_name;
insert into account_roles(user_id, role) values (pg_temp.g('T')::uuid,'teacher'), (pg_temp.g('U')::uuid,'teacher');
insert into teacher_students(teacher_id, student_id, language_app_key, status) values
 (pg_temp.g('T')::uuid, pg_temp.g('M')::uuid, 'portugues', 'active'), (pg_temp.g('T')::uuid, pg_temp.g('N')::uuid, 'portugues', 'active');
insert into classrooms(teacher_id, language_app_key, name) values (pg_temp.g('T')::uuid, 'portugues', 'Dupla 189');
insert into v select 'K', id::text from classrooms where name = 'Dupla 189';
insert into classroom_members(classroom_id, student_id) values (pg_temp.g('K')::bigint, pg_temp.g('M')::uuid);

create or replace function pg_temp.ev(p_id text, p_title text, p_day text, p_h text) returns jsonb language sql as $$ select jsonb_build_object('id', p_id, 'title', p_title,
  'start', p_day || 'T' || p_h || ':00-03:00', 'end', p_day || 'T23:00:00-03:00', 'time_zone', 'America/Sao_Paulo', 'all_day', false, 'status', 'confirmed', 'attendees', '[]'::jsonb) $$;
create or replace function pg_temp.lid(p_page text) returns bigint language sql as $$ select class_log_id from notion_pages where page_id = p_page $$;
create or replace function pg_temp.n(p_who text, p_day date) returns bigint language sql as $$
  select count(*) from teacher_class_logs where teacher_id = pg_temp.g('T')::uuid and student_id = pg_temp.g(p_who)::uuid and class_date = p_day $$;
create or replace function pg_temp.relink(p_who text, p_lang text, p_ok boolean default false) returns jsonb language plpgsql as $$ declare j jsonb; begin
  perform pg_temp.as_user(pg_temp.g('T'));
  return notion_relink_name((select id from notion_name_links where key = 'zadia vento'), pg_temp.g(p_who)::uuid, null, p_lang, p_ok); end $$;

select notion_save_connection(pg_temp.g('T')::uuid, 'secret_tok', 'w1', 'Workspace', 'bot1');
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
select notion_save_source('0123456789abcdef0123456789abcdef', 'Aulas', '{"date":"a","student":"b","topic":"c"}', '2026-11-01');
reset role;
update notion_sources set linked_on = '2026-11-01' where user_id = pg_temp.g('T')::uuid;
set local role service_role;
select gcal_save_connection(pg_temp.g('T')::uuid, 'p@gmail.invalid', 'rf', 'calendar.readonly', '[{"id":"c@x","summary":"Aulas","primary":true}]');
reset role;
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
select google_calendar_set_source('c@x', true, 'all');
select notion_link_name('Zadia Vento', 'student', pg_temp.g('M')::uuid, null, null, 'portugues');
reset role;
-- Google: dia 1 e 2 da Nadia; dia 3 do Milo (o Notion da Nadia vai cair nele); dia 5 da Nadia bem mais tarde
select gcal_ingest(pg_temp.g('T')::uuid, 'c@x', jsonb_build_array(pg_temp.ev('g1','Nadia','2026-12-01','10:00'), pg_temp.ev('g2','Nadia','2026-12-02','10:00'),
  pg_temp.ev('g3','Milo','2026-12-03','10:00'), pg_temp.ev('g5','Nadia','2026-12-05','18:00')), 't1', true);
insert into v select 'G' || right(e.event_id, 1), l.id::text from teacher_class_logs l join google_calendar_events e on e.id = l.google_event_ref where l.teacher_id = pg_temp.g('T')::uuid;
insert into r select (select count(*) from v join teacher_class_logs l on l.id::text = v.val where k in ('G1','G2','G3','G5') and l.language_app_key = 'portugues') = 4, 'base: 4 aulas do Google, em português';
update teacher_class_logs set topic = 'Assunto escrito à mão' where id = pg_temp.g('G2')::bigint;
update teacher_class_logs set notes = 'nota da agenda', attendance_label_id = null where id = pg_temp.g('G1')::bigint;
select notion_ingest(pg_temp.g('T')::uuid, jsonb_build_array(pg_temp.row('n1','Zadia Vento','Um','2026-12-05T10:00:00Z','2026-12-01'), pg_temp.row('n2','Zadia Vento','Dois','2026-12-05T10:00:00Z','2026-12-02'),
  pg_temp.row('n3','Zadia Vento','Três','2026-12-05T10:00:00Z','2026-12-03'), pg_temp.row('n4','Zadia Vento','Quatro','2026-12-05T10:00:00Z','2026-12-04'),
  pg_temp.row('n5','Zadia Vento','Cinco','2026-12-05T10:00:00Z','2026-12-05','09:00'), pg_temp.row('m4','Milo Santos','Do Milo','2026-12-05T10:00:00Z','2026-12-04')), '2026-12-05T10:00:00Z');
insert into r select pg_temp.lid('n3') = pg_temp.g('G3')::bigint and pg_temp.n('M','2026-12-01') = 1, 'base: o Notion da Nadia caiu no Milo (e na aula do Google dele, dia 3)';
update teacher_class_logs set notes = 'nota do Notion' where id = pg_temp.lid('n1');
update teacher_class_logs set notes = 'nota do Milo' where id = pg_temp.g('G3')::bigint;
insert into v select 'L4', pg_temp.lid('n4')::text;
insert into v select 'L1', pg_temp.lid('n1')::text;

-- P-222: toda notificação de aula guarda o número
insert into r select count(*) filter (where n.params ->> 'class_log_id' is not null) = count(*) and count(distinct n.params ->> 'class_log_id') = 6,
  'P-222: cada notificação guarda o número da sua aula' from notifications n where n.user_id = pg_temp.g('M')::uuid and n.event_type = 'mural_post';
insert into r select n.body like '%Quatro%', 'P-222: o número é o da aula certa' from notifications n where n.user_id = pg_temp.g('M')::uuid and n.params ->> 'class_log_id' = pg_temp.g('L4');
update teacher_class_logs set topic = 'Quatro, com outro assunto' where id = pg_temp.g('L4')::bigint;
insert into mural_comments(post_id, author_id, body) select id, pg_temp.g('N')::uuid, 'comentário da Nadia' from mural_posts where ref_id = pg_temp.g('G2')::bigint and kind = 'lesson';

-- Trocar o nome para a Nadia
insert into v select 'NOTIF', count(*)::text from notifications where user_id = pg_temp.g('N')::uuid;
insert into r select pg_temp.relink('N', 'portugues') @> '{"ok":true,"moved":5}', 'trocar: 5 aulas mudam';
-- P-218
insert into r select pg_temp.n('N','2026-12-01') = 1 and (select id = pg_temp.g('G1')::bigint and topic = 'Um' and start_time = '10:00' and google_event_ref is not null
  and notion_page_ref is not null and notes like '%nota da agenda%' and notes like '%nota do Notion%' from teacher_class_logs where id = pg_temp.lid('n1')),
  'P-218: Google + Notion viram uma: horário do Google, assunto do Notion, anotações somadas';
insert into r select not exists (select 1 from teacher_class_logs where id = pg_temp.g('L1')::bigint)
  and (select count(*) from mural_posts where kind = 'lesson' and ref_id = pg_temp.g('G1')::bigint and student_id = pg_temp.g('N')::uuid) = 1
  and not exists (select 1 from mural_posts where kind = 'lesson' and ref_id = pg_temp.g('L1')::bigint), 'P-218: um aviso só no Mural, na aula que ficou';
insert into r select pg_temp.n('N','2026-12-02') = 2 and (select topic from teacher_class_logs where id = pg_temp.g('G2')::bigint) = 'Assunto escrito à mão'
  and exists (select 1 from mural_comments where body = 'comentário da Nadia'), 'P-218: assuntos diferentes continuam separados e o comentário fica';
insert into r select pg_temp.n('N','2026-12-05') = 2, 'P-218: mais de 2 horas de distância, continuam separadas';
insert into r select (select count(*)::text from notifications where user_id = pg_temp.g('N')::uuid) = pg_temp.g('NOTIF'), 'trocar: ninguém recebe notificação nova';
-- P-219
insert into r select student_id = pg_temp.g('M')::uuid and topic is null and notion_page_ref is null and google_event_ref is not null and notes = 'nota do Milo',
  'P-219: a aula do Google fica com o Milo, sem o assunto do Notion, com a anotação dele' from teacher_class_logs where id = pg_temp.g('G3')::bigint;
insert into r select l.id <> pg_temp.g('G3')::bigint and l.student_id = pg_temp.g('N')::uuid and l.topic = 'Três' and l.google_event_ref is null, 'P-219: o Notion vira aula da Nadia'
  from teacher_class_logs l where l.id = pg_temp.lid('n3');
insert into r select (select student_id = pg_temp.g('N')::uuid from mural_posts where kind = 'lesson' and ref_id = pg_temp.lid('n3'))
  and not exists (select 1 from mural_posts where kind = 'lesson' and ref_id = pg_temp.g('G3')::bigint), 'P-219: o aviso do Mural vai com o assunto';
-- P-222
insert into r select not exists (select 1 from notifications where user_id = pg_temp.g('M')::uuid and event_type = 'mural_post' and body not like '%Do Milo%')
  and exists (select 1 from notifications where user_id = pg_temp.g('M')::uuid and body like '%Do Milo%'), 'P-222: some do Milo mesmo com o assunto mudado, e a dele fica';

-- Releituras não duplicam nem desfazem
insert into v select 'QT', md5(string_agg(concat_ws('~', id, student_id, class_date, start_time, notes), '|' order by id)) from teacher_class_logs where teacher_id = pg_temp.g('T')::uuid;
select gcal_ingest(pg_temp.g('T')::uuid, 'c@x', jsonb_build_array(pg_temp.ev('g1','Nadia','2026-12-01','10:00'), pg_temp.ev('g3','Milo','2026-12-03','10:00')), 't2', false);
select notion_ingest(pg_temp.g('T')::uuid, jsonb_build_array(pg_temp.row('n1','Zadia Vento','Um editado','2026-12-06T10:00:00Z','2026-12-01'),
  pg_temp.row('n3','Zadia Vento','Três editado','2026-12-06T10:00:00Z','2026-12-03')), '2026-12-06T10:00:00Z');
insert into r select pg_temp.g('QT') = (select md5(string_agg(concat_ws('~', id, student_id, class_date, start_time, notes), '|' order by id)) from teacher_class_logs where teacher_id = pg_temp.g('T')::uuid)
  and (select topic from teacher_class_logs where id = pg_temp.g('G1')::bigint) = 'Um editado' and (select topic from teacher_class_logs where id = pg_temp.g('G3')::bigint) is null,
  'releitura do Google e do Notion: não duplica, não desfaz e atualiza o assunto certo';

-- P-221: só o idioma muda, com comentário
insert into teacher_students(teacher_id, student_id, language_app_key, status) values (pg_temp.g('T')::uuid, pg_temp.g('N')::uuid, 'frances', 'active');
insert into mural_comments(post_id, author_id, body) select id, pg_temp.g('N')::uuid, 'oi' from mural_posts where ref_id = pg_temp.lid('n4') and kind = 'lesson';
insert into r select pg_temp.relink('N', 'frances') @> '{"needs_confirm":true,"comments":1}', 'P-221: trocar só o idioma avisa do comentário';
insert into r select exists (select 1 from mural_comments where body = 'oi') and (select language_app_key from teacher_class_logs where id = pg_temp.lid('n4')) = 'portugues', 'P-221: sem confirmar, nada muda';
insert into r select pg_temp.relink('N', 'frances', true) @> '{"ok":true,"moved":5}', 'P-221: confirmado, muda';
insert into r select (select language_app_key from teacher_class_logs where id = pg_temp.lid('n1')) = 'frances'
  and pg_temp.lid('n1') = pg_temp.g('G1')::bigint, 'P-221: a aula do Google da mesma pessoa vai inteira';

-- P-220: Desfazer e Ligar de novo leva as gravadas, menos a ligada à mão
insert into mural_comments(post_id, author_id, body) select id, pg_temp.g('N')::uuid, 'oi2' from mural_posts where ref_id = pg_temp.lid('n4') and kind = 'lesson';
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
select notion_unlink_name(id) from (select (notion_name_links_list() -> 'data' -> 0 ->> 'id')::bigint as id) z;
reset role;
update notion_pages set manual_action = 'student', manual_student = pg_temp.g('N')::uuid, manual_lang = 'frances' where page_id = 'n5';
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
insert into r select notion_link_preview('Zadia Vento', pg_temp.g('N')::uuid, null, 'portugues') @> '{"ok":true,"lessons":4,"comments":1}', 'P-220: antes de ligar, diz 4 aulas (a ligada à mão não conta)';
insert into r select notion_link_and_move('Zadia Vento', pg_temp.g('N')::uuid, null, 'portugues') @> '{"needs_confirm":true,"comments":1}', 'P-220: com comentário, pergunta antes';
reset role;
insert into r select not exists (select 1 from notion_name_links where key = 'zadia vento'), 'P-220: sem confirmar, nem liga';
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
insert into r select notion_link_and_move('Zadia Vento', pg_temp.g('N')::uuid, null, 'portugues', true) @> '{"ok":true,"moved":4}', 'P-220: confirmado, liga e leva as 4';
insert into r select notion_link_and_move('Zadia Vento', pg_temp.g('X')::uuid, null, 'portugues') ->> 'error' = 'not_your_student', 'P-220: aluno sem vínculo recusado';
reset role;
insert into r select (select language_app_key from teacher_class_logs where id = pg_temp.lid('n5')) = 'frances' and (select language_app_key from teacher_class_logs where id = pg_temp.lid('n2')) = 'portugues',
  'P-220: a ligada à mão fica onde está';

-- P-222: notificação antiga (sem número) e lápis; P-218 pelo lápis
insert into teacher_class_logs(teacher_id, student_id, language_app_key, class_date, topic) values (pg_temp.g('T')::uuid, pg_temp.g('M')::uuid, 'portugues', '2026-11-20', 'Antiga');
insert into v select 'LA', id::text from teacher_class_logs where topic = 'Antiga' and teacher_id = pg_temp.g('T')::uuid;
update mural_posts set created_at = now() - interval '9 days' where kind = 'lesson' and ref_id = pg_temp.g('LA')::bigint;
update notifications set created_at = now() - interval '9 days', params = null where user_id = pg_temp.g('M')::uuid and params ->> 'class_log_id' = pg_temp.g('LA');
update teacher_class_logs set topic = 'Antiga com assunto novo' where id = pg_temp.g('LA')::bigint;
insert into teacher_class_logs(teacher_id, student_id, language_app_key, class_date, start_time) values (pg_temp.g('T')::uuid, pg_temp.g('N')::uuid, 'portugues', '2026-11-20', '15:00');
insert into v select 'LV', id::text from teacher_class_logs where class_date = '2026-11-20' and student_id = pg_temp.g('N')::uuid;
select pg_temp.as_user(pg_temp.g('U')); set local role authenticated;
insert into r select class_log_join_same_day(pg_temp.g('LA')::bigint) ->> 'error' = 'not_found', 'outra professora não junta';
insert into r select notion_link_preview('Zadia Vento', pg_temp.g('N')::uuid, null, 'portugues') ->> 'error' = 'not_your_student', 'outra professora não consulta aluno que não é dela';
reset role;
select pg_temp.as_user(pg_temp.g('M')); set local role authenticated;
insert into r select class_log_join_same_day(pg_temp.g('LA')::bigint) ->> 'error' = 'not_authorized' and notion_link_and_move('Zadia Vento', pg_temp.g('M')::uuid, null, 'portugues') ->> 'error' = 'not_authorized', 'aluno não junta nem liga';
reset role;
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
insert into r select class_log_set_target(pg_temp.g('LA')::bigint, pg_temp.g('N')::uuid, null, 'portugues') @> '{"ok":true,"moved":true}', 'lápis: muda de pessoa';
insert into r select class_log_join_same_day(pg_temp.g('LA')::bigint) @> jsonb_build_object('ok', true, 'joined', true, 'id', pg_temp.g('LA')::bigint), 'P-218, lápis: a aula vazia do mesmo dia se junta à que tem conteúdo';
insert into r select class_log_join_same_day(pg_temp.g('LA')::bigint) @> '{"ok":true,"joined":false}', 'juntar de novo: nada a fazer';
reset role;
insert into r select pg_temp.n('N','2026-11-20') = 1 and (select start_time = '15:00' and topic = 'Antiga com assunto novo' from teacher_class_logs where id = pg_temp.g('LA')::bigint), 'P-218, lápis: ficou uma, com o horário da vazia';
insert into r select not exists (select 1 from notifications where user_id = pg_temp.g('M')::uuid and body like '%Antiga%'), 'P-222: a antiga, sem número, é achada pelo instante do aviso';
-- duas à mão, ambas com conteúdo: nunca
insert into teacher_class_logs(teacher_id, student_id, language_app_key, class_date, notes) values (pg_temp.g('T')::uuid, pg_temp.g('N')::uuid, 'portugues', '2026-11-20', 'outra aula do dia');
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
insert into r select class_log_join_same_day(pg_temp.g('LA')::bigint) @> '{"joined":false}', 'duas aulas à mão com conteúdo continuam separadas';
reset role;
insert into r select not has_function_privilege('anon', 'public.notion_link_and_move(text,uuid,bigint,text,boolean)', 'execute') and not has_function_privilege('anon', 'public.notion_link_preview(text,uuid,bigint,text)', 'execute')
  and not has_function_privilege('anon', 'public.class_log_join_same_day(bigint)', 'execute') and not has_function_privilege('authenticated', 'public._class_log_join_twin(bigint)', 'execute')
  and not has_function_privilege('authenticated', 'public._notion_split_from_event(bigint,uuid,bigint,text)', 'execute') and not has_function_privilege('authenticated', 'public._notion_name_impact(uuid,text,uuid,bigint,text)', 'execute')
  and not has_function_privilege('authenticated', 'public._mural_auto_post(text,bigint,uuid,text,bigint,uuid,text)', 'execute'), 'permissões: anon fora, funções internas fechadas';

select case when ok then 'ok   ' else 'FALHOU ' end || name from r;
select '189: ' || count(*) filter (where ok) || '/' || count(*) || ' verificações' from r;
rollback;
