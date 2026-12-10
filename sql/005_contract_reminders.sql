-- 005_contract_reminders.sql
-- Run once in Supabase → SQL Editor, after 004. Safe to run again.
--
-- Remembers which contract-end reminders were already emailed (7 days and
-- 3 days before), so each company gets each reminder only once.

alter table public.companies
  add column if not exists reminder_7_sent_at timestamptz,
  add column if not exists reminder_3_sent_at timestamptz;
