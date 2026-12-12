insert into auth.users(id, email) values ('18200000-0000-0000-0000-0000000000a1','t182@x.invalid'), ('18200000-0000-0000-0000-0000000000b1','teo182@x.invalid');
insert into profiles(user_id, display_name) values ('18200000-0000-0000-0000-0000000000a1','Prof'), ('18200000-0000-0000-0000-0000000000b1','Teo') on conflict (user_id) do nothing;
insert into account_roles(user_id, role) values ('18200000-0000-0000-0000-0000000000a1','teacher');
insert into teacher_students(teacher_id, student_id, language_app_key, status) values ('18200000-0000-0000-0000-0000000000a1','18200000-0000-0000-0000-0000000000b1','portugues','active');
set role service_role;
select gcal_save_connection('18200000-0000-0000-0000-0000000000a1', 'p@gmail.invalid', 'rf', 'calendar.readonly', '[{"id":"a@x","summary":"A","primary":false},{"id":"b@x","summary":"B","primary":true}]');
reset role;
update google_calendar_sources set enabled = true, mode = 'all' where user_id = '18200000-0000-0000-0000-0000000000a1';
