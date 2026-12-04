-- Dados inventados (nenhum aluno real). Professora T; alunos: Ana (com chave), Beto (sem chave, casa pelo nome, itens da rotina do site),
-- Caio (no site sem itens) e Duda (não existe no site).
insert into auth.users(id, email) values ('97000000-0000-0000-0000-0000000000a1','tart@x.invalid'), ('97000000-0000-0000-0000-0000000000b1','aart@x.invalid');
insert into review_bank_students (id, teacher_id, name, language_app_key, reference_language, status, import_key) values
 ('97000000-0000-0000-0000-00000000aa01','97000000-0000-0000-0000-0000000000a1','Ana','portugues','en','ativo','ana'),
 ('97000000-0000-0000-0000-00000000aa02','97000000-0000-0000-0000-0000000000a1','Beto','portugues','en','ativo',null),
 ('97000000-0000-0000-0000-00000000aa03','97000000-0000-0000-0000-0000000000a1','Caio','portugues','en','ativo',null);
insert into review_bank_items (teacher_id, bank_student_id, language_app_key, import_key, item_type, question, answer, status, class_date, level, due_date, last_review_date, last_result) values
 -- Ana: a1 igual; a2 com texto e status diferentes; a3 com progresso mais novo no artifact; a4 com progresso mais novo NO SITE
 ('97000000-0000-0000-0000-0000000000a1','97000000-0000-0000-0000-00000000aa01','portugues','a1','vocabulario','dog','cachorro','aprovado','2026-10-01',0,'2026-10-01',null,null),
 ('97000000-0000-0000-0000-0000000000a1','97000000-0000-0000-0000-00000000aa01','portugues','a2','vocabulario','cat','gato','pendente','2026-10-01',0,'2026-10-01',null,null),
 ('97000000-0000-0000-0000-0000000000a1','97000000-0000-0000-0000-00000000aa01','portugues','a3','vocabulario','house','casa','aprovado','2026-10-01',1,'2026-10-02','2026-10-01','acertou'),
 ('97000000-0000-0000-0000-0000000000a1','97000000-0000-0000-0000-00000000aa01','portugues','a4','vocabulario','car','carro','aprovado','2026-10-01',3,'2026-12-10','2026-12-03','acertou'),
 -- Beto: itens da rotina do site (ag-...): um casa por siteKey, um só do site com parecido (cortar), um só do site sem par (fica)
 ('97000000-0000-0000-0000-0000000000a1','97000000-0000-0000-0000-00000000aa02','portugues','ag-casa','vocabulario','to go','ir','aprovado','2026-11-01',0,'2026-11-01',null,null),
 ('97000000-0000-0000-0000-0000000000a1','97000000-0000-0000-0000-00000000aa02','portugues','ag-so-site-parecido','vocabulario','accent','sotaque','aprovado','2026-11-01',0,'2026-11-01',null,null),
 ('97000000-0000-0000-0000-0000000000a1','97000000-0000-0000-0000-00000000aa02','portugues','ag-so-site-sem-par','vocabulario','frog','rã','aprovado','2026-11-01',0,'2026-11-01',null,null);
-- uma resposta antiga importada em outubro (não pode sumir)
insert into review_bank_reviews (item_id, teacher_id, bank_student_id, student_id, language_app_key, outcome, source, created_at, applied_at)
select id, teacher_id, bank_student_id, null, 'portugues', 'acertou', 'importado', '2026-10-01T12:00:00Z', '2026-10-01T12:00:00Z' from review_bank_items where import_key = 'a3';
