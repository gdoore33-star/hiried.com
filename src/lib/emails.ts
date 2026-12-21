import 'server-only';
import { ADMIN_INBOX, SITE_URL, escapeHtml, fmtDateAr, fmtDateTimeAr, layout, sendEmail, sendEmailWithId } from '@/lib/email';

// All the platform's emails in one place.

export function emailContractRequestReceived(to: string, companyName: string) {
  // layout() escapes the title itself.
  return sendEmail(
    to,
    'وصلنا طلب التعاقد مع Hiried',
    layout(
      `أهلاً ${companyName}`,
      `<p>شكراً على طلب التعاقد مع <b>Hiried</b>. وصلنا طلبكم، و<b>بيتم الرد عليكم خلال ١٠ دقائق</b>.</p>
       <p>بعد الموافقة بيوصلكم على هذا الإيميل <b>كود الدخول</b> للوحة الشركة، تنشرون منها وظائفكم وتستقبلون المتقدمين.</p>`,
    ),
  );
}

export function emailAdminNewRequest(companyName: string, companyEmail: string) {
  return sendEmail(
    ADMIN_INBOX,
    `طلب تعاقد جديد: ${companyName}`,
    layout(
      'طلب تعاقد جديد',
      `<p>الشركة: <b>${escapeHtml(companyName)}</b><br>الإيميل: <span dir="ltr">${escapeHtml(companyEmail)}</span></p>
       <p>وعدناهم بالرد خلال ١٠ دقائق.</p>`,
      { text: 'افتح لوحة الأدمن', url: `${SITE_URL}/admin` },
    ),
  );
}

export function emailCompanyCode(to: string, companyName: string, code: string, expires: Date, kind: 'approved' | 'new_code') {
  const intro =
    kind === 'approved'
      ? `<p>تمت الموافقة على تعاقد <b>${escapeHtml(companyName)}</b> مع Hiried. هذا كود الدخول للوحة الشركة:</p>`
      : `<p>تم إصدار كود دخول جديد لـ <b>${escapeHtml(companyName)}</b>، والكود القديم توقف:</p>`;
  return sendEmail(
    to,
    kind === 'approved' ? 'كود الدخول للوحة شركتكم في Hiried' : 'كود دخول جديد لـ Hiried',
    layout(
      kind === 'approved' ? 'أهلاً بكم في Hiried' : 'كود دخول جديد',
      `${intro}
       <p style="text-align:center;margin:20px 0"><span dir="ltr" style="display:inline-block;font-family:monospace;font-size:26px;font-weight:bold;letter-spacing:3px;background:#F6F3FF;border:1px solid #DDD6FE;border-radius:14px;padding:14px 22px">${escapeHtml(code)}</span></p>
       <p>العقد ساري لين <b>${fmtDateAr(expires)}</b>، وقبل نهايته بنرسل لكم تذكير.</p>
       <p style="font-size:14px">احتفظوا بالكود ولا تشاركونه مع أحد من خارج الشركة.</p>`,
      { text: 'ادخلوا بالكود', url: `${SITE_URL}/company/login` },
    ),
  );
}

export function emailContractExtended(to: string, companyName: string, expires: Date) {
  return sendEmail(
    to,
    'تم تمديد عقدكم مع Hiried',
    layout(
      'تم تمديد العقد',
      `<p>تم تمديد عقد <b>${escapeHtml(companyName)}</b>، وصار ساري لين <b>${fmtDateAr(expires)}</b>. نفس كود الدخول يشتغل.</p>`,
      { text: 'لوحة الشركة', url: `${SITE_URL}/company` },
    ),
  );
}

export function emailContractReminder(to: string, companyName: string, expires: Date, daysLeft: number) {
  return sendEmail(
    to,
    `تذكير: عقدكم مع Hiried ينتهي بعد ${daysLeft} أيام`,
    layout(
      `باقي ${daysLeft} أيام على نهاية العقد`,
      `<p>عقد <b>${escapeHtml(companyName)}</b> مع Hiried ينتهي في <b>${fmtDateAr(expires)}</b>، وبعدها يتوقف كود الدخول تلقائياً.</p>
       <p>للتجديد ردّوا على هذا الإيميل، أو راسلونا على <span dir="ltr">info@hiried.com</span>.</p>`,
    ),
  );
}

export function emailApplicationReceived(to: string, name: string, jobTitle: string, companyName?: string | null) {
  return sendEmail(
    to,
    `وصلنا طلبك: ${jobTitle}`,
    layout(
      `شكراً على تقديمك${name ? `، ${name}` : ''}`,
      `<p>وصلنا طلبك على وظيفة <b>${escapeHtml(jobTitle)}</b>${companyName ? ` في <b>${escapeHtml(companyName)}</b>` : ''}، وانرسلت سيرتك الذاتية معه.</p>
       <p>قبل موعد المقابلة المرئية بنص ساعة بتوصلك رسالة تذكير. وتقدر تتابع حالة طلبك من حسابك.</p>`,
      { text: 'تابع طلبك', url: `${SITE_URL}/account` },
    ),
  );
}

// --- Interviews -------------------------------------------------------------

type InterviewMail = { to: string; name: string; jobTitle: string; companyName: string; when: Date; interviewId: string };

export function emailInterviewScheduled(m: InterviewMail, forCompany = false) {
  const who = forCompany ? `مع <b>${escapeHtml(m.name)}</b>` : `مع <b>${escapeHtml(m.companyName)}</b>`;
  return sendEmail(
    m.to,
    `موعد مقابلة مرئية: ${m.jobTitle}`,
    layout(
      'تم تحديد موعد مقابلة مرئية',
      `<p>مقابلة مرئية ${who} على وظيفة <b>${escapeHtml(m.jobTitle)}</b>.</p>
       <p style="font-size:18px"><b>${fmtDateTimeAr(m.when)}</b> (بتوقيت السعودية)</p>
       <p>المقابلة من المتصفح بدون تحميل أي برنامج. قبل الدخول تقدر تجرب الكاميرا والمايك، ويفتح الرابط قبل الموعد بـ ١٥ دقيقة.</p>
       <p>قبل الموعد بنص ساعة بتوصلك رسالة تذكير.</p>`,
      { text: 'رابط المقابلة', url: `${SITE_URL}/interview/${m.interviewId}` },
    ),
  );
}

// Scheduled with Resend to arrive 30 minutes before the interview.
export function scheduleInterviewReminder(m: InterviewMail, forCompany = false) {
  const sendAt = new Date(m.when.getTime() - 30 * 60 * 1000);
  if (sendAt.getTime() < Date.now() + 2 * 60 * 1000) return Promise.resolve(null);
  const who = forCompany ? escapeHtml(m.name) : escapeHtml(m.companyName);
  return sendEmailWithId(
    m.to,
    `تذكير: مقابلتك بعد نص ساعة`,
    layout(
      'مقابلتك بعد نص ساعة',
      `<p>تذكير بمقابلتك المرئية مع <b>${who}</b> على وظيفة <b>${escapeHtml(m.jobTitle)}</b>، الساعة <b>${fmtDateTimeAr(m.when)}</b>.</p>
       <p>جهّز مكان هادي، وتأكد من الكاميرا والمايك والإنترنت.</p>`,
      { text: 'ادخل المقابلة', url: `${SITE_URL}/interview/${m.interviewId}` },
    ),
    sendAt,
  );
}

export function emailInterviewCancelled(to: string, jobTitle: string, when: Date) {
  return sendEmail(
    to,
    `تم إلغاء المقابلة: ${jobTitle}`,
    layout(
      'تم إلغاء موعد المقابلة',
      `<p>تم إلغاء المقابلة المرئية على وظيفة <b>${escapeHtml(jobTitle)}</b> اللي كانت ${fmtDateTimeAr(when)}.</p>
       <p>إذا انحدد موعد جديد بنرسل لك رسالة.</p>`,
    ),
  );
}

// --- Hiried Track -------------------------------------------------------------

export function emailStageUpdate(
  to: string, name: string, jobTitle: string, companyName: string, stageLabel: string, message?: string | null,
) {
  const note = message
    ? `<p style="background:#F6F3FF;border-radius:14px;padding:14px 18px;margin:16px 0">${escapeHtml(message).replace(/\n/g, '<br>')}</p>
       <p style="font-size:13px;color:#4B4766">رسالة من ${escapeHtml(companyName)}</p>`
    : '';
  return sendEmail(
    to,
    `تحديث على طلبك: ${jobTitle}`,
    layout(
      `أهلاً ${name || ''}`.trim(),
      `<p>فيه تحديث على طلبك لوظيفة <b>${escapeHtml(jobTitle)}</b> في <b>${escapeHtml(companyName)}</b>:</p>
       <p style="font-size:20px;font-weight:bold;color:#7C3AED">${escapeHtml(stageLabel)}</p>
       ${note}`,
      { text: 'تابع طلباتك', url: `${SITE_URL}/account` },
    ),
  );
}

export function emailCompanyPendingApplications(to: string, companyName: string, count: number) {
  return sendEmail(
    to,
    `عندكم ${count} طلبات تنتظر ردكم`,
    layout(
      'متقدمين ينتظرون ردكم',
      `<p>عند <b>${escapeHtml(companyName)}</b> <b>${count}</b> طلبات تقديم لها أكثر من ٣ أيام بدون تحديث.</p>
       <p>المتقدم يشوف حالة طلبه في Hiried، والرد السريع (حتى لو اعتذار بقالب جاهز) يرفع ثقة الناس في شركتكم.</p>`,
      { text: 'افتحوا لوحة الشركة', url: `${SITE_URL}/company` },
    ),
  );
}

// --- Interview day with a waiting room ---------------------------------------

type SessionMail = { to: string; name: string; jobTitle: string; companyName: string; start: Date; end: Date; sessionId: string };

function sessionWindow(m: SessionMail) {
  const endTime = m.end.toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Riyadh' });
  return `${fmtDateTimeAr(m.start)} حتى ${endTime}`;
}

export function emailSessionInvite(m: SessionMail) {
  return sendEmail(
    m.to,
    `دعوة لمقابلة مرئية: ${m.jobTitle}`,
    layout(
      'تمت دعوتك لمقابلة مرئية',
      `<p>دعتك <b>${escapeHtml(m.companyName)}</b> لمقابلة مرئية على وظيفة <b>${escapeHtml(m.jobTitle)}</b>.</p>
       <p style="font-size:18px"><b>${sessionWindow(m)}</b> (بتوقيت السعودية)</p>
       <p>ادخل من الرابط في الوقت المحدد، وانتظر في صالة الانتظار حتى يدخلك فريق التوظيف بدورك.
       تقدر تجرب الكاميرا والمايك قبل الدخول، وما تحتاج تحمّل أي برنامج.</p>
       <p>قبل الموعد بنصف ساعة بتوصلك رسالة تذكير.</p>`,
      { text: 'رابط صالة الانتظار', url: `${SITE_URL}/session/${m.sessionId}` },
    ),
  );
}

export function scheduleSessionReminder(m: SessionMail) {
  const sendAt = new Date(m.start.getTime() - 30 * 60 * 1000);
  if (sendAt.getTime() < Date.now() + 2 * 60 * 1000) return Promise.resolve(null);
  return sendEmailWithId(
    m.to,
    'تذكير: مقابلتك بعد نصف ساعة',
    layout(
      'مقابلتك بعد نصف ساعة',
      `<p>تذكير بالمقابلة المرئية مع <b>${escapeHtml(m.companyName)}</b> على وظيفة <b>${escapeHtml(m.jobTitle)}</b>: ${sessionWindow(m)}.</p>
       <p>جهّز مكاناً هادئاً، وتأكد من الكاميرا والمايك والإنترنت، وادخل صالة الانتظار في الوقت.</p>`,
      { text: 'ادخل صالة الانتظار', url: `${SITE_URL}/session/${m.sessionId}` },
    ),
    sendAt,
  );
}

export function emailSessionCancelled(to: string, jobTitle: string, start: Date) {
  return sendEmail(
    to,
    `تم إلغاء المقابلة: ${jobTitle}`,
    layout('تم إلغاء موعد المقابلة', `<p>تم إلغاء المقابلة المرئية على وظيفة <b>${escapeHtml(jobTitle)}</b> اللي كانت ${fmtDateTimeAr(start)}.</p>`),
  );
}
