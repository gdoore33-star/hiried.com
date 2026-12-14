-- 008_hiried_plan.sql
-- Run once in Supabase → SQL Editor, after 007. Safe to run again.
--
-- Adds, from the Hiried development plan:
--   1. Hiried Track: clear application stages, "seen", last update, feedback
--   2. Job ad details: salary, benefits, skills, experience, interview
--      questions, an optional practical task (Hiried Challenge)
--   3. CV details for matching: years of experience, expected salary,
--      preferred job type, projects
--   4. Saved jobs
--   5. Interview evaluations (company-only)
--   6. Company profile + verification (Hiried Verified)
--   7. Reports of fake jobs
--   8. Tighter read access on companies (no codes, emails or dates exposed)

-- 1. Hiried Track ------------------------------------------------------------
alter table public.applications add column if not exists stage text not null default 'received'
  check (stage in ('received', 'seen', 'reviewing', 'shortlisted', 'interview_scheduled', 'accepted', 'rejected'));
alter table public.applications add column if not exists stage_updated_at timestamptz not null default now();
alter table public.applications add column if not exists seen_at timestamptz;
alter table public.applications add column if not exists feedback text check (char_length(feedback) <= 2000);
alter table public.applications add column if not exists challenge_answer text check (char_length(challenge_answer) <= 4000);
alter table public.applications add column if not exists company_reminded_at timestamptz;

-- An applicant can't set their own stage or feedback when applying.
create or replace function public.applications_new_defaults()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.stage := 'received';
  new.stage_updated_at := now();
  new.seen_at := null;
  new.feedback := null;
  new.company_reminded_at := null;
  return new;
end;
$$;

drop trigger if exists applications_new_defaults on public.applications;
create trigger applications_new_defaults before insert on public.applications
  for each row execute function public.applications_new_defaults();

-- Companies change stages only through the server (secret key), after a check.

-- 2. Job ad details ------------------------------------------------------------
alter table public.jobs add column if not exists salary_min int check (salary_min between 0 and 1000000);
alter table public.jobs add column if not exists salary_max int check (salary_max between 0 and 1000000);
alter table public.jobs add column if not exists benefits text check (char_length(benefits) <= 1500);
alter table public.jobs add column if not exists skills text[] not null default '{}' check (cardinality(skills) <= 20);
alter table public.jobs add column if not exists experience_years int check (experience_years between 0 and 40);
alter table public.jobs add column if not exists interview_questions text[] not null default '{}' check (cardinality(interview_questions) <= 15);
alter table public.jobs add column if not exists challenge text check (char_length(challenge) <= 2000);

-- Anyone can read open jobs (the home page and job pages).
grant select on public.jobs to anon, authenticated;
drop policy if exists "jobs: public reads open" on public.jobs;
create policy "jobs: public reads open" on public.jobs for select to anon, authenticated
  using (is_open);

-- Applicants can still see jobs they applied to after the job closes.
-- (A security-definer helper avoids policies that call each other.)
create or replace function public.i_applied_to(p_job uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.applications a
                 where a.job_id = p_job and a.applicant_id = (select auth.uid()));
$$;
revoke all on function public.i_applied_to(uuid) from public, anon;
grant execute on function public.i_applied_to(uuid) to authenticated;

drop policy if exists "jobs: applicant reads applied" on public.jobs;
create policy "jobs: applicant reads applied" on public.jobs for select to authenticated
  using (public.i_applied_to(id));

-- 3. CV details ----------------------------------------------------------------
alter table public.cvs add column if not exists years_experience int check (years_experience between 0 and 60);
alter table public.cvs add column if not exists expected_salary int check (expected_salary between 0 and 1000000);
alter table public.cvs add column if not exists preferred_job_type text check (char_length(preferred_job_type) <= 40);
alter table public.cvs add column if not exists projects jsonb not null default '[]';

-- 4. Saved jobs ------------------------------------------------------------------
create table if not exists public.saved_jobs (
  user_id    uuid not null references auth.users (id) on delete cascade,
  job_id     uuid not null references public.jobs (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, job_id)
);
alter table public.saved_jobs enable row level security;
grant select, insert, delete on public.saved_jobs to authenticated;
grant all on public.saved_jobs to service_role;

drop policy if exists "saved_jobs: own" on public.saved_jobs;
create policy "saved_jobs: own" on public.saved_jobs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- 5. Interview evaluations (only the company sees them) --------------------
create table if not exists public.evaluations (
  application_id uuid primary key references public.applications (id) on delete cascade,
  company_id     uuid not null references public.companies (id) on delete cascade,
  scores         jsonb not null default '{}',
  answers        jsonb not null default '[]',
  recommendation text check (recommendation in ('hire', 'maybe', 'no')),
  notes          text check (char_length(notes) <= 3000),
  updated_at     timestamptz not null default now()
);
alter table public.evaluations enable row level security;
grant select on public.evaluations to authenticated;
grant all on public.evaluations to service_role;

drop policy if exists "evaluations: company reads own" on public.evaluations;
create policy "evaluations: company reads own" on public.evaluations for select to authenticated
  using (company_id = public.my_active_company_id());

-- 6. Company profile + verification ----------------------------------------
alter table public.companies add column if not exists website text check (char_length(website) <= 200);
alter table public.companies add column if not exists city text check (char_length(city) <= 60);
alter table public.companies add column if not exists cr_number text check (char_length(cr_number) <= 20);
alter table public.companies add column if not exists verification_requested_at timestamptz;
alter table public.companies add column if not exists verified_at timestamptz;

-- 8. Companies: only safe columns are readable by users; the code hash,
--    email, contract dates and CR number stay with the server.
revoke select on public.companies from anon, authenticated;
grant select (id, name, description, logo_url, website, city, verified_at, status, created_at)
  on public.companies to anon, authenticated;

drop policy if exists "companies: public reads approved" on public.companies;
create policy "companies: public reads approved" on public.companies for select to anon, authenticated
  using (status = 'approved');

-- 7. Reports of fake or misleading jobs ---------------------------------------
create table if not exists public.job_reports (
  id          uuid primary key default gen_random_uuid(),
  job_id      uuid not null references public.jobs (id) on delete cascade,
  reporter_id uuid references auth.users (id) on delete set null,
  reason      text not null check (reason in ('fake', 'misleading', 'payment', 'offensive', 'other')),
  details     text check (char_length(details) <= 1000),
  status      text not null default 'new' check (status in ('new', 'closed')),
  created_at  timestamptz not null default now()
);
alter table public.job_reports enable row level security;
grant insert on public.job_reports to authenticated;
grant all on public.job_reports to service_role;

drop policy if exists "job_reports: signed-in users report" on public.job_reports;
create policy "job_reports: signed-in users report" on public.job_reports for insert to authenticated
  with check (reporter_id = (select auth.uid()) and status = 'new');

-- Server access for the new columns/tables
grant all on public.applications, public.jobs, public.cvs, public.companies to service_role;
