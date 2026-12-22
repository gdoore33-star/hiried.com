import type { ReactNode } from 'react';
import { getLocale } from './server';
import { dictFor } from './dicts';
import { LocaleProvider } from './client';

// Reads the language cookie once per request and hands the right dictionary
// to the client components.
export async function LocaleRoot({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  return <LocaleProvider locale={locale} dict={dictFor(locale)}>{children}</LocaleProvider>;
}
