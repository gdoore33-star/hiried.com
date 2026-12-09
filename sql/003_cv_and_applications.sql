-- 003_cv_and_applications.sql
-- Run once in Supabase → SQL Editor, after 002. Safe to run again.
--
-- What it does:
--   1. New table cvs: one CV per applicant (personal info, education,
--      experience, courses, languages, skills). Each person sees and edits
--      only their own.
--   2. applications: a signed-in applicant can submit (consent required)
--      and read their own applications. Duplicates on the same job are
--      still blocked by the table itself.

-- 1. CVs ------------------------------------------------------------------------
create table if not exists public.cvs (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null check (char_length(full_name) between 2 and 100),
  headline    text check (char_length(headline) <= 120),
  phone       text check (char_length(phone) <= 30),
  city        text check (char_length(city) <= 60),
  summary     text check (char_length(summary) <= 1200),
  education   jsonb not null default '[]'::jsonb,
  experience  jsonb not null default '[]'::jsonb,
  courses     jsonb not null default '[]'::jsonb,
  languages   jsonb not null default '[]'::jsonb,
  skills      jsonb not null default '[]'::jsonb,
  updated_at  timestamptz not null default now()
);

alter table public.cvs enable row level security;

grant select, insert, update on public.cvs to authenticated;
grant all on public.cvs to service_role;

drop policy if exists "cvs: read own" on public.cvs;
create policy "cvs: read own" on public.cvs for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "cvs: insert own" on public.cvs;
create policy "cvs: insert own" on public.cvs for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "cvs: update own" on public.cvs;
create policy "cvs: update own" on public.cvs for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 2. Applications -------------------------------------------------------------
-- status gets a default (the enum's first value) if it has none.
do $$
declare
  st regtype := (select atttypid::regtype from pg_attribute
                 where attrelid = 'public.applications'::regclass and attname = 'status');
  first_label text;
begin
  if (select column_default from information_schema.columns
      where table_schema = 'public' and table_name = 'applications' and column_name = 'status') is null then
    select enumlabel into first_label from pg_enum where enumtypid = st order by enumsortorder limit 1;
    execute format('alter table public.applications alter column status set default %L', first_label);
  end if;
end $$;

grant select, insert on public.applications to authenticated;

drop policy if exists "applications: applicant submits own" on public.applications;
create policy "applications: applicant submits own" on public.applications for insert to authenticated
  with check (applicant_id = (select auth.uid()) and consent_given = true);

drop policy if exists "applications: applicant reads own" on public.applications;
create policy "applications: applicant reads own" on public.applications for select to authenticated
  using (applicant_id = (select auth.uid()));
