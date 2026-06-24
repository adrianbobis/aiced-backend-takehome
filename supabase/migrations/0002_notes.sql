-- ===========================================================================
-- Tenant-scoped `notes` feature.
--
-- Users may read and create notes only for groups they belong to (memberships).
-- Enforcement lives in RLS policies, not application code.
-- ===========================================================================

create table notes (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null references groups(id) on delete cascade,
  author_id  uuid not null references users(id) on delete cascade,
  body       text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant select, insert on notes to authenticated;

alter table notes enable row level security;

create policy "notes are visible to group members"
  on notes for select
  to authenticated
  using (
    exists (
      select 1
      from memberships
      where memberships.user_id = auth.uid()
        and memberships.group_id = notes.group_id
    )
  );

create policy "group members can create notes"
  on notes for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and exists (
      select 1
      from memberships
      where memberships.user_id = auth.uid()
        and memberships.group_id = notes.group_id
    )
  );
