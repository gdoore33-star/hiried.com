import { Suspense } from 'react';
import { requireRole } from '@/lib/auth';
import { AuthShell } from '@/app/auth/ui';
import { SignOutButton } from '@/app/auth/signout-button';

async function AdminHome() {
  const user = await requireRole('admin');
  return (
    <div className="space-y-4 text-center">
      <p className="text-muted text-sm">مرحباً {user.email}. لوحة الأدمن الكاملة (المهمة 5) قيد التطوير.</p>
      <SignOutButton />
    </div>
  );
}

export default function AdminPage() {
  return (
    <AuthShell title="لوحة الأدمن">
      <Suspense fallback={<p className="text-center text-muted text-sm">جاري التحميل...</p>}>
        <AdminHome />
      </Suspense>
    </AuthShell>
  );
}
