import Link from 'next/link';
import { LegalPage } from '../legal-page';
import { getT } from '@/lib/i18n/server';

export const metadata = { title: 'للشركات | Hiried for companies' };

export default async function ForCompaniesPage() {
  const { t } = await getT();
  const steps = [1, 2, 3, 4, 5].map((i) => [t(`fc.s${i}t`), t(`fc.s${i}`)]);
  return (
    <LegalPage title={t('fc.title')} updated="2026-12">
      <p className="text-xl">{t('fc.lead')}</p>
      <ol className="space-y-4">
        {steps.map(([title, text], i) => (
          <li key={i} className="!ms-0 flex !list-none gap-4 rounded-2xl border border-line bg-paper p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet font-bold text-white">{i + 1}</span>
            <span><b className="block text-lg">{title}</b><span className="text-muted">{text}</span></span>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-3 pt-4">
        <Link href="/company/request" className="rounded-full bg-violet px-8 py-4 font-bold text-white hover:bg-violet-dark">{t('fc.request')}</Link>
        <Link href="/company/login" className="rounded-full border border-line px-8 py-4 font-bold hover:border-violet">{t('fc.haveCode')}</Link>
      </div>
    </LegalPage>
  );
}
