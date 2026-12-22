'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import { signup, type FormState } from '@/app/auth/actions';
import { Field, FormMessage, buttonClass, inputClass } from '@/app/auth/ui';
import { useT } from '@/lib/i18n/client';

export function SignupForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(signup, undefined);
  const { t } = useT();

  if (state?.message) {
    return (
      <div className="space-y-4 text-center">
        <FormMessage message={state.message} />
        <Link href="/login" className="text-sm text-violet hover:text-violet-dark">{t('auth.goLogin')}</Link>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <Field label="auth.fullName">
        <input name="full_name" required maxLength={100} autoComplete="name" className={inputClass} />
      </Field>
      <Field label="auth.email">
        <input name="email" type="email" required autoComplete="email" dir="ltr" className={inputClass} />
      </Field>
      <Field label="auth.passwordMin">
        <input name="password" type="password" required minLength={8} autoComplete="new-password" dir="ltr" className={inputClass} />
      </Field>
      <Field label="auth.confirmPassword">
        <input name="confirm_password" type="password" required minLength={8} autoComplete="new-password" dir="ltr" className={inputClass} />
      </Field>
      <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
        <input type="checkbox" name="accept_terms" required className="mt-1 h-5 w-5 accent-[#7C3AED]" />
        <span>{t('auth.agreePre')} <Link href="/terms" target="_blank" className="text-violet">{t('menu.terms')}</Link> {t('auth.and')} <Link href="/privacy" target="_blank" className="text-violet">{t('menu.privacy')}</Link></span>
      </label>
      <FormMessage error={state?.error} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? t('auth.creating') : t('auth.create')}
      </button>
      <p className="text-center text-sm text-muted">
        {t('auth.haveAccount')} <Link href="/login" className="text-violet hover:text-violet-dark">{t('auth.signInLink')}</Link>
      </p>
      <p className="text-center text-sm text-muted">
        {t('auth.companyQ')} <Link href="/company/request" className="text-violet hover:text-violet-dark">{t('auth.requestContract')}</Link> {t('auth.or')} <Link href="/company/login" className="text-violet hover:text-violet-dark">{t('auth.enterWithCode')}</Link>
      </p>
    </form>
  );
}
