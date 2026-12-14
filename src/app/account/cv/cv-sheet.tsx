import type { Cv } from '@/lib/cv';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="break-inside-avoid">
      <h2 className="mb-3 border-b-2 border-violet pb-1.5 text-lg font-bold text-violet">{title}</h2>
      {children}
    </section>
  );
}

export function CvSheetView({ cv, email, avatarUrl }: { cv: Cv; email?: string | null; avatarUrl?: string | null }) {
  const contact = [cv.phone, email, cv.city].filter(Boolean) as string[];

  return (
    <article className="mx-auto max-w-[820px] space-y-7 bg-white p-10 shadow-xl shadow-violet/10 print:max-w-none print:p-0 print:shadow-none">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div className="flex items-center gap-5">
          {avatarUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="" className="h-24 w-24 rounded-full object-cover" />
          )}
          <div>
          <h1 className="text-4xl font-bold">{cv.full_name}</h1>
          {cv.headline && <p className="mt-1 text-xl text-violet">{cv.headline}</p>}
          </div>
        </div>
        <ul className="space-y-1 text-sm text-muted">
          {contact.map((c) => <li key={c} dir="auto">{c}</li>)}
        </ul>
      </header>

      {cv.summary && <Section title="نبذة"><p className="leading-loose">{cv.summary}</p></Section>}

      {(cv.years_experience != null || cv.preferred_job_type || cv.expected_salary) && (
        <p className="flex flex-wrap gap-2 text-sm">
          {cv.years_experience != null && <span className="rounded-full bg-mist px-3 py-1">خبرة {cv.years_experience} سنوات</span>}
          {cv.preferred_job_type && <span className="rounded-full bg-mist px-3 py-1">يفضّل: {cv.preferred_job_type}</span>}
          {cv.expected_salary ? <span className="rounded-full bg-mist px-3 py-1">الراتب المتوقع: {cv.expected_salary.toLocaleString('ar-SA')} ريال</span> : null}
        </p>
      )}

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

      {cv.projects.length > 0 && (
        <Section title="المشاريع والأعمال">
          <div className="space-y-3">
            {cv.projects.map((p, i) => (
              <div key={i}>
                <p className="font-bold">
                  {p.name}
                  {p.link && <a href={p.link} target="_blank" rel="noopener noreferrer nofollow" className="mr-2 text-sm font-normal text-violet hover:underline print:text-ink" dir="ltr">{p.link.replace(/^https?:\/\//, '')}</a>}
                </p>
                {p.details && <p className="mt-1 whitespace-pre-line leading-relaxed text-muted">{p.details}</p>}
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

