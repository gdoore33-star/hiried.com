-- 009_fix_roles_after_008.sql
-- Already run by hand on 14 Dec 2026. Safe to run again.
-- After 008 the site could not read account roles (everyone looked like an
-- applicant): an older policy relies on these company columns, and the
-- "applicant reads applied" jobs policy was removed as a precaution.

drop policy if exists "jobs: applicant reads applied" on public.jobs;
grant select (owner_id, access_expires_at, approved_at) on public.companies to anon, authenticated;
