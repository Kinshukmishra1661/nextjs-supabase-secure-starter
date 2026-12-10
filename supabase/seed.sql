-- Test data for local runs and the RLS checks. Fictional.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'olivia@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'max@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'eve@example.test');

-- Olivia owns "Launch"; Max is a member. Eve owns "Secret plan".
insert into public.projects (id, name, owner_id) values
  ('11111111-0000-0000-0000-000000000001', 'Launch', '00000000-0000-0000-0000-00000000000a'),
  ('22222222-0000-0000-0000-000000000002', 'Secret plan', '00000000-0000-0000-0000-00000000000c');
insert into public.project_members (project_id, user_id) values
  ('11111111-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b');
insert into public.tasks (project_id, title, created_by) values
  ('11111111-0000-0000-0000-000000000001', 'Write release notes', '00000000-0000-0000-0000-00000000000a'),
  ('11111111-0000-0000-0000-000000000001', 'Book the demo', '00000000-0000-0000-0000-00000000000b'),
  ('22222222-0000-0000-0000-000000000002', 'Eve only', '00000000-0000-0000-0000-00000000000c');
