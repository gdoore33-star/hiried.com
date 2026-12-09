import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { cleanCv } from '@/lib/cv';
import { PrintButton } from './print-button';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="break-inside-avoid">
      <h2 className="mb-3 border-b-2 border-violet pb-1.5 text-lg font-bold text-violet">{title}</h2>
      {children}
    </section>
  );
}

async function CvSheet() {
  const user = await requireRole('applicant');
  const supabase = await createClient();
  const { data } = await supabase.from('cvs').select('*').eq('user_id', user.id).maybeSingle();
  if (!data) redirect('/account/cv/edit');
  const cv = cleanCv(data);
  const contact = [cv.phone, user.email, cv.city].filter(Boolean);

  return (
    <article className="mx-auto max-w-[820px] space-y-7 bg-white p-10 shadow-xl shadow-violet/10 print:max-w-none print:p-0 print:shadow-none">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <h1 className="text-4xl font-bold">{cv.full_name}</h1>
          {cv.headline && <p className="mt-1 text-xl text-violet">{cv.headline}</p>}
        </div>
        <ul className="space-y-1 text-sm text-muted">
          {contact.map((c) => <li key={c} dir="auto">{c}</li>)}
        </ul>
      </header>

      {cv.summary && <Section title="نبذة"><p className="leading-loose">{cv.summary}</p></Section>}

      {cv.experience.length > 0 && (
        <Section title="الخبرات">
          <div className="space-y-4">
            {cv.experience.map((e, i) => (
              <div key={i}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-bold">{e.title}{e.company ? ` — ${e.company}` : ''}</p>
                  {e.period && <p className="text-sm text-muted">{e.period}</p>}
                </div>
                {e.details && <p className="mt-1 whitespace-pre-line leading-relaxed text-muted">{e.details}</p>}
              </div>
            ))}
          </div>
        </Section>
      )}

      {cv.education.length > 0 && (
        <Section title="الشهادات">
          <div className="space-y-2">
            {cv.education.map((e, i) => (
              <div key={i} className="flex flex-wrap items-baseline justify-between gap-2">
                <p><span className="font-bold">{e.degree}</span>{e.school ? ` — ${e.school}` : ''}</p>
                {e.year && <p className="text-sm text-muted">{e.year}</p>}
              </div>
            ))}
          </div>
        </Section>
      )}

      {cv.courses.length > 0 && (
        <Section title="الدورات">
          <ul className="space-y-1.5">
            {cv.courses.map((c, i) => (
              <li key={i} className="flex flex-wrap justify-between gap-2">
                <span><span className="font-bold">{c.name}</span>{c.provider ? ` — ${c.provider}` : ''}</span>
                {c.year && <span className="text-sm text-muted">{c.year}</span>}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <div className="grid gap-7 sm:grid-cols-2">
        {cv.languages.length > 0 && (
          <Section title="اللغات">
            <ul className="space-y-1">
              {cv.languages.map((l, i) => <li key={i}>{l.name}{l.level ? ` — ${l.level}` : ''}</li>)}
            </ul>
          </Section>
        )}
        {cv.skills.length > 0 && (
          <Section title="المهارات">
            <ul className="flex flex-wrap gap-2">
              {cv.skills.map((s) => <li key={s} className="rounded-full bg-mist px-3 py-1 text-sm">{s}</li>)}
            </ul>
          </Section>
        )}
      </div>
    </article>
  );
}

export default function CvPage() {
  return (
    <main className="min-h-screen bg-mist px-4 py-8 text-ink print:bg-white print:p-0">
      <div className="mx-auto mb-6 flex max-w-[820px] flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/account" className="text-muted hover:text-ink">← حسابي</Link>
        <div className="flex gap-3">
          <Link href="/account/cv/edit" className="rounded-full border border-line bg-white px-6 py-3 font-medium hover:border-violet">عدّل</Link>
          <PrintButton />
        </div>
      </div>
      <Suspense fallback={<p className="text-center text-muted">جاري التحميل...</p>}>
        <CvSheet />
      </Suspense>
    </main>
  );
}
