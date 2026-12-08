import { Suspense } from 'react';
import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { AuthShell } from '@/app/auth/ui';
import { SignOutButton } from '@/app/auth/signout-button';

const STATUS_TEXT: Record<string, string> = {
  pending: 'حسابك قيد المراجعة من الإدارة. ستتمكن من نشر الوظائف بعد الموافقة.',
  approved: 'تمت الموافقة على حسابك. لوحة الشركة قيد التطوير.',
  suspended: 'تم إيقاف حساب الشركة. تواصل مع الإدارة.',
  rejected: 'تم رفض طلب تسجيل الشركة. تواصل مع الإدارة.',
};

async function CompanyHome() {
  const user = await requireRole('company');
  const supabase = await createClient();
  const { data: company } = await supabase
    .from('companies')
    .select('name, status')
    .eq('owner_id', user.id)
    .maybeSingle();

  const status = company?.status ?? 'pending';

  return (
    <div className="space-y-4 text-center">
      <p className="text-lg font-semibold">{company?.name ?? 'شركتك'}</p>
      <p className="text-slate-300 text-sm">{STATUS_TEXT[status] ?? STATUS_TEXT.pending}</p>
      <SignOutButton />
    </div>
  );
}

export default function CompanyPage() {
  return (
    <AuthShell title="لوحة الشركة">
      <Suspense fallback={<p className="text-center text-slate-400 text-sm">جاري التحميل...</p>}>
        <CompanyHome />
      </Suspense>
    </AuthShell>
  );
}
