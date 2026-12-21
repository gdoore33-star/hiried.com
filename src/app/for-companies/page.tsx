import Link from 'next/link';
import { LegalPage } from '../legal-page';

export const metadata = { title: 'للشركات | Hiried' };

const STEPS = [
  ['اطلبوا التعاقد', 'أدخلوا اسم الشركة وبريدها الإلكتروني في نموذج طلب التعاقد، وسيصلكم ردّنا خلال دقائق.'],
  ['استلموا كود الدخول', 'بعد الموافقة يصلكم كود خاص بشركتكم بالبريد الإلكتروني، تدخلون به لوحة الشركة دون كلمة مرور. الفترة التجريبية ثلاثة أشهر.'],
  ['انشروا وظائفكم', 'حددوا المؤهل والخبرة والمهارات والراتب، وتُحسب لكل متقدم نسبة توافق مع الوظيفة.'],
  ['حدّدوا يوم المقابلات', 'اختاروا يوماً وساعات للمقابلة، وادعوا المرشحين الأساسيين؛ ينتظرون في صالة الانتظار وتُدخلونهم بالدور.'],
  ['قيّموا واختاروا', 'نموذج تقييم لكل مرشح، ومقارنة بين المرشحين، ورسائل جاهزة للقبول أو الاعتذار.'],
];

export default function ForCompaniesPage() {
  return (
    <LegalPage title="للشركات" updated="ديسمبر ٢٠٢٦">
      <p className="text-xl">وظّفوا أسرع وبوضوح: من نشر الوظيفة حتى مقابلة الفيديو والقرار، في لوحة واحدة.</p>
      <ol className="space-y-4">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="!mr-0 flex !list-none gap-4 rounded-2xl border border-line bg-paper p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet font-bold text-white">{i + 1}</span>
            <span><b className="block text-lg">{title}</b><span className="text-muted">{text}</span></span>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-3 pt-4">
        <Link href="/company/request" className="rounded-full bg-violet px-8 py-4 font-bold text-white hover:bg-violet-dark">اطلبوا كود التعاقد</Link>
        <Link href="/company/login" className="rounded-full border border-line px-8 py-4 font-bold hover:border-violet">لديكم كود؟ ادخلوا</Link>
      </div>
    </LegalPage>
  );
}
