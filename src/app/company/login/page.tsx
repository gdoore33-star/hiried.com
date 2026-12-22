'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import { loginWithCode } from '@/app/company/actions';
import type { FormState } from '@/app/auth/actions';
import { AuthShell, Field, FormMessage, buttonClass, inputClass } from '@/app/auth/ui';
import { useT } from '@/lib/i18n/client';

export default function CompanyLoginPage() {
  const [state, action, pending] = useActionState<FormState, FormData>(loginWithCode, undefined);
  const { t } = useT();

  return (
    <AuthShell title="co.loginTitle" subtitle="co.loginSub">
      <form action={action} className="space-y-4">
        <Field label="co.code">
          <input
            name="code"
            required
            autoComplete="one-time-code"
            autoCapitalize="characters"
            spellCheck={false}
            dir="ltr"
            placeholder="HR-XXXX-XXXX"
            className={`${inputClass} text-center font-mono text-lg tracking-widest`}
          />
        </Field>
        <FormMessage error={state?.error} />
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? t('auth.signingIn') : t('co.enter')}
        </button>
        <p className="text-center text-sm text-muted">
          {t('co.noCode')} <Link href="/company/request" className="text-violet hover:text-violet-dark">{t('auth.requestContract')}</Link>
        </p>
      </form>
    </AuthShell>
  );
}
