delete from teacher_class_logs where teacher_id = '18200000-0000-0000-0000-0000000000a1';
delete from google_calendar_events where user_id = '18200000-0000-0000-0000-0000000000a1';
delete from google_calendar_sources where user_id = '18200000-0000-0000-0000-0000000000a1';
delete from google_calendar_connections where user_id = '18200000-0000-0000-0000-0000000000a1';
delete from teacher_students where teacher_id = '18200000-0000-0000-0000-0000000000a1';
delete from account_roles where user_id = '18200000-0000-0000-0000-0000000000a1';
delete from profiles where user_id in ('18200000-0000-0000-0000-0000000000a1','18200000-0000-0000-0000-0000000000b1');
delete from auth.users where id in ('18200000-0000-0000-0000-0000000000a1','18200000-0000-0000-0000-0000000000b1');
