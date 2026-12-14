'use client';
import { useActionState } from 'react';
import { saveCompanyProfile, saveEvaluation, type StageState } from './actions';
import { Msg } from './job-forms';

const input = 'w-full rounded-xl border border-line bg-mist px-4 py-3 text-ink placeholder:text-muted focus:border-violet focus:outline-none';
const cap = 'text-sm text-muted';
const btn = 'rounded-full bg-violet px-8 py-3 font-bold text-white hover:bg-violet-dark disabled:opacity-60';

export const CRITERIA = [
  { key: 'technical', label: 'المهارات الفنية' },
  { key: 'communication', label: 'التواصل' },
  { key: 'experience', label: 'الخبرة' },
  { key: 'fit', label: 'الملاءمة للفريق' },
];

export type Evaluation = {
  scores: Record<string, number>;
  answers: string[];
  recommendation: string | null;
  notes: string | null;
} | null;

export function EvaluationForm({ applicationId, questions, initial }: { applicationId: string; questions: string[]; initial: Evaluation }) {
  const [state, action, pending] = useActionState<StageState, FormData>(saveEvaluation, undefined);
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="application_id" value={applicationId} />
      <div className="grid gap-4 sm:grid-cols-2">
        {CRITERIA.map((c) => (
          <fieldset key={c.key} className="space-y-2">
            <legend className={cap}>{c.label}</legend>
            <div className="flex gap-1.5" dir="ltr">
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className="cursor-pointer">
                  <input type="radio" name={`score_${c.key}`} value={n} defaultChecked={initial?.scores?.[c.key] === n} className="peer sr-only" />
                  <span className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-paper font-bold peer-checked:border-violet peer-checked:bg-violet peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-violet">{n}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      {questions.length > 0 && (
        <div className="space-y-3">
          <p className="font-bold">أسئلة المقابلة</p>
          {questions.map((q, i) => (
            <label key={i} className="block space-y-1.5"><span className={cap}>{i + 1}. {q}</span>
              <textarea name="answer" rows={2} defaultValue={initial?.answers?.[i] ?? ''} className={input} placeholder="ملخص إجابته وانطباعكم" /></label>
          ))}
        </div>
      )}
      <label className="block space-y-1.5"><span className={cap}>التوصية</span>
        <select name="recommendation" defaultValue={initial?.recommendation ?? ''} className={input}>
          <option value="">—</option>
          <option value="hire">أنصح بتوظيفه</option>
          <option value="maybe">محتمل</option>
          <option value="no">لا أنصح</option>
        </select></label>
      <label className="block space-y-1.5"><span className={cap}>ملاحظات داخلية</span>
        <textarea name="notes" rows={3} defaultValue={initial?.notes ?? ''} className={input} /></label>
      <Msg state={state} />
      <button type="submit" disabled={pending} className={btn}>{pending ? 'جاري الحفظ...' : 'احفظ التقييم'}</button>
    </form>
  );
}

type Profile = { description: string | null; website: string | null; city: string | null; cr_number: string | null; verified: boolean; requested: boolean };

export function CompanyProfileForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState<StageState, FormData>(saveCompanyProfile, undefined);
  return (
    <form action={action} className="space-y-4">
      <label className="block space-y-1.5"><span className={cap}>نبذة عن الشركة (تطلع في صفحتكم العامة)</span>
        <textarea name="description" rows={3} maxLength={1500} defaultValue={profile.description ?? ''} className={input} /></label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block space-y-1.5"><span className={cap}>الموقع الإلكتروني</span>
          <input name="website" defaultValue={profile.website ?? ''} className={input} dir="ltr" placeholder="example.com" /></label>
        <label className="block space-y-1.5"><span className={cap}>المدينة</span>
          <input name="city" defaultValue={profile.city ?? ''} className={input} /></label>
        <label className="block space-y-1.5"><span className={cap}>رقم السجل التجاري (للتوثيق، ما يظهر للناس)</span>
          <input name="cr_number" inputMode="numeric" defaultValue={profile.cr_number ?? ''} className={input} dir="ltr" placeholder="10 أرقام" /></label>
      </div>
      {profile.verified ? (
        <p className="rounded-2xl bg-[#DCFCE7] p-3 text-sm text-[#166534]">✓ شركتكم موثّقة، وتطلع علامة التوثيق جنب وظائفكم.</p>
      ) : profile.requested ? (
        <p className="rounded-2xl bg-[#FEF3C7] p-3 text-sm text-[#92400E]">طلب التوثيق عند إدارة Hiried للمراجعة.</p>
      ) : (
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-mist p-4">
          <input type="checkbox" name="request_verification" className="mt-1 h-5 w-5 accent-[#7C3AED]" />
          <span className="text-sm leading-relaxed">اطلبوا توثيق الشركة (Hiried Verified). نراجع السجل التجاري، وبعدها تطلع علامة ✓ جنب وظائفكم.</span>
        </label>
      )}
      <Msg state={state} />
      <button type="submit" disabled={pending} className={btn}>{pending ? 'جاري الحفظ...' : 'احفظ'}</button>
    </form>
  );
}
