import type { ReactNode } from 'react';
import { SiteHeader } from './site-header';
import { SiteFooter } from './site-footer';
import { getT } from '@/lib/i18n/server';

// arabicOnly: the text below is in Arabic; other languages see a short note.
export async function LegalPage({ title, updated, arabicOnly = false, children }: { title: string; updated: string; arabicOnly?: boolean; children: ReactNode }) {
  const { t, locale } = await getT();
  return (
    <main className="min-h-screen bg-paper text-ink">
      <SiteHeader />
      <article className="mx-auto max-w-3xl space-y-6 px-6 pb-16 pt-8 leading-loose [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold [&_li]:ms-5 [&_li]:list-disc">
        {arabicOnly && locale !== 'ar' && (
          <p className="rounded-2xl bg-mist p-4 text-sm">{t('legal.arabicOnly')}</p>
        )}
        <div dir={arabicOnly ? 'rtl' : undefined} className="space-y-6">
          <h1 className="text-4xl font-bold">{title}</h1>
          <p className="text-sm text-muted">{t('legal.updated', { d: updated })}</p>
          {children}
        </div>
      </article>
      <SiteFooter />
    </main>
  );
}
