-- Duty Roster 2027 — Supabase Schema, Row-Level Security & Realtime
-- Paste this entire script into Supabase Dashboard -> SQL Editor -> Run.
-- 100% compatible with the Supabase Free Tier (no credit card required).

create extension if not exists pgcrypto;

-- 1. Profiles (display name & avatar color shown to friends in shared groups)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'User',
  color text not null default '#1D4ED8',
  updated_at timestamptz not null default now()
);

-- 2. Personal duty code presets (private to owner)
create table if not exists public.user_presets (
  user_id uuid primary key references auth.users (id) on delete cascade,
  presets jsonb not null default '[]'::jsonb,
  hidden_official_holidays jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- 3. Personal custom holidays (private to owner)
create table if not exists public.user_holidays (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  name text not null check (char_length(name) between 1 and 80),
  note text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists idx_user_holidays_user_date on public.user_holidays (user_id, date);

-- 4. One personal duty record per user per day (AM / PM / N + Remarks)
create table if not exists public.duties (
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  am_code text not null default '' check (char_length(am_code) <= 12),
  am_text text not null default '' check (char_length(am_text) <= 80),
  pm_code text not null default '' check (char_length(pm_code) <= 12),
  pm_text text not null default '' check (char_length(pm_text) <= 80),
  n_code text not null default '' check (char_length(n_code) <= 12),
  n_text text not null default '' check (char_length(n_text) <= 80),
  remarks text not null default '' check (char_length(remarks) <= 500),
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);
create index if not exists idx_duties_date on public.duties (date);

-- 5. Friend groups (each with a unique invite code)
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  description text not null default '' check (char_length(description) <= 200),
  invite_code text not null unique,
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 6. Group memberships (controls whether user shares their single personal duty list)
create table if not exists public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  share_schedule boolean not null default true,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index if not exists idx_group_members_user on public.group_members (user_id);

-- Helper functions (SECURITY DEFINER avoids recursive RLS policies)
create or replace function public.is_group_member(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members gm
    where gm.group_id = p_group_id
      and gm.user_id = auth.uid()
  );
$$;

create or replace function public.shares_group_with(p_target_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members gm_target
    join public.group_members gm_viewer
      on gm_viewer.group_id = gm_target.group_id
    where gm_target.user_id = p_target_user
      and gm_target.share_schedule = true
      and gm_viewer.user_id = auth.uid()
  );
$$;

create or replace function public.shares_any_group_member(p_target_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members gm_target
    join public.group_members gm_viewer
      on gm_viewer.group_id = gm_target.group_id
    where gm_target.user_id = p_target_user
      and gm_viewer.user_id = auth.uid()
  );
$$;

-- Helper: generate a clean 10-character uppercase/lowercase invite code
create or replace function public.generate_invite_code()
returns text
language sql
volatile
as $$
  select lower(substr(encode(gen_random_bytes(8), 'hex'), 1, 10));
$$;

-- Auto-create profile row on new user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  fallback_name text;
begin
  fallback_name := coalesce(
    nullif(new.raw_user_meta_data ->> 'display_name', ''),
    nullif(split_part(new.email, '@', 1), ''),
    'Member'
  );
  insert into public.profiles (id, display_name)
  values (new.id, fallback_name)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Enable Row-Level Security on every table
alter table public.profiles enable row level security;
alter table public.user_presets enable row level security;
alter table public.user_holidays enable row level security;
alter table public.duties enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;

-- Profiles policies
drop policy if exists "profiles_select_self_or_group" on public.profiles;
create policy "profiles_select_self_or_group"
  on public.profiles for select
  using (auth.uid() = id or public.shares_any_group_member(id));

drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- User presets policies (strictly private)
drop policy if exists "user_presets_owner_all" on public.user_presets;
create policy "user_presets_owner_all"
  on public.user_presets for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- User holidays policies (strictly private)
drop policy if exists "user_holidays_owner_all" on public.user_holidays;
create policy "user_holidays_owner_all"
  on public.user_holidays for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Duties policies: view self or groupmates who opted to share; EDIT ONLY SELF
drop policy if exists "duties_select_self_or_shared_group" on public.duties;
create policy "duties_select_self_or_shared_group"
  on public.duties for select
  using (auth.uid() = user_id or public.shares_group_with(user_id));

drop policy if exists "duties_insert_self" on public.duties;
create policy "duties_insert_self"
  on public.duties for insert
  with check (auth.uid() = user_id);

drop policy if exists "duties_update_self" on public.duties;
create policy "duties_update_self"
  on public.duties for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "duties_delete_self" on public.duties;
create policy "duties_delete_self"
  on public.duties for delete
  using (auth.uid() = user_id);

-- Groups policies
drop policy if exists "groups_select_member_or_owner" on public.groups;
create policy "groups_select_member_or_owner"
  on public.groups for select
  using (owner_id = auth.uid() or public.is_group_member(id));

drop policy if exists "groups_insert_owner" on public.groups;
create policy "groups_insert_owner"
  on public.groups for insert
  with check (owner_id = auth.uid());

drop policy if exists "groups_update_owner" on public.groups;
create policy "groups_update_owner"
  on public.groups for update
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "groups_delete_owner" on public.groups;
create policy "groups_delete_owner"
  on public.groups for delete
  using (owner_id = auth.uid());

-- Group members policies
drop policy if exists "group_members_select_same_group" on public.group_members;
create policy "group_members_select_same_group"
  on public.group_members for select
  using (public.is_group_member(group_id) or user_id = auth.uid());

drop policy if exists "group_members_insert_self_owner" on public.group_members;
create policy "group_members_insert_self_owner"
  on public.group_members for insert
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.groups g
      where g.id = group_id and g.owner_id = auth.uid()
    )
  );

drop policy if exists "group_members_update_self" on public.group_members;
create policy "group_members_update_self"
  on public.group_members for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "group_members_delete_self_or_owner" on public.group_members;
create policy "group_members_delete_self_or_owner"
  on public.group_members for delete
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.groups g
      where g.id = group_id and g.owner_id = auth.uid()
    )
  );

-- RPC: Preview a group by unique invite link (does NOT leak duties)
create or replace function public.preview_group_by_invite(p_invite_code text)
returns table (
  id uuid,
  name text,
  description text,
  member_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    g.id,
    g.name,
    g.description,
    (select count(*) from public.group_members gm where gm.group_id = g.id) as member_count
  from public.groups g
  where g.invite_code = lower(trim(p_invite_code))
  limit 1;
$$;

-- RPC: Create a group and automatically add the creator as first member
create or replace function public.create_group_with_member(
  p_name text,
  p_description text default ''
)
returns public.groups
language plpgsql
security definer
set search_path = public
as $$
declare
  v_group public.groups;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  insert into public.groups (name, description, invite_code, owner_id)
  values (
    trim(p_name),
    coalesce(trim(p_description), ''),
    public.generate_invite_code(),
    auth.uid()
  )
  returning * into v_group;

  insert into public.group_members (group_id, user_id, share_schedule)
  values (v_group.id, auth.uid(), true);

  return v_group;
end;
$$;

-- RPC: Join a group via unique invite link
create or replace function public.join_group_by_invite(p_invite_code text)
returns public.groups
language plpgsql
security definer
set search_path = public
as $$
declare
  v_group public.groups;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select * into v_group
  from public.groups g
  where g.invite_code = lower(trim(p_invite_code))
  limit 1;

  if v_group.id is null then
    raise exception 'Group invite link not found or expired';
  end if;

  insert into public.group_members (group_id, user_id, share_schedule)
  values (v_group.id, auth.uid(), true)
  on conflict (group_id, user_id) do nothing;

  return v_group;
end;
$$;

-- RPC: Owner regenerates the unique invite link
create or replace function public.regenerate_group_invite(p_group_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_new_code text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  v_new_code := public.generate_invite_code();

  update public.groups
  set invite_code = v_new_code
  where id = p_group_id and owner_id = auth.uid();

  if not found then
    raise exception 'Only the group owner can regenerate the invite link';
  end if;

  return v_new_code;
end;
$$;

-- Enable live Realtime updates for duties & group memberships
do $$
begin
  alter publication supabase_realtime add table public.duties;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.group_members;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.groups;
exception when duplicate_object then null;
end $$;

grant execute on function public.preview_group_by_invite(text) to anon, authenticated;
grant execute on function public.create_group_with_member(text, text) to authenticated;
grant execute on function public.join_group_by_invite(text) to authenticated;
grant execute on function public.regenerate_group_invite(uuid) to authenticated;
