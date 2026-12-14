'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import { signup, type FormState } from '@/app/auth/actions';
import { Field, FormMessage, buttonClass, inputClass } from '@/app/auth/ui';

export function SignupForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(signup, undefined);

  if (state?.message) {
    return (
      <div className="space-y-4 text-center">
        <FormMessage message={state.message} />
        <Link href="/login" className="text-sm text-violet hover:text-violet-dark">الذهاب لتسجيل الدخول</Link>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <Field label="الاسم الكامل">
        <input name="full_name" required maxLength={100} autoComplete="name" className={inputClass} />
      </Field>
      <Field label="البريد الإلكتروني">
        <input name="email" type="email" required autoComplete="email" dir="ltr" className={inputClass} />
      </Field>
      <Field label="كلمة المرور (8 أحرف على الأقل)">
        <input name="password" type="password" required minLength={8} autoComplete="new-password" dir="ltr" className={inputClass} />
      </Field>
      <Field label="تأكيد كلمة المرور">
        <input name="confirm_password" type="password" required minLength={8} autoComplete="new-password" dir="ltr" className={inputClass} />
      </Field>
      <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
        <input type="checkbox" name="accept_terms" required className="mt-1 h-5 w-5 accent-[#7C3AED]" />
        <span>أوافق على <Link href="/terms" target="_blank" className="text-violet">الشروط والأحكام</Link> و<Link href="/privacy" target="_blank" className="text-violet">سياسة الخصوصية</Link></span>
      </label>
      <FormMessage error={state?.error} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? 'جاري الإنشاء...' : 'إنشاء الحساب'}
      </button>
      <p className="text-center text-sm text-muted">
        عندك حساب؟ <Link href="/login" className="text-violet hover:text-violet-dark">سجّل الدخول</Link>
      </p>
      <p className="text-center text-sm text-muted">
        شركة؟ <Link href="/company/request" className="text-violet hover:text-violet-dark">اطلبوا تعاقد</Link> أو <Link href="/company/login" className="text-violet hover:text-violet-dark">ادخلوا بالكود</Link>
      </p>
    </form>
  );
}
