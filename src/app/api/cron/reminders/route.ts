import { NextResponse, type NextRequest } from 'next/server';
import { createAdminClient, hasAdminKey } from '@/lib/supabase/admin';
import { emailContractReminder } from '@/lib/emails';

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
  return NextResponse.json({ checked: companies?.length ?? 0, sent });
}
