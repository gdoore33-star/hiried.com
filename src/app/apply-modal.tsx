'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import { applyToJob, type ApplyState } from '@/app/account/actions';

type Props = { jobId: string; title: string; company?: string | null; challenge?: string | null; onClose: () => void };

const primary = 'rounded-full bg-violet px-8 py-3 font-bold text-white hover:bg-violet-dark disabled:opacity-60';
const soft = 'rounded-full bg-mist px-6 py-3 font-medium text-ink hover:bg-line';

export function ApplyModal({ jobId, title, company, challenge, onClose }: Props) {
  const [state, action, pending] = useActionState<ApplyState, FormData>(applyToJob, undefined);

  let body: React.ReactNode;
  if (state?.done) {
    body = (
      <div className="space-y-5 py-4 text-center">
        <div aria-hidden="true" className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-sky">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#14112B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
        </div>
        <h4 className="text-2xl font-bold">شكراً على تقديمك!</h4>
        <p className="leading-relaxed text-muted">
          وصلنا طلبك على وظيفة <span className="font-bold text-violet">{title}</span>، وانرسلت سيرتك الذاتية معه.
          <br />
          تقدر تتابع حالة طلبك خطوة بخطوة من حسابك، وبيوصلك إيميل مع كل تحديث.
          <br />
          وإذا انحددت لك مقابلة مرئية، بتوصلك رسالة تذكير قبلها بنص ساعة.
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/account" className={primary}>تابع طلبك</Link>
          <button type="button" onClick={onClose} className={soft}>تمام</button>
        </div>
      </div>
    );
  } else if (state?.needsLogin) {
    body = (
      <div className="space-y-5 py-2 text-center">
        <p className="text-lg">عشان تقدّم، سجّل دخولك أو سوّ حساب. ياخذ دقيقة!</p>
        <div className="flex justify-center gap-3">
          <Link href="/signup" className={primary}>إنشاء حساب</Link>
          <Link href="/login?next=/" className={soft}>تسجيل الدخول</Link>
        </div>
      </div>
    );
  } else if (state?.needsCv) {
    body = (
      <div className="space-y-5 py-2 text-center">
        <p className="text-lg">باقي خطوة: كمّل بياناتك ونطلّع لك سيرة ذاتية احترافية، وبعدها قدّم بضغطة.</p>
        <Link href="/account/cv/edit" className={primary}>كمّل بياناتك</Link>
      </div>
    );
  } else {
    body = (
      <form action={action} className="space-y-5">
        <input type="hidden" name="job_id" value={jobId} />
        <p className="leading-relaxed text-muted">
          بنرسل سيرتك الذاتية المحفوظة في حسابك {company ? <>لـ <span className="font-bold text-ink">{company}</span></> : 'للشركة'} مع طلبك.
        </p>
        {challenge && (
          <label className="block space-y-2 rounded-2xl border border-line p-4">
            <span className="block text-sm font-bold text-violet">اختبار عملي قصير من الشركة (اختياري، بس يرفع فرصتك)</span>
            <span className="block whitespace-pre-line text-sm leading-relaxed">{challenge}</span>
            <textarea name="challenge_answer" rows={4} maxLength={4000} className="w-full rounded-xl border border-line bg-mist px-4 py-3 text-ink focus:border-violet focus:outline-none" placeholder="اكتب إجابتك هنا" />
          </label>
        )}
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-mist p-4">
          <input type="checkbox" name="consent" required className="mt-1 h-5 w-5 accent-[#7C3AED]" />
          <span className="text-sm leading-relaxed">أوافق على مشاركة بياناتي وسيرتي الذاتية مع الشركة لغرض هذا التقديم فقط.</span>
        </label>
        {state?.error && (
          <div role="alert" className="space-y-2 rounded-2xl bg-[#FEF2F2] p-4 text-sm text-[#BE123C]">
            <p className="font-bold">{state.error}</p>
            {state.gaps && state.gaps.length > 0 && (
              <ul className="space-y-1 text-ink">{state.gaps.map((g) => <li key={g}>• {g}</li>)}</ul>
            )}
            {state.gaps && <p className="text-muted">إذا عندك هالمتطلبات، حدّث سيرتك الذاتية وجرّب مرة ثانية.</p>}
          </div>
        )}
        <div className="flex gap-3">
          <button type="submit" disabled={pending} className={`flex-1 ${primary}`}>{pending ? 'جاري الإرسال...' : 'قدّم الحين'}</button>
          <button type="button" onClick={onClose} className={soft}>إلغاء</button>
        </div>
      </form>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-labelledby="apply-title" className="max-h-[92vh] w-full max-w-lg space-y-6 overflow-y-auto rounded-[28px] border border-line bg-paper p-8 text-ink">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <h3 id="apply-title" className="text-xl font-bold">التقديم على: <span className="text-violet">{title}</span></h3>
          <button onClick={onClose} aria-label="إغلاق" className="text-2xl text-muted hover:text-ink">✕</button>
        </div>
        {body}
      </div>
    </div>
  );
}
