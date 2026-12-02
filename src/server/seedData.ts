import { hashPassword } from "./security";
import { normalizeTitleForDedupe, slugifyTitle } from "./seo";

export const defaultCategories = [
  { name: "ترمیمی و زیبایی", parent: null, slug: "restorative-cosmetic" },
  { name: "کامپوزیت ونیر و لایه‌گذاری", parent: "ترمیمی و زیبایی", slug: "composite-veneers" },
  { name: "لمینت‌های سرامیکی", parent: "ترمیمی و زیبایی", slug: "ceramic-veneers" },
  { name: "بلیچینگ و سفید کردن دندان", parent: "ترمیمی و زیبایی", slug: "tooth-bleaching" },

  { name: "اندودنتیکس (درمان ریشه)", parent: null, slug: "endodontics" },
  { name: "فایلینگ روتاری و آماده‌سازی کانال", parent: "اندودنتیکس (درمان ریشه)", slug: "rotary-filing" },
  { name: "اپکس لوکیتور و تعیین طول کارکرد", parent: "اندودنتیکس (درمان ریشه)", slug: "working-length" },
  { name: "اوبتوراسیون و پرکردن ۳ بعدی کانال", parent: "اندودنتیکس (درمان ریشه)", slug: "obturation" },
  { name: "درمان مجدد اندو (Re-Endo)", parent: "اندودنتیکس (درمان ریشه)", slug: "re-endo" },

  { name: "پروتزهای دندانی", parent: null, slug: "prosthodontics" },
  { name: "پروتز ثابت و روکش سرامیکی", parent: "پروتزهای دندانی", slug: "fixed-prosthodontics" },
  { name: "پروتز متحرک و پارسیل", parent: "پروتزهای دندانی", slug: "removable-prosthodontics" },
  { name: "پروتزهای متکی بر ایمپلنت", parent: "پروتزهای دندانی", slug: "implant-prosthetics" },

  { name: "جراحی فک و صورت", parent: null, slug: "maxillofacial-surgery" },
  { name: "ایمپلنتولوژی و کاشت دندان", parent: "جراحی فک و صورت", slug: "implantology" },
  { name: "جراحی دندان‌های نهفته (عقل)", parent: "جراحی فک و صورت", slug: "impacted-teeth-surgery" },
  { name: "پیوند استخوان و سینوس لیفت", parent: "جراحی فک و صورت", slug: "bone-grafting" },

  { name: "پریودنتیکس (بیماری‌های لثه)", parent: null, slug: "periodontics" },
  { name: "جرم‌گیری و اسکیلینگ تخصصی", parent: "پریودنتیکس (بیماری‌های لثه)", slug: "scaling-root-planing" },
  { name: "جراحی لثه و افزایشی طول تاج", parent: "پریودنتیکس (بیماری‌های لثه)", slug: "crown-lengthening" },

  { name: "ارتودنسی", parent: null, slug: "orthodontics" },
  { name: "ارتودنسی ثابت و سیم‌کشی", parent: "ارتودنسی", slug: "fixed-orthodontics" },
  { name: "ارتودنسی شفاف و الاینرها", parent: "ارتودنسی", slug: "clear-aligners" },

  { name: "دندانپزشکی کودکان (پدو)", parent: null, slug: "pediatric-dentistry" },
  { name: "فیشور سیلانت و فلورایدتراپی", parent: "دندانپزشکی کودکان (پدو)", slug: "fissure-sealant" },
  { name: "پالپوتومی و روکش‌های SSC", parent: "دندانپزشکی کودکان (پدو)", slug: "pulpotomy-ssc" },

  { name: "بیماری‌های دهان و پاتولوژی", parent: null, slug: "oral-medicine" },
  { name: "ضایعات دهانی و بیوپسی", parent: "بیماری‌های دهان و پاتولوژی", slug: "oral-lesions" },

  { name: "رادیولوژی دهان و فک (CBCT)", parent: null, slug: "oral-radiology" }
];

export const defaultQuizzes = [
  {
    _id: "quiz-1",
    courseId: "mem-course-1",
    title: "ارزیابی اصول تراش لمینت و ادهزیو",
    isAvailable: true,
    passingPercentage: 70,
    questions: [
      {
        questionText: "عمق تراش استاندارد برای لمینت‌های سرامیکی محافظه‌کارانه چقدر است؟",
        options: ["۰.۳ تا ۰.۵ میلی‌متر", "۱.۰ تا ۱.۵ میلی‌متر", "۲.۰ میلی‌متر", "بدون نیاز به تراش"],
        correctAnswerIndex: 0,
        explanation: "تراش محافظه‌کارانه ۰.۳ تا ۰.۵ میلی‌متری در ناحیه سرویکال و میانی اجازه می‌دهد باندینگ عمدتاً روی مینای سالم انجام شود."
      },
      {
        questionText: "هدف اصلی از به کار بردن نخ زیر لثه‌ای چیست؟",
        options: ["کاهش خونریزی لثه", "عقب زدن لثه برای ثبت دقیق خط تراش لبه‌ای", "زیباسازی دندان", "شستشوی شیار لثه‌ای"],
        correctAnswerIndex: 1,
        explanation: "کنار زدن ملایم لثه آزاد با نخ زیرلثه‌ای باعث ثبت واضح مارجین تراش در قالب‌گیری یا اسکن دیجیتال می‌شود."
      }
    ],
    createdAt: new Date()
  },
  {
    _id: "quiz-2",
    courseId: "mem-course-2",
    title: "ارزیابی فایلینگ روتاری و شستشوی کانال",
    isAvailable: true,
    passingPercentage: 70,
    questions: [
      {
        questionText: "کدام یک از موارد زیر خطر شکستگی فایل روتاری در کانال‌های با انحنای شدید را افزایش می‌دهد؟",
        options: ["کاربرد لوبریکانت یا ژل EDTA", "اعمال تورک بالا و عدم کنترل سرعت فایل روتاری", "کاربرد متناوب شستشوی کانال", "حرکت ملایم بالا به پایین فایل"],
        correctAnswerIndex: 1,
        explanation: "تورک بیش از حد مجاز و سرعت کنترل‌نشده موجب افزایش تنش پیچشی و شکست فایل در کانال‌های منحنی می‌شود."
      },
      {
        questionText: "محلول استاندارد برای شستشو و پاکسازی بیوشیمیایی کانال ریشه چیست؟",
        options: ["نرمال سالین", "سدیم هیپوکلریت (NaOCl)", "الکل ۹۶ درصد", "آب مقطر"],
        correctAnswerIndex: 1,
        explanation: "سدیم هیپوکلریت با خاصیت حلالیت بافت آلی و اثر ضدباکتریایی گسترده، شستشودهنده اصلی درمان ریشه است."
      }
    ],
    createdAt: new Date()
  }
];

export const defaultCourses = [
  {
    _id: "mem-course-1",
    title: "دندانپزشکی ترمیمی و زیبایی",
    description: "آموزش اصول تراش، ادهزیو، لمینت‌های سرامیکی و کامپوزیت ونیرها",
    status: "published" as const,
    visibility: "public" as const,
    thumbnail: "/images/course-restorative.jpg",
    instructorName: "دکتر زهرا کریمی",
    category: "ترمیمی و زیبایی",
    objectives: [
      "تسلط بر پروتکل تراش محافظه‌کارانه داخل مینا",
      "انتخاب صحیح سیستم‌های ادهزیو و سمنت‌های رزینی",
      "اجرای لایه‌گذاری ناتورالیستیک کامپوزیت قدامی"
    ],
    chapters: [
      {
        id: "ch-1-1",
        title: "فصل اول: اصول باندینگ و آماده سازی لمینت",
        description: "بررسی تراش مینایی و پروتکل سمنتیشن نوری",
        lessonPostIds: ["mem-post-1"]
      },
      {
        id: "ch-1-2",
        title: "فصل دوم: لایه‌گذاری ناتورالیستیک کامپوزیت",
        description: "آناتومی ماملون‌ها و اپتیک عاج و مینا",
        lessonPostIds: ["mem-post-4"]
      }
    ],
    syllabus: [
      "مفاهیم چسبندگی و سیستم‌های ادهزیو نسل جدید",
      "اصول تراش لمینت دندان و آنالیز لبخند",
      "تکنیک‌های لایه‌گذاری ناتورالیستیک کامپوزیت",
      "پلیمریزاسیون، لایت کیور و فینیشینگ/پولیشینگ"
    ],
    createdAt: new Date()
  },
  {
    _id: "mem-course-2",
    title: "درمان‌های اندودنتیکس تخصصی",
    description: "فایلینگ روتاری، پاکسازی کانال و متدهای نوین اوبتوراسیون",
    status: "published" as const,
    visibility: "public" as const,
    thumbnail: "/images/course-endodontics.jpg",
    instructorName: "دکتر احسان راد",
    category: "اندودنتیکس (درمان ریشه)",
    objectives: [
      "مدیریت مسیر دسترسی مستقیم و یافتن کانال‌های اضافی",
      "پیشگیری از شکست فایل روتاری در کانال‌های منحنی",
      "اجرای صحیح شستشو و فعال‌سازی هیدرودینامیک"
    ],
    chapters: [
      {
        id: "ch-2-1",
        title: "فصل اول: بیومکانیک و فایلینگ روتاری کانال منحنی",
        description: "گلاید پث و شستشوی فعال کانال",
        lessonPostIds: ["mem-post-2"]
      }
    ],
    syllabus: [
      "متدهای دسترسی به اتاق پالپ و پیدا کردن کانال‌های اضافی (MB2)",
      "کار با سیستم‌های فایل روتاری نیکل تیتانیوم",
      "شستشوی کانال با هیپوکلریت و فعال‌سازی التراسونیک",
      "اوبتوراسیون گرم و پرکردن ۳ بعدی کانال ریشه"
    ],
    createdAt: new Date()
  },
  {
    _id: "mem-course-3",
    title: "ارتودنسی ثابت و متحرک",
    description: "بیومکانیک حرکت دندان، آنالیز سفالومتری و اپلاینس‌های دندانی",
    status: "published" as const,
    visibility: "public" as const,
    thumbnail: "/images/hero-academy.jpg",
    instructorName: "تحریریه علمی دنتالفای",
    category: "ارتودنسی",
    objectives: [
      "تفسیر لندمارک‌های اصلی سفالومتری لترال",
      "درک سیستم‌های نیرو و ممان در حرکت دندانی",
      "آشنایی با کاربرد بالینی الاینرهای شفاف"
    ],
    chapters: [],
    syllabus: [
      "آنالیز رادیوگرافی سفالومتری و تریسینگ دیجیتال",
      "بیومکانیک سیستم‌های سیم و براکت ارتودنسی",
      "الاینرهای شفاف و درمان‌های کم‌تهاجمی",
      "دستگاه‌های متحرک، فونکسیونال و نگه‌دارنده‌ها (Retainers)"
    ],
    createdAt: new Date()
  },
  {
    _id: "mem-course-4",
    title: "پروتزهای ثابت و روکش‌های سرامیکی",
    description: "اصول تراش پایه دندان، قالب‌گیری دیجیتال و اتصال سمنت رزینی",
    status: "published" as const,
    visibility: "public" as const,
    thumbnail: "/images/course-restorative.jpg",
    instructorName: "دکتر زهرا کریمی",
    category: "پروتزهای دندانی",
    objectives: [
      "طراحی خط تراش استاندارد برای روکش‌های تمام‌سرامیک",
      "انتخاب بین سمنت‌های رزینی و سلف‌ادهزیو",
      "قالب‌گیری دقیق ساب‌جینجیوال"
    ],
    chapters: [],
    syllabus: [
      "اصول هندسی تراش دندان برای روکش‌های تمام‌سرامیک (Zirconia & E.max)",
      "تکنیک‌های نخ زیرلثه‌ای و قالب‌گیری دقیق",
      "پروتزهای متکی بر ایمپلنت و اباتمنت‌های اختصاصی",
      "پروتزهای متحرک پارسیل و آتچمنت‌های کلینیکی"
    ],
    createdAt: new Date()
  },
  {
    _id: "mem-course-5",
    title: "جراحی فک، صورت و ایمپلنتولوژی",
    description: "اصول جراحی نهفته، قراردهی ایمپلنت و پیوند استخوان سینوس",
    status: "published" as const,
    visibility: "public" as const,
    thumbnail: "/images/hero-academy.jpg",
    instructorName: "دکتر سارا معتمدی",
    category: "جراحی فک و صورت",
    objectives: [
      "ارزیابی ثبات اولیه و شرایط ایمپلنت فوری در ناحیه زیبایی",
      "مدیریت باکال پلیت و پرکردن فاصله پرش",
      "اصول GBR و سینوس لیفت کلینیکی"
    ],
    chapters: [
      {
        id: "ch-5-1",
        title: "فصل اول: کاشت فوری ایمپلنت در ناحیه قدامی",
        description: "شاخص‌های انتخاب کیس و ثبات اولیه",
        lessonPostIds: ["mem-post-3"]
      }
    ],
    syllabus: [
      "تکنیک‌های جراحی دندان‌های عقل نهفته و نیمه‌نهفته",
      "ارزیابی استخوان و پروتکل‌های جراحی کاشت ایمپلنت",
      "تکنیک‌های پیوند استخوان (Bone Grafting) و GBR",
      "جراحی سینوس لیفت (باز و بسته) و مدیریت عوارض"
    ],
    createdAt: new Date()
  },
  {
    _id: "mem-course-6",
    title: "پریودنتیکس و جراحی‌های لثه",
    description: "مدیریت پاکت‌های پریودنتال، جراحی افزایش طول تاج و بازسازی بافت",
    status: "published" as const,
    visibility: "public" as const,
    thumbnail: "/images/course-endodontics.jpg",
    instructorName: "دکتر سارا معتمدی",
    category: "پریودنتیکس (بیماری‌های لثه)",
    objectives: [
      "طراحی فلپ و رعایت عرض بیولوژیک در افزایش طول تاج",
      "انتخاب کیس مناسب گرافت بافت همبندی",
      "کنترل بیماری‌های پری‌ایمپلنت"
    ],
    chapters: [],
    syllabus: [
      "اسکیلینگ و روت پلنینگ عمیق تحت بی‌حسی (SRP)",
      "جراحی افزایش طول تاج جهت بازسازی دندان (Crown Lengthening)",
      "جراحی‌های پیوند لثه آزاد و گرافت بافت همبندی (CTG)",
      "مدیریت بیماری‌های پری‌ایمپلنتایتیس (Peri-implantitis)"
    ],
    createdAt: new Date()
  },
  {
    _id: "mem-course-7",
    title: "دندانپزشکی کودکان و پیشگیری",
    description: "تکنیک‌های کنترل رفتار، پالپوتومی دندان شیری و روکش‌های SSC",
    status: "published" as const,
    visibility: "public" as const,
    thumbnail: "/images/course-restorative.jpg",
    instructorName: "تحریریه علمی دنتالفای",
    category: "دندانپزشکی کودکان (پدو)",
    objectives: [
      "بکارگیری روش‌های غیرفارماکولوژیک کنترل رفتار کودک",
      "تشخیص اندیکاسیون پالپوتومی در مقابل پالپکتومی",
      "تطبیق و سمان‌کردن روکش SSC"
    ],
    chapters: [],
    syllabus: [
      "مدیریت رفتار کودک و کنترل ترس در دندانپزشکی",
      "فیشور سیلانت، فلورایدتراپی و پیشگیری از پوسیدگی",
      "درمان‌های زنده پالپ (پالپوتومی و پالپکتومی دندان شیری)",
      "بازسازی دندان‌های شیری با روکش استیل زنگ‌نزن (SSC)"
    ],
    createdAt: new Date()
  },
  {
    _id: "mem-course-8",
    title: "بیماری‌ها و رادیولوژی دهان و فک",
    description: "تشخیص ضایعات دهانی، تفسیر رادیوگرافی CBCT و بیوپسی کلینیکی",
    status: "published" as const,
    visibility: "public" as const,
    thumbnail: "/images/course-endodontics.jpg",
    instructorName: "دکتر احسان راد",
    category: "بیماری‌های دهان و پاتولوژی",
    objectives: [
      "تشخیص افتراقی ضایعات سفید و قرمز مخاط دهان",
      "تحلیل مقاطع سه‌بعدی CBCT پیش از جراحی",
      "اصول بیوپسی انسیژنال و اکسیژنال"
    ],
    chapters: [],
    syllabus: [
      "شناسایی ضایعات سفید و قرمز دهانی و زخم‌های عودکننده",
      "تکنیک‌های بیوپسی کلینیکی و نمونه‌برداری بافتی",
      "تفسیر سی‌تی اسکن مخروطی (CBCT) در ایمپلنت و جراحی",
      "مدیریت دردهای مزمن فک و صورت و اختلالات مفصل گیجگاهی-فکی (TMD)"
    ],
    createdAt: new Date()
  }
];

const SAMPLE_PDF_DATA = "data:application/pdf;base64,JVBERi0xLjQKJbXtrv8KMSAwIG9iagogIDw8IC9UeXBlIC9DYXRhbG9nIC9QYWdlcyAyIDAgUiA+PiBlbmRvYmoKMiAwIG9iagogIDw8IC9UeXBlIC9QYWdlcyAvS2lkcyBbIDMgMCBSIF0gL0NvdW50IDEgPj4gZW5kb2JqCjMgMCBvYmoKICA8PCAvVHlwZSAvUGFnZSAvUGFyZW50IDIgMCBSIC9NZWRpYUJveCBbIDAgMCA1OTUgODQyIF0gPj4gZW5kb2JqCnhyZWYKMCA0CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAxNSAwMDAwMCBuIAowMDAwMDAwMDcwIDAwMDAwIG4gCjAwMDAwMDAxMjUgMDAwMDAgbiAKdHJhaWxlcgogIDw8IC9TaXplIDQgL1Jvb3QgMSAwIFIgPj4Kc3RhcnR4cmVmCjE3OQolJUVPRgo=";

export const defaultLibraryDocs = [
  { _id: "mem-doc-1", title: "دستورالعمل کنترل عفونت در مطب دندانپزشکی", file: SAMPLE_PDF_DATA, size: "1.4 MB", createdAt: new Date() },
  { _id: "mem-doc-2", title: "چک‌لیست آماده‌سازی اتاق جراحی ایمپلنت", file: SAMPLE_PDF_DATA, size: "850 KB", createdAt: new Date() },
  { _id: "mem-doc-3", title: "فرم رضایت‌نامه آگاهانه درمان ریشه (اندو)", file: SAMPLE_PDF_DATA, size: "620 KB", createdAt: new Date() },
  { _id: "mem-doc-4", title: "راهنمای تجویز داروها در فوریت‌های دندانپزشکی", file: SAMPLE_PDF_DATA, size: "2.1 MB", createdAt: new Date() }
];

export const defaultFAQs = [
  {
    _id: "mem-faq-1",
    question: "چگونه می‌توانم به عنوان نویسنده در دنتالفای فعالیت کنم؟",
    answer: "کافیست از بخش درخواست همکاری فرم «درخواست اکانت نویسندگی» را تکمیل کنید. تخصص و ایمیل شما توسط مدیر علمی بررسی شده و پس از تأیید حساب نویسندگی فعال می‌شود.",
    createdAt: new Date()
  },
  {
    _id: "mem-faq-2",
    question: "چه فرمت‌هایی در ویرایشگر پست‌ها پشتیبانی می‌شود؟",
    answer: "ویرایشگر اختصاصی دنتالفای از متن‌های تخصصی، عنوان‌ها، تصاویر کلودینری، ویدیوهای آموزشی، فایل‌های PDF مرجع، نقل‌قول‌ها، جداول بالینی و کوییزهای تعاملی پشتیبانی می‌کند.",
    createdAt: new Date()
  },
  {
    _id: "mem-faq-3",
    question: "آیا مطالب منتشر شده مورد تأیید مراجع علمی هستند؟",
    answer: "بله، تمام مقالات ارسال شده ابتدا در صف انتظار بررسی قرار می‌گیرند و پس از داوری علمی توسط ویراستاران و مدیر علمی منتشر می‌شوند.",
    createdAt: new Date()
  }
];

export function createDefaultPosts() {
  const basePosts = [
    {
      _id: "mem-post-1",
      title: "راهنمای گام‌به‌گام تراش لمینت سرامیکی و اصول انتخاب سمنت رزینی",
      summary: "مرور جامع اصول بیومکانیک تراش محافظه‌کارانه مینایی، آنالیز لبخند و پروتکل چسباندن با سمنت‌های نوری در لامینیت‌های فلدسپاتیک و لیتیوم دی‌سیلیکات.",
      author: "mem-author-1",
      course: "mem-course-1",
      category: "لمینت‌های سرامیکی",
      status: "published",
      tags: ["ترمیمی", "لمینت سرامیکی", "سمنت رزینی", "زیبایی"],
      references: [
        { title: "Porcelain Laminate Veneers: Clinical Guidelines", authors: "Magne P, Belser U", year: "2022", source: "Quintessence Publishing" }
      ],
      coverImage: "/images/course-restorative.jpg",
      views: 142,
      content: [
        { id: "b-1", type: "heading", value: { text: "مقدمه بالینی و ارزیابی مینای دندان", level: "h2" } },
        { id: "b-2", type: "text", value: "در دندانپزشکی ترمیمی نوین، حفظ حداکثری مینای دندان (Enamel Preservation) پایه و اساس موفقیت بلندمدت لمینت‌های سرامیکی است. پیوند رزین به مینای اچ شده با اسید فسفوریک ۳۷٪، قوی‌ترین و پایدارترین اتصال هیدرولیتیک را ایجاد می‌کند." },
        { id: "b-3", type: "quote", value: { text: "قاعده زرین در آماده‌سازی لمینت: تراش محافظه‌کارانه داخل مینا دوام باندینگ را تا ۹۵٪ در پیگیری‌های ده‌ساله تضمین می‌کند.", author: "دکتر زهرا کریمی - متخصص دندانپزشکی ترمیمی" } },
        {
          id: "b-5",
          type: "list",
          value: {
            listType: "ordered",
            items: [
              "طراحی شیارهای هدایت عمق (Depth Grooves) با فرزهای سه‌پله‌ای کالیبره",
              "یکدست‌سازی سطح لبیال و اتصال شیارها با فرز مخروطی سرگرد",
              "آماده‌سازی لبه انسیزال با کاهش ۱ الی ۱.۵ میلی‌متر به صورت Butt-joint",
              "پک کردن نخ زیر لثه‌ای سایز ۰۰۰ برای ثبت دقیق خط تراش",
              "پولیش لبه‌های تراش و اخذ قالب سیلیکونی افزایشی (A-Silicone)"
            ]
          }
        },
        {
          id: "b-6",
          type: "html",
          value: {
            code: `<div class="overflow-x-auto my-4"><table class="w-full text-right border border-teal-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm"><thead class="bg-teal-800 text-white font-bold text-xs md:text-sm"><tr><th class="p-3">نوع سمنت</th><th class="p-3">مکانیسم سخت‌شدن</th><th class="p-3">موارد کاربرد توصیه‌شده</th><th class="p-3">ثبات رنگ درازمدت</th></tr></thead><tbody class="text-xs divide-y divide-slate-200 dark:divide-slate-700 dark:text-slate-200"><tr class="bg-white dark:bg-slate-800"><td class="p-3 font-bold text-teal-700 dark:text-teal-400">Light-Cure Resin Cement</td><td class="p-3">صرفاً فعال‌سازی نوری</td><td class="p-3">لمینت‌های شفاف با ضخامت زیر ۰.۸ میلی‌متر</td><td class="p-3 text-emerald-600 font-bold">بسیار عالی</td></tr><tr class="bg-slate-50 dark:bg-slate-900"><td class="p-3 font-bold text-teal-700 dark:text-teal-400">Dual-Cure Resin Cement</td><td class="p-3">نوری و شیمیایی توأم</td><td class="p-3">رستوریشن‌های ضخیم‌تر بالای ۱ میلی‌متر</td><td class="p-3 text-amber-600">خوب</td></tr></tbody></table></div>`
          }
        },
        {
          id: "b-7",
          type: "quiz",
          value: {
            question: "در چسباندن ونیرهای سرامیکی بسیار نازک و شفاف فلدسپاتیک، کدام سمنت رزینی ارجحیت کامل دارد؟",
            options: ["سمنت رزینی نوری خالص (Light-Cure Resin Cement)", "سمنت زینک فسفات معمولی", "سمنت دوال کیور شیمیایی-نوری", "سمنت گلاس آینومر سلف کیور"],
            correctAnswer: 0,
            explanation: "سمنت‌های صرفاً نوری به دلیل نداشتن آغازگرهای آمین ترشیو که با گذشت زمان زرد می‌شوند، بهترین پایداری نوری را فراهم می‌کنند."
          }
        }
      ],
      createdAt: new Date(Date.now() - 3600000 * 24 * 3),
      updatedAt: new Date(Date.now() - 3600000 * 24 * 3)
    },
    {
      _id: "mem-post-2",
      title: "پروتکل نوین پاکسازی و آماده‌سازی کانال‌های منحنی با فایل‌های روتاری نیکل-تیتانیوم",
      summary: "بررسی استراتژی‌های پیشگیری از شکست فایل در کانال‌های با انحنای شدید و متدهای فعال‌سازی هیدرودینامیک شستشو با سدیم هیپوکلریت ۵.۲۵٪.",
      author: "mem-author-2",
      course: "mem-course-2",
      category: "فایلینگ روتاری و آماده‌سازی کانال",
      status: "published",
      tags: ["اندودنتیکس", "فایل روتاری", "درمان ریشه", "پاکسازی کانال"],
      references: [
        { title: "Pathways of the Pulp (12th Edition)", authors: "Berman LH, Hargreaves KM", year: "2021", source: "Elsevier" }
      ],
      coverImage: "/images/course-endodontics.jpg",
      views: 98,
      content: [
        { id: "b-201", type: "heading", value: { text: "چالش‌های بیومکانیکال در کانال‌های خمیده ریشه", level: "h2" } },
        { id: "b-202", type: "text", value: "شکستگی فایل روتاری عمدتاً به دو دلیل تنش پیچشی (Torsional Stress) و خستگی تناوبی دوره‌ای (Cyclic Fatigue) رخ می‌دهد." },
        { id: "b-203", type: "quote", value: { text: "هیچ‌گاه فایل روتاری را در کانال خشک نچرخانید؛ حضور مداوم ژل روان‌ساز EDTA و محلول NaOCl تنش اصطکاکی را به شکل چشمگیری کاهش می‌دهد.", author: "دکتر احسان راد - متخصص اندودنتیکس" } },
        {
          id: "b-205",
          type: "list",
          value: {
            listType: "ordered",
            items: [
              "ایجاد مسیر مستقیم دسترسی کرونال (Straight-line Access)",
              "تعیین طول کارکرد قطعی با اپکس‌لوکیتور دیجیتال",
              "ایجاد گلاید پث مطمئن تا فایل دستی شماره ۱۵",
              "کاربرد حرکت ملایم بالا-پایین (Pecking Motion) بدون فشار دست",
              "شستشوی فراوان بین هر تعویض فایل"
            ]
          }
        }
      ],
      createdAt: new Date(Date.now() - 3600000 * 24 * 2),
      updatedAt: new Date(Date.now() - 3600000 * 24 * 2)
    },
    {
      _id: "mem-post-3",
      title: "اصول بیومکانیکی قراردهی ایمپلنت فوری (Immediate Implant) در ساکت دندان‌های قدامی",
      summary: "شاخص‌های کلیدی در انتخاب بیمار، حفظ باکال پلیت، مدیریت فاصله پرش (Jumping Distance) و تکنیک‌های بارگذاری فوری با روکش موقت.",
      author: "mem-author-3",
      course: "mem-course-5",
      category: "ایمپلنتولوژی و کاشت دندان",
      status: "published",
      tags: ["جراحی", "ایمپلنتولوژی", "پیوند استخوان", "ساکت دندانی"],
      references: [
        { title: "Immediate Implant Placement in the Esthetic Zone", authors: "Buser D, Chen ST", year: "2020", source: "ITI Treatment Guide" }
      ],
      coverImage: "/images/hero-academy.jpg",
      views: 115,
      content: [
        { id: "b-301", type: "heading", value: { text: "معیارهای ارزیابی استخوان و ثبات اولیه", level: "h2" } },
        { id: "b-302", type: "text", value: "شرط اولیه کاشت فوری فیکسچر، دستیابی به ثبات اولیه محکم (Primary Stability بالای ۳۵ نیوتن‌سانتی‌متر) با درگیر کردن استخوان آپیکال است." },
        { id: "b-303", type: "quote", value: { text: "ایمپلنت باید متمایل به دیواره پالاتال قرار داده شود تا حداقل ۲ میلی‌متر فاصله با باکال پلیت حفظ گردد.", author: "دکتر سارا معتمدی - جراح فک و صورت" } }
      ],
      createdAt: new Date(Date.now() - 3600000 * 24 * 1),
      updatedAt: new Date(Date.now() - 3600000 * 24 * 1)
    },
    {
      _id: "mem-post-4",
      title: "تکنیک‌های لایه‌گذاری ناتورالیستیک در کامپوزیت‌های قدامی و آناتومی ماملون‌ها",
      summary: "هنر شبیه‌سازی لایه‌های مینا، عاج و افکت‌های ترنسلوسنسی انسیزال با استفاده از کامپوزیت‌های نانوهیبرید در ترمیم شکستگی‌های کلاس ۴.",
      author: "mem-author-1",
      course: "mem-course-1",
      category: "کامپوزیت ونیر و لایه‌گذاری",
      status: "published",
      tags: ["کامپوزیت", "استراتیفیکیشن", "آناتومی دندان", "ونیر"],
      references: [],
      coverImage: "/images/course-restorative.jpg",
      views: 84,
      content: [
        { id: "b-401", type: "heading", value: { text: "آناتومی اپتیکال دندان طبیعی: عاج در برابر مینا", level: "h2" } },
        { id: "b-402", type: "text", value: "عاج دندان مسئول رنگ پایه و کدر بودن است و مینا روشنایی و ترنسلوسنسی ترمیم را تنظیم می‌کند." },
        {
          id: "b-403",
          type: "list",
          value: {
            listType: "bullet",
            items: [
              "ایجاد شلف پالاتال به ضخامت کمتر از ۰.۵ میلی‌متر",
              "بازسازی هسته عاجی و فرم‌دهی سه لوب ماملونی",
              "اعمال افکت‌های اوپال در فضاهای بین ماملون‌ها",
              "پوشش نهایی با کامپوزیت اناملی و پرداخت نهایی"
            ]
          }
        }
      ],
      createdAt: new Date(Date.now() - 3600000 * 12),
      updatedAt: new Date(Date.now() - 3600000 * 12)
    }
  ];

  return basePosts.map((p) => ({
    ...p,
    slug: slugifyTitle(p.title),
    normalizedTitle: normalizeTitleForDedupe(p.title),
    rejectionReason: "",
    isAiGenerated: false,
    automationSource: ""
  }));
}

export const defaultMediaAssets = [
  {
    _id: "media-1",
    title: "کلینیک مدرن دندانپزشکی دیجیتال",
    url: "/images/hero-academy.jpg",
    mimeType: "image/jpeg",
    resourceType: "image" as const,
    sizeLabel: "Local Asset",
    publicId: "",
    cloudinary: false,
    uploadedBy: "سامانه دنتالفای",
    createdAt: new Date()
  },
  {
    _id: "media-2",
    title: "تراش لمینت و ترمیم زیبایی",
    url: "/images/course-restorative.jpg",
    mimeType: "image/jpeg",
    resourceType: "image" as const,
    sizeLabel: "Local Asset",
    publicId: "",
    cloudinary: false,
    uploadedBy: "سامانه دنتالفای",
    createdAt: new Date()
  },
  {
    _id: "media-3",
    title: "میکروسکوپ اندودنتیکس و فایل روتاری",
    url: "/images/course-endodontics.jpg",
    mimeType: "image/jpeg",
    resourceType: "image" as const,
    sizeLabel: "Local Asset",
    publicId: "",
    cloudinary: false,
    uploadedBy: "سامانه دنتالفای",
    createdAt: new Date()
  },
  {
    _id: "media-4",
    title: "تصویر پیش‌فرض پروفایل کلینیکی",
    url: "/images/author-default.jpg",
    mimeType: "image/jpeg",
    resourceType: "image" as const,
    sizeLabel: "Local Asset",
    publicId: "",
    cloudinary: false,
    uploadedBy: "سامانه دنتالفای",
    createdAt: new Date()
  }
];

export function createSeedMemoryUsers() {
  return [
    {
      _id: "mem-admin-1",
      name: "مدیر سایت (RMO)",
      email: "dentalfyweb@gmail.com",
      password: hashPassword("rmo2026"),
      role: "admin",
      permissions: ["all"],
      tokenVersion: 0,
      isBot: false,
      isSuspended: false,
      profilePicture: "/images/author-default.jpg",
      specialty: "مدیریت علمی و آکادمیک",
      bio: "مسئول نظارت تحریریه، تضمین کیفیت محتوای علمی و مدیریت دوره‌های دنتالفای.",
      enrolledCourses: [],
      resetPasswordRequested: false,
      bookmarks: [],
      readingHistory: [],
      progress: [],
      createdAt: new Date()
    },
    {
      _id: "mem-author-1",
      name: "دکتر زهرا کریمی",
      email: "karimi@dentalfy.local",
      password: hashPassword("author2026"),
      role: "author",
      permissions: [],
      tokenVersion: 0,
      isBot: false,
      isSuspended: false,
      profilePicture: "/images/author-default.jpg",
      specialty: "دندانپزشکی ترمیمی و زیبایی",
      bio: "پژوهشگر و نویسنده مقالات تخصصی در حوزه ادهزیو، لمینت‌های سرامیکی و ترمیم‌های محافظه‌کارانه.",
      enrolledCourses: [],
      resetPasswordRequested: false,
      bookmarks: [],
      readingHistory: [],
      progress: [],
      createdAt: new Date()
    },
    {
      _id: "mem-author-2",
      name: "دکتر احسان راد",
      email: "rad@dentalfy.local",
      password: hashPassword("author2026"),
      role: "author",
      permissions: [],
      tokenVersion: 0,
      isBot: false,
      isSuspended: false,
      profilePicture: "/images/author-default.jpg",
      specialty: "اندودنتیکس و درمان ریشه",
      bio: "نویسنده مطالب آموزشی در زمینه فایلینگ روتاری، تعیین طول کارکرد و پروتکل‌های پاکسازی کانال.",
      enrolledCourses: [],
      resetPasswordRequested: false,
      bookmarks: [],
      readingHistory: [],
      progress: [],
      createdAt: new Date()
    },
    {
      _id: "mem-author-3",
      name: "دکتر سارا معتمدی",
      email: "motamedi@dentalfy.local",
      password: hashPassword("author2026"),
      role: "author",
      permissions: [],
      tokenVersion: 0,
      isBot: false,
      isSuspended: false,
      profilePicture: "/images/author-default.jpg",
      specialty: "جراحی فک و ایمپلنتولوژی",
      bio: "نویسنده پروتکل‌های بالینی در حوزه ایمپلنت فوری، بازسازی استخوان و جراحی بافت نرم.",
      enrolledCourses: [],
      resetPasswordRequested: false,
      bookmarks: [],
      readingHistory: [],
      progress: [],
      createdAt: new Date()
    }
  ];
}
