import { NextResponse, type NextRequest } from 'next/server';
import { createAdminClient, hasAdminKey } from '@/lib/supabase/admin';
import { emailCompanyPendingApplications, emailContractReminder } from '@/lib/emails';

const DAY = 24 * 60 * 60 * 1000;

// Runs once a day (vercel.json). Emails companies whose contract ends in
// 7 days or 3 days. Each reminder is sent once (sql/005), so calling this
// more often does no harm. If CRON_SECRET is set, Vercel's call must carry it.
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  if (!hasAdminKey()) return NextResponse.json({ error: 'not configured' }, { status: 500 });

  const admin = createAdminClient();
  const now = Date.now();
  const { data: companies, error } = await admin
    .from('companies')
    .select('id, name, email, access_expires_at, reminder_7_sent_at, reminder_3_sent_at')
    .eq('status', 'approved')
    .gt('access_expires_at', new Date(now).toISOString())
    .lte('access_expires_at', new Date(now + 7 * DAY).toISOString());
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let sent = 0;
  for (const c of companies ?? []) {
    if (!c.email || !c.access_expires_at) continue;
    const expires = new Date(c.access_expires_at);
    const daysLeft = Math.ceil((expires.getTime() - now) / DAY);
    const column = daysLeft <= 3 ? 'reminder_3_sent_at' : 'reminder_7_sent_at';
    if (c[column]) continue;
    if (await emailContractReminder(c.email, c.name, expires, daysLeft)) {
      await admin.from('companies').update({ [column]: new Date().toISOString() }).eq('id', c.id);
      sent++;
    }
  }

  // Hiried Track: remind companies about applications with no reply for
  // 3+ days (at most once every 3 days per application).
  const cutoff = new Date(now - 3 * DAY).toISOString();
  const { data: waiting } = await admin
    .from('applications')
    .select('id, company_reminded_at, jobs!inner(company_id, companies(name, email, status))')
    .in('stage', ['received', 'seen'])
    .lt('created_at', cutoff)
    .limit(2000);
  const byCompany = new Map<string, { name: string; email: string; ids: string[]; due: boolean }>();
  for (const a of (waiting ?? []) as unknown as { id: string; company_reminded_at: string | null; jobs: { company_id: string; companies: { name: string; email: string | null; status: string } | null } }[]) {
    const c = a.jobs?.companies;
    if (!c?.email || c.status !== 'approved') continue;
    const entry = byCompany.get(a.jobs.company_id) ?? { name: c.name, email: c.email, ids: [], due: false };
    entry.ids.push(a.id);
    if (!a.company_reminded_at || a.company_reminded_at < cutoff) entry.due = true;
    byCompany.set(a.jobs.company_id, entry);
  }
  let companyReminders = 0;
  for (const c of byCompany.values()) {
    if (!c.due) continue;
    if (await emailCompanyPendingApplications(c.email, c.name, c.ids.length)) {
      await admin.from('applications').update({ company_reminded_at: new Date().toISOString() }).in('id', c.ids);
      companyReminders++;
    }
  }

  return NextResponse.json({ checked: companies?.length ?? 0, sent, companyReminders });
}
