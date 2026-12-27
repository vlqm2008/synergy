-- Synergy · Supabase Auth User Tables & Strict Row Level Security (RLS)
-- Run this script in Supabase Dashboard -> SQL Editor before enabling saved user profiles/scenarios.
-- Passwords are NEVER stored here; authentication is handled exclusively by `auth.users` (Supabase Auth).

create extension if not exists pgcrypto;

-- 1. User Profiles (1-to-1 with auth.users)
create table if not exists public.user_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 120),
  default_campus text not null default 'vku' check (default_campus in ('vku', 'jnu', 'kmutnb')),
  preferred_lang text not null default 'vi' check (preferred_lang in ('vi', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Saved Campus Energy Scenarios (owned strictly by auth.uid())
create table if not exists public.saved_scenarios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  campus text not null check (campus in ('vku', 'jnu', 'kmutnb')),
  title text not null check (char_length(title) between 1 and 160),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_saved_scenarios_user_id on public.saved_scenarios (user_id, updated_at desc);

-- 3. Enable & Force Row Level Security on every user table
alter table public.user_profiles enable row level security;
alter table public.user_profiles force row level security;

alter table public.saved_scenarios enable row level security;
alter table public.saved_scenarios force row level security;

-- Block anonymous (`anon`) reads/writes completely; only `authenticated` users access their own rows
revoke all on public.user_profiles from anon;
revoke all on public.saved_scenarios from anon;
grant select, insert, update, delete on public.user_profiles to authenticated;
grant select, insert, update, delete on public.saved_scenarios to authenticated;

-- 4. RLS Policies for user_profiles
drop policy if exists "user_profiles_select_own" on public.user_profiles;
create policy "user_profiles_select_own"
  on public.user_profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "user_profiles_insert_own" on public.user_profiles;
create policy "user_profiles_insert_own"
  on public.user_profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "user_profiles_update_own" on public.user_profiles;
create policy "user_profiles_update_own"
  on public.user_profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "user_profiles_delete_own" on public.user_profiles;
create policy "user_profiles_delete_own"
  on public.user_profiles
  for delete
  to authenticated
  using ((select auth.uid()) = id);

-- 5. RLS Policies for saved_scenarios
drop policy if exists "saved_scenarios_select_own" on public.saved_scenarios;
create policy "saved_scenarios_select_own"
  on public.saved_scenarios
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "saved_scenarios_insert_own" on public.saved_scenarios;
create policy "saved_scenarios_insert_own"
  on public.saved_scenarios
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "saved_scenarios_update_own" on public.saved_scenarios;
create policy "saved_scenarios_update_own"
  on public.saved_scenarios
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "saved_scenarios_delete_own" on public.saved_scenarios;
create policy "saved_scenarios_delete_own"
  on public.saved_scenarios
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 6. Automatic updated_at & profile creation trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_profiles_updated_at on public.user_profiles;
create trigger trg_user_profiles_updated_at
  before update on public.user_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_saved_scenarios_updated_at on public.saved_scenarios;
create trigger trg_saved_scenarios_updated_at
  before update on public.saved_scenarios
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();
