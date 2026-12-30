-- 189 (revisão diária de 2026-12-29, P-234): aula guardada (sem conta e sem turma, só com a ficha do Banco; 138) fica editável em
-- QUALQUER ficha da professora sem conta, arquivada ou ativa. Antes só a ficha arquivada: depois de "Juntar" uma ficha arquivada com
-- aulas numa ficha ativa sem conta (sugestão padrão da tela de repetidos), as aulas ficavam travadas. Quando a ficha ganha conta, a aula
-- passa para a conta (188). Nenhum dado muda ao aplicar (na produção, as 125 aulas guardadas são de fichas arquivadas, 2026-12-29).
-- Base: a regra da 138 (igual no Staging e na produção, conferida por hash em 2026-12-30); só sai o "b.status = 'arquivado'".

alter policy teacher_class_logs_teacher_all on public.teacher_class_logs to authenticated
  using (auth.uid() = teacher_id and public.is_teacher())
  with check (auth.uid() = teacher_id and public.is_teacher()
              and (
                (student_id is not null and (
                   exists (select 1 from public.teacher_students ts where ts.teacher_id = auth.uid()
                     and ts.student_id = teacher_class_logs.student_id and ts.language_app_key = teacher_class_logs.language_app_key)
                   or exists (select 1 from public.review_bank_students b where b.teacher_id = auth.uid()
                     and b.linked_student_id = teacher_class_logs.student_id and b.language_app_key = teacher_class_logs.language_app_key)))
                or (classroom_id is not null and public._teacher_owns_classroom(teacher_class_logs.classroom_id, teacher_class_logs.language_app_key))
                or (student_id is null and classroom_id is null and bank_student_id is not null
                    and exists (select 1 from public.review_bank_students b where b.id = teacher_class_logs.bank_student_id
                                 and b.teacher_id = auth.uid() and b.linked_student_id is null
                                 and b.language_app_key = teacher_class_logs.language_app_key))
              )
              and (attendance_label_id is null or exists (select 1 from public.class_attendance_labels a
                     where a.id = teacher_class_logs.attendance_label_id and a.teacher_id = auth.uid())));
