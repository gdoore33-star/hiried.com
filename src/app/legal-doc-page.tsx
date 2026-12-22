import Link from 'next/link';
import { LegalPage } from './legal-page';
import { getT } from '@/lib/i18n/server';
import { legalDoc } from '@/lib/i18n/legal';

// Renders the privacy policy or the terms in the visitor's language.
export async function LegalDocPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const { t, locale } = await getT();
  const doc = legalDoc(kind, locale);
  const item = (s: string) => {
    const i = s.search(/[:：]/);
    return i > 0 && i < 60 ? <><b>{s.slice(0, i + 1)}</b>{s.slice(i + 1)}</> : s;
  };
  return (
    <LegalPage title={doc.title} updated="2026-12">
      <p>{doc.intro}</p>
      {doc.sections.map((sec) => (
        <section key={sec.h} className="space-y-3">
          <h2>{sec.h}</h2>
          {sec.items && <ul>{sec.items.map((x) => <li key={x}>{item(x)}</li>)}</ul>}
          {sec.p && <p>{sec.p}</p>}
        </section>
      ))}
      {kind === 'privacy' && (
        <p className="flex flex-wrap gap-4">
          <Link href="/account" className="text-violet">{t('nav.account')}</Link>
          <Link href="/account/delete" className="text-violet">{t('legal.deleteAccount')}</Link>
        </p>
      )}
      <h2>{t('menu.contact')}</h2>
      <p><a href="mailto:info@hiried.com" className="text-violet" dir="ltr">info@hiried.com</a></p>
    </LegalPage>
  );
}
