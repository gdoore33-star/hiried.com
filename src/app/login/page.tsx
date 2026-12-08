import { Suspense } from 'react';
import { AuthShell } from '@/app/auth/ui';
import { RedirectIfSignedIn } from '@/app/auth/redirect-if-signed-in';
import { LoginForm } from './login-form';

export default function LoginPage() {
  return (
    <AuthShell title="تسجيل الدخول" subtitle="للمتقدمين والشركات والإدارة">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <Suspense fallback={<LoginForm />}>
        <LoginForm withParams />
      </Suspense>
    </AuthShell>
  );
}
