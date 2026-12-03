-- 112 (agendamento único do Banco: Modo aula em FSRS + estudo em casa). Transação + ROLLBACK, Postgres local.
begin;
create temp table r(ok boolean, name text) on commit drop;
grant all on r to public;
create temp table v(k text primary key, val text) on commit drop;
grant all on v to public;
create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', coalesce(u, ''), true);
      perform set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true); end $$;
grant execute on function pg_temp.as_user(text) to public;
create or replace function pg_temp.try(q text) returns text language plpgsql as $$
begin execute q; return 'ok'; exception when others then return coalesce(nullif(sqlerrm, ''), sqlstate); end $$;
grant execute on function pg_temp.try(text) to public;
create or replace function pg_temp.g(key text) returns text language sql as $$ select val from v where k = key $$;
grant execute on function pg_temp.g(text) to public;
create or replace function pg_temp.sq(q text) returns text language plpgsql security definer as $$
declare v text; begin execute q into v; return v; end $$;
grant execute on function pg_temp.sq(text) to public;

insert into auth.users(id, email) values
 ('96000000-0000-0000-0000-0000000000a1','t112@x.invalid'),
 ('96000000-0000-0000-0000-0000000000b1','a112@x.invalid'), ('96000000-0000-0000-0000-0000000000b2','b112@x.invalid'),
 ('96000000-0000-0000-0000-0000000000b3','c112@x.invalid');
insert into profiles(user_id, display_name) values
 ('96000000-0000-0000-0000-0000000000a1','Tereza'), ('96000000-0000-0000-0000-0000000000b1','Ana'),
 ('96000000-0000-0000-0000-0000000000b2','Bia'), ('96000000-0000-0000-0000-0000000000b3','Caio')
 on conflict (user_id) do update set display_name = excluded.display_name;
insert into account_roles(user_id, role) values ('96000000-0000-0000-0000-0000000000a1','teacher');
insert into teacher_students(teacher_id, student_id, language_app_key, status) values
 ('96000000-0000-0000-0000-0000000000a1','96000000-0000-0000-0000-0000000000b1','frances','active'),
 ('96000000-0000-0000-0000-0000000000a1','96000000-0000-0000-0000-0000000000b2','frances','active'),
 ('96000000-0000-0000-0000-0000000000a1','96000000-0000-0000-0000-0000000000b3','frances','active');
insert into v values ('T','96000000-0000-0000-0000-0000000000a1'), ('A','96000000-0000-0000-0000-0000000000b1'),
 ('B','96000000-0000-0000-0000-0000000000b2'), ('C','96000000-0000-0000-0000-0000000000b3'),
 ('S1','bbbbbbbb-1120-0000-0000-000000000001'), ('S2','bbbbbbbb-1120-0000-0000-000000000002'),
 ('i1','cccccccc-1120-0000-0000-000000000001'), ('i2','cccccccc-1120-0000-0000-000000000002');

-- S1: turma (Ana e Bia); S2: Caio sozinho (conta individual)
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
insert into v select 'K', mural_save_classroom('frances', null, 'Ana e Bia') ->> 'id';
select mural_set_classroom_members(pg_temp.g('K')::bigint, array[pg_temp.g('A'), pg_temp.g('B')]::uuid[]);
insert into review_bank_students(id, teacher_id, name, language_app_key, reference_language) values
 (pg_temp.g('S1')::uuid, pg_temp.g('T')::uuid, 'Ana e Bia', 'frances', 'pt'),
 (pg_temp.g('S2')::uuid, pg_temp.g('T')::uuid, 'Caio sozinho', 'frances', 'pt');
insert into review_bank_items(id, teacher_id, bank_student_id, language_app_key, item_type, question, answer) values
 (pg_temp.g('i1')::uuid, pg_temp.g('T')::uuid, pg_temp.g('S1')::uuid, 'frances', 'vocabulario', 'mercado', 'le marché'),
 (pg_temp.g('i2')::uuid, pg_temp.g('T')::uuid, pg_temp.g('S2')::uuid, 'frances', 'vocabulario', 'queijo', 'le fromage');
select link_review_bank_classroom(pg_temp.g('S1')::uuid, pg_temp.g('K')::bigint);
select link_review_bank_student(pg_temp.g('S2')::uuid, pg_temp.g('C')::uuid);
select approve_review_bank_item(pg_temp.g('i1')::uuid, 'mercado', 'le marché', '[{"id":"f1"}]'::jsonb, 'normal', '{}', null);
insert into v select 'cC', approve_review_bank_item(pg_temp.g('i2')::uuid, 'queijo', 'le fromage', '[{"id":"f1"}]'::jsonb, 'normal', '{}', null)::text;
reset role;
update classroom_members set added_at = now() - interval '2 hours' where classroom_id = pg_temp.g('K')::bigint;
insert into v select 'cA', id::text from teacher_flashcards where bank_item_id = pg_temp.g('i1')::uuid and student_id = pg_temp.g('A')::uuid;
insert into v select 'cB', id::text from teacher_flashcards where bank_item_id = pg_temp.g('i1')::uuid and student_id = pg_temp.g('B')::uuid;

-- ===== Estudo em casa: conta individual (Caio) =====
select pg_temp.as_user(pg_temp.g('C')); set local role authenticated;
insert into r select log_my_bank_review(pg_temp.g('cC')::bigint, 2, true,
  jsonb_build_object('stability', 4.5, 'difficulty', 5.1, 'state', 'review', 'lastReview', 1760000000000, 'due', 1760400000000,
                     'reps', 3, 'lapses', 0, 'interval', 4, 'fsrsReps', 3, 'fsrsLapses', 0, 'lixo', 'x')), 'Caio registra "Bom" digitado em casa';
reset role;
insert into r select pg_temp.sq(format($q$select (outcome = 'acertou' and grade = 2 and typed and via = 'casa' and applied_at is not null and source = 'modo_aula')::text
  from review_bank_reviews where item_id = %L and student_id = %L$q$, pg_temp.g('i2'), pg_temp.g('C'))) = 'true', 'linha da resposta: outcome, nota, digitado, via casa, já aplicada';
insert into r select pg_temp.sq(format($q$select ((fsrs ->> 'stability')::numeric = 4.5 and fsrs ->> 'state' = 'review' and not (fsrs ? 'lixo')
  and last_result = 'acertou' and last_source = 'casa' and last_review_date is not null and due_date is not null)::text from review_bank_items where id = %L$q$, pg_temp.g('i2'))) = 'true',
  'item de conta individual espelha o FSRS (só campos conhecidos), resultado, origem e data';
insert into r select pg_temp.sq(format('select (due_date = (to_timestamp(1760400000) at time zone ''America/Sao_Paulo'')::date)::text from review_bank_items where id = %L', pg_temp.g('i2'))) = 'true', 'due_date vem do due do FSRS (fuso de São Paulo)';
select pg_temp.as_user(pg_temp.g('C')); set local role authenticated;
insert into r select log_my_bank_review(pg_temp.g('cC')::bigint, 0, false, jsonb_build_object('state', 'relearning', 'due', 1760500000000)), 'Errei em casa';
insert into r select pg_temp.sq(format('select last_result from review_bank_items where id = %L', pg_temp.g('i2'))) = 'errou', 'último resultado vira errou';
insert into r select log_my_bank_review(pg_temp.g('cC')::bigint, null, false, jsonb_build_object('state', 'review', 'due', 1760600000000)), 'grade null só espelha';
reset role;
insert into r select pg_temp.sq(format('select count(*)::text from review_bank_reviews where item_id = %L', pg_temp.g('i2'))) = '2', 'grade null não cria linha de resposta';
insert into r select pg_temp.sq(format('select (fsrs ->> ''state'' = ''review'' and last_result = ''errou'')::text from review_bank_items where id = %L', pg_temp.g('i2'))) = 'true', 'grade null atualiza o estado mas mantém o último resultado';
select pg_temp.as_user(pg_temp.g('C')); set local role authenticated;
insert into r select pg_temp.try(format('select log_my_bank_review(%s, 4, false, null)', pg_temp.g('cC'))) = 'grade_invalido', 'nota inválida é recusada';
insert into r select log_my_bank_review(pg_temp.g('cC')::bigint, 2, false, '{"stability":"abc","due":"x"}'::jsonb), 'FSRS malformado não derruba o registro';
reset role;
insert into r select pg_temp.sq(format('select count(*)::text from review_bank_reviews where item_id = %L', pg_temp.g('i2'))) = '3', 'linha gravada mesmo com FSRS malformado';

-- ===== Segurança =====
select pg_temp.as_user(pg_temp.g('A')); set local role authenticated;
insert into r select log_my_bank_review(pg_temp.g('cC')::bigint, 2, false, null) = false, 'cartão de outro aluno: false';
insert into r select log_my_bank_review(999999999, 2, false, null) = false, 'cartão inexistente: false';
reset role;
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
insert into r select log_my_bank_review(pg_temp.g('cC')::bigint, 2, false, null) = false, 'professora chamando: false';
reset role;
set local role anon;
insert into r select pg_temp.try('select log_my_bank_review(1, 2, false, null)') <> 'ok'
  and pg_temp.try('select get_my_pending_bank_grades(''frances'')') <> 'ok', 'anon não executa';
reset role;

-- ===== Turma: estudo em casa vira linha, mas não mexe no item nem vaza =====
select pg_temp.as_user(pg_temp.g('A')); set local role authenticated;
insert into r select log_my_bank_review(pg_temp.g('cA')::bigint, 3, true, jsonb_build_object('state', 'review', 'due', 1760400000000)), 'Ana (turma) registra "Fácil" em casa';
reset role;
insert into r select pg_temp.sq(format('select (fsrs is null and last_source is null and last_result is null)::text from review_bank_items where id = %L', pg_temp.g('i1'))) = 'true', 'item da turma não é alterado pelo estudo individual';
insert into r select pg_temp.sq(format('select (grade = 3 and via = ''casa'' and student_id = %L)::text from review_bank_reviews where item_id = %L', pg_temp.g('A'), pg_temp.g('i1'))) = 'true', 'linha da Ana guardada para as estatísticas';
select pg_temp.as_user(pg_temp.g('B')); set local role authenticated;
insert into r select (select count(*) from get_my_pending_bank_reviews('frances')) = 0 and (select count(*) from get_my_pending_bank_grades('frances')) = 0, 'estudo da Ana em casa não vira "resposta da aula" da Bia';
reset role;

-- ===== Modo aula: nota 0..3 chega aos alunos; ack some =====
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
insert into review_bank_reviews(id, item_id, teacher_id, bank_student_id, language_app_key, outcome, grade, source) values
 ('dddddddd-1120-0000-0000-000000000001', pg_temp.g('i1')::uuid, pg_temp.g('T')::uuid, pg_temp.g('S1')::uuid, 'frances', 'acertou', 3, 'modo_aula');
reset role;
select pg_temp.as_user(pg_temp.g('B')); set local role authenticated;
insert into r select (select count(*) = 1 and min(grade) = 3 and min(teacher_flashcard_id) = pg_temp.g('cB')::bigint from get_my_pending_bank_grades('frances')), 'Bia recebe a nota 3 da aula no cartão dela';
insert into r select (select count(*) = 1 from get_my_pending_bank_reviews('frances')), 'função antiga continua devolvendo a resposta da aula';
insert into r select ack_my_bank_reviews(array['dddddddd-1120-0000-0000-000000000001']::uuid[]) = 1, 'Bia confirma';
insert into r select (select count(*) from get_my_pending_bank_grades('frances')) = 0, 'confirmada some da lista com nota';
reset role;
select pg_temp.as_user(pg_temp.g('A')); set local role authenticated;
insert into r select (select count(*) from get_my_pending_bank_grades('frances')) = 1, 'a da Ana continua pendente';
reset role;


-- ===== 127: correção da nota em casa (troca a resposta de hoje, não soma) =====
select pg_temp.as_user(pg_temp.g('C')); set local role authenticated;
select log_my_bank_review(pg_temp.g('cC')::bigint, 2, false, jsonb_build_object('state', 'review', 'due', 1760400000000));
insert into r select correct_my_bank_review(pg_temp.g('cC')::bigint, 0, false, jsonb_build_object('state', 'relearning', 'due', 1760500000000)), '127: corrigir devolve true';
reset role;
insert into r select pg_temp.sq(format($q$select (count(*) filter (where grade = 0) >= 1)::text from review_bank_reviews where item_id = %L and student_id = %L and via = 'casa'$q$, pg_temp.g('i2'), pg_temp.g('C'))) = 'true', '127: a nota corrigida (Errei) foi registrada';
insert into r select pg_temp.sq(format($q$select (last_result = 'errou' and fsrs ->> 'state' = 'relearning')::text from review_bank_items where id = %L$q$, pg_temp.g('i2'))) = 'true', '127: o item espelha a nota corrigida';
create temp table c127(n bigint) on commit drop; grant all on c127 to public;
insert into c127 select count(*) from review_bank_reviews where item_id = pg_temp.g('i2')::uuid and student_id = pg_temp.g('C')::uuid and via = 'casa';
select pg_temp.as_user(pg_temp.g('C')); set local role authenticated;
select correct_my_bank_review(pg_temp.g('cC')::bigint, 3, false, jsonb_build_object('state', 'review', 'due', 1760900000000));
reset role;
insert into r select (select count(*) from review_bank_reviews where item_id = pg_temp.g('i2')::uuid and student_id = pg_temp.g('C')::uuid and via = 'casa') = (select n from c127), '127: corrigir de novo troca a linha (o total de respostas não cresce)';
select pg_temp.as_user(pg_temp.g('A')); set local role authenticated;
insert into r select correct_my_bank_review(pg_temp.g('cC')::bigint, 1, false, null) = false, '127: cartão de outro aluno: false e nada é apagado';
reset role;
insert into r select (select count(*) from review_bank_reviews where item_id = pg_temp.g('i2')::uuid and student_id = pg_temp.g('C')::uuid and via = 'casa') = (select n from c127), '127: nada foi apagado do outro aluno';
select pg_temp.as_user(pg_temp.g('C')); set local role authenticated;
insert into r select pg_temp.try('select correct_my_bank_review(' || pg_temp.g('cC') || ', 9, false, null)') like '%grade_invalido%', '127: nota inválida é recusada';
reset role;

-- ===== 143: texto digitado só no erro de cartão de digitar; 180 dias; só a professora lê =====
create temp table c143(id uuid, txt text, grade smallint) on commit drop; grant all on c143 to public;
create or replace function pg_temp.last143() returns c143 language sql security definer as $$
  select id, typed_text, grade from review_bank_reviews where student_id = '96000000-0000-0000-0000-0000000000b3' and via = 'casa' order by created_at desc, id desc limit 1 $$;
grant execute on function pg_temp.last143() to public;
-- Na mesma transação todas as linhas têm o mesmo created_at: limpar as do Caio antes de cada caso deixa só a linha do caso.
create or replace function pg_temp.clr143() returns void language sql security definer as $$
  delete from review_bank_reviews where student_id = '96000000-0000-0000-0000-0000000000b3' and via = 'casa' $$;
grant execute on function pg_temp.clr143() to public;
select pg_temp.as_user(pg_temp.g('C')); set local role authenticated;
select pg_temp.clr143();
insert into r select log_my_bank_review(pg_temp.g('cC')::bigint, 0, true, null, '  Je n’ai besoin de payer.  '), '143: Errei digitado com texto devolve true';
insert into r select (pg_temp.last143()).txt = 'Je n’ai besoin de payer.', '143: erro digitado guarda o texto (sem espaços nas pontas)';
select pg_temp.clr143();
select log_my_bank_review(pg_temp.g('cC')::bigint, 0, false, null, 'texto de cartão de virar');
insert into r select (pg_temp.last143()).txt is null, '143: cartão que não é de digitar não guarda texto';
select pg_temp.clr143();
select log_my_bank_review(pg_temp.g('cC')::bigint, 2, true, null, 'acertei');
insert into r select (pg_temp.last143()).txt is null and (pg_temp.last143()).grade = 2, '143: acerto não guarda texto';
select pg_temp.clr143();
select log_my_bank_review(pg_temp.g('cC')::bigint, 1, true, null, 'quase');
insert into r select (pg_temp.last143()).txt is null, '143: Difícil/quase não guarda texto';
select pg_temp.clr143();
select log_my_bank_review(pg_temp.g('cC')::bigint, 0, true, null, repeat('a', 400));
insert into r select char_length((pg_temp.last143()).txt) = 300, '143: texto longo é cortado em 300';
select pg_temp.clr143();
select log_my_bank_review(pg_temp.g('cC')::bigint, 0, true, null, '   ');
insert into r select (pg_temp.last143()).txt is null, '143: só espaços vira nulo';
select pg_temp.clr143();
insert into r select log_my_bank_review(pg_temp.g('cC')::bigint, 0, true, null), '143: a função de 4 parâmetros continua funcionando';
insert into r select (pg_temp.last143()).txt is null and (pg_temp.last143()).grade = 0, '143: 4 parâmetros grava sem texto';
-- correção: errou digitando, depois corrigiu para Bom: a linha é trocada e o texto some
select pg_temp.clr143();
select log_my_bank_review(pg_temp.g('cC')::bigint, 0, true, null, 'errado de propósito');
insert into r select correct_my_bank_review(pg_temp.g('cC')::bigint, 2, true, null, 'errado de propósito'), '143: corrigir (5 parâmetros) devolve true';
insert into r select (pg_temp.last143()).txt is null and (pg_temp.last143()).grade = 2, '143: corrigido para Bom não guarda texto';
insert into r select correct_my_bank_review(pg_temp.g('cC')::bigint, 0, true, null, 'agora sim errei'), '143: corrigir para Errei';
insert into r select (pg_temp.last143()).txt = 'agora sim errei', '143: corrigido para Errei guarda o texto novo';
-- a aluna não lê as respostas (nem as próprias)
insert into r select (select count(*) from review_bank_reviews) = 0, '143: aluna não lê review_bank_reviews';
insert into r select pg_temp.try('select purge_old_bank_typed_text()') <> 'ok', '143: aluna não roda a limpeza';
reset role;
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
insert into r select (select count(*) from review_bank_reviews where typed_text = 'agora sim errei') = 1, '143: a professora lê o texto';
reset role;
set local role anon;
insert into r select pg_temp.try('select log_my_bank_review(1, 0, true, null, ''x'')') <> 'ok'
  and pg_temp.try('select correct_my_bank_review(1, 0, true, null, ''x'')') <> 'ok', '143: anon não executa as versões novas';
reset role;
-- 180 dias: a limpeza apaga só o texto antigo; a linha fica
insert into c143 select (pg_temp.last143()).id, null, null;
update review_bank_reviews set created_at = now() - interval '181 days' where id = (select id from c143);
select pg_temp.as_user(pg_temp.g('C')); set local role authenticated;
select log_my_bank_review(pg_temp.g('cC')::bigint, 0, true, null, 'recente');
reset role;
insert into r select purge_old_bank_typed_text() >= 1, '143: a limpeza apaga pelo menos o texto vencido';
insert into r select (select typed_text is null and grade = 0 from review_bank_reviews where id = (select id from c143)), '143: texto com mais de 180 dias apagado, linha mantida';
insert into r select (select count(*) = 1 from review_bank_reviews where typed_text = 'recente'), '143: texto recente fica';
insert into r select pg_temp.try('insert into review_bank_reviews(item_id, teacher_id, bank_student_id, language_app_key, outcome, source, typed_text) select item_id, teacher_id, bank_student_id, language_app_key, outcome, source, repeat(''b'', 301) from review_bank_reviews limit 1') like '%typed_text_len%', '143: o banco recusa texto com mais de 300';

-- ===== 166: get_my_bank_item_keys (Trazer meu progresso) =====
select pg_temp.as_user(pg_temp.g('C')); set local role authenticated;
insert into r select (select count(*) from get_my_bank_item_keys('frances')) >= 1
  and exists (select 1 from get_my_bank_item_keys('frances') where teacher_flashcard_id = pg_temp.g('cC')::bigint), '166: Caio vê o cartão dele (id, chave, pergunta e resposta do item)';
insert into r select (select count(*) from get_my_bank_item_keys('portugues')) = 0, '166: outro idioma volta vazio';
reset role;
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
insert into r select (select count(*) from get_my_bank_item_keys('frances')) = 0, '166: professora não tem cartão como aluna: vazio';
reset role;
set local role anon;
insert into r select pg_temp.try('select get_my_bank_item_keys(''frances'')') <> 'ok', '166: anon não executa';
reset role;

-- ===== 167: get_my_bank_card_class_state (o cartão nasce com o progresso da aula) =====
-- Caio (conta individual, S2): o item dele já tem estado (fsrs e escada) das respostas acima.
select pg_temp.as_user(pg_temp.g('C')); set local role authenticated;
insert into r select exists (select 1 from get_my_bank_card_class_state('frances') where teacher_flashcard_id = pg_temp.g('cC')::bigint
  and fsrs ->> 'state' = 'review' and last_result = 'errou'), '167: Caio recebe o estado do item do cartão dele (fsrs e último resultado)';
insert into r select (select count(*) from get_my_bank_card_class_state('portugues')) = 0, '167: outro idioma volta vazio';
reset role;
-- Ana é de TURMA (S1): o estado do item é da turma inteira, não vai para o cartão dela.
select pg_temp.as_user(pg_temp.g('A')); set local role authenticated;
insert into r select (select count(*) from get_my_bank_card_class_state('frances')) = 0, '167: aluna de turma não recebe o estado do item da turma';
reset role;
select pg_temp.as_user(pg_temp.g('T')); set local role authenticated;
insert into r select (select count(*) from get_my_bank_card_class_state('frances')) = 0, '167: professora não tem cartão como aluna: vazio';
reset role;
set local role anon;
insert into r select pg_temp.try('select get_my_bank_card_class_state(''frances'')') <> 'ok', '167: anon não executa';
reset role;
-- Só leitura: nada muda no banco ao chamar.
insert into v select 'h167', pg_temp.sq('select md5(string_agg(i.id::text || coalesce(i.fsrs::text, '''') || i.level || coalesce(i.due_date::text, ''''), '','' order by i.id)) from review_bank_items i');
select pg_temp.as_user(pg_temp.g('C')); set local role authenticated;
select count(*) from get_my_bank_card_class_state('frances');
reset role;
insert into r select pg_temp.sq('select md5(string_agg(i.id::text || coalesce(i.fsrs::text, '''') || i.level || coalesce(i.due_date::text, ''''), '','' order by i.id)) from review_bank_items i') = pg_temp.g('h167'), '167: chamar não altera nenhum item (hash igual)';

-- ===== Vínculo inativo =====
update teacher_students set status = 'removed' where teacher_id = pg_temp.g('T')::uuid and student_id = pg_temp.g('C')::uuid;
select pg_temp.as_user(pg_temp.g('C')); set local role authenticated;
insert into r select log_my_bank_review(pg_temp.g('cC')::bigint, 2, false, null) = false, 'sem vínculo ativo: false';
insert into r select (select count(*) from get_my_bank_item_keys('frances')) = 0, '166: sem vínculo ativo, nada volta';
insert into r select (select count(*) from get_my_bank_card_class_state('frances')) = 0, '167: sem vínculo ativo, nada volta';
reset role;

select (case when ok then 'ok|' else 'FALHA|' end) || name from r;
select 'RESULTADO 112 ' || count(*) filter (where ok) || '/' || count(*) from r;
rollback;
