-- ShowUp V1 Database Schema & Row-Level Security Policies
-- Philosophy: "No pressure, just progress."
-- Minimal, beginner-safe social fitness schema with private squad isolation.

-- Enable pgcrypto for UUIDs if not already enabled
create extension if not exists pgcrypto;

-- 1. Profiles (1:1 with auth.users, supports anonymous authentication)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Friend' check (char_length(trim(display_name)) between 1 and 40),
  avatar_initials text not null default 'F' check (char_length(avatar_initials) between 1 and 2),
  avatar_color text not null default '#B7FF00',
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Fitness Preferences (1:1 with profiles)
create table if not exists public.fitness_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  experience_level text not null default 'beginner'
    check (experience_level in ('just_starting', 'beginner', 'returning', 'consistent')),
  preferred_activity text not null default 'walking'
    check (preferred_activity in ('gym', 'walking', 'home')),
  available_minutes integer not null default 15
    check (available_minutes between 5 and 90),
  weekly_goal_sessions integer not null default 3
    check (weekly_goal_sessions between 1 and 7),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Weekly Goals (supports historical weekly tracking without streak guilt)
create table if not exists public.weekly_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  week_start date not null,
  target_sessions integer not null check (target_sessions between 1 and 7),
  target_minutes integer not null default 60 check (target_minutes between 5 and 600),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, week_start)
);

-- 4. Squads (small private friend groups)
create table if not exists public.squads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 48),
  invite_code text not null unique check (char_length(invite_code) between 6 and 12),
  weekly_goal_sessions integer not null default 12 check (weekly_goal_sessions between 1 and 70),
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 5. Squad Memberships
create table if not exists public.squad_memberships (
  id uuid primary key default gen_random_uuid(),
  squad_id uuid not null references public.squads (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('creator', 'member')),
  joined_at timestamptz not null default now(),
  unique (squad_id, user_id)
);

-- 6. Activity Logs
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  squad_id uuid references public.squads (id) on delete set null,
  activity_type text not null check (activity_type in ('gym', 'walking', 'home', 'stretch')),
  title text not null check (char_length(trim(title)) between 1 and 80),
  duration_minutes integer not null check (duration_minutes between 1 and 240),
  session_mode text not null default 'short' check (session_mode in ('short', 'regular')),
  feeling text check (feeling in ('energized', 'good', 'calm', 'tired')),
  note text check (note is null or char_length(note) <= 240),
  shared_with_squad boolean not null default true,
  completed_at timestamptz not null default now(),
  week_start date not null,
  created_at timestamptz not null default now()
);

-- 7. Activity Reactions (supportive only — no downvotes or rankings)
create table if not exists public.activity_reactions (
  id uuid primary key default gen_random_uuid(),
  activity_log_id uuid not null references public.activity_logs (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  emoji_key text not null check (emoji_key in ('clap', 'fire', 'flex', 'sparkle')),
  created_at timestamptz not null default now(),
  unique (activity_log_id, user_id, emoji_key)
);

-- Indexes for fast lookups
create index if not exists idx_weekly_goals_user_week on public.weekly_goals (user_id, week_start desc);
create index if not exists idx_squad_memberships_user on public.squad_memberships (user_id);
create index if not exists idx_squad_memberships_squad on public.squad_memberships (squad_id);
create index if not exists idx_activity_logs_user_completed on public.activity_logs (user_id, completed_at desc);
create index if not exists idx_activity_logs_squad_week on public.activity_logs (squad_id, week_start desc) where shared_with_squad = true;
create index if not exists idx_activity_reactions_log on public.activity_reactions (activity_log_id);

-- Updated-at trigger helper
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists set_preferences_updated_at on public.fitness_preferences;
create trigger set_preferences_updated_at
  before update on public.fitness_preferences
  for each row execute function public.handle_updated_at();

drop trigger if exists set_weekly_goals_updated_at on public.weekly_goals;
create trigger set_weekly_goals_updated_at
  before update on public.weekly_goals
  for each row execute function public.handle_updated_at();

-- Helper functions for safe RLS (avoiding recursive membership checks)
create or replace function public.is_squad_member(target_squad_id uuid, target_user_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.squad_memberships
    where squad_id = target_squad_id
      and user_id = target_user_id
  );
$$;

create or replace function public.shares_squad_with(other_user_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.squad_memberships m1
    inner join public.squad_memberships m2 on m1.squad_id = m2.squad_id
    where m1.user_id = auth.uid()
      and m2.user_id = other_user_id
  );
$$;

-- Safe RPC: Create a squad and add creator as member atomically
create or replace function public.create_squad_with_member(
  squad_name text,
  squad_weekly_goal integer default 12
)
returns public.squads
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_code text;
  v_squad public.squads;
  v_attempts integer := 0;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  -- Ensure caller profile exists
  if not exists (select 1 from public.profiles where id = v_user_id) then
    insert into public.profiles (id, display_name, avatar_initials)
    values (v_user_id, 'Friend', 'F');
  end if;

  -- Generate unambiguous 6-char uppercase invite code (no schema-specific extension dependency)
  loop
    v_attempts := v_attempts + 1;
    v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    exit when not exists (select 1 from public.squads where invite_code = v_code) or v_attempts > 10;
  end loop;

  insert into public.squads (name, invite_code, weekly_goal_sessions, created_by)
  values (trim(squad_name), v_code, greatest(1, least(70, squad_weekly_goal)), v_user_id)
  returning * into v_squad;

  insert into public.squad_memberships (squad_id, user_id, role)
  values (v_squad.id, v_user_id, 'creator')
  on conflict (squad_id, user_id) do nothing;

  return v_squad;
end;
$$;

-- Safe RPC: Join a squad using its invite code (prevents enumerating all squads)
create or replace function public.join_squad_by_code(raw_code text)
returns public.squads
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_code text := upper(trim(raw_code));
  v_squad public.squads;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if char_length(v_code) < 6 then
    raise exception 'Invalid invite code';
  end if;

  select * into v_squad
  from public.squads
  where invite_code = v_code
  limit 1;

  if v_squad.id is null then
    raise exception 'No squad found with that invite code';
  end if;

  if not exists (select 1 from public.profiles where id = v_user_id) then
    insert into public.profiles (id, display_name, avatar_initials)
    values (v_user_id, 'Friend', 'F');
  end if;

  insert into public.squad_memberships (squad_id, user_id, role)
  values (v_squad.id, v_user_id, 'member')
  on conflict (squad_id, user_id) do nothing;

  return v_squad;
end;
$$;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.fitness_preferences to authenticated;
grant select, insert, update, delete on public.weekly_goals to authenticated;
grant select, insert, update, delete on public.squads to authenticated;
grant select, insert, update, delete on public.squad_memberships to authenticated;
grant select, insert, update, delete on public.activity_logs to authenticated;
grant select, insert, update, delete on public.activity_reactions to authenticated;

grant execute on function public.create_squad_with_member(text, integer) to authenticated;
grant execute on function public.join_squad_by_code(text) to authenticated;
grant execute on function public.is_squad_member(uuid, uuid) to authenticated;
grant execute on function public.shares_squad_with(uuid) to authenticated;

-- Enable Row Level Security on every table
alter table public.profiles enable row level security;
alter table public.fitness_preferences enable row level security;
alter table public.weekly_goals enable row level security;
alter table public.squads enable row level security;
alter table public.squad_memberships enable row level security;
alter table public.activity_logs enable row level security;
alter table public.activity_reactions enable row level security;

-- Profiles policies
create policy "Users can view own profile or squadmates"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.shares_squad_with(id));

create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Fitness Preferences policies
create policy "Users can manage own preferences"
  on public.fitness_preferences for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Weekly Goals policies
create policy "Users can manage own weekly goals"
  on public.weekly_goals for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Squads policies
create policy "Members can view their squads"
  on public.squads for select
  to authenticated
  using (public.is_squad_member(id, auth.uid()) or created_by = auth.uid());

create policy "Authenticated users can create squads"
  on public.squads for insert
  to authenticated
  with check (created_by = auth.uid());

create policy "Creator can update squad"
  on public.squads for update
  to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

-- Squad Memberships policies
create policy "Members can view memberships in their squads"
  on public.squad_memberships for select
  to authenticated
  using (user_id = auth.uid() or public.is_squad_member(squad_id, auth.uid()));

create policy "Users can join squads as themselves"
  on public.squad_memberships for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "Users can leave squads"
  on public.squad_memberships for delete
  to authenticated
  using (user_id = auth.uid());

-- Activity Logs policies
create policy "Users can view own or shared squad activities"
  on public.activity_logs for select
  to authenticated
  using (
    user_id = auth.uid()
    or (
      shared_with_squad = true
      and squad_id is not null
      and public.is_squad_member(squad_id, auth.uid())
    )
  );

create policy "Users can insert own activities"
  on public.activity_logs for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and (
      squad_id is null
      or public.is_squad_member(squad_id, auth.uid())
    )
  );

create policy "Users can update own activities"
  on public.activity_logs for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users can delete own activities"
  on public.activity_logs for delete
  to authenticated
  using (user_id = auth.uid());

-- Activity Reactions policies
create policy "Squad members can view reactions on visible activities"
  on public.activity_reactions for select
  to authenticated
  using (
    exists (
      select 1
      from public.activity_logs l
      where l.id = activity_log_id
        and (
          l.user_id = auth.uid()
          or (
            l.shared_with_squad = true
            and l.squad_id is not null
            and public.is_squad_member(l.squad_id, auth.uid())
          )
        )
    )
  );

create policy "Squad members can react to visible activities"
  on public.activity_reactions for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.activity_logs l
      where l.id = activity_log_id
        and (
          l.user_id = auth.uid()
          or (
            l.shared_with_squad = true
            and l.squad_id is not null
            and public.is_squad_member(l.squad_id, auth.uid())
          )
        )
    )
  );

create policy "Users can remove own reactions"
  on public.activity_reactions for delete
  to authenticated
  using (user_id = auth.uid());

-- Enable Realtime on shared activity feeds
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.activity_logs;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.activity_reactions;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.squad_memberships;
    exception when duplicate_object then null;
    end;
  end if;
end $$;
