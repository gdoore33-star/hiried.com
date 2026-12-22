'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { login, type FormState } from '@/app/auth/actions';
import { Field, FormMessage, buttonClass, inputClass } from '@/app/auth/ui';
import { useT } from '@/lib/i18n/client';

function Notice() {
  const params = useSearchParams();
  const { t } = useT();
  if (params.get('confirmed')) return <FormMessage message={t('auth.confirmed')} />;
  if (params.get('error') === 'link') return <FormMessage error={t('auth.badLink')} />;
  return null;
}

function NextField() {
  const next = useSearchParams().get('next') ?? '';
  return <input type="hidden" name="next" value={next} />;
}

export function LoginForm({ withParams = false }: { withParams?: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(login, undefined);
  const { t } = useT();

  return (
    <form action={action} className="space-y-4">
      {withParams && <Notice />}
      {withParams && <NextField />}
      <Field label="auth.email">
        <input name="email" type="email" required autoComplete="email" dir="ltr" className={inputClass} />
      </Field>
      <Field label="auth.password">
        <input name="password" type="password" required autoComplete="current-password" dir="ltr" className={inputClass} />
      </Field>
      <FormMessage error={state?.error} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? t('auth.signingIn') : t('auth.signIn')}
      </button>
      <div className="flex justify-between text-sm">
        <Link href="/forgot-password" className="text-muted hover:text-ink">{t('auth.forgot')}</Link>
        <Link href="/signup" className="text-violet hover:text-violet-dark">{t('auth.createAccount')}</Link>
      </div>
      <p className="text-center text-sm text-muted">
        {t('auth.companyQ')} <Link href="/company/login" className="text-violet hover:text-violet-dark">{t('auth.enterWithCode')}</Link>
      </p>
    </form>
  );
}
