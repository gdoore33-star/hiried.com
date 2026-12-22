-- 011_job_title_en.sql
-- Run once in Supabase → SQL Editor, after 010. Safe to run again.
-- The job title in English, shown to visitors who chose a language other than Arabic.
-- Existing table grants on jobs already cover the new column.

alter table public.jobs add column if not exists title_en text check (char_length(title_en) <= 120);
