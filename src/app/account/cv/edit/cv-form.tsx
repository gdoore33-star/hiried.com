'use client';
import { useActionState, useState } from 'react';
import Link from 'next/link';
import { saveCv, type SaveState } from '@/app/account/actions';
import { LANGUAGE_LEVELS, type Cv } from '@/lib/cv';
import { JOB_TYPE_OPTIONS } from '@/lib/jobs';

const input = 'w-full rounded-xl border border-line bg-mist px-4 py-3 text-ink placeholder:text-muted focus:border-violet focus:outline-none';
const label = 'block space-y-1.5';
const cap = 'text-sm text-muted';
const card = 'space-y-4 rounded-[28px] border border-line bg-paper p-6';

type ListKey = 'education' | 'experience' | 'courses' | 'languages' | 'projects';

export function CvForm({ initial }: { initial: Cv }) {
  const [cv, setCv] = useState<Cv>(initial);
  const [skillsText, setSkillsText] = useState(initial.skills.join('، '));
  const [state, action, pending] = useActionState<SaveState, FormData>(saveCv, undefined);

  const set = <K extends keyof Cv>(key: K, value: Cv[K]) => setCv((c) => ({ ...c, [key]: value }));
  const setItem = (key: ListKey, i: number, field: string, value: string) =>
    setCv((c) => ({ ...c, [key]: (c[key] as Record<string, string>[]).map((it, j) => (j === i ? { ...it, [field]: value } : it)) }));
  const add = (key: ListKey, blank: Record<string, string>) => setCv((c) => ({ ...c, [key]: [...(c[key] as Record<string, string>[]), blank] }));
  const remove = (key: ListKey, i: number) => setCv((c) => ({ ...c, [key]: (c[key] as unknown[]).filter((_, j) => j !== i) }));

  const skills = skillsText.split(/[,،\n]/).map((s) => s.trim()).filter(Boolean);
  const payload = JSON.stringify({ ...cv, skills });

  const removeBtn = (key: ListKey, i: number) => (
    <button type="button" onClick={() => remove(key, i)} className="text-sm text-[#BE123C] hover:underline">حذف</button>
  );
  const addBtn = (key: ListKey, blank: Record<string, string>, text: string) => (
    <button type="button" onClick={() => add(key, blank)} className="rounded-full border-2 border-dashed border-line px-5 py-2.5 text-sm font-medium text-violet hover:border-violet">
      + {text}
    </button>
  );

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="payload" value={payload} />

      <section className={card}>
        <h2 className="text-xl font-bold">بياناتك الأساسية</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}><span className={cap}>الاسم الكامل *</span>
            <input required value={cv.full_name} onChange={(e) => set('full_name', e.target.value)} className={input} autoComplete="name" /></label>
          <label className={label}><span className={cap}>المسمى الوظيفي (مثلاً: محاسب، مطوّر ويب)</span>
            <input value={cv.headline} onChange={(e) => set('headline', e.target.value)} className={input} /></label>
          <label className={label}><span className={cap}>رقم الجوال</span>
            <input value={cv.phone} onChange={(e) => set('phone', e.target.value)} className={input} dir="ltr" autoComplete="tel" /></label>
          <label className={label}><span className={cap}>المدينة</span>
            <input value={cv.city} onChange={(e) => set('city', e.target.value)} className={input} /></label>
        </div>
        <label className={label}><span className={cap}>نبذة عنك (سطرين أو ثلاثة)</span>
          <textarea rows={3} value={cv.summary} onChange={(e) => set('summary', e.target.value)} className={input} /></label>
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold">الوظيفة اللي تدور عليها</h2>
        <p className="text-sm text-muted">نستخدمها نقترح لك وظائف تناسبك، ونوضح للشركة مدى توافقك.</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className={label}><span className={cap}>سنوات الخبرة</span>
            <input inputMode="numeric" value={cv.years_experience ?? ''} onChange={(e) => set('years_experience', e.target.value === '' ? null : Number(e.target.value.replace(/[^\d]/g, '')) || 0)} className={input} dir="ltr" placeholder="0" /></label>
          <label className={label}><span className={cap}>الراتب المتوقع (ريال شهرياً)</span>
            <input inputMode="numeric" value={cv.expected_salary ?? ''} onChange={(e) => set('expected_salary', e.target.value === '' ? null : Number(e.target.value.replace(/[^\d]/g, '')) || 0)} className={input} dir="ltr" /></label>
          <label className={label}><span className={cap}>نوع العمل المفضل</span>
            <select value={cv.preferred_job_type} onChange={(e) => set('preferred_job_type', e.target.value)} className={input}>
              <option value="">أي نوع</option>
              {JOB_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select></label>
        </div>
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold">الشهادات</h2>
        {cv.education.map((ed, i) => (
          <div key={i} className="grid gap-3 rounded-2xl bg-mist p-4 sm:grid-cols-3">
            <input aria-label="الشهادة" placeholder="الشهادة (بكالوريوس محاسبة)" value={ed.degree} onChange={(e) => setItem('education', i, 'degree', e.target.value)} className={input} />
            <input aria-label="الجامعة أو المدرسة" placeholder="الجامعة" value={ed.school} onChange={(e) => setItem('education', i, 'school', e.target.value)} className={input} />
            <div className="flex items-center gap-3">
              <input aria-label="سنة التخرج" placeholder="سنة التخرج" value={ed.year} onChange={(e) => setItem('education', i, 'year', e.target.value)} className={input} />
              {removeBtn('education', i)}
            </div>
          </div>
        ))}
        {addBtn('education', { degree: '', school: '', year: '' }, 'أضف شهادة')}
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold">الخبرات</h2>
        {cv.experience.map((ex, i) => (
          <div key={i} className="space-y-3 rounded-2xl bg-mist p-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <input aria-label="المسمى" placeholder="المسمى الوظيفي" value={ex.title} onChange={(e) => setItem('experience', i, 'title', e.target.value)} className={input} />
              <input aria-label="الشركة" placeholder="الشركة" value={ex.company} onChange={(e) => setItem('experience', i, 'company', e.target.value)} className={input} />
              <input aria-label="المدة" placeholder="المدة (2022 – 2024)" value={ex.period} onChange={(e) => setItem('experience', i, 'period', e.target.value)} className={input} />
            </div>
            <textarea aria-label="وش كنت تسوي" rows={2} placeholder="وش كنت تسوي؟ وأهم إنجازاتك" value={ex.details} onChange={(e) => setItem('experience', i, 'details', e.target.value)} className={input} />
            {removeBtn('experience', i)}
          </div>
        ))}
        {addBtn('experience', { title: '', company: '', period: '', details: '' }, 'أضف خبرة')}
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold">المشاريع والأعمال السابقة</h2>
        {cv.projects.map((pr, i) => (
          <div key={i} className="space-y-3 rounded-2xl bg-mist p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <input aria-label="اسم المشروع" placeholder="اسم المشروع" value={pr.name} onChange={(e) => setItem('projects', i, 'name', e.target.value)} className={input} />
              <input aria-label="رابط" placeholder="رابط (اختياري)" value={pr.link} onChange={(e) => setItem('projects', i, 'link', e.target.value)} className={input} dir="ltr" />
            </div>
            <textarea aria-label="وصف المشروع" rows={2} placeholder="وش سويت فيه؟" value={pr.details} onChange={(e) => setItem('projects', i, 'details', e.target.value)} className={input} />
            {removeBtn('projects', i)}
          </div>
        ))}
        {addBtn('projects', { name: '', link: '', details: '' }, 'أضف مشروع')}
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold">الدورات والشهادات المهنية</h2>
        {cv.courses.map((co, i) => (
          <div key={i} className="grid gap-3 rounded-2xl bg-mist p-4 sm:grid-cols-3">
            <input aria-label="اسم الدورة" placeholder="اسم الدورة" value={co.name} onChange={(e) => setItem('courses', i, 'name', e.target.value)} className={input} />
            <input aria-label="الجهة" placeholder="الجهة" value={co.provider} onChange={(e) => setItem('courses', i, 'provider', e.target.value)} className={input} />
            <div className="flex items-center gap-3">
              <input aria-label="السنة" placeholder="السنة" value={co.year} onChange={(e) => setItem('courses', i, 'year', e.target.value)} className={input} />
              {removeBtn('courses', i)}
            </div>
          </div>
        ))}
        {addBtn('courses', { name: '', provider: '', year: '' }, 'أضف دورة')}
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold">اللغات</h2>
        {cv.languages.map((lg, i) => (
          <div key={i} className="flex flex-wrap items-center gap-3 rounded-2xl bg-mist p-4">
            <input aria-label="اللغة" placeholder="اللغة" value={lg.name} onChange={(e) => setItem('languages', i, 'name', e.target.value)} className={`${input} max-w-xs`} />
            <select aria-label="المستوى" value={lg.level} onChange={(e) => setItem('languages', i, 'level', e.target.value)} className={`${input} max-w-[180px]`}>
              <option value="">المستوى</option>
              {LANGUAGE_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
            {removeBtn('languages', i)}
          </div>
        ))}
        {addBtn('languages', { name: '', level: '' }, 'أضف لغة')}
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold">المهارات</h2>
        <label className={label}><span className={cap}>افصل بينها بفاصلة (مثلاً: Excel، خدمة العملاء، العمل الجماعي)</span>
          <textarea rows={2} value={skillsText} onChange={(e) => setSkillsText(e.target.value)} className={input} /></label>
      </section>

      {state?.error && <p role="alert" className="text-center text-[#BE123C]">{state.error}</p>}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className="rounded-full bg-violet px-10 py-4 text-lg font-bold text-white hover:bg-violet-dark disabled:opacity-60">
          {pending ? 'جاري الحفظ...' : 'احفظ وطلّع سيرتي'}
        </button>
        <Link href="/account" className="text-muted hover:text-ink">رجوع</Link>
      </div>
    </form>
  );
}
