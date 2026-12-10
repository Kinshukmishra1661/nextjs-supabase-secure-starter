-- Projects shared between members, with tasks. RLS on every table.

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (project_id, user_id)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  done boolean not null default false,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);

create index on public.projects (owner_id);
create index on public.project_members (user_id);
create index on public.tasks (project_id);

-- Projects the caller owns or is a member of. SECURITY DEFINER so policies can
-- use it without recursing into each other's RLS; search_path pinned.
create function public.user_project_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select id from public.projects where owner_id = (select auth.uid())
  union
  select project_id from public.project_members where user_id = (select auth.uid())
$$;
revoke execute on function public.user_project_ids() from anon, public;
grant execute on function public.user_project_ids() to authenticated;

alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.tasks enable row level security;

-- projects
create policy "read my projects" on public.projects for select to authenticated
  using (id in (select public.user_project_ids()));
create policy "create my projects" on public.projects for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "owner renames" on public.projects for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "owner deletes" on public.projects for delete to authenticated
  using (owner_id = (select auth.uid()));

-- members: visible to everyone in the project; only the owner adds or removes
create policy "read members" on public.project_members for select to authenticated
  using (project_id in (select public.user_project_ids()));
create policy "owner adds members" on public.project_members for insert to authenticated
  with check (exists (select 1 from public.projects p
                      where p.id = project_id and p.owner_id = (select auth.uid())));
create policy "owner removes members" on public.project_members for delete to authenticated
  using (exists (select 1 from public.projects p
                 where p.id = project_id and p.owner_id = (select auth.uid())));

-- tasks: anyone in the project reads, adds and ticks; only as themselves
create policy "read tasks" on public.tasks for select to authenticated
  using (project_id in (select public.user_project_ids()));
create policy "add tasks" on public.tasks for insert to authenticated
  with check (project_id in (select public.user_project_ids()) and created_by = (select auth.uid()));
create policy "update tasks" on public.tasks for update to authenticated
  using (project_id in (select public.user_project_ids()))
  with check (project_id in (select public.user_project_ids()));

-- The browser never needs anon access to these tables.
revoke all on public.projects, public.project_members, public.tasks from anon;

-- Members may rename or tick tasks, nothing else.
revoke update on public.tasks from authenticated;
grant update (title, done) on public.tasks to authenticated;
