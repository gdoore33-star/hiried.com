import type { ReactNode } from 'react';
import { SiteHeader } from './site-header';
import { SiteFooter } from './site-footer';

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <main className="min-h-screen bg-paper text-ink">
      <SiteHeader />
      <article className="mx-auto max-w-3xl space-y-6 px-6 pb-16 pt-4 leading-loose [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold [&_li]:mr-5 [&_li]:list-disc">
        <h1 className="text-4xl font-bold">{title}</h1>
        <p className="text-sm text-muted">آخر تحديث: {updated}</p>
        {children}
      </article>
      <SiteFooter />
    </main>
  );
}
