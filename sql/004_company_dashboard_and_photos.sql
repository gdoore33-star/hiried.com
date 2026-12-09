-- 004_company_dashboard_and_photos.sql
-- Run once in Supabase → SQL Editor, after 003. Safe to run again.
--
-- What it does:
--   1. Helper functions: which company the signed-in user runs (only while
--      its contract is active), and the list of application statuses.
--   2. Companies with an active contract can post, edit and close their own
--      jobs, see the applications to their jobs (with the applicant's CV)
--      and change an application's status. Nothing else.
--   3. Profile photo for applicants and logo for companies (storage buckets
--      "avatars" and "logos"; each user can only write their own files).
--   4. Jobs get optional city and job type columns.

-- 1. Helpers ---------------------------------------------------------------------
create or replace function public.my_active_company_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select c.id from public.companies c
  where c.owner_id = (select auth.uid())
    and c.status = 'approved'
    and c.access_expires_at > now()
  limit 1;
$$;

grant execute on function public.my_active_company_id() to authenticated;

create or replace function public.application_statuses()
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select array_agg(e.enumlabel::text order by e.enumsortorder)
  from pg_enum e
  where e.enumtypid = (select atttypid from pg_attribute
                       where attrelid = 'public.applications'::regclass and attname = 'status');
$$;

grant execute on function public.application_statuses() to authenticated;

-- 2. Columns -----------------------------------------------------------------
alter table public.jobs      add column if not exists city      text check (char_length(city) <= 60);
alter table public.jobs      add column if not exists job_type  text check (char_length(job_type) <= 40);
alter table public.profiles  add column if not exists avatar_url text;
alter table public.companies add column if not exists logo_url   text;
alter table public.cvs       add column if not exists email      text;

-- 3. Company: own jobs --------------------------------------------------------
grant select, insert, update on public.jobs to authenticated;

drop policy if exists "jobs: company reads own" on public.jobs;
create policy "jobs: company reads own" on public.jobs for select to authenticated
  using (company_id = public.my_active_company_id());

drop policy if exists "jobs: company inserts own" on public.jobs;
create policy "jobs: company inserts own" on public.jobs for insert to authenticated
  with check (company_id = public.my_active_company_id());

drop policy if exists "jobs: company updates own" on public.jobs;
create policy "jobs: company updates own" on public.jobs for update to authenticated
  using (company_id = public.my_active_company_id())
  with check (company_id = public.my_active_company_id());

-- 4. Company: applications to its jobs (read + change status only) ----------
grant update (status) on public.applications to authenticated;

drop policy if exists "applications: company reads own jobs" on public.applications;
create policy "applications: company reads own jobs" on public.applications for select to authenticated
  using (exists (select 1 from public.jobs j
                 where j.id = applications.job_id and j.company_id = public.my_active_company_id()));

drop policy if exists "applications: company updates status" on public.applications;
create policy "applications: company updates status" on public.applications for update to authenticated
  using (exists (select 1 from public.jobs j
                 where j.id = applications.job_id and j.company_id = public.my_active_company_id()))
  with check (exists (select 1 from public.jobs j
                 where j.id = applications.job_id and j.company_id = public.my_active_company_id()));

-- CVs of people who applied to this company's jobs
drop policy if exists "cvs: company reads applicants" on public.cvs;
create policy "cvs: company reads applicants" on public.cvs for select to authenticated
  using (exists (select 1 from public.applications a
                 join public.jobs j on j.id = a.job_id
                 where a.applicant_id = cvs.user_id and j.company_id = public.my_active_company_id()));

-- 5. Photo and logo URLs (only these columns can be changed by the user) ----
grant update (avatar_url, full_name, phone) on public.profiles to authenticated;

drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

grant update (logo_url, description) on public.companies to authenticated;

drop policy if exists "companies: owner updates own" on public.companies;
create policy "companies: owner updates own" on public.companies for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- Profiles readable by companies for their applicants (photo + name)
drop policy if exists "profiles: company reads applicants" on public.profiles;
create policy "profiles: company reads applicants" on public.profiles for select to authenticated
  using (exists (select 1 from public.applications a
                 join public.jobs j on j.id = a.job_id
                 where a.applicant_id = profiles.id and j.company_id = public.my_active_company_id()));

-- 6. Storage buckets ---------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('logos',   'logos',   true, 2097152, array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Each user writes only inside a folder named with their own user id.
drop policy if exists "avatars: own folder" on storage.objects;
create policy "avatars: own folder" on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "logos: own folder" on storage.objects;
create policy "logos: own folder" on storage.objects for all to authenticated
  using (bucket_id = 'logos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'logos' and (storage.foldername(name))[1] = (select auth.uid())::text);
