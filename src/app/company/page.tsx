import { Suspense } from 'react';
import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { AuthShell } from '@/app/auth/ui';
import { SignOutButton } from '@/app/auth/signout-button';
import { nowMs } from '@/lib/codes';

const DAY = 24 * 60 * 60 * 1000;

async function CompanyHome() {
  const user = await requireRole('company');
  const supabase = await createClient();
  const { data: company } = await supabase
    .from('companies')
    .select('name, status, access_expires_at')
    .eq('owner_id', user.id)
    .maybeSingle();

  const expires = company?.access_expires_at ? new Date(company.access_expires_at) : null;
  const msLeft = expires ? expires.getTime() - nowMs() : -1;
  const daysLeft = Math.ceil(msLeft / DAY);
  const active = company?.status === 'approved' && msLeft > 0;

  if (!active) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-lg font-bold">{company?.name ?? 'حساب الشركة'}</p>
        <p className="text-muted">
          {company?.status === 'suspended'
            ? 'تم إيقاف حساب الشركة. تواصلوا مع إدارة Hiried.'
            : 'انتهت مدة العقد. تواصلوا مع إدارة Hiried للتجديد.'}
        </p>
        <SignOutButton />
      </div>
    );
  }

  return (
    <div className="space-y-5 text-center">
      <p className="text-2xl font-bold">{company?.name}</p>
      <div className={`rounded-2xl p-4 ${daysLeft <= 7 ? 'bg-[#FEF3C7] text-[#92400E]' : 'bg-mist text-ink'}`}>
        <p className="text-sm">العقد ساري لين</p>
        <p className="mt-1 text-lg font-bold">
          {expires!.toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
        <p className="mt-1 text-sm">{daysLeft <= 7 ? `باقي ${daysLeft} أيام، تواصلوا معنا للتجديد` : `باقي ${daysLeft} يوم`}</p>
      </div>
      <p className="text-sm text-muted">لوحة الشركة الكاملة (نشر الوظائف والمتقدمين والمقابلات) قيد التطوير.</p>
      <SignOutButton />
    </div>
  );
}

export default function CompanyPage() {
  return (
    <AuthShell title="لوحة الشركة">
      <Suspense fallback={<p className="text-center text-sm text-muted">جاري التحميل...</p>}>
        <CompanyHome />
      </Suspense>
    </AuthShell>
  );
}
