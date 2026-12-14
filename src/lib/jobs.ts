export const EDUCATION_LEVELS = ['ثانوي', 'دبلوم', 'بكالوريوس', 'ماجستير', 'دكتوراه'];

export const JOB_TYPE_OPTIONS = ['دوام كامل', 'دوام جزئي', 'عن بُعد', 'هجين', 'تدريب', 'عقد مؤقت'];

export const REPORT_REASONS = [
  { value: 'fake', label: 'وظيفة وهمية' },
  { value: 'misleading', label: 'معلومات مضللة' },
  { value: 'payment', label: 'يطلبون فلوس من المتقدم' },
  { value: 'offensive', label: 'محتوى مسيء' },
  { value: 'other', label: 'سبب آخر' },
];

// "Excel، تواصل, SQL" → ['Excel', 'تواصل', 'SQL']
export function splitList(text: string, max: number, maxLen = 60): string[] {
  const seen = new Set<string>();
  return text
    .split(/[,،\n]/)
    .map((s) => s.trim().slice(0, maxLen))
    .filter((s) => s && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase()))
    .slice(0, max);
}

export function fmtSalary(min?: number | null, max?: number | null): string | null {
  const f = (n: number) => n.toLocaleString('ar-SA');
  if (min && max) return `${f(min)} – ${f(max)} ريال`;
  if (min) return `من ${f(min)} ريال`;
  if (max) return `حتى ${f(max)} ريال`;
  return null;
}
