import { Suspense } from 'react';
import { requireRole } from '@/lib/auth';
import { createAdminClient, hasAdminKey } from '@/lib/supabase/admin';
import { SignOutButton } from '@/app/auth/signout-button';
import { AdminShell } from './ui';
import { CompanyActions, RequestRow } from './forms';
import { nowMs } from '@/lib/codes';

const DAY = 24 * 60 * 60 * 1000;

type CompanyRow = {
  id: string;
  name: string;
  email: string | null;
  status: string;
  access_expires_at: string | null;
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

  const [requestsRes, companiesRes, appsTodayRes] = await Promise.all([
    admin.from('company_requests').select('id, company_name, email, created_at').eq('status', 'new').order('created_at', { ascending: false }).limit(50),
    admin.from('companies').select('id, name, email, status, access_expires_at').order('access_expires_at', { ascending: true, nullsFirst: false }).limit(200),
    admin.from('applications').select('id', { count: 'exact', head: true }).gte('created_at', startOfTodayRiyadh()),
  ]);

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
  ];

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
        <p className="-mt-3 text-xs text-[#5B6075]">عدد زوار الموقع ومقابلات الفيديو بينضافون هنا لما نربط Vercel Analytics ونبني المقابلات.</p>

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
