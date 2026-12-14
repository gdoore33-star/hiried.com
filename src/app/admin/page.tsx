import { Suspense } from 'react';
import { requireRole } from '@/lib/auth';
import { createAdminClient, hasAdminKey } from '@/lib/supabase/admin';
import { SignOutButton } from '@/app/auth/signout-button';
import { AdminShell } from './ui';
import { CompanyActions, RequestRow } from './forms';
import { handleReport, setCompanyVerified } from './actions';
import { REPORT_REASONS } from '@/lib/jobs';
import { nowMs } from '@/lib/codes';

const DAY = 24 * 60 * 60 * 1000;

type CompanyRow = {
  id: string;
  name: string;
  email: string | null;
  status: string;
  access_expires_at: string | null;
  cr_number: string | null;
  website: string | null;
  verified_at: string | null;
  verification_requested_at: string | null;
};

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'Asia/Riyadh' });
}

// Midnight today in Riyadh (UTC+3), as an ISO string.
function startOfTodayRiyadh(): string {
  const offset = 3 * 60 * 60 * 1000;
  const local = new Date(Date.now() + offset);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - offset).toISOString();
}

function statusBadge(c: CompanyRow) {
  if (c.status === 'suspended') return { text: 'موقوف', cls: 'bg-[#FEE2E2] text-[#991B1B]' };
  if (c.status !== 'approved') return { text: 'بانتظار', cls: 'bg-[#F1F2F6] text-[#5B6075]' };
  const left = c.access_expires_at ? Math.ceil((new Date(c.access_expires_at).getTime() - Date.now()) / DAY) : -1;
  if (left <= 0) return { text: 'انتهى العقد', cls: 'bg-[#FEE2E2] text-[#991B1B]' };
  if (left <= 7) return { text: `باقي ${left} أيام`, cls: 'bg-[#FEF3C7] text-[#92400E]' };
  return { text: 'فعّال', cls: 'bg-[#DCFCE7] text-[#166534]' };
}

async function Dashboard() {
  const user = await requireRole('admin');
  if (!hasAdminKey()) {
    return (
      <AdminShell>
        <div className="max-w-xl rounded-2xl bg-white p-6">
          <h1 className="text-2xl font-bold">باقي خطوة وحدة</h1>
          <p className="mt-3 leading-relaxed text-[#5B6075]">
            لوحة الأدمن تحتاج المفتاح السري من Supabase في Vercel باسم <code dir="ltr">SUPABASE_SECRET_KEY</code>،
            وبعدها إعادة نشر. الخطوات في ملف README.
          </p>
        </div>
      </AdminShell>
    );
  }
  const admin = createAdminClient();

  const nowAtStart = nowMs();
  const threeDaysAgo = new Date(nowAtStart - 3 * DAY).toISOString();
  const [requestsRes, companiesRes, appsTodayRes, reportsRes, waitingRes, appsMonthRes, ivTodayRes] = await Promise.all([
    admin.from('company_requests').select('id, company_name, email, created_at').eq('status', 'new').order('created_at', { ascending: false }).limit(50),
    admin.from('companies').select('id, name, email, status, access_expires_at, cr_number, website, verified_at, verification_requested_at').order('access_expires_at', { ascending: true, nullsFirst: false }).limit(200),
    admin.from('applications').select('id', { count: 'exact', head: true }).gte('created_at', startOfTodayRiyadh()),
    admin.from('job_reports').select('id, job_id, reason, details, created_at, jobs(title, companies(name))').eq('status', 'new').order('created_at', { ascending: false }).limit(50),
    admin.from('applications').select('id', { count: 'exact', head: true }).in('stage', ['received', 'seen']).lt('created_at', threeDaysAgo),
    admin.from('applications').select('stage').gte('created_at', new Date(nowAtStart - 30 * DAY).toISOString()).limit(5000),
    admin.from('interviews').select('id', { count: 'exact', head: true }).eq('status', 'scheduled').gte('scheduled_at', startOfTodayRiyadh()).lt('scheduled_at', new Date(new Date(startOfTodayRiyadh()).getTime() + DAY).toISOString()),
  ]);
  const reports = (reportsRes.data ?? []) as unknown as { id: string; job_id: string; reason: string; details: string | null; created_at: string; jobs: { title: string; companies: { name: string } | null } | null }[];
  const monthApps = appsMonthRes.data ?? [];
  const reviewedPct = monthApps.length ? Math.round((100 * monthApps.filter((a: { stage: string }) => a.stage !== 'received').length) / monthApps.length) : null;

  const requests = requestsRes.data ?? [];
  const companies = (companiesRes.data ?? []) as CompanyRow[];
  const now = nowMs();
  const active = companies.filter((c) => c.status === 'approved' && c.access_expires_at && new Date(c.access_expires_at).getTime() > now);
  const expiringSoon = active.filter((c) => new Date(c.access_expires_at!).getTime() - now <= 7 * DAY);

  const tiles = [
    { label: 'طلبات تقديم اليوم', value: appsTodayRes.count ?? 0 },
    { label: 'طلبات تعاقد جديدة', value: requests.length },
    { label: 'شركات فعّالة', value: active.length },
    { label: 'عقود تخلص خلال أسبوع', value: expiringSoon.length },
    { label: 'مقابلات اليوم', value: ivTodayRes.count ?? 0 },
    { label: 'طلبات بدون رد +٣ أيام', value: waitingRes.count ?? 0 },
    { label: 'بلاغات جديدة', value: reports.length },
    { label: 'شركات موثّقة', value: companies.filter((c) => c.verified_at).length },
  ];
  const verifyQueue = companies.filter((c) => c.verification_requested_at && !c.verified_at);

  const card = 'rounded-2xl bg-white p-6';

  return (
    <AdminShell who={<div className="space-y-2"><p dir="ltr" className="truncate text-right">{user.email}</p><SignOutButton /></div>}>
      <div className="flex flex-col gap-6">
        <div id="summary">
          <h1 className="text-3xl font-bold">ملخص اليوم</h1>
          <p className="mt-1.5 text-[15px] text-[#5B6075]">كل اللي صار في المنصة بنظرة وحدة</p>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {tiles.map((t) => (
            <div key={t.label} className="rounded-2xl bg-white p-5">
              <p className="text-sm text-[#5B6075]">{t.label}</p>
              <p className="mt-2 text-4xl font-bold">{t.value.toLocaleString('ar-SA')}</p>
            </div>
          ))}
        </div>
        <p className="-mt-3 text-xs text-[#5B6075]">
          {reviewedPct !== null ? `التزام الشركات: ${reviewedPct}٪ من طلبات آخر ٣٠ يوم انفتحت أو انرد عليها. ` : ''}
          عدد زوار الموقع بينضاف لما نربط Vercel Analytics.
        </p>

        <section id="reports" className={card}>
          <h2 className="mb-2 text-xl font-bold">بلاغات الوظائف</h2>
          {reports.length === 0 && <p className="py-4 text-[#5B6075]">ما فيه بلاغات جديدة.</p>}
          {reports.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ECEEF4] py-4 last:border-0">
              <div className="min-w-0">
                <p className="font-medium">
                  <a href={`/jobs/${r.job_id}`} target="_blank" rel="noopener noreferrer" className="text-[#4F46E5] hover:underline">{r.jobs?.title ?? 'وظيفة'}</a>
                  {r.jobs?.companies?.name ? ` · ${r.jobs.companies.name}` : ''}
                </p>
                <p className="text-sm text-[#5B6075]">{REPORT_REASONS.find((x) => x.value === r.reason)?.label ?? r.reason} · {fmtDate(r.created_at)}</p>
                {r.details && <p className="mt-1 text-sm">{r.details}</p>}
              </div>
              <div className="flex gap-2">
                <form action={handleReport}>
                  <input type="hidden" name="report_id" value={r.id} />
                  <input type="hidden" name="close_job" value="1" />
                  <button className="min-h-[44px] rounded-[10px] bg-[#B91C1C] px-4 text-sm font-medium text-white">أوقف الوظيفة</button>
                </form>
                <form action={handleReport}>
                  <input type="hidden" name="report_id" value={r.id} />
                  <button className="min-h-[44px] rounded-[10px] bg-[#F1F2F6] px-4 text-sm">تجاهل</button>
                </form>
              </div>
            </div>
          ))}
        </section>

        <section id="verify" className={card}>
          <h2 className="mb-2 text-xl font-bold">طلبات التوثيق</h2>
          <p className="mb-2 text-sm text-[#5B6075]">راجعوا رقم السجل التجاري في موقع وزارة التجارة قبل التوثيق.</p>
          {verifyQueue.length === 0 && <p className="py-4 text-[#5B6075]">ما فيه طلبات توثيق.</p>}
          {verifyQueue.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ECEEF4] py-4 last:border-0">
              <div>
                <p className="font-medium">{c.name}</p>
                <p className="text-sm text-[#5B6075]">السجل التجاري: <span dir="ltr">{c.cr_number ?? '—'}</span>{c.website ? <> · <a href={c.website} target="_blank" rel="noopener noreferrer nofollow" dir="ltr" className="text-[#4F46E5]">{c.website}</a></> : null}</p>
              </div>
              <form action={setCompanyVerified}>
                <input type="hidden" name="company_id" value={c.id} />
                <input type="hidden" name="verify" value="1" />
                <button className="min-h-[44px] rounded-[10px] bg-[#4F46E5] px-4 text-sm font-medium text-white">✓ وثّق الشركة</button>
              </form>
            </div>
          ))}
        </section>

        <section id="requests" className={card}>
          <h2 className="mb-2 text-xl font-bold">طلبات تعاقد بانتظار موافقتكم</h2>
          {requests.length === 0 && <p className="py-4 text-[#5B6075]">ما فيه طلبات جديدة.</p>}
          {requests.map((r) => (
            <RequestRow key={r.id} id={r.id} name={r.company_name} email={r.email} date={fmtDate(r.created_at)} />
          ))}
        </section>

        <section id="companies" className={card}>
          <h2 className="mb-2 text-xl font-bold">الشركات وأكوادها</h2>
          {companies.length === 0 && <p className="py-4 text-[#5B6075]">ما فيه شركات للحين.</p>}
          {companies.map((c) => {
            const b = statusBadge(c);
            return (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ECEEF4] py-4 last:border-0">
                <div className="min-w-0">
                  <p className="font-medium">{c.name}</p>
                  {c.email && <p dir="ltr" className="text-right text-sm text-[#5B6075]">{c.email}</p>}
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-[#5B6075]">
                    <span className={`rounded-lg px-2.5 py-1 text-[13px] ${b.cls}`}>{b.text}</span>
                    {c.access_expires_at && <span>ينتهي {fmtDate(c.access_expires_at)}</span>}
                    {c.verified_at && (
                      <form action={setCompanyVerified} className="inline">
                        <input type="hidden" name="company_id" value={c.id} />
                        <span className="rounded-lg bg-[#EEF2FF] px-2.5 py-1 text-[13px] text-[#3730A3]">✓ موثّقة</span>
                        <button className="mr-2 text-[13px] text-[#B91C1C] hover:underline">إلغاء التوثيق</button>
                      </form>
                    )}
                  </div>
                </div>
                <CompanyActions id={c.id} suspended={c.status === 'suspended'} />
              </div>
            );
          })}
        </section>
      </div>
    </AdminShell>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="p-10 text-[#5B6075]">جاري التحميل...</p>}>
      <Dashboard />
    </Suspense>
  );
}
