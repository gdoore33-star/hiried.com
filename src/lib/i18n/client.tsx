'use client';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { DEFAULT_LOCALE, LOCALE_COOKIE, dirOf, makeT, type Dict, type Locale, type T } from './index';

const Ctx = createContext<{ locale: Locale; dict: Dict }>({ locale: DEFAULT_LOCALE, dict: {} });

export function LocaleProvider({ locale, dict, children }: { locale: Locale; dict: Dict; children: ReactNode }) {
  return <Ctx.Provider value={{ locale, dict }}>{children}</Ctx.Provider>;
}

export function useT(): { t: T; locale: Locale; dir: 'rtl' | 'ltr' } {
  const { locale, dict } = useContext(Ctx);
  const t = useMemo(() => makeT(dict, dict), [dict]);
  return { t, locale, dir: dirOf(locale) };
}

export function setLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
  window.location.reload();
}
