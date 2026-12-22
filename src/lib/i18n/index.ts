// Languages of the public site. Arabic is the default and the fallback.
export const LOCALES = [
  { code: 'ar', label: 'العربية', dir: 'rtl' },
  { code: 'en', label: 'English', dir: 'ltr' },
  { code: 'ur', label: 'اردو', dir: 'rtl' },
  { code: 'fr', label: 'Français', dir: 'ltr' },
  { code: 'zh', label: '中文', dir: 'ltr' },
] as const;

export type Locale = (typeof LOCALES)[number]['code'];
export const DEFAULT_LOCALE: Locale = 'ar';
export const LOCALE_COOKIE = 'hiried-lang';

export function isLocale(v: unknown): v is Locale {
  return LOCALES.some((l) => l.code === v);
}

export function dirOf(locale: Locale): 'rtl' | 'ltr' {
  return LOCALES.find((l) => l.code === locale)?.dir ?? 'rtl';
}

// Digits and dates: Arabic script locales keep Arabic digits.
export function numberLocale(locale: Locale): string {
  return locale === 'ar' ? 'ar-SA' : locale === 'ur' ? 'ur-PK' : locale === 'fr' ? 'fr-FR' : 'en-US';
}

export type Dict = Record<string, string>;
export type T = (key: string, vars?: Record<string, string | number>) => string;

export function makeT(dict: Dict, fallback: Dict): T {
  return (key, vars) => {
    let s = dict[key] ?? fallback[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  };
}

// Stored values (education levels, job types) are saved in Arabic; show them translated.
export function tv(t: T, value: string | null | undefined): string {
  if (!value) return '';
  const key = `v.${value}`;
  const out = t(key);
  return out === key ? value : out;
}

// A job's title in the visitor's language: Arabic as typed, else the English title.
export function jobTitle(job: { title: string; title_en?: string | null }, locale: Locale): string {
  return locale !== 'ar' && job.title_en ? job.title_en : job.title;
}

export function fmtSalaryT(min: number | null | undefined, max: number | null | undefined, t: T, locale: Locale): string | null {
  const f = (n: number) => n.toLocaleString(numberLocale(locale));
  if (min && max) return t('salary.range', { min: f(min), max: f(max) });
  if (min) return t('salary.from', { n: f(min) });
  if (max) return t('salary.to', { n: f(max) });
  return null;
}
