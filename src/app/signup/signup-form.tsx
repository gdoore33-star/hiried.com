'use client';
import { useActionState, useState } from 'react';
import Link from 'next/link';
import { signup, type FormState } from '@/app/auth/actions';
import { Field, FormMessage, buttonClass, inputClass } from '@/app/auth/ui';

export function SignupForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(signup, undefined);
  const [type, setType] = useState<'applicant' | 'company'>('applicant');

  if (state?.message) {
    return (
      <div className="space-y-4 text-center">
        <FormMessage message={state.message} />
        <Link href="/login" className="text-blue-400 hover:text-blue-300 text-sm">الذهاب لتسجيل الدخول</Link>
      </div>
    );
  }

  const tab = (value: 'applicant' | 'company', label: string) => (
    <button
      type="button"
      onClick={() => setType(value)}
      aria-pressed={type === value}
      className={`flex-1 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
        type === value ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
      }`}
    >
      {label}
    </button>
  );

  return (
    <form action={action} className="space-y-4">
      <div className="flex gap-1 bg-slate-950 border border-slate-800 p-1 rounded-xl">
        {tab('applicant', 'متقدم على وظيفة')}
        {tab('company', 'شركة')}
      </div>
      <input type="hidden" name="account_type" value={type} />

      <Field label={type === 'company' ? 'اسم المسؤول' : 'الاسم الكامل'}>
        <input name="full_name" required maxLength={100} autoComplete="name" className={inputClass} />
      </Field>
      {type === 'company' && (
        <Field label="اسم الشركة">
          <input name="company_name" required maxLength={150} autoComplete="organization" className={inputClass} />
        </Field>
      )}
      <Field label="البريد الإلكتروني">
        <input name="email" type="email" required autoComplete="email" dir="ltr" className={inputClass} />
      </Field>
      <Field label="كلمة المرور (8 أحرف على الأقل)">
        <input name="password" type="password" required minLength={8} autoComplete="new-password" dir="ltr" className={inputClass} />
      </Field>
      <Field label="تأكيد كلمة المرور">
        <input name="confirm_password" type="password" required minLength={8} autoComplete="new-password" dir="ltr" className={inputClass} />
      </Field>

      {type === 'company' && (
        <p className="text-xs text-slate-400">حساب الشركة يُراجع من الإدارة، ولا يمكن نشر وظائف قبل الموافقة.</p>
      )}

      <FormMessage error={state?.error} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? 'جاري الإنشاء...' : 'إنشاء الحساب'}
      </button>
      <p className="text-sm text-center text-slate-400">
        عندك حساب؟ <Link href="/login" className="text-blue-400 hover:text-blue-300">سجّل الدخول</Link>
      </p>
    </form>
  );
}
