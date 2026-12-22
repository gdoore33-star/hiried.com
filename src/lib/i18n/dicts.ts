import ar from './dict/ar';
import en from './dict/en';
import ur from './dict/ur';
import fr from './dict/fr';
import zh from './dict/zh';
import { makeT, type Dict, type Locale, type T } from './index';

export const DICTS: Record<Locale, Dict> = { ar, en, ur, fr, zh };

// Arabic falls back to itself; every other language falls back to English, then Arabic.
export function dictFor(locale: Locale): Dict {
  if (locale === 'ar') return ar;
  return { ...ar, ...en, ...DICTS[locale] };
}

export function tFor(locale: Locale): T {
  return makeT(dictFor(locale), ar);
}
