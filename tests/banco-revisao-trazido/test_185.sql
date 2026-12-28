-- 185 (estudo antes de trazer). Transação + ROLLBACK, Postgres local.
begin;
create temp table r(ok boolean, name text) on commit drop;
grant all on r to public;
create temp table v(k text primary key, val text) on commit drop;
grant all on v to public;
create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', coalesce(u, ''), true);
      perform set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true); end $$;
grant execute on function pg_temp.as_user(text) to public;
create or replace function pg_temp.g(key text) returns text language sql as $$ select val from v where k = key $$;
grant execute on function pg_temp.g(text) to public;

insert into auth.users(id, email) values
 ('97000000-0000-0000-0000-0000000000a1','t184@x.invalid'), ('97000000-0000-0000-0000-0000000000a2','t184b@x.invalid'),
 ('97000000-0000-0000-0000-0000000000b1','a184@x.invalid'), ('97000000-0000-0000-0000-0000000000b2','b184@x.invalid');
insert into profiles(user_id, display_name) values
 ('97000000-0000-0000-0000-0000000000a1','Tereza'), ('97000000-0000-0000-0000-0000000000a2','Outra'),
 ('97000000-0000-0000-0000-0000000000b1','Ana'), ('97000000-0000-0000-0000-0000000000b2','Bia')
 on conflict (user_id) do update set display_name = excluded.display_name;
insert into account_roles(user_id, role) values ('97000000-0000-0000-0000-0000000000a1','teacher'), ('97000000-0000-0000-0000-0000000000a2','teacher');
insert into teacher_students(teacher_id, student_id, language_app_key, status) values
 ('97000000-0000-0000-0000-0000000000a1','97000000-0000-0000-0000-0000000000b1','frances','active'),
 ('97000000-0000-0000-0000-0000000000a1','97000000-0000-0000-0000-0000000000b2','frances','active');
insert into v values ('T','97000000-0000-0000-0000-0000000000a1'), ('T2','97000000-0000-0000-0000-0000000000a2'),
 ('A','97000000-0000-0000-0000-0000000000b1'), ('B','97000000-0000-0000-0000-0000000000b2'),
 ('S1','bbbbbbbb-1840-0000-0000-000000000001'), ('S2','bbbbbbbb-1840-0000-0000-000000000002'),
 ('i1','cccccccc-1840-0000-0000-000000000001'), ('i2','cccccccc-1840-0000-0000-000000000002');

select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
insert into review_bank_students(id, teacher_id, name, language_app_key, reference_language) values
 (pg_temp.g('S1')::uuid, pg_temp.g('T')::uuid, 'Ana', 'frances', 'pt'), (pg_temp.g('S2')::uuid, pg_temp.g('T')::uuid, 'Bia', 'frances', 'pt');
insert into review_bank_items(id, teacher_id, bank_student_id, language_app_key, item_type, question, answer) values
 (pg_temp.g('i1')::uuid, pg_temp.g('T')::uuid, pg_temp.g('S1')::uuid, 'frances', 'vocabulario', 'mercado', 'le marché'),
 (pg_temp.g('i2')::uuid, pg_temp.g('T')::uuid, pg_temp.g('S2')::uuid, 'frances', 'vocabulario', 'queijo', 'le fromage');
select link_review_bank_student(pg_temp.g('S1')::uuid, pg_temp.g('A')::uuid);
select link_review_bank_student(pg_temp.g('S2')::uuid, pg_temp.g('B')::uuid);
select approve_review_bank_item(pg_temp.g('i1')::uuid, 'mercado', 'le marché', '[{"id":"f1"}]'::jsonb, 'normal', '{}', null);
select approve_review_bank_item(pg_temp.g('i2')::uuid, 'queijo', 'le fromage', '[{"id":"f1"}]'::jsonb, 'normal', '{}', null);
reset role;
insert into v select 'cA', id::text from teacher_flashcards where bank_item_id = pg_temp.g('i1')::uuid and student_id = pg_temp.g('A')::uuid;
insert into v select 'cB', id::text from teacher_flashcards where bank_item_id = pg_temp.g('i2')::uuid and student_id = pg_temp.g('B')::uuid;

-- Ana traz o progresso: card dela (5 vezes), card da Bia (não é dela) e lixo
select pg_temp.as_user(pg_temp.g('A')); set local role authenticated;
insert into r select log_my_bank_brought(jsonb_build_array(jsonb_build_object('card_id', pg_temp.g('cA')::bigint, 'seen', 5),
   jsonb_build_object('card_id', pg_temp.g('cB')::bigint, 'seen', 9), jsonb_build_object('card_id', 999999, 'seen', 3),
   jsonb_build_object('card_id', pg_temp.g('cA')::bigint, 'seen', 'abc'), jsonb_build_object('card_id', pg_temp.g('cA')::bigint, 'seen', 0))) = 1,
   'grava só o cartão da própria aluna (1 de 5 linhas; as outras são de outra aluna, inexistente, texto e zero)';
reset role;
insert into r select (select seen_before from review_bank_brought where item_id = pg_temp.g('i1')::uuid) = 5, 'guardou 5 vezes no item da Ana';
insert into r select (select count(*) from review_bank_brought) = 1, 'nada foi gravado para a Bia';
insert into r select (select count(*) from review_bank_reviews) = 0, 'não criou nenhuma resposta (Na aula e Em casa intactos)';

-- Colar de novo: menor não rebaixa, maior sobe, e não duplica
select pg_temp.as_user(pg_temp.g('A')); set local role authenticated;
select log_my_bank_brought(jsonb_build_array(jsonb_build_object('card_id', pg_temp.g('cA')::bigint, 'seen', 3)));
reset role;
insert into r select (select seen_before from review_bank_brought where item_id = pg_temp.g('i1')::uuid) = 5, 'valor menor não rebaixa';
select pg_temp.as_user(pg_temp.g('A')); set local role authenticated;
select log_my_bank_brought(jsonb_build_array(jsonb_build_object('card_id', pg_temp.g('cA')::bigint, 'seen', 8)));
reset role;
insert into r select (select seen_before from review_bank_brought where item_id = pg_temp.g('i1')::uuid) = 8 and (select count(*) from review_bank_brought) = 1, 'valor maior sobe e continua 1 linha';
select pg_temp.as_user(pg_temp.g('A')); set local role authenticated;
select log_my_bank_brought(jsonb_build_array(jsonb_build_object('card_id', pg_temp.g('cA')::bigint, 'seen', 5000)));
reset role;
insert into r select (select seen_before from review_bank_brought where item_id = pg_temp.g('i1')::uuid) = 1000, 'teto de 1000';

-- Leitura e escrita direta
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
insert into r select (select count(*) from review_bank_brought) = 1, 'a professora dona lê';
reset role;
select pg_temp.as_user(pg_temp.g('T2')); set local role authenticated;
insert into r select (select count(*) from review_bank_brought) = 0, 'outra professora não lê';
reset role;
select pg_temp.as_user(pg_temp.g('A')); set local role authenticated;
insert into r select (select count(*) from review_bank_brought) = 0, 'a aluna não lê a tabela direto';
do $$ begin begin insert into review_bank_brought(item_id, student_id, teacher_id, bank_student_id, language_app_key, seen_before)
  values ('cccccccc-1840-0000-0000-000000000002', '97000000-0000-0000-0000-0000000000b1', '97000000-0000-0000-0000-0000000000a1', 'bbbbbbbb-1840-0000-0000-000000000002', 'frances', 3);
  insert into r values (false, 'aluna NÃO deveria inserir direto'); exception when others then insert into r values (true, 'aluna não insere direto'); end; end $$;
reset role;
-- anônimo e função sem login
select pg_temp.as_user(null); set local role anon;
do $$ begin begin perform log_my_bank_brought('[]'::jsonb); insert into r values (false, 'anon NÃO deveria executar'); exception when others then insert into r values (true, 'anon não executa a função'); end; end $$;
reset role;
-- vínculo encerrado: não grava
update teacher_students set status = 'removed' where student_id = pg_temp.g('B')::uuid;
select pg_temp.as_user(pg_temp.g('B')); set local role authenticated;
insert into r select log_my_bank_brought(jsonb_build_array(jsonb_build_object('card_id', pg_temp.g('cB')::bigint, 'seen', 4))) = 0, 'vínculo encerrado não grava';
reset role;
-- excluir a conta apaga
delete from auth.users where id = pg_temp.g('A')::uuid;
insert into r select (select count(*) from review_bank_brought) = 0, 'excluir a conta da aluna apaga as linhas';

select case when ok then 'ok   ' else 'FALHA' end || ' ' || name from r;
select 'RESULTADO ' || count(*) filter (where ok) || '/' || count(*) from r;
rollback;
