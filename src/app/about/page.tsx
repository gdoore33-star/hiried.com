import Link from 'next/link';
import { LegalPage } from '../legal-page';
import { getT } from '@/lib/i18n/server';

export const metadata = { title: 'عن Hiried | About Hiried' };

export default async function AboutPage() {
  const { t } = await getT();
  return (
    <LegalPage title={t('about.title')} updated="2026-12">
      <p className="text-xl">{t('about.lead')}</p>
      <h2>{t('about.whyTitle')}</h2>
      <ul>
        <li>{t('about.why1')}</li>
        <li>{t('about.why2')}</li>
        <li>{t('about.why3')}</li>
        <li>{t('about.why4')}</li>
      </ul>
      <h2>{t('about.seekersTitle')}</h2>
      <p>{t('about.seekers')}</p>
      <p><Link href="/signup" className="text-violet">{t('about.cta')}</Link></p>
      <h2>{t('menu.contact')}</h2>
      <p><a href="mailto:info@hiried.com" className="text-violet" dir="ltr">info@hiried.com</a></p>
      <p className="pt-6 text-muted">{t('menu.madeIn')} 🇸🇦</p>
    </LegalPage>
  );
}
