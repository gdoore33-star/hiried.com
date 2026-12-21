import Link from 'next/link';
import { LegalPage } from '../legal-page';

export const metadata = { title: 'عن Hiried' };

export default function AboutPage() {
  return (
    <LegalPage title="عن Hiried" updated="ديسمبر ٢٠٢٦">
      <p className="text-xl">
        Hiried منصة توظيف سعودية تربط الباحثين عن عمل بالشركات، وتجعل رحلة التوظيف واضحة من لحظة نشر الوظيفة حتى القبول.
      </p>
      <h2>ما الذي يميّزنا؟</h2>
      <ul>
        <li><b>مقابلات فيديو مباشرة</b> من المتصفح، دون تحميل أي برنامج، مع صالة انتظار تُدخل المتقدمين بالدور.</li>
        <li><b>تتبّع الطلب:</b> يعرف المتقدم أين وصل طلبه في كل مرحلة، وتصله رسالة مع كل تحديث.</li>
        <li><b>المطابقة الذكية:</b> نسبة توافق بين ملف المتقدم ومتطلبات الوظيفة، مع توضيح الأسباب.</li>
        <li><b>شركات موثّقة:</b> نتحقق من السجل التجاري، ونتيح الإبلاغ عن الإعلانات المشبوهة.</li>
      </ul>
      <h2>للباحثين عن عمل</h2>
      <p>أنشئ حسابك مجاناً، واملأ سيرتك الذاتية مرة واحدة، ثم قدّم على الوظائف المناسبة لك بضغطة زر.</p>
      <p><Link href="/signup" className="text-violet">أنشئ حسابك الآن ←</Link></p>
      <h2>تواصل معنا</h2>
      <p><a href="mailto:info@hiried.com" className="text-violet" dir="ltr">info@hiried.com</a></p>
      <p className="pt-6 text-muted">صُنع في السعودية 🇸🇦</p>
    </LegalPage>
  );
}
