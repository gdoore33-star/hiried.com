import type { Locale } from './index';

// Privacy policy and terms, per language. A list item may start with "Bold: rest".
export type LegalDoc = { title: string; intro: string; sections: { h: string; p?: string; items?: string[] }[] };

const privacy: Record<Locale, LegalDoc> = {
  ar: {
    title: 'سياسة الخصوصية',
    intro: 'تحترم منصة Hiried خصوصيتك، وتتعامل مع بياناتك الشخصية وفق نظام حماية البيانات الشخصية في المملكة العربية السعودية ولوائحه. توضح هذه السياسة البيانات التي نجمعها، وأسباب جمعها، ومن نشاركها معه، وحقوقك عليها.',
    sections: [
      { h: 'البيانات التي نجمعها', items: [
        'بيانات الحساب: الاسم والبريد الإلكتروني وكلمة المرور (محفوظة مشفّرة، ولا يمكننا الاطلاع عليها).',
        'السيرة الذاتية: ما تكتبه بنفسك، مثل الجوال والمدينة والشهادات والخبرات والدورات واللغات والمهارات والمشاريع والراتب المتوقع، والصورة الشخصية إن رفعتها.',
        'طلبات التقديم: الوظائف التي قدّمت عليها، وإجابة الاختبار العملي إن أجبت، وحالة كل طلب.',
        'بيانات الشركات: اسم الشركة وبريدها الإلكتروني وشعارها ونبذتها، ورقم السجل التجاري لغرض التوثيق فقط.',
      ], p: 'لا نطلب رقم الهوية أو الجنسية عند التقديم، وإن احتاجت إليها شركة لاحقاً طلبناها منك بموافقة مستقلة.' },
      { h: 'أغراض الاستخدام', items: [
        'تشغيل حسابك وإرسال طلبات التقديم إلى الشركات التي تختارها.',
        'عرض حالة طلبك وإرسال رسائل التحديث والتذكير بالمقابلات.',
        'اقتراح وظائف مناسبة لك وحساب نسبة التوافق مع الوظيفة، مع رفض الطلبات التي تقل نسبة توافقها عن الحد الأدنى المعلن.',
        'حماية المنصة من الوظائف الوهمية وإساءة الاستخدام.',
      ] },
      { h: 'الجهات التي نشارك البيانات معها', items: [
        'الشركة التي تتقدم إليها فقط: عند التقديم وموافقتك، تطّلع الشركة على سيرتك وصورتك وإجابتك، ولا تطّلع عليها الشركات الأخرى.',
        'مزوّدو الخدمة الذين يشغّلون المنصة: الاستضافة وقاعدة البيانات (Vercel وSupabase)، والبريد الإلكتروني (Resend)، ومكالمات الفيديو (Daily)، ويعالجون البيانات نيابةً عنا ولهذا الغرض فقط، وتقع خوادم بعضهم خارج المملكة.',
        'لا نبيع بياناتك ولا نستخدمها لأغراض إعلانية.',
      ] },
      { h: 'مقابلات الفيديو', p: 'تُجرى المقابلات المرئية مباشرة بينك وبين الشركة، ولا تُسجَّل. الغرفة خاصة ولا تُفتح إلا للطرفين بروابط شخصية، وتُغلق بعد الموعد. وتقييم الشركة للمقابلة خاص بها ولا يُعرض على أحد غيرها.' },
      { h: 'مدة الاحتفاظ', p: 'نحتفظ ببياناتك ما دام حسابك قائماً. وعند حذف حسابك تُحذف سيرتك وطلباتك وصورتك ومقابلاتك المجدولة نهائياً، وقد تبقى نسخ احتياطية لفترة قصيرة قبل حذفها تلقائياً.' },
      { h: 'حقوقك', items: [
        'الاطلاع على بياناتك وتعديلها في أي وقت من صفحة حسابك.',
        'حذف حسابك وجميع بياناتك من صفحة حذف الحساب.',
        'سحب موافقتك على مشاركة بياناتك، أو طلب نسخة منها، أو تقديم شكوى، بمراسلتنا.',
      ] },
    ],
  },
  en: {
    title: 'Privacy policy',
    intro: 'Hiried respects your privacy and handles your personal data in line with the Personal Data Protection Law of Saudi Arabia and its regulations. This policy explains what data we collect, why, who we share it with, and your rights over it.',
    sections: [
      { h: 'Data we collect', items: [
        'Account data: your name, email and password (stored encrypted; we cannot see it).',
        'Your CV: what you write yourself, such as phone, city, degrees, experience, courses, languages, skills, projects, expected salary, and your photo if you upload one.',
        'Applications: the jobs you applied to, your answer to a practical task if you gave one, and the status of each application.',
        'Company data: company name, email, logo, description, and commercial registration number for verification only.',
      ], p: 'We do not ask for your ID number or nationality when you apply. If a company needs them later, we ask you with separate consent.' },
      { h: 'Why we use it', items: [
        'To run your account and send your applications to the companies you choose.',
        'To show your application status and send update and interview reminder emails.',
        'To suggest suitable jobs and calculate a match score, refusing applications below the published minimum.',
        'To protect the platform from fake jobs and misuse.',
      ] },
      { h: 'Who we share it with', items: [
        'Only the company you apply to: when you apply and agree, that company sees your CV, photo and answer. Other companies do not.',
        'Service providers that run the platform: hosting and database (Vercel and Supabase), email (Resend) and video calls (Daily). They process data on our behalf for this purpose only; some have servers outside Saudi Arabia.',
        'We do not sell your data or use it for advertising.',
      ] },
      { h: 'Video interviews', p: 'Video interviews happen live between you and the company and are not recorded. The room is private, opens only for both sides through personal links, and closes after the appointment. The company\'s evaluation of the interview is its own and is not shown to anyone else.' },
      { h: 'Retention', p: 'We keep your data while your account exists. When you delete your account, your CV, applications, photo and scheduled interviews are permanently deleted. Backups may remain for a short time before they are erased automatically.' },
      { h: 'Your rights', items: [
        'View and edit your data at any time from your account page.',
        'Delete your account and all your data from the account deletion page.',
        'Withdraw consent, request a copy of your data, or file a complaint by contacting us.',
      ] },
    ],
  },
  ur: {
    title: 'رازداری کی پالیسی',
    intro: 'Hiried آپ کی رازداری کا احترام کرتا ہے اور آپ کے ذاتی ڈیٹا کو سعودی عرب کے ذاتی ڈیٹا کے تحفظ کے قانون کے مطابق سنبھالتا ہے۔ یہ پالیسی بتاتی ہے کہ ہم کون سا ڈیٹا جمع کرتے ہیں، کیوں، کس کے ساتھ شیئر کرتے ہیں، اور اس پر آپ کے حقوق کیا ہیں۔',
    sections: [
      { h: 'ہم کون سا ڈیٹا جمع کرتے ہیں', items: [
        'اکاؤنٹ کا ڈیٹا: نام، ای میل اور پاس ورڈ (خفیہ شکل میں محفوظ، ہم اسے نہیں دیکھ سکتے)۔',
        'سی وی: جو آپ خود لکھتے ہیں، جیسے فون، شہر، ڈگریاں، تجربہ، کورسز، زبانیں، مہارتیں، منصوبے، متوقع تنخواہ، اور تصویر اگر آپ اپ لوڈ کریں۔',
        'درخواستیں: جن ملازمتوں پر آپ نے درخواست دی، عملی کام کا جواب، اور ہر درخواست کی صورتحال۔',
        'کمپنیوں کا ڈیٹا: نام، ای میل، لوگو، تعارف، اور تصدیق کے لیے تجارتی رجسٹریشن نمبر۔',
      ], p: 'درخواست کے وقت ہم شناختی نمبر یا قومیت نہیں مانگتے۔ اگر کسی کمپنی کو بعد میں ضرورت ہو تو الگ رضامندی سے مانگیں گے۔' },
      { h: 'ہم اسے کیوں استعمال کرتے ہیں', items: [
        'آپ کا اکاؤنٹ چلانے اور آپ کی منتخب کمپنیوں کو درخواستیں بھیجنے کے لیے۔',
        'درخواست کی صورتحال دکھانے اور اپ ڈیٹ و انٹرویو یاد دہانی کی ای میلز بھیجنے کے لیے۔',
        'مناسب ملازمتیں تجویز کرنے اور مطابقت کا تناسب نکالنے کے لیے؛ مقررہ کم از کم سے کم مطابقت والی درخواستیں قبول نہیں ہوتیں۔',
        'پلیٹ فارم کو جعلی ملازمتوں اور غلط استعمال سے بچانے کے لیے۔',
      ] },
      { h: 'ہم کس کے ساتھ شیئر کرتے ہیں', items: [
        'صرف وہ کمپنی جہاں آپ درخواست دیں: آپ کی رضامندی سے وہ آپ کا سی وی، تصویر اور جواب دیکھتی ہے، دوسری کمپنیاں نہیں۔',
        'پلیٹ فارم چلانے والے سروس فراہم کنندگان: ہوسٹنگ اور ڈیٹا بیس (Vercel اور Supabase)، ای میل (Resend)، اور ویڈیو کالز (Daily)۔ ان میں سے بعض کے سرور سعودی عرب سے باہر ہیں۔',
        'ہم آپ کا ڈیٹا فروخت نہیں کرتے اور نہ اشتہارات کے لیے استعمال کرتے ہیں۔',
      ] },
      { h: 'ویڈیو انٹرویو', p: 'ویڈیو انٹرویو آپ اور کمپنی کے درمیان براہِ راست ہوتے ہیں اور ریکارڈ نہیں کیے جاتے۔ کمرہ نجی ہے، صرف دونوں فریقوں کے لیے ذاتی لنکس سے کھلتا ہے، اور وقت کے بعد بند ہو جاتا ہے۔' },
      { h: 'ڈیٹا کب تک رکھا جاتا ہے', p: 'جب تک آپ کا اکاؤنٹ موجود ہے ہم ڈیٹا رکھتے ہیں۔ اکاؤنٹ حذف کرنے پر آپ کا سی وی، درخواستیں، تصویر اور طے شدہ انٹرویو مستقل طور پر حذف ہو جاتے ہیں۔' },
      { h: 'آپ کے حقوق', items: [
        'اپنے اکاؤنٹ کے صفحے سے کسی بھی وقت اپنا ڈیٹا دیکھیں اور ترمیم کریں۔',
        'اکاؤنٹ حذف کرنے کے صفحے سے اپنا اکاؤنٹ اور تمام ڈیٹا حذف کریں۔',
        'ہم سے رابطہ کر کے رضامندی واپس لیں، ڈیٹا کی نقل مانگیں، یا شکایت درج کریں۔',
      ] },
    ],
  },
  fr: {
    title: 'Politique de confidentialité',
    intro: 'Hiried respecte votre vie privée et traite vos données personnelles conformément à la loi saoudienne sur la protection des données personnelles et à ses règlements. Cette politique explique quelles données nous collectons, pourquoi, avec qui nous les partageons et quels sont vos droits.',
    sections: [
      { h: 'Données collectées', items: [
        'Données de compte : nom, e-mail et mot de passe (stocké chiffré ; nous ne pouvons pas le voir).',
        'CV : ce que vous saisissez vous-même, comme téléphone, ville, diplômes, expériences, formations, langues, compétences, projets, salaire souhaité et photo si vous en ajoutez une.',
        'Candidatures : les offres auxquelles vous avez postulé, votre réponse à l\'exercice pratique le cas échéant, et le statut de chaque candidature.',
        'Données des entreprises : nom, e-mail, logo, présentation et numéro du registre du commerce, uniquement pour la vérification.',
      ], p: 'Nous ne demandons ni numéro d\'identité ni nationalité lors de la candidature. Si une entreprise en a besoin plus tard, nous vous les demanderons avec un consentement distinct.' },
      { h: 'Finalités', items: [
        'Faire fonctionner votre compte et transmettre vos candidatures aux entreprises de votre choix.',
        'Afficher le statut de votre candidature et envoyer les e-mails de mise à jour et de rappel d\'entretien.',
        'Proposer des offres adaptées et calculer un score de compatibilité, en refusant les candidatures sous le minimum annoncé.',
        'Protéger la plateforme contre les fausses offres et les abus.',
      ] },
      { h: 'Destinataires', items: [
        'Uniquement l\'entreprise à laquelle vous postulez : avec votre accord, elle voit votre CV, votre photo et votre réponse. Les autres entreprises n\'y ont pas accès.',
        'Les prestataires qui font fonctionner la plateforme : hébergement et base de données (Vercel et Supabase), e-mail (Resend) et appels vidéo (Daily). Certains ont des serveurs hors d\'Arabie saoudite.',
        'Nous ne vendons pas vos données et ne les utilisons pas à des fins publicitaires.',
      ] },
      { h: 'Entretiens vidéo', p: 'Les entretiens vidéo se déroulent en direct entre vous et l\'entreprise et ne sont pas enregistrés. La salle est privée, s\'ouvre uniquement pour les deux parties via des liens personnels et se ferme après le rendez-vous.' },
      { h: 'Durée de conservation', p: 'Nous conservons vos données tant que votre compte existe. Lorsque vous supprimez votre compte, votre CV, vos candidatures, votre photo et vos entretiens programmés sont définitivement supprimés ; des sauvegardes peuvent subsister peu de temps.' },
      { h: 'Vos droits', items: [
        'Consulter et modifier vos données à tout moment depuis votre compte.',
        'Supprimer votre compte et toutes vos données depuis la page de suppression du compte.',
        'Retirer votre consentement, demander une copie de vos données ou déposer une plainte en nous contactant.',
      ] },
    ],
  },
  zh: {
    title: '隐私政策',
    intro: 'Hiried 尊重你的隐私，并依照沙特阿拉伯《个人数据保护法》及其条例处理你的个人数据。本政策说明我们收集哪些数据、为何收集、与谁共享，以及你享有的权利。',
    sections: [
      { h: '我们收集的数据', items: [
        '账户数据：姓名、邮箱和密码（加密存储，我们无法查看）。',
        '简历：你自行填写的内容，如电话、城市、学历、工作经历、课程、语言、技能、项目、期望薪资，以及你上传的照片。',
        '申请：你申请过的职位、实操题答案（如有）以及每份申请的状态。',
        '企业数据：企业名称、邮箱、标志、简介，以及仅用于认证的商业登记号。',
      ], p: '申请时我们不会索要身份证号或国籍。如企业日后需要，我们会另行征得你的同意。' },
      { h: '使用目的', items: [
        '运行你的账户，并将申请发送给你选择的企业。',
        '显示申请状态，发送更新通知和面试提醒邮件。',
        '推荐合适职位并计算匹配度；低于公布最低要求的申请将不被接受。',
        '保护平台免受虚假职位和滥用的影响。',
      ] },
      { h: '共享对象', items: [
        '仅限你申请的企业：经你同意后，该企业可查看你的简历、照片和答案，其他企业无法查看。',
        '运营平台的服务商：托管与数据库（Vercel 和 Supabase）、邮件（Resend）及视频通话（Daily）。其中部分服务器位于沙特境外。',
        '我们不会出售你的数据，也不会将其用于广告。',
      ] },
      { h: '视频面试', p: '视频面试在你与企业之间实时进行，不会录制。面试室为私密房间，仅通过个人链接向双方开放，并在约定时间后关闭。' },
      { h: '保存期限', p: '只要你的账户存在，我们就会保存你的数据。删除账户后，你的简历、申请、照片和已安排的面试将被永久删除；备份可能短暂保留后自动清除。' },
      { h: '你的权利', items: [
        '随时在账户页面查看和修改你的数据。',
        '在账户删除页面删除账户及全部数据。',
        '联系我们以撤回同意、索取数据副本或提出投诉。',
      ] },
    ],
  },
};

const terms: Record<Locale, LegalDoc> = {
  ar: {
    title: 'الشروط والأحكام',
    intro: 'باستخدامك منصة Hiried فإنك توافق على هذه الشروط، وإن لم توافق عليها فلا تستخدم المنصة.',
    sections: [
      { h: 'المنصة', p: 'Hiried منصة تربط الباحثين عن عمل بالشركات: نشر الوظائف، والتقديم، ومتابعة الطلبات، ومقابلات الفيديو. ويعود قرار التوظيف إلى الشركة وحدها، ولا تضمن Hiried الحصول على وظيفة.' },
      { h: 'الباحث عن عمل', items: [
        'تلتزم بأن تكون بياناتك وسيرتك الذاتية صحيحة وخاصة بك.',
        'حسابك شخصي، وأنت مسؤول عن سرية كلمة المرور.',
        'نسبة التوافق والاقتراحات أدوات مساعدة، وقد يُرفض التقديم إذا قلّت نسبة التوافق عن الحد الأدنى المعلن.',
      ] },
      { h: 'الشركات', items: [
        'تنشر الشركة وظائف حقيقية ومتاحة فعلاً، بمعلومات صحيحة عن الراتب والمتطلبات.',
        'يُمنع طلب أي مبلغ مالي من المتقدمين، أو استخدام بياناتهم لغير غرض التوظيف.',
        'تحافظ الشركة على سرية كود الدخول، وتلتزم بتحديث حالة الطلبات والرد على المتقدمين خلال مدة معقولة.',
        'تستخدم الشركة بيانات المتقدمين وفق نظام حماية البيانات الشخصية، وتحذفها عند انتهاء الغرض منها.',
      ] },
      { h: 'المحتوى الممنوع والبلاغات', p: 'يُمنع نشر وظائف وهمية أو مضللة أو مسيئة. ويحق لأي مستخدم الإبلاغ عن وظيفة، ولإدارة Hiried إيقاف أي وظيفة أو حساب يخالف هذه الشروط.' },
      { h: 'العقود والاشتراكات', p: 'تعمل حسابات الشركات وفق مدة العقد المتفق عليها، وتتوقف تلقائياً عند انتهائها ما لم تُجدَّد.' },
      { h: 'حدود المسؤولية', p: 'نسعى إلى أن تعمل المنصة باستمرار وبأمان، لكننا لا نتحمل مسؤولية قرارات التوظيف أو التعاملات بين الشركة والمتقدم خارج المنصة.' },
      { h: 'تعديل الشروط', p: 'قد نحدّث هذه الشروط، ونوضح تاريخ آخر تحديث أعلى الصفحة، ويُعدّ استمرارك في استخدام المنصة موافقةً على النسخة المحدّثة.' },
    ],
  },
  en: {
    title: 'Terms and conditions',
    intro: 'By using Hiried you agree to these terms. If you do not agree, please do not use the platform.',
    sections: [
      { h: 'The platform', p: 'Hiried connects job seekers with companies: job posting, applications, application tracking and video interviews. Hiring decisions belong to the company alone, and Hiried does not guarantee a job.' },
      { h: 'Job seekers', items: [
        'Your details and CV must be accurate and your own.',
        'Your account is personal and you are responsible for keeping your password secret.',
        'Match scores and suggestions are guidance tools; an application may be refused if its match score is below the published minimum.',
      ] },
      { h: 'Companies', items: [
        'Companies post real, genuinely open jobs with accurate salary and requirement information.',
        'Asking applicants for any payment, or using their data for anything other than hiring, is forbidden.',
        'Companies keep their access code secret and update application statuses and reply to applicants within a reasonable time.',
        'Companies use applicant data in line with the Personal Data Protection Law and delete it when no longer needed.',
      ] },
      { h: 'Prohibited content and reports', p: 'Fake, misleading or offensive job ads are forbidden. Any user may report a job, and Hiried may suspend any job or account that breaks these terms.' },
      { h: 'Contracts', p: 'Company accounts run for the agreed contract period and stop automatically when it ends unless renewed.' },
      { h: 'Limitation of liability', p: 'We aim to keep the platform running reliably and securely, but we are not responsible for hiring decisions or dealings between a company and an applicant outside the platform.' },
      { h: 'Changes', p: 'We may update these terms and will show the date of the last update at the top. Continuing to use the platform means you accept the updated version.' },
    ],
  },
  ur: {
    title: 'شرائط و ضوابط',
    intro: 'Hiried استعمال کر کے آپ ان شرائط سے اتفاق کرتے ہیں۔ اگر آپ متفق نہیں تو پلیٹ فارم استعمال نہ کریں۔',
    sections: [
      { h: 'پلیٹ فارم', p: 'Hiried ملازمت کے متلاشیوں کو کمپنیوں سے جوڑتا ہے: ملازمتیں شائع کرنا، درخواست دینا، درخواست کی نگرانی اور ویڈیو انٹرویو۔ بھرتی کا فیصلہ صرف کمپنی کا ہے، اور Hiried ملازمت کی ضمانت نہیں دیتا۔' },
      { h: 'ملازمت کے متلاشی', items: [
        'آپ کی معلومات اور سی وی درست اور آپ کے اپنے ہوں۔',
        'آپ کا اکاؤنٹ ذاتی ہے اور پاس ورڈ کی حفاظت آپ کی ذمہ داری ہے۔',
        'مطابقت کا تناسب رہنمائی کے لیے ہے؛ مقررہ کم از کم سے کم مطابقت پر درخواست قبول نہیں ہو سکتی۔',
      ] },
      { h: 'کمپنیاں', items: [
        'کمپنیاں حقیقی اور واقعی دستیاب ملازمتیں درست تنخواہ اور شرائط کے ساتھ شائع کریں۔',
        'امیدواروں سے کسی رقم کا مطالبہ یا ان کا ڈیٹا بھرتی کے علاوہ کسی مقصد کے لیے استعمال ممنوع ہے۔',
        'کمپنیاں لاگ اِن کوڈ خفیہ رکھیں اور مناسب وقت میں درخواستوں کی صورتحال اپ ڈیٹ کریں۔',
      ] },
      { h: 'ممنوعہ مواد اور رپورٹس', p: 'جعلی، گمراہ کن یا نامناسب اشتہارات ممنوع ہیں۔ کوئی بھی صارف ملازمت کی رپورٹ کر سکتا ہے، اور Hiried خلاف ورزی کرنے والی ملازمت یا اکاؤنٹ معطل کر سکتا ہے۔' },
      { h: 'معاہدے', p: 'کمپنی اکاؤنٹس طے شدہ مدت تک چلتے ہیں اور تجدید نہ ہونے پر خود بخود بند ہو جاتے ہیں۔' },
      { h: 'ذمہ داری کی حد', p: 'ہم پلیٹ فارم کو مسلسل اور محفوظ رکھنے کی کوشش کرتے ہیں، لیکن بھرتی کے فیصلوں یا پلیٹ فارم سے باہر معاملات کے ذمہ دار نہیں۔' },
      { h: 'تبدیلیاں', p: 'ہم یہ شرائط اپ ڈیٹ کر سکتے ہیں؛ پلیٹ فارم کا استعمال جاری رکھنا نئی شرائط سے اتفاق ہے۔' },
    ],
  },
  fr: {
    title: 'Conditions générales',
    intro: 'En utilisant Hiried, vous acceptez ces conditions. Si vous ne les acceptez pas, n\'utilisez pas la plateforme.',
    sections: [
      { h: 'La plateforme', p: 'Hiried met en relation candidats et entreprises : publication d\'offres, candidatures, suivi et entretiens vidéo. La décision d\'embauche appartient à l\'entreprise seule, et Hiried ne garantit pas l\'obtention d\'un emploi.' },
      { h: 'Candidats', items: [
        'Vos informations et votre CV doivent être exacts et vous appartenir.',
        'Votre compte est personnel et vous êtes responsable de la confidentialité de votre mot de passe.',
        'Les scores de compatibilité sont indicatifs ; une candidature peut être refusée sous le minimum annoncé.',
      ] },
      { h: 'Entreprises', items: [
        'Les entreprises publient des offres réelles et réellement ouvertes, avec des informations exactes sur le salaire et les exigences.',
        'Il est interdit de demander de l\'argent aux candidats ou d\'utiliser leurs données à d\'autres fins que le recrutement.',
        'Les entreprises gardent leur code d\'accès secret et mettent à jour le statut des candidatures dans un délai raisonnable.',
        'Les entreprises traitent les données des candidats conformément à la loi sur la protection des données et les suppriment lorsqu\'elles ne sont plus nécessaires.',
      ] },
      { h: 'Contenus interdits et signalements', p: 'Les offres fausses, trompeuses ou offensantes sont interdites. Tout utilisateur peut signaler une offre, et Hiried peut suspendre toute offre ou tout compte contrevenant.' },
      { h: 'Contrats', p: 'Les comptes entreprises fonctionnent pendant la durée convenue et s\'arrêtent automatiquement à son terme, sauf renouvellement.' },
      { h: 'Limitation de responsabilité', p: 'Nous veillons au bon fonctionnement et à la sécurité de la plateforme, mais ne sommes pas responsables des décisions d\'embauche ni des échanges hors plateforme.' },
      { h: 'Modifications', p: 'Nous pouvons mettre à jour ces conditions ; continuer à utiliser la plateforme vaut acceptation de la nouvelle version.' },
    ],
  },
  zh: {
    title: '条款与条件',
    intro: '使用 Hiried 即表示你同意本条款。如不同意，请勿使用本平台。',
    sections: [
      { h: '平台', p: 'Hiried 连接求职者与企业：发布职位、申请、跟踪申请进度和视频面试。录用决定仅由企业作出，Hiried 不保证你获得工作。' },
      { h: '求职者', items: [
        '你的信息和简历必须真实且属于你本人。',
        '账户为个人所有，你有责任为密码保密。',
        '匹配度和推荐仅供参考；匹配度低于公布最低要求的申请可能不被接受。',
      ] },
      { h: '企业', items: [
        '企业应发布真实且确实开放的职位，并提供准确的薪资和要求信息。',
        '禁止向求职者收取任何费用，或将其数据用于招聘以外的用途。',
        '企业应对登录代码保密，并在合理时间内更新申请状态、回复求职者。',
        '企业应依法使用求职者数据，并在不再需要时删除。',
      ] },
      { h: '禁止内容与举报', p: '禁止发布虚假、误导性或冒犯性的职位。任何用户都可以举报职位，Hiried 有权停用违反本条款的职位或账户。' },
      { h: '合同', p: '企业账户在约定的合同期内有效，期满未续约将自动停止。' },
      { h: '责任限制', p: '我们努力保证平台稳定安全运行，但不对录用决定或平台以外的往来负责。' },
      { h: '条款变更', p: '我们可能更新本条款；继续使用平台即表示接受更新后的版本。' },
    ],
  },
};

export function legalDoc(kind: 'privacy' | 'terms', locale: Locale): LegalDoc {
  return (kind === 'privacy' ? privacy : terms)[locale];
}
