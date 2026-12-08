-- 001_auth_signup.sql
-- Run once in Supabase → SQL Editor. Safe to run again.
--
-- What it does:
--   1. When someone signs up, creates their row in public.profiles.
--      The role comes from the sign-up form but only 'applicant' or
--      'company' is ever accepted. 'admin' is never set from the site.
--   2. For a company sign-up, also creates the row in public.companies
--      with status 'pending', so it can't post jobs until an admin approves.
--   3. Lets a signed-in user read their own profile and their own company
--      (grants + RLS policies), which the login redirect and /company page need.

-- ---------------------------------------------------------------------------
-- 0. Check the enum values this file relies on. Stops with a clear message
--    instead of half-applying if a value is missing.
-- ---------------------------------------------------------------------------
do $$
declare
  role_type   regtype := (select atttypid::regtype from pg_attribute
                          where attrelid = 'public.profiles'::regclass and attname = 'role');
  status_type regtype := (select atttypid::regtype from pg_attribute
                          where attrelid = 'public.companies'::regclass and attname = 'status');
begin
  if not exists (select 1 from pg_enum where enumtypid = role_type and enumlabel = 'applicant')
     or not exists (select 1 from pg_enum where enumtypid = role_type and enumlabel = 'company') then
    raise exception 'profiles.role (%) must allow ''applicant'' and ''company''', role_type;
  end if;
  if not exists (select 1 from pg_enum where enumtypid = status_type and enumlabel = 'pending') then
    raise exception 'companies.status (%) must allow ''pending''', status_type;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 1 + 2. Sign-up trigger
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta         jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  full_name    text  := left(nullif(trim(meta->>'full_name'), ''), 100);
  company_name text  := left(nullif(trim(meta->>'company_name'), ''), 150);
begin
  if meta->>'account_type' = 'company' and company_name is not null then
    insert into public.profiles (id, role, full_name)
    values (new.id, 'company', full_name)
    on conflict (id) do nothing;

    insert into public.companies (owner_id, name, status)
    values (new.id, company_name, 'pending');
  else
    insert into public.profiles (id, role, full_name)
    values (new.id, 'applicant', full_name)
    on conflict (id) do nothing;
  end if;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 3. Read access for the signed-in user (automatic grants are off in this
--    project, so every grant is explicit). No insert/update on profiles:
--    nobody can change their own role.
-- ---------------------------------------------------------------------------
grant select on public.profiles  to authenticated;
grant select on public.companies to authenticated;

drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or public.is_admin());

drop policy if exists "companies: owner reads own" on public.companies;
create policy "companies: owner reads own"
  on public.companies for select
  to authenticated
  using (owner_id = (select auth.uid()));
