// CV shape, shared by the form, the page and the server action.
export type Education = { degree: string; school: string; year: string };
export type Experience = { title: string; company: string; period: string; details: string };
export type Course = { name: string; provider: string; year: string };
export type Language = { name: string; level: string };

export type Cv = {
  full_name: string;
  headline: string;
  phone: string;
  city: string;
  summary: string;
  education: Education[];
  experience: Experience[];
  courses: Course[];
  languages: Language[];
  skills: string[];
};

export const EMPTY_CV: Cv = {
  full_name: '', headline: '', phone: '', city: '', summary: '',
  education: [], experience: [], courses: [], languages: [], skills: [],
};

export const LANGUAGE_LEVELS = ['اللغة الأم', 'ممتاز', 'جيد جداً', 'جيد', 'مبتدئ'];

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const list = <T,>(v: unknown, max: number, map: (x: Record<string, unknown>) => T, keep: (x: T) => boolean): T[] =>
  Array.isArray(v) ? v.slice(0, max).map((x) => map((x ?? {}) as Record<string, unknown>)).filter(keep) : [];

// Cleans anything coming from the browser or the database into a Cv.
export function cleanCv(input: unknown): Cv {
  const o = (input ?? {}) as Record<string, unknown>;
  return {
    full_name: str(o.full_name, 100),
    headline: str(o.headline, 120),
    phone: str(o.phone, 30),
    city: str(o.city, 60),
    summary: str(o.summary, 1200),
    education: list(o.education, 10, (x) => ({ degree: str(x.degree, 120), school: str(x.school, 120), year: str(x.year, 20) }), (x) => !!(x.degree || x.school)),
    experience: list(o.experience, 15, (x) => ({ title: str(x.title, 120), company: str(x.company, 120), period: str(x.period, 40), details: str(x.details, 600) }), (x) => !!(x.title || x.company)),
    courses: list(o.courses, 20, (x) => ({ name: str(x.name, 120), provider: str(x.provider, 120), year: str(x.year, 20) }), (x) => !!x.name),
    languages: list(o.languages, 10, (x) => ({ name: str(x.name, 40), level: str(x.level, 30) }), (x) => !!x.name),
    skills: (Array.isArray(o.skills) ? o.skills : []).map((s) => str(s, 40)).filter(Boolean).slice(0, 30),
  };
}
