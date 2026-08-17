-- =====================================================================
-- CivicPulse — Supabase schema
-- Run this once in your Supabase project: Dashboard -> SQL Editor -> New query
-- Paste this whole file and click "Run".
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- PROFILES
-- One row per signed-up user. Created automatically by the trigger below
-- whenever someone signs up (see handle_new_user).
-- ---------------------------------------------------------------------
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('citizen','dept','supervisor')),
  department text,
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;

create policy "profiles are viewable by any signed-in user"
  on profiles for select
  using (auth.role() = 'authenticated');

create policy "users can update their own profile"
  on profiles for update
  using (auth.uid() = id);

-- Auto-create a profile row when someone signs up. The signup form
-- passes full_name / role / department as auth metadata; this trigger
-- copies that into the profiles table.
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, role, department)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', 'Unnamed User'),
    coalesce(new.raw_user_meta_data->>'role', 'citizen'),
    new.raw_user_meta_data->>'department'
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------------------------------------------------------------------
-- COMPLAINTS
-- ---------------------------------------------------------------------
create table if not exists complaints (
  id uuid primary key default gen_random_uuid(),
  citizen_id uuid references profiles(id),
  citizen_name text not null,
  category text not null check (category in ('Pothole','Streetlight','Garbage','Water Leak','Other')),
  description text,
  photo_before_url text not null,
  photo_after_url text,
  lat double precision not null,
  lng double precision not null,
  department text not null,
  status text not null default 'Submitted'
    check (status in ('Submitted','Escalated','Accepted','InProgress','Completed')),
  assigned_contractor text,
  accepted_at timestamptz,
  accepted_by text,
  work_started_at timestamptz,
  work_reason text,
  estimate_value numeric,
  estimate_unit text check (estimate_unit in ('hours','days')),
  completed_at timestamptz,
  completed_by text,
  escalated_at timestamptz,
  created_at timestamptz not null default now()
);

alter table complaints enable row level security;

-- Citizens see only what they reported
create policy "citizens view own complaints"
  on complaints for select
  using (citizen_id = auth.uid());

-- Dept staff see only complaints routed to their own department
create policy "dept staff view own department complaints"
  on complaints for select
  using (
    department = (select department from profiles where id = auth.uid())
    and (select role from profiles where id = auth.uid()) = 'dept'
  );

-- Supervisors see everything, city-wide
create policy "supervisors view all complaints"
  on complaints for select
  using ((select role from profiles where id = auth.uid()) = 'supervisor');

-- Citizens can file new complaints under their own name only
create policy "citizens create their own complaints"
  on complaints for insert
  with check (
    citizen_id = auth.uid()
    and (select role from profiles where id = auth.uid()) = 'citizen'
  );

-- Dept staff can update (accept / start work / complete) complaints in their department
create policy "dept staff update own department complaints"
  on complaints for update
  using (
    department = (select department from profiles where id = auth.uid())
    and (select role from profiles where id = auth.uid()) = 'dept'
  );

-- Supervisors can update any complaint (admin override)
create policy "supervisors update any complaint"
  on complaints for update
  using ((select role from profiles where id = auth.uid()) = 'supervisor');

-- ---------------------------------------------------------------------
-- APP CONFIG  (currently just the contractor fault threshold X)
-- ---------------------------------------------------------------------
create table if not exists app_config (
  key text primary key,
  value text not null
);

insert into app_config (key, value) values ('fault_threshold', '3')
  on conflict (key) do nothing;

alter table app_config enable row level security;

create policy "any signed-in user can read config"
  on app_config for select
  using (auth.role() = 'authenticated');

create policy "supervisors can update config"
  on app_config for update
  using ((select role from profiles where id = auth.uid()) = 'supervisor');

-- ---------------------------------------------------------------------
-- STORAGE — bucket for before/after complaint photos
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
  values ('complaint-photos', 'complaint-photos', true)
  on conflict (id) do nothing;

create policy "anyone can view complaint photos"
  on storage.objects for select
  using (bucket_id = 'complaint-photos');

create policy "signed-in users can upload complaint photos"
  on storage.objects for insert
  with check (bucket_id = 'complaint-photos' and auth.role() = 'authenticated');

-- =====================================================================
-- Done. Next: Authentication -> Providers -> make sure Email is enabled.
-- (Dashboard default already has this on.)
-- =====================================================================
