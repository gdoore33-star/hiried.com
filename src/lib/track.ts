// Hiried Track: the stages an application goes through, in order.
export const STAGES = [
  { value: 'received', label: 'تم استلام الطلب', cls: 'bg-mist text-ink' },
  { value: 'seen', label: 'تم الاطلاع على الطلب', cls: 'bg-[#EDE9FE] text-violet-dark' },
  { value: 'reviewing', label: 'تحت المراجعة', cls: 'bg-[#FEF3C7] text-[#92400E]' },
  { value: 'shortlisted', label: 'تم ترشيحك للمقابلة', cls: 'bg-sky text-sky-ink' },
  { value: 'interview_scheduled', label: 'تم تحديد المقابلة', cls: 'bg-sky text-sky-ink' },
  { value: 'accepted', label: 'تم القبول', cls: 'bg-[#DCFCE7] text-[#166534]' },
  { value: 'rejected', label: 'تم الاعتذار', cls: 'bg-[#FEE2E2] text-[#991B1B]' },
] as const;

export type Stage = (typeof STAGES)[number]['value'];

export const STAGE_VALUES = STAGES.map((s) => s.value) as readonly string[];

export function stageInfo(value: string | null | undefined) {
  return STAGES.find((s) => s.value === value) ?? STAGES[0];
}

// Index in the visible progress line (rejected sits at the end on its own).
export function stageStep(value: string): number {
  const i = STAGES.findIndex((s) => s.value === value);
  return i < 0 ? 0 : i;
}

// What the company sees in its menu (the applicant sees the label above).
export const COMPANY_STAGE_LABELS: Record<string, string> = {
  received: 'جديد',
  seen: 'تم الاطلاع',
  reviewing: 'تحت المراجعة',
  shortlisted: 'مرشّح للمقابلة',
  interview_scheduled: 'مقابلة محددة',
  accepted: 'مقبول',
  rejected: 'اعتذار',
};

// Ready-made messages the company can send with a stage change.
export const STAGE_TEMPLATES: Record<string, string> = {
  shortlisted: 'سعداء نبلغك إن ملفك عجبنا وتم ترشيحك للمقابلة. بنتواصل معك قريب لتحديد الموعد.',
  accepted: 'مبروك! يسعدنا نبلغك بقبولك في الوظيفة، وبنتواصل معك بخصوص الخطوات الجاية.',
  rejected: 'نشكرك على اهتمامك ووقتك. بعد المراجعة قررنا نكمل مع مرشحين آخرين، ونتمنى لك التوفيق ونرحب بتقديمك على وظائفنا الجاية.',
  reviewing: 'طلبك الحين تحت المراجعة عند فريقنا، وبنبلغك بأي تحديث.',
};
