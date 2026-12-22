'use client';
import { EDUCATION_LEVELS } from '@/lib/jobs';
import { useActionState, useRef, useState } from 'react';
import { createJob, updateJob, quickStage, setStage, type JobState, type StageState } from './actions';
import { STAGES, COMPANY_STAGE_LABELS, STAGE_TEMPLATES } from '@/lib/track';

const input = 'w-full rounded-xl border border-line bg-mist px-4 py-3 text-ink placeholder:text-muted focus:border-violet focus:outline-none';
const cap = 'text-sm text-muted';
const btn = 'rounded-full bg-violet px-8 py-3 font-bold text-white hover:bg-violet-dark disabled:opacity-60';

type Job = {
  id?: string; title?: string; title_en?: string | null; description?: string | null; city?: string | null; job_type?: string | null;
  education?: string | null; salary_min?: number | null; salary_max?: number | null; benefits?: string | null;
  skills?: string[] | null; experience_years?: number | null; interview_questions?: string[] | null; challenge?: string | null;
};

function Fields({ job, types }: { job?: Job; types: string[] }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block space-y-1.5 sm:col-span-2"><span className={cap}>المسمى الوظيفي بالعربي *</span>
          <input name="title" required maxLength={120} defaultValue={job?.title ?? ''} className={input} placeholder="مثلاً: محاسب أول" /></label>
        <label className="block space-y-1.5"><span className={cap}>المسمى الوظيفي بالإنجليزي *</span>
          <input name="title_en" required maxLength={120} dir="ltr" defaultValue={job?.title_en ?? ''} className={input} placeholder="e.g. Senior Accountant" /></label>
        <label className="block space-y-1.5"><span className={cap}>المدينة</span>
          <input name="city" maxLength={60} defaultValue={job?.city ?? ''} className={input} placeholder="الرياض" /></label>
        <label className="block space-y-1.5"><span className={cap}>نوع الدوام</span>
          <select name="job_type" defaultValue={job?.job_type ?? ''} className={input}>
            <option value="">اختر</option>
            {types.map((t) => <option key={t} value={t}>{t}</option>)}
          </select></label>
        <label className="block space-y-1.5"><span className={cap}>المؤهل المطلوب</span>
          <select name="education" defaultValue={job?.education ?? ''} className={input}>
            <option value="">أي مؤهل</option>
            {EDUCATION_LEVELS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select></label>
        <label className="block space-y-1.5"><span className={cap}>الراتب من (ريال شهرياً)</span>
          <input name="salary_min" inputMode="numeric" defaultValue={job?.salary_min ?? ''} className={input} placeholder="6000" dir="ltr" /></label>
        <label className="block space-y-1.5"><span className={cap}>الراتب إلى</span>
          <input name="salary_max" inputMode="numeric" defaultValue={job?.salary_max ?? ''} className={input} placeholder="9000" dir="ltr" /></label>
        <label className="block space-y-1.5"><span className={cap}>سنوات الخبرة المطلوبة</span>
          <input name="experience_years" inputMode="numeric" defaultValue={job?.experience_years ?? ''} className={input} placeholder="0 لحديثي التخرج" dir="ltr" /></label>
      </div>
      <label className="block space-y-1.5"><span className={cap}>وصف الوظيفة والمهام *</span>
        <textarea name="description" required minLength={20} rows={5} defaultValue={job?.description ?? ''} className={input}
          placeholder="المهام اليومية، بيئة العمل..." /></label>
      <label className="block space-y-1.5"><span className={cap}>المهارات المطلوبة (افصلوا بفاصلة)، ونستخدمها في المطابقة</span>
        <input name="skills" defaultValue={(job?.skills ?? []).join('، ')} className={input} placeholder="Excel، خدمة العملاء، اللغة الإنجليزية" /></label>
      <label className="block space-y-1.5"><span className={cap}>المزايا</span>
        <textarea name="benefits" rows={2} defaultValue={job?.benefits ?? ''} className={input} placeholder="تأمين طبي، بدل سكن، تدريب..." /></label>
      <details className="rounded-2xl bg-mist p-4" open={!!(job?.interview_questions?.length || job?.challenge)}>
        <summary className="cursor-pointer font-bold">أسئلة المقابلة والاختبار العملي (اختياري)</summary>
        <div className="mt-4 space-y-4">
          <label className="block space-y-1.5"><span className={cap}>أسئلة موحدة للمقابلة، كل سؤال في سطر. تطلع لكم وقت المقابلة وفي نموذج التقييم</span>
            <textarea name="interview_questions" rows={4} defaultValue={(job?.interview_questions ?? []).join('\n')} className={input}
              placeholder={'عرّفنا بنفسك\nليش تبي تشتغل عندنا؟'} /></label>
          <label className="block space-y-1.5"><span className={cap}>اختبار عملي قصير (Hiried Challenge): مهمة يجاوب عليها المتقدم وقت التقديم</span>
            <textarea name="challenge" rows={3} defaultValue={job?.challenge ?? ''} className={input}
              placeholder="مثلاً: اكتب خطة تسويق مختصرة لإطلاق منتج جديد في ٥ نقاط" /></label>
        </div>
      </details>
    </>
  );
}

export function Msg({ state }: { state: JobState | StageState }) {
  if (state?.error) return <p role="alert" className="text-sm text-[#BE123C]">{state.error}</p>;
  if (state?.message) return <p role="status" className="text-sm text-[#047857]">{state.message}</p>;
  return null;
}

export function NewJobForm({ types }: { types: string[] }) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<JobState, FormData>(async (prev, fd) => {
    const res = await createJob(prev, fd);
    if (res?.message) ref.current?.reset();
    return res;
  }, undefined);
  return (
    <form ref={ref} action={action} className="space-y-4">
      <Fields types={types} />
      <Msg state={state} />
      <button type="submit" disabled={pending} className={btn}>{pending ? 'جاري النشر...' : 'انشر الوظيفة'}</button>
    </form>
  );
}

export function EditJobForm({ job, types }: { job: Job; types: string[] }) {
  const [state, action, pending] = useActionState<JobState, FormData>(updateJob, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="job_id" value={job.id} />
      <Fields job={job} types={types} />
      <Msg state={state} />
      <button type="submit" disabled={pending} className={btn}>{pending ? 'جاري الحفظ...' : 'احفظ التعديلات'}</button>
    </form>
  );
}

// Quick stage change from the applicants list (no message).
export function StageSelect({ applicationId, current }: { applicationId: string; current: string }) {
  return (
    <form action={quickStage}>
      <input type="hidden" name="application_id" value={applicationId} />
      <label className="sr-only" htmlFor={`st-${applicationId}`}>مرحلة الطلب</label>
      <select id={`st-${applicationId}`} name="stage" defaultValue={current}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="min-h-[44px] rounded-full border border-line bg-paper px-4 text-sm font-medium text-ink focus:border-violet focus:outline-none">
        {STAGES.map((st) => <option key={st.value} value={st.value}>{COMPANY_STAGE_LABELS[st.value]}</option>)}
      </select>
    </form>
  );
}

// Stage change with a ready-made or custom message to the applicant.
export function StageForm({ applicationId, current }: { applicationId: string; current: string }) {
  const [stage, setStageValue] = useState(current);
  const [message, setMessage] = useState('');
  const [state, action, pending] = useActionState<StageState, FormData>(setStage, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="application_id" value={applicationId} />
      <label className="block space-y-1.5"><span className={cap}>المرحلة</span>
        <select name="stage" value={stage} className={input}
          onChange={(e) => { setStageValue(e.target.value); setMessage(STAGE_TEMPLATES[e.target.value] ?? ''); }}>
          {STAGES.map((st) => <option key={st.value} value={st.value}>{COMPANY_STAGE_LABELS[st.value]}</option>)}
        </select></label>
      <label className="block space-y-1.5"><span className={cap}>رسالة للمتقدم (اختياري، تقدرون تعدلون القالب)</span>
        <textarea name="message" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} className={input}
          placeholder="ملاحظات تساعد المتقدم يطوّر نفسه..." /></label>
      <Msg state={state} />
      <button type="submit" disabled={pending} className={btn}>{pending ? 'جاري الإرسال...' : 'حدّث وأرسل للمتقدم'}</button>
    </form>
  );
}
