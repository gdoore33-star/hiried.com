-- 006_interviews.sql
-- Run once in Supabase → SQL Editor, after 005. Safe to run again.
--
-- Video interviews: a company schedules one for an application; both the
-- applicant and the company can see it. Rooms are created on Daily by the
-- server; the server (secret key) writes this table, users only read it.

create table if not exists public.interviews (
  id                 uuid primary key default gen_random_uuid(),
  application_id     uuid not null references public.applications (id) on delete cascade,
  company_id         uuid not null references public.companies (id) on delete cascade,
  applicant_id       uuid not null,
  scheduled_at       timestamptz not null,
  duration_minutes   int not null default 30 check (duration_minutes between 10 and 180),
  room_name          text not null,
  room_url           text not null,
  status             text not null default 'scheduled' check (status in ('scheduled', 'cancelled', 'done')),
  reminder_email_ids text[] not null default '{}',
  created_at         timestamptz not null default now()
);

create index if not exists interviews_applicant_idx on public.interviews (applicant_id, scheduled_at);
create index if not exists interviews_company_idx   on public.interviews (company_id, scheduled_at);

alter table public.interviews enable row level security;

grant select on public.interviews to authenticated;
grant all on public.interviews to service_role;

drop policy if exists "interviews: applicant reads own" on public.interviews;
create policy "interviews: applicant reads own" on public.interviews for select to authenticated
  using (applicant_id = (select auth.uid()));

drop policy if exists "interviews: company reads own" on public.interviews;
create policy "interviews: company reads own" on public.interviews for select to authenticated
  using (company_id = public.my_active_company_id());

drop policy if exists "interviews: admin reads all" on public.interviews;
create policy "interviews: admin reads all" on public.interviews for select to authenticated
  using (public.is_admin());
