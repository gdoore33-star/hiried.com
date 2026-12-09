-- 002_company_codes.sql
-- Run once in Supabase → SQL Editor, after 001. Safe to run again.
--
-- What it does:
--   1. companies.status gets the values 'approved', 'suspended', 'rejected'
--      (if missing), and new columns for the access code and its expiry.
--   2. New table company_requests: the "request a contract" form
--      (company name + email). Anyone can submit; only admins read it.
--   3. Sign-up trigger: a company account is created ONLY by the server
--      after an admin approves (flag in app_metadata, which users cannot
--      set). Everyone who signs up on the site is an applicant.
--   4. Grants for the server's secret key (service_role).

-- 1. Enum values + columns ---------------------------------------------------
do $$
declare
  st regtype := (select atttypid::regtype from pg_attribute
                 where attrelid = 'public.companies'::regclass and attname = 'status');
  v text;
begin
  foreach v in array array['approved', 'suspended', 'rejected'] loop
    if not exists (select 1 from pg_enum where enumtypid = st and enumlabel = v) then
      execute format('alter type %s add value %L', st, v);
    end if;
  end loop;
end $$;

alter table public.companies
  add column if not exists email             text,
  add column if not exists access_code_hash  text,
  add column if not exists access_expires_at timestamptz,
  add column if not exists approved_at       timestamptz;

create unique index if not exists companies_access_code_hash_key
  on public.companies (access_code_hash) where access_code_hash is not null;

-- 2. Contract requests ---------------------------------------------------------
create table if not exists public.company_requests (
  id           uuid primary key default gen_random_uuid(),
  company_name text not null check (char_length(company_name) between 2 and 150),
  email        text not null check (char_length(email) between 5 and 254),
  status       text not null default 'new' check (status in ('new', 'approved', 'rejected')),
  created_at   timestamptz not null default now(),
  handled_at   timestamptz
);

alter table public.company_requests enable row level security;

grant insert on public.company_requests to anon, authenticated;

drop policy if exists "company_requests: anyone can submit" on public.company_requests;
create policy "company_requests: anyone can submit"
  on public.company_requests for insert
  to anon, authenticated
  with check (status = 'new' and handled_at is null);

-- 3. Sign-up trigger: applicants only, companies only via the server ---------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  full_name text := left(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), 100);
begin
  if new.raw_app_meta_data->>'hiried_role' = 'company' then
    -- set only by the server's secret key when an admin approves a company
    insert into public.profiles (id, role, full_name)
    values (new.id, 'company', full_name)
    on conflict (id) do nothing;
  else
    insert into public.profiles (id, role, full_name)
    values (new.id, 'applicant', full_name)
    on conflict (id) do nothing;
  end if;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

-- 4. Server (secret key) access --------------------------------------------
grant all on public.profiles, public.companies, public.jobs,
             public.applications, public.company_requests to service_role;
