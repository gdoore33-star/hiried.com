'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import { forgotPassword, type FormState } from '@/app/auth/actions';
import { AuthShell, Field, FormMessage, buttonClass, inputClass } from '@/app/auth/ui';
import { useT } from '@/lib/i18n/client';

export default function ForgotPasswordPage() {
  const [state, action, pending] = useActionState<FormState, FormData>(forgotPassword, undefined);
  const { t } = useT();

  return (
    <AuthShell title="auth.forgotTitle" subtitle="auth.forgotSub">
      <form action={action} className="space-y-4">
        <Field label="auth.email">
          <input name="email" type="email" required autoComplete="email" dir="ltr" className={inputClass} />
        </Field>
        <FormMessage error={state?.error} message={state?.message} />
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? t('auth.sending') : t('auth.sendLink')}
        </button>
        <p className="text-sm text-center">
          <Link href="/login" className="text-muted hover:text-ink">{t('auth.backToLogin')}</Link>
        </p>
      </form>
    </AuthShell>
  );
}
