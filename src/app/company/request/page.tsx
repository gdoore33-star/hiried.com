'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import { requestContract } from '@/app/company/actions';
import type { FormState } from '@/app/auth/actions';
import { AuthShell, Field, FormMessage, buttonClass, inputClass } from '@/app/auth/ui';
import { useT } from '@/lib/i18n/client';

export default function CompanyRequestPage() {
  const [state, action, pending] = useActionState<FormState, FormData>(requestContract, undefined);
  const { t } = useT();

  return (
    <AuthShell title="co.reqTitle" subtitle="co.reqSub">
      {state?.message ? (
        <div className="space-y-4 text-center">
          <FormMessage message={state.message} />
          <Link href="/" className="text-sm text-violet hover:text-violet-dark">{t('co.backHome')}</Link>
        </div>
      ) : (
        <form action={action} className="space-y-4">
          <Field label="co.name">
            <input name="company_name" required maxLength={150} autoComplete="organization" className={inputClass} />
          </Field>
          <Field label="co.email">
            <input name="email" type="email" required autoComplete="email" dir="ltr" className={inputClass} />
          </Field>
          <FormMessage error={state?.error} />
          <button type="submit" disabled={pending} className={buttonClass}>
            {pending ? t('auth.sending') : t('co.send')}
          </button>
          <p className="text-center text-sm text-muted">
            {t('co.haveCode')} <Link href="/company/login" className="text-violet hover:text-violet-dark">{t('co.enterHere')}</Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
