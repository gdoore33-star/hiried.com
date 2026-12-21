import { EDUCATION_LEVELS } from '@/lib/jobs';

// Hiried Match: compares a job's requirements with an applicant's CV and
// explains why. It never hides or rejects anyone: the company decides.

export type MatchJob = {
  title: string;
  city?: string | null;
  job_type?: string | null;
  education?: string | null;
  skills?: string[] | null;
  experience_years?: number | null;
};

export type MatchCv = {
  headline?: string | null;
  city?: string | null;
  skills?: string[] | null;
  education?: { degree: string }[] | null;
  experience?: { title: string }[] | null;
  years_experience?: number | null;
  preferred_job_type?: string | null;
};

export type MatchResult = { score: number; good: string[]; gaps: string[] };

const norm = (s: string) =>
  s.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();

// Highest level in the CV, by the words used in each degree (0 = unknown).
export function educationLevel(education: { degree: string }[] | null | undefined): number {
  const words: [number, RegExp][] = [
    [5, /دكتور|phd|doctor/],
    [4, /ماجستير|master|msc|mba/],
    [3, /بكالوريوس|بكالوريس|جامع|bachelor|bsc|ba\b/],
    [2, /دبلوم|diploma/],
    [1, /ثانوي|ثانويه|high school/],
  ];
  let best = 0;
  for (const e of education ?? []) {
    const d = norm(e.degree ?? '');
    for (const [lvl, re] of words) if (re.test(d)) { best = Math.max(best, lvl); break; }
  }
  return best;
}

function skillHit(required: string, have: string[]): boolean {
  const r = norm(required);
  return have.some((h) => { const x = norm(h); return x === r || x.includes(r) || r.includes(x); });
}

export function computeMatch(job: MatchJob, cv: MatchCv | null): MatchResult {
  if (!cv) return { score: 0, good: [], gaps: ['ما فيه سيرة ذاتية'] };
  const good: string[] = [];
  const gaps: string[] = [];
  let total = 0;
  let got = 0;

  const req = job.skills ?? [];
  if (req.length) {
    const have = cv.skills ?? [];
    const hits = req.filter((s) => skillHit(s, have));
    total += 40;
    got += (40 * hits.length) / req.length;
    if (hits.length) good.push(`عنده ${hits.length} من ${req.length} مهارات مطلوبة (${hits.slice(0, 4).join('، ')})`);
    const missing = req.filter((s) => !hits.includes(s));
    if (missing.length) gaps.push(`ناقصه: ${missing.slice(0, 4).join('، ')}`);
  }

  if (job.education) {
    const need = EDUCATION_LEVELS.indexOf(job.education) + 1;
    const have = educationLevel(cv.education);
    total += 20;
    if (have >= need) { got += 20; good.push(`المؤهل مناسب (${EDUCATION_LEVELS[have - 1] ?? job.education})`); }
    else if (have > 0) { got += 8; gaps.push(`المؤهل ${EDUCATION_LEVELS[have - 1]} والمطلوب ${job.education}`); }
    else gaps.push(`ما وضّح مؤهله (المطلوب ${job.education})`);
  }

  if (job.experience_years) {
    const years = cv.years_experience ?? null;
    total += 20;
    if (years !== null && years >= job.experience_years) { got += 20; good.push(`خبرة ${years} سنوات`); }
    else if (years !== null && years > 0) { got += (20 * years) / job.experience_years; gaps.push(`خبرة ${years} سنوات والمطلوب ${job.experience_years}`); }
    else gaps.push(`المطلوب خبرة ${job.experience_years} سنوات`);
  }

  if (job.city && job.job_type !== 'عن بُعد') {
    total += 10;
    if (cv.city && norm(cv.city) === norm(job.city)) { got += 10; good.push(`في نفس المدينة (${job.city})`); }
    else if (cv.city) gaps.push(`ساكن في ${cv.city} والوظيفة في ${job.city}`);
  }

  // Same field: words of the job title in the headline or past titles.
  const titleWords = norm(job.title).split(' ').filter((w) => w.length > 2);
  if (titleWords.length) {
    total += 10;
    const text = norm([cv.headline ?? '', ...(cv.experience ?? []).map((e) => e.title)].join(' '));
    if (titleWords.some((w) => text.includes(w))) { got += 10; good.push('خبرته في نفس المجال'); }
  }

  const score = total ? Math.round((100 * got) / total) : 0;
  return { score, good, gaps };
}

export function matchClass(score: number): string {
  if (score >= 75) return 'bg-[#DCFCE7] text-[#166534]';
  if (score >= 50) return 'bg-sky text-sky-ink';
  return 'bg-mist text-muted';
}

// Below this the application is refused; from here to PRIMARY_MATCH the
// applicant is a backup candidate; from PRIMARY_MATCH up, a main candidate.
export const MIN_MATCH = 30;
export const PRIMARY_MATCH = 60;

export function tierOf(score: number): 'primary' | 'backup' | 'low' {
  if (score >= PRIMARY_MATCH) return 'primary';
  if (score >= MIN_MATCH) return 'backup';
  return 'low';
}
