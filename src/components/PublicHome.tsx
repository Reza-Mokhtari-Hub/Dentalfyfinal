import React, { useState, useEffect, useMemo } from "react";
import {
  BookOpen,
  FileText,
  Download,
  UserPlus,
  Clock,
  HelpCircle,
  User,
  Menu,
  X,
  Award,
  Users,
  GraduationCap,
  ArrowLeft,
  Search,
  Moon,
  Sun,
  ChevronDown,
  ChevronUp,
  Layers,
  ShieldCheck
} from "lucide-react";
import { ICourse, IPost, ISiteSettings, ILibraryDoc, IFAQ, IUser } from "../types";
import { parseJsonResponse, sanitizeClientUrl } from "../utils/safety";
import {
  LOCAL_CLINICAL_MEDIA,
  resolveAuthorAvatar,
  resolveCourseThumbnail
} from "../utils/mediaAssets";
import { CourseDetailView } from "./CourseDetailView";
import { PaginationBar } from "./ui/UiPrimitives";

interface PublicHomeProps {
  settings: ISiteSettings;
  courses: ICourse[];
  posts: IPost[];
  currentUser?: IUser | null;
  initialCourseId?: string | null;
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
  onSelectCourse?: (course: ICourse | null) => void;
  onSelectPost: (post: IPost) => void;
  onGoToPanel: () => void;
  onRegisterAuthor: () => void;
  onStudentLogin?: () => void;
  onStudentRegister?: () => void;
  onRefreshData?: () => void;
}

export function PublicHome({
  settings,
  courses,
  posts,
  currentUser = null,
  initialCourseId = null,
  isDarkMode = false,
  onToggleDarkMode,
  onSelectCourse,
  onSelectPost,
  onGoToPanel,
  onRegisterAuthor,
  onStudentLogin,
  onStudentRegister,
  onRefreshData
}: PublicHomeProps) {
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(initialCourseId);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedAuthorId, setSelectedAuthorId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 9;

  const [authorsList, setAuthorsList] = useState<any[]>([]);
  const [selectedCourseDetail, setSelectedCourseDetail] = useState<ICourse | null>(null);
  const [libraryDocs, setLibraryDocs] = useState<ILibraryDoc[]>([]);
  const [faqs, setFaqs] = useState<IFAQ[]>([]);
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (initialCourseId && courses.length > 0) {
      const matched = courses.find((c) => c._id === initialCourseId) || null;
      setSelectedCourseDetail(matched);
      setSelectedCourseId(matched ? matched._id : null);
    } else if (!initialCourseId) {
      setSelectedCourseDetail(null);
    }
  }, [initialCourseId, courses]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCourseId, selectedCategory, selectedAuthorId, searchQuery]);

  useEffect(() => {
    fetch("/api/library", { credentials: "include" })
      .then((res) => parseJsonResponse<ILibraryDoc[]>(res))
      .then((data) => {
        if (Array.isArray(data)) setLibraryDocs(data);
      })
      .catch((err) => console.error(err));

    fetch("/api/faqs", { credentials: "include" })
      .then((res) => parseJsonResponse<IFAQ[]>(res))
      .then((data) => {
        if (Array.isArray(data)) {
          setFaqs(data);
          if (data.length > 0) setOpenFaqId(data[0]._id);
        }
      })
      .catch((err) => console.error(err));

    fetch("/api/authors", { credentials: "include" })
      .then((res) => parseJsonResponse<any[]>(res))
      .then((data) => {
        if (Array.isArray(data)) setAuthorsList(data);
      })
      .catch((err) => console.error(err));
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    posts.forEach((p) => {
      if (p.category && p.category.trim()) set.add(p.category.trim());
    });
    courses.forEach((c) => {
      if (c.category && c.category.trim()) set.add(c.category.trim());
    });
    return Array.from(set);
  }, [posts, courses]);

  const getPostFullText = (p: IPost): string => {
    const parts: string[] = [];
    if (p.title) parts.push(p.title);
    if (p.summary) parts.push(p.summary);
    if (p.category) parts.push(p.category);
    if (p.seoTitle) parts.push(p.seoTitle);
    if (p.seoDescription) parts.push(p.seoDescription);
    if (Array.isArray(p.tags)) parts.push(p.tags.join(" "));
    if (Array.isArray(p.content)) {
      p.content.forEach((b: any) => {
        if (!b || !b.value) return;
        if (typeof b.value === "string") parts.push(b.value);
        else if (typeof b.value === "object") {
          if (b.value.text) parts.push(String(b.value.text));
          if (b.value.caption) parts.push(String(b.value.caption));
          if (b.value.author) parts.push(String(b.value.author));
          if (b.value.code) parts.push(String(b.value.code));
          if (Array.isArray(b.value.items)) parts.push(b.value.items.join(" "));
        }
      });
    }
    return parts.join(" ").toLowerCase();
  };

  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      if (selectedCourseId) {
        const cId = typeof p.course === "object" ? p.course?._id : p.course;
        if (cId !== selectedCourseId) return false;
      }

      if (selectedCategory !== "all") {
        const pCourse = typeof p.course === "object" ? p.course : courses.find((c) => c._id === (p.course as any));
        const pCourseCat = (pCourse as any)?.category || "";
        if (p.category !== selectedCategory && pCourseCat !== selectedCategory) return false;
      }

      if (selectedAuthorId && selectedAuthorId !== "all") {
        const aId = typeof p.author === "object" ? p.author?._id || (p.author as any)?.id : p.author;
        if (aId !== selectedAuthorId) return false;
      }

      if (searchQuery.trim()) {
        const queryTerms = searchQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
        const postText = getPostFullText(p);
        if (!queryTerms.every((term) => postText.includes(term))) return false;
      }

      return true;
    });
  }, [posts, courses, selectedCourseId, selectedCategory, selectedAuthorId, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / pageSize));
  const paginatedPosts = filteredPosts.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  if (selectedCourseDetail) {
    return (
      <CourseDetailView
        course={selectedCourseDetail}
        posts={posts}
        currentUser={currentUser}
        siteName={settings.siteName}
        isDarkMode={isDarkMode}
        onToggleDarkMode={onToggleDarkMode}
        onBack={() => {
          setSelectedCourseDetail(null);
          setSelectedCourseId(null);
          onSelectCourse?.(null);
        }}
        onSelectPost={onSelectPost}
        onStudentLogin={onStudentLogin}
        onStudentRegister={onStudentRegister}
        onGoToPanel={onGoToPanel}
        onRefreshData={onRefreshData}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans" dir="rtl">
      {/* 3-Zone Sticky Navbar */}
      <header className="sticky top-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Brand */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex items-center gap-3 cursor-pointer shrink-0 text-right"
          >
            <div className="w-9 h-9 rounded-lg flex items-center justify-center overflow-hidden bg-slate-900 border border-teal-500/40 shrink-0">
              <img
                src="/logo.svg"
                alt="Dentalfy Academy Logo"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = "/logo.png";
                }}
              />
            </div>
            <div className="flex flex-col">
              <span className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white leading-none whitespace-nowrap">
                {settings.siteName || "Dentalfy"}
              </span>
              <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400 mt-0.5 whitespace-nowrap">
                آکادمی تخصصی دندانپزشکی
              </span>
            </div>
          </button>

          {/* Zone 2: Nav Links */}
          <nav className="hidden lg:flex items-center gap-6">
            <a
              href="#courses"
              className="text-xs font-bold text-slate-600 hover:text-teal-600 dark:text-slate-300 dark:hover:text-teal-400 transition-colors whitespace-nowrap shrink-0"
            >
              دروس تخصصی
            </a>
            <a
              href="#posts"
              className="text-xs font-bold text-slate-600 hover:text-teal-600 dark:text-slate-300 dark:hover:text-teal-400 transition-colors whitespace-nowrap shrink-0"
            >
              مقالات بالینی
            </a>
            <a
              href="#library"
              className="text-xs font-bold text-slate-600 hover:text-teal-600 dark:text-slate-300 dark:hover:text-teal-400 transition-colors whitespace-nowrap shrink-0"
            >
              کتابخانه فرم‌ها
            </a>
            <a
              href="#faculty"
              className="text-xs font-bold text-slate-600 hover:text-teal-600 dark:text-slate-300 dark:hover:text-teal-400 transition-colors whitespace-nowrap shrink-0"
            >
              هیئت علمی
            </a>
            <a
              href="#faq"
              className="text-xs font-bold text-slate-600 hover:text-teal-600 dark:text-slate-300 dark:hover:text-teal-400 transition-colors whitespace-nowrap shrink-0"
            >
              راهنما
            </a>
          </nav>

          {/* Zone 3: Actions */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            {onToggleDarkMode && (
              <button
                type="button"
                onClick={onToggleDarkMode}
                aria-label="تغییر تم روشن و تاریک"
                className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
              >
                {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}
            {!currentUser && (
              <button
                type="button"
                onClick={onRegisterAuthor}
                className="px-3.5 py-2 text-xs font-bold text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                همکاری علمی
              </button>
            )}
            <button
              type="button"
              onClick={onGoToPanel}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 dark:text-slate-900 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <User className="w-4 h-4" />
              {currentUser ? `پنل ${currentUser.name}` : "ورود / پنل کاربری"}
            </button>
          </div>

          {/* Mobile Controls */}
          <div className="flex md:hidden items-center gap-2">
            {onToggleDarkMode && (
              <button
                type="button"
                onClick={onToggleDarkMode}
                aria-label="تغییر تم"
                className="p-2 text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg cursor-pointer"
              >
                {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}
            <button
              type="button"
              className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="منو"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-4 space-y-2">
            <a
              href="#courses"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block px-3 py-2.5 bg-slate-50 dark:bg-slate-800 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              دروس تخصصی
            </a>
            <a
              href="#posts"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block px-3 py-2.5 bg-slate-50 dark:bg-slate-800 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              مقالات بالینی
            </a>
            <a
              href="#library"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block px-3 py-2.5 bg-slate-50 dark:bg-slate-800 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              کتابخانه فرم‌ها
            </a>
            <a
              href="#faq"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block px-3 py-2.5 bg-slate-50 dark:bg-slate-800 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              سوالات متداول
            </a>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onRegisterAuthor();
                }}
                className="py-2.5 text-xs font-bold text-teal-700 bg-teal-50 dark:bg-teal-950/60 dark:text-teal-300 rounded-lg cursor-pointer"
              >
                عضویت مدرس
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  if (onStudentRegister) onStudentRegister();
                }}
                className="py-2.5 text-xs font-bold text-sky-700 bg-sky-50 dark:bg-sky-950/60 dark:text-sky-300 rounded-lg cursor-pointer"
              >
                عضویت دانشجو
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onGoToPanel();
                }}
                className="py-2.5 col-span-2 bg-slate-900 dark:bg-white dark:text-slate-900 text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                ورود به پنل کاربری
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Clinical Hero Section */}
      <section className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 rounded-md text-xs font-bold text-teal-700 dark:text-teal-300">
              <ShieldCheck className="w-4 h-4" />
              پلتفرم آموزش بالینی دندانپزشکی مبتنی بر شواهد علمی
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.2]">
              {settings.heroText || "مرجع معتبر آموزش بالینی دندانپزشکی"}
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              دنتالفای بستری یکپارچه برای دسترسی به سرفصل‌های مصوب دکتری عمومی، مقالات کیس‌محور بازبینی‌شده توسط هیئت علمی، فرم‌های کلینیکال و آزمون‌های ارزیابی دوره‌ای است.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              {currentUser ? (
                <button
                  type="button"
                  onClick={onGoToPanel}
                  className="px-6 py-3.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-black text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  ورود به داشبورد آموزشی من
                  <ArrowLeft className="w-4 h-4" />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onStudentRegister}
                    className="px-6 py-3.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-black text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    ثبت‌نام دانش‌پذیر و شروع یادگیری
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onRegisterAuthor}
                    className="px-6 py-3.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    درخواست عضویت هیئت علمی
                  </button>
                </>
              )}
            </div>

            {/* Real Platform Counts Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200/70 dark:border-slate-800">
                <div className="text-xl font-black text-slate-900 dark:text-white tabular-nums">
                  {courses.length.toLocaleString("fa-IR")}
                </div>
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">درس تخصصی فعال</div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200/70 dark:border-slate-800">
                <div className="text-xl font-black text-slate-900 dark:text-white tabular-nums">
                  {posts.length.toLocaleString("fa-IR")}
                </div>
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">مقاله بازبینی‌شده</div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200/70 dark:border-slate-800">
                <div className="text-xl font-black text-slate-900 dark:text-white tabular-nums">
                  {(authorsList.length || settings.stats?.authorsCount || 0).toLocaleString("fa-IR")}
                </div>
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">نویسنده و مدرس</div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200/70 dark:border-slate-800">
                <div className="text-xl font-black text-slate-900 dark:text-white tabular-nums">
                  {libraryDocs.length.toLocaleString("fa-IR")}
                </div>
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">فرم و سند بالینی</div>
              </div>
            </div>
          </div>

          {/* Clinical Visual Showcase */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 aspect-4/3">
              <img
                src={LOCAL_CLINICAL_MEDIA.heroAcademy}
                alt="آکادمی آموزش تخصصی دندانپزشکی دنتالفای"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Value Pillars */}
      <section className="bg-slate-50 dark:bg-slate-950 py-12 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-2.5">
            <div className="w-10 h-10 bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 rounded-lg flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">سرفصل‌های مدون و فصل‌بندی‌شده</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              هر درس دارای ساختار فصل‌بندی، اهداف یادگیری، رفرنس‌های علمی و آزمون ارزیابی استاندارد است.
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-2.5">
            <div className="w-10 h-10 bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 rounded-lg flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">بازنگری علمی پیش از انتشار</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              کلیه مقالات توسط ویراستاران و مدیران علمی بررسی شده و مستند به منابع معتبر دانشگاهی منتشر می‌شوند.
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-2.5">
            <div className="w-10 h-10 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-lg flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">پنل یادگیری و کارنامه آزمون</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              دانشجویان می‌توانند در دوره‌ها ثبت‌نام کنند، پیشرفت دروس را ثبت نمایند و تحلیل پاسخ آزمون‌ها را دریافت کنند.
            </p>
          </div>
        </div>
      </section>

      {/* Courses Section */}
      <section id="courses" className="py-16 sm:py-20 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                دروس تخصصی و مسیرهای یادگیری
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                برای مشاهده سرفصل‌ها، ثبت‌نام در دوره و مطالعه درسنامه‌ها روی کارت هر درس کلیک کنید.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedCourseId(null);
                document.getElementById("posts")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="px-4 py-2 bg-slate-100 hover:bg-teal-600 hover:text-white dark:bg-slate-800 dark:hover:bg-teal-600 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg transition-colors cursor-pointer self-start md:self-auto"
            >
              نمایش همه مقالات ({posts.length.toLocaleString("fa-IR")})
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => {
              const courseThumb = resolveCourseThumbnail(course.title, course.thumbnail);
              const postCount =
                typeof course.publishedPostsCount === "number"
                  ? course.publishedPostsCount
                  : posts.filter((p) => (typeof p.course === "object" ? p.course?._id : p.course) === course._id).length;

              return (
                <div
                  key={course._id}
                  onClick={() => {
                    setSelectedCourseId(course._id);
                    setSelectedCourseDetail(course);
                    onSelectCourse?.(course);
                  }}
                  className="bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-500 transition-colors overflow-hidden flex flex-col justify-between cursor-pointer group"
                >
                  <div>
                    <div className="aspect-16/9 bg-slate-200 dark:bg-slate-800 overflow-hidden border-b border-slate-200 dark:border-slate-800">
                      <img
                        src={courseThumb}
                        alt={course.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-800 px-2 py-0.5 rounded">
                          {course.category || "درس تخصصی"}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 font-semibold tabular-nums flex items-center gap-1">
                          <Layers className="w-3.5 h-3.5" />
                          {postCount.toLocaleString("fa-IR")} مقاله
                        </span>
                      </div>
                      <h3 className="font-black text-lg text-slate-900 dark:text-white group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors leading-snug line-clamp-2">
                        {course.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {course.description || `سرفصل‌ها و مقالات بالینی درس ${course.title}`}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 py-3.5 border-t border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400 font-semibold truncate">
                      {course.instructorName ? `مدرس: ${course.instructorName}` : `${(course.enrollmentCount || 0).toLocaleString("fa-IR")} دانش‌پذیر`}
                    </span>
                    <span className="inline-flex items-center gap-1 font-black text-teal-600 dark:text-teal-400 shrink-0">
                      مشاهده دوره <ArrowLeft className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Articles Archive & Search */}
      <section id="posts" className="py-16 sm:py-20 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                آرشیو مقالات و کیس‌ریپورت‌های بالینی
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                جستجوی تمام‌متن در عنوان، چکیده، برچسب‌ها و متن مقالات منتشرشده آکادمی.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-bold tabular-nums">
                {filteredPosts.length.toLocaleString("fa-IR")} مقاله
              </span>
              {(selectedCourseId || selectedCategory !== "all" || selectedAuthorId !== "all" || searchQuery.trim()) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCourseId(null);
                    setSelectedCategory("all");
                    setSelectedAuthorId("all");
                    setSearchQuery("");
                  }}
                  className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer hover:bg-rose-100"
                >
                  <X className="w-3.5 h-3.5" /> حذف فیلترها
                </button>
              )}
            </div>
          </div>

          {/* Search & Filters */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجو در عنوان، متن و برچسب‌های بالینی..."
                className="w-full pl-9 pr-10 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:outline-none focus:border-teal-500 text-slate-800 dark:text-slate-100"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="md:col-span-2">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full py-2.5 px-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-teal-500 cursor-pointer"
              >
                <option value="all">همه دسته‌بندی‌ها</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={selectedCourseId || "all"}
                onChange={(e) => setSelectedCourseId(e.target.value === "all" ? null : e.target.value)}
                className="w-full py-2.5 px-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-teal-500 cursor-pointer"
              >
                <option value="all">همه دروس</option>
                {courses.map((course) => (
                  <option key={course._id} value={course._id}>
                    {course.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={selectedAuthorId}
                onChange={(e) => setSelectedAuthorId(e.target.value)}
                className="w-full py-2.5 px-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-teal-500 cursor-pointer"
              >
                <option value="all">همه نویسندگان</option>
                {authorsList.map((author) => (
                  <option key={author.id || author._id} value={author.id || author._id}>
                    {author.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {paginatedPosts.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-14 text-center space-y-2">
              <FileText className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
              <h3 className="text-base font-black text-slate-800 dark:text-slate-200">مقاله‌ای با این فیلتر یافت نشد</h3>
              <p className="text-xs text-slate-500">عبارت جستجو یا فیلتر دسته‌بندی را تغییر دهید.</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedPosts.map((post) => {
                  const cObj =
                    typeof post.course === "object"
                      ? post.course
                      : courses.find((c) => c._id === (post.course as any));
                  const courseTitle = cObj?.title || post.category || "مبحث علمی";
                  const authorObj = typeof post.author === "object" ? post.author : null;
                  const authorName = authorObj?.name || "نویسنده آکادمی";
                  const authorAvatar = resolveAuthorAvatar(authorObj?.profilePicture);
                  const coverUrl = sanitizeClientUrl(post.coverImage, { allowDataImage: true });
                  const firstTextBlock = post.content?.find((b) => b.type === "text");
                  const excerpt =
                    post.summary ||
                    (typeof firstTextBlock?.value === "object"
                      ? firstTextBlock.value?.text
                      : firstTextBlock?.value) ||
                    "برای مطالعه مشروح پروتکل و نکات بالینی کلیک کنید.";

                  return (
                    <article
                      key={post._id}
                      onClick={() => onSelectPost(post)}
                      className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-500 transition-colors overflow-hidden flex flex-col justify-between cursor-pointer group"
                    >
                      <div>
                        {coverUrl && (
                          <div className="aspect-16/9 bg-slate-100 dark:bg-slate-800 overflow-hidden border-b border-slate-100 dark:border-slate-800">
                            <img
                              src={coverUrl}
                              alt={post.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                        )}
                        <div className="p-5 space-y-3">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-800 px-2 py-0.5 rounded line-clamp-1">
                              {courseTitle}
                            </span>
                            <span className="text-slate-400 tabular-nums flex items-center gap-1 shrink-0">
                              <Clock className="w-3.5 h-3.5" />
                              {new Date(post.createdAt || "").toLocaleDateString("fa-IR")}
                            </span>
                          </div>
                          <h3 className="font-black text-slate-900 dark:text-slate-100 text-base leading-snug group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors line-clamp-2">
                            {post.title}
                          </h3>
                          <p className="text-slate-500 dark:text-slate-400 text-xs line-clamp-3 leading-relaxed">
                            {excerpt}
                          </p>
                        </div>
                      </div>

                      <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={authorAvatar}
                            alt={authorName}
                            className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                            referrerPolicy="no-referrer"
                          />
                          <div className="min-w-0">
                            <span className="block text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                              {authorName}
                            </span>
                            <span className="block text-[10px] text-slate-400 truncate">
                              {authorObj?.specialty || "هیئت علمی"}
                            </span>
                          </div>
                        </div>
                        <ArrowLeft className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                      </div>
                    </article>
                  );
                })}
              </div>

              <PaginationBar
                page={currentPage}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
                totalItems={filteredPosts.length}
              />
            </>
          )}
        </div>
      </section>

      {/* Clinical Library Section */}
      <section id="library" className="py-16 sm:py-20 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-slate-900 dark:bg-slate-950 rounded-2xl border border-slate-800 p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-teal-950 text-teal-300 border border-teal-800 rounded-md text-xs font-bold">
                <Download className="w-3.5 h-3.5" /> کتابخانه منابع بالینی
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white leading-snug">
                فرم‌های استاندارد مطب و چک‌لیست‌های جراحی
              </h2>
              <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                دریافت مستقیم رضایت‌نامه‌های درمانی، راهنماهای مراقبت پس از جراحی و چک‌لیست‌های کنترل عفونت آماده چاپ و استفاده روزمره در کلینیک.
              </p>
            </div>

            <div className="lg:col-span-6 space-y-3">
              {libraryDocs.length === 0 ? (
                <div className="p-6 bg-slate-800/50 border border-slate-800 rounded-xl text-center text-xs text-slate-400">
                  در حال حاضر فایلی در کتابخانه عمومی ثبت نشده است.
                </div>
              ) : (
                libraryDocs.slice(0, 5).map((doc, idx) => {
                  const safeDocUrl = sanitizeClientUrl(doc.file, { allowDataPdf: true });
                  return (
                    <div
                      key={doc._id || idx}
                      className="p-4 bg-slate-800/60 hover:bg-slate-800 rounded-xl border border-slate-700/80 flex items-center justify-between gap-4 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-teal-900/60 text-teal-300 flex items-center justify-center shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-white text-xs sm:text-sm truncate">{doc.title}</h4>
                          <span className="text-[11px] text-slate-400 font-mono">
                            {doc.size || "PDF"} • {doc.fileType || "سند بالینی"}
                          </span>
                        </div>
                      </div>
                      {safeDocUrl && (
                        <a
                          href={safeDocUrl}
                          download={`${doc.title}.pdf`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" /> دریافت
                        </a>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Faculty & Authors Showcase */}
      {authorsList.length > 0 && (
        <section id="faculty" className="py-16 sm:py-20 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                  نویسندگان و اعضای هیئت علمی
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  متخصصان و مدرسان مشارکت‌کننده در تدوین و بازبینی مقالات علمی دنتالفای
                </p>
              </div>
              <button
                type="button"
                onClick={onRegisterAuthor}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-teal-500 text-slate-800 dark:text-slate-100 text-xs font-bold rounded-lg transition-colors cursor-pointer self-start sm:self-auto"
              >
                <UserPlus className="w-4 h-4 text-teal-600" />
                درخواست عضویت نویسنده
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {authorsList.slice(0, 8).map((author) => (
                <div
                  key={author.id || author._id}
                  onClick={() => {
                    setSelectedAuthorId(author.id || author._id);
                    document.getElementById("posts")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 rounded-xl p-5 space-y-3 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={resolveAuthorAvatar(author.profilePicture)}
                      alt={author.name}
                      className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="font-black text-sm text-slate-900 dark:text-white truncate">{author.name}</h3>
                      <p className="text-[11px] font-semibold text-teal-600 dark:text-teal-400 truncate">
                        {author.specialty || (author.role === "admin" ? "مدیر علمی آکادمی" : "مدرس و نویسنده")}
                      </p>
                    </div>
                  </div>
                  {author.bio && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {author.bio}
                    </p>
                  )}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="tabular-nums font-bold">
                      {(author.postCount || 0).toLocaleString("fa-IR")} مقاله منتشرشده
                    </span>
                    <span className="text-teal-600 dark:text-teal-400 font-bold">مشاهده آثار</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQ Accordion & Faculty CTA */}
      <section id="faq" className="py-16 sm:py-20 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                سوالات متداول کاربران
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                پاسخ به پرتکرارترین پرسش‌های آموزشی و فنی درباره استفاده از آکادمی دنتالفای.
              </p>
            </div>

            <div className="space-y-3">
              {faqs.map((item) => {
                const isExpanded = openFaqId === item._id;
                return (
                  <div
                    key={item._id}
                    className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isExpanded ? null : item._id)}
                      className="w-full p-5 flex items-center justify-between gap-4 text-right cursor-pointer"
                    >
                      <span className="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2.5">
                        <HelpCircle className="w-4 h-4 text-teal-600 shrink-0" />
                        {item.question}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                    </button>
                    {isExpanded && (
                      <div className="px-5 pb-5 pt-0 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-200/60 dark:border-slate-800">
                        <p className="pt-3">{item.answer}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-teal-700 dark:bg-teal-900 border border-teal-600 dark:border-teal-800 rounded-2xl p-8 text-white space-y-5 sticky top-24">
              <div className="w-12 h-12 bg-teal-600 rounded-xl flex items-center justify-center">
                <Users className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-2xl font-black tracking-tight">عضویت نویسندگان و اساتید</h3>
              <p className="text-teal-50 text-xs sm:text-sm leading-relaxed">
                اگر متخصص دندانپزشکی، رزیدنت یا پژوهشگر هستید، می‌توانید با ارسال درخواست همکاری علمی مقالات و گزارش کیس‌های خود را پس از بازبینی تخصصی منتشر کنید.
              </p>
              <button
                type="button"
                onClick={onRegisterAuthor}
                className="w-full py-3.5 bg-white text-teal-900 hover:bg-slate-100 font-black rounded-xl text-xs sm:text-sm transition-colors cursor-pointer"
              >
                ثبت درخواست همکاری علمی
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="footer" className="bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 pt-12 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg flex items-center justify-center overflow-hidden bg-slate-900 border border-teal-500/30">
                  <img
                    src="/logo.svg"
                    alt="Dentalfy Logo"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = "/logo.png";
                    }}
                  />
                </div>
                <span className="text-lg font-black text-slate-900 dark:text-white">
                  {settings.siteName || "Dentalfy"}
                </span>
              </div>
              <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed max-w-sm">
                {settings.footerText ||
                  "پلتفرمی برای یکپارچه‌سازی آموزش بالینی دندانپزشکی و دسترسی به مقالات و سرفصل‌های بازبینی‌شده علمی."}
              </p>
            </div>

            <div>
              <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-4">بخش‌های آکادمی</h4>
              <ul className="space-y-2.5 text-xs">
                <li>
                  <a href="#courses" className="text-slate-500 hover:text-teal-600 dark:text-slate-400">
                    دروس تخصصی
                  </a>
                </li>
                <li>
                  <a href="#posts" className="text-slate-500 hover:text-teal-600 dark:text-slate-400">
                    آرشیو مقالات بالینی
                  </a>
                </li>
                <li>
                  <a href="#library" className="text-slate-500 hover:text-teal-600 dark:text-slate-400">
                    کتابخانه فرم‌ها
                  </a>
                </li>
                <li>
                  <a href="#faq" className="text-slate-500 hover:text-teal-600 dark:text-slate-400">
                    سوالات متداول
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-4">ارتباط با آکادمی</h4>
              <ul className="space-y-2 text-xs text-slate-500 dark:text-slate-400">
                {settings.contactEmail && (
                  <li className="flex items-center gap-2 font-mono">
                    <span className="font-sans font-bold text-teal-700 dark:text-teal-400">پشتیبانی:</span>
                    <a href={`mailto:${settings.contactEmail}`} className="hover:text-teal-600">
                      {settings.contactEmail}
                    </a>
                  </li>
                )}
                {settings.contactPhone && (
                  <li className="flex items-center gap-2">
                    <span className="font-bold text-teal-700 dark:text-teal-400">تلفن:</span>
                    <span dir="ltr">{settings.contactPhone}</span>
                  </li>
                )}
                {settings.address && <li className="leading-relaxed">{settings.address}</li>}
                <li className="pt-1">
                  <button
                    type="button"
                    onClick={onGoToPanel}
                    className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                  >
                    ورود به پنل کاربری و مدیریت
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-400">
            <span>© {new Date().getFullYear()} آکادمی دنتالفای • Dentalfy Clinical Learning Network</span>
            <span>آموزش بالینی دندانپزشکی مبتنی بر شواهد علمی</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
