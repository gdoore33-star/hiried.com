-- 010_sessions_and_match.sql
-- Run once in Supabase → SQL Editor, after 009. Safe to run again.
--
-- 1. Match at apply time: the server computes the match and refuses below 30%,
--    so applications are now inserted by the server only.
-- 2. Interview sessions with a waiting room: the company sets a day and hours
--    for a job, invites applicants, and HR lets them in one at a time.

-- 1 -----------------------------------------------------------------------------
alter table public.applications add column if not exists match_score int check (match_score between 0 and 100);
revoke insert on public.applications from authenticated;

-- 2 -----------------------------------------------------------------------------
create table if not exists public.interview_sessions (
  id                 uuid primary key default gen_random_uuid(),
  job_id             uuid not null references public.jobs (id) on delete cascade,
  company_id         uuid not null references public.companies (id) on delete cascade,
  starts_at          timestamptz not null,
  ends_at            timestamptz not null check (ends_at > starts_at),
  room_name          text not null,
  room_url           text not null,
  status             text not null default 'scheduled' check (status in ('scheduled', 'cancelled')),
  created_at         timestamptz not null default now()
);
create index if not exists interview_sessions_company_idx on public.interview_sessions (company_id, starts_at);

create table if not exists public.session_invites (
  id                 uuid primary key default gen_random_uuid(),
  session_id         uuid not null references public.interview_sessions (id) on delete cascade,
  application_id     uuid not null references public.applications (id) on delete cascade,
  applicant_id       uuid not null,
  position           int not null default 1,
  status             text not null default 'invited' check (status in ('invited', 'done', 'no_show')),
  reminder_email_id  text,
  created_at         timestamptz not null default now(),
  unique (session_id, application_id)
);
create index if not exists session_invites_applicant_idx on public.session_invites (applicant_id);

alter table public.interview_sessions enable row level security;
alter table public.session_invites enable row level security;
grant select on public.interview_sessions, public.session_invites to authenticated;
grant all on public.interview_sessions, public.session_invites to service_role;

-- Applicants read their own invites; the server (secret key) loads the
-- session details for them after checking the invite.
drop policy if exists "sessions: company reads own" on public.interview_sessions;
create policy "sessions: company reads own" on public.interview_sessions for select to authenticated
  using (company_id = public.my_active_company_id());

drop policy if exists "invites: applicant reads own" on public.session_invites;
create policy "invites: applicant reads own" on public.session_invites for select to authenticated
  using (applicant_id = (select auth.uid()));

drop policy if exists "invites: company reads own" on public.session_invites;
create policy "invites: company reads own" on public.session_invites for select to authenticated
  using (exists (select 1 from public.interview_sessions s
                 where s.id = session_invites.session_id and s.company_id = public.my_active_company_id()));
