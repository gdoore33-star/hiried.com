-- 007_job_education.sql
-- Run once in Supabase → SQL Editor, after 006. Safe to run again.
-- Adds the required education level to job ads (e.g. ثانوي / دبلوم / بكالوريوس).
-- Existing table grants on jobs already cover the new column.

alter table public.jobs add column if not exists education text check (char_length(education) <= 40);
