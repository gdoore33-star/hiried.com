'use client';
import { EDUCATION_LEVELS } from '@/lib/jobs';
import { useActionState, useRef } from 'react';
import { createJob, updateJob, setApplicationStatus, type JobState } from './actions';

const input = 'w-full rounded-xl border border-line bg-mist px-4 py-3 text-ink placeholder:text-muted focus:border-violet focus:outline-none';
const cap = 'text-sm text-muted';
const btn = 'rounded-full bg-violet px-8 py-3 font-bold text-white hover:bg-violet-dark disabled:opacity-60';

type Job = { id?: string; title?: string; description?: string | null; city?: string | null; job_type?: string | null; education?: string | null };

function Fields({ job, types }: { job?: Job; types: string[] }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block space-y-1.5 sm:col-span-3"><span className={cap}>المسمى الوظيفي *</span>
          <input name="title" required maxLength={120} defaultValue={job?.title ?? ''} className={input} placeholder="مثلاً: محاسب أول" /></label>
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
      </div>
      <label className="block space-y-1.5"><span className={cap}>وصف الوظيفة والمتطلبات *</span>
        <textarea name="description" required minLength={20} rows={5} defaultValue={job?.description ?? ''} className={input}
          placeholder="المهام، الخبرة المطلوبة، المميزات..." /></label>
    </>
  );
}

function Msg({ state }: { state: JobState }) {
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

// Changes an application's status as soon as a new one is picked.
export function StatusSelect({ applicationId, current, options }: { applicationId: string; current: string; options: { value: string; label: string }[] }) {
  return (
    <form action={setApplicationStatus}>
      <input type="hidden" name="application_id" value={applicationId} />
      <label className="sr-only" htmlFor={`st-${applicationId}`}>حالة الطلب</label>
      <select id={`st-${applicationId}`} name="status" defaultValue={current}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="min-h-[44px] rounded-full border border-line bg-paper px-4 text-sm font-medium text-ink focus:border-violet focus:outline-none">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </form>
  );
}
