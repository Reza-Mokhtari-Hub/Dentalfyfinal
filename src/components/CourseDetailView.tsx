import React, { useState, useEffect, useCallback } from "react";
import {
  ArrowRight,
  ArrowLeft,
  BookOpen,
  Clock,
  CheckCircle2,
  Users,
  MessageSquare,
  Star,
  GraduationCap,
  Layers,
  Send,
  CornerDownLeft,
  UserCheck,
  LogIn
} from "lucide-react";
import { ICourse, IPost, IReview, IQna, IUser } from "../types";
import { parseJsonResponse, sanitizeClientUrl } from "../utils/safety";
import { resolveAuthorAvatar, resolveCourseThumbnail } from "../utils/mediaAssets";

interface CourseDetailViewProps {
  course: ICourse;
  posts: IPost[];
  currentUser: IUser | null;
  siteName?: string;
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
  onBack: () => void;
  onSelectPost: (post: IPost) => void;
  onStudentLogin?: () => void;
  onStudentRegister?: () => void;
  onGoToPanel?: () => void;
  onRefreshData?: () => void;
}

export function CourseDetailView({
  course,
  posts,
  currentUser,
  siteName = "آکادمی دنتالفای",
  onBack,
  onSelectPost,
  onStudentLogin,
  onStudentRegister,
  onGoToPanel,
  onRefreshData
}: CourseDetailViewProps) {
  const [courseDetail, setCourseDetail] = useState<ICourse>(course);
  const [coursePosts, setCoursePosts] = useState<IPost[]>(() =>
    posts.filter((p) => {
      const cId = typeof p.course === "object" ? p.course?._id : p.course;
      return cId === course._id;
    })
  );
  const [isEnrolled, setIsEnrolled] = useState<boolean>(
    Boolean(currentUser?.enrolledCourses?.includes(course._id))
  );
  const [enrollmentCount, setEnrollmentCount] = useState<number>(course.enrollmentCount || 0);
  const [enrollLoading, setEnrollLoading] = useState(false);
  const [enrollMessage, setEnrollMessage] = useState<string | null>(null);

  const [reviews, setReviews] = useState<IReview[]>([]);
  const [qnaList, setQnaList] = useState<IQna[]>([]);
  const [activeTab, setActiveTab] = useState<"curriculum" | "articles" | "reviews" | "qna">("curriculum");

  // Review form
  const [revName, setRevName] = useState(currentUser?.name || "");
  const [revEmail, setRevEmail] = useState(currentUser?.email || "");
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState("");
  const [revFeedback, setRevFeedback] = useState<string | null>(null);
  const [submittingRev, setSubmittingRev] = useState(false);

  // Q&A form
  const [qnaName, setQnaName] = useState(currentUser?.name || "");
  const [qnaEmail, setQnaEmail] = useState(currentUser?.email || "");
  const [qnaQuestion, setQnaQuestion] = useState("");
  const [qnaFeedback, setQnaFeedback] = useState<string | null>(null);
  const [submittingQna, setSubmittingQna] = useState(false);

  const fetchCourseBundle = useCallback(async () => {
    try {
      const [detailRes, revRes, qnaRes] = await Promise.all([
        fetch(`/api/courses/${encodeURIComponent(course._id)}`, { credentials: "include" }),
        fetch(`/api/courses/${encodeURIComponent(course._id)}/reviews`, { credentials: "include" }),
        fetch(`/api/courses/${encodeURIComponent(course._id)}/qna`, { credentials: "include" })
      ]);

      const detailData = await parseJsonResponse<{
        course?: ICourse;
        publishedPosts?: IPost[];
        enrollmentCount?: number;
        isEnrolled?: boolean;
      }>(detailRes);

      if (detailData?.course) {
        setCourseDetail(detailData.course);
      }
      if (Array.isArray(detailData?.publishedPosts)) {
        setCoursePosts(detailData.publishedPosts);
      }
      if (typeof detailData?.enrollmentCount === "number") {
        setEnrollmentCount(detailData.enrollmentCount);
      }
      if (typeof detailData?.isEnrolled === "boolean") {
        setIsEnrolled(detailData.isEnrolled);
      }

      const revData = await parseJsonResponse<IReview[]>(revRes);
      if (Array.isArray(revData)) setReviews(revData);

      const qnaData = await parseJsonResponse<IQna[]>(qnaRes);
      if (Array.isArray(qnaData)) setQnaList(qnaData);
    } catch (err) {
      console.error("Failed loading course details:", err);
    }
  }, [course._id]);

  useEffect(() => {
    setCourseDetail(course);
    fetchCourseBundle();
  }, [course, fetchCourseBundle]);

  const handleToggleEnroll = async () => {
    if (!currentUser) {
      onStudentLogin?.();
      return;
    }
    setEnrollLoading(true);
    setEnrollMessage(null);
    try {
      const res = await fetch(`/api/courses/${encodeURIComponent(courseDetail._id)}/enroll`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: isEnrolled ? "unenroll" : "enroll" })
      });
      const data = await parseJsonResponse<{
        success?: boolean;
        enrolled?: boolean;
        enrollmentCount?: number;
        error?: string;
      }>(res);
      if (res.ok && data?.success) {
        setIsEnrolled(Boolean(data.enrolled));
        if (typeof data.enrollmentCount === "number") {
          setEnrollmentCount(data.enrollmentCount);
        }
        setEnrollMessage(
          data.enrolled
            ? "ثبت‌نام شما در این دوره با موفقیت انجام شد. می‌توانید از پنل کاربری پیشرفت خود را پیگیری کنید."
            : "عضویت شما از این دوره لغو شد."
        );
        onRefreshData?.();
      } else {
        setEnrollMessage(data?.error || "امکان تغییر وضعیت ثبت‌نام وجود ندارد.");
      }
    } catch {
      setEnrollMessage("خطا در ارتباط با سرور.");
    } finally {
      setEnrollLoading(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revName.trim() || !revEmail.trim() || !revComment.trim()) return;
    setSubmittingRev(true);
    setRevFeedback(null);
    try {
      const res = await fetch(`/api/courses/${encodeURIComponent(courseDetail._id)}/reviews`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: revName.trim(),
          studentEmail: revEmail.trim(),
          rating: revRating,
          comment: revComment.trim()
        })
      });
      const data = await parseJsonResponse<{ success?: boolean; review?: IReview; error?: string }>(res);
      if (res.ok && data?.success) {
        setRevComment("");
        setRevFeedback("دیدگاه شما ثبت شد و پس از تایید تیم علمی در صفحه دوره نمایش داده می‌شود.");
      } else {
        setRevFeedback(data?.error || "خطا در ثبت دیدگاه.");
      }
    } catch {
      setRevFeedback("خطا در اتصال به سرور.");
    } finally {
      setSubmittingRev(false);
    }
  };

  const handleQnaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qnaName.trim() || !qnaEmail.trim() || !qnaQuestion.trim()) return;
    setSubmittingQna(true);
    setQnaFeedback(null);
    try {
      const res = await fetch(`/api/courses/${encodeURIComponent(courseDetail._id)}/qna`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: qnaName.trim(),
          studentEmail: qnaEmail.trim(),
          question: qnaQuestion.trim()
        })
      });
      const data = await parseJsonResponse<{ success?: boolean; qna?: IQna; error?: string }>(res);
      if (res.ok && data?.success) {
        setQnaQuestion("");
        setQnaFeedback("پرسش شما ثبت شد و پس از پاسخ مدرس یا مدیر علمی منتشر می‌گردد.");
      } else {
        setQnaFeedback(data?.error || "خطا در ثبت پرسش.");
      }
    } catch {
      setQnaFeedback("خطا در اتصال به سرور.");
    } finally {
      setSubmittingQna(false);
    }
  };

  const thumbnail = resolveCourseThumbnail(courseDetail.title, courseDetail.thumbnail);
  const chapters = Array.isArray(courseDetail.chapters) ? courseDetail.chapters : [];
  const objectives = Array.isArray(courseDetail.objectives) ? courseDetail.objectives : [];
  const syllabus = Array.isArray(courseDetail.syllabus) ? courseDetail.syllabus : [];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans pb-20" dir="rtl">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowRight className="w-4 h-4" /> بازگشت به آکادمی
          </button>

          <span className="text-sm font-black text-slate-800 dark:text-slate-100 truncate">
            {siteName}
          </span>

          <div className="flex items-center gap-2 shrink-0">
            {currentUser ? (
              <button
                type="button"
                onClick={onGoToPanel}
                className="px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                ورود به پنل
              </button>
            ) : (
              <button
                type="button"
                onClick={onStudentLogin}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" /> ورود دانشجو
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Course Hero */}
      <section className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="px-2.5 py-1 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800">
                {courseDetail.category || "دوره تخصصی دندانپزشکی"}
              </span>
              {courseDetail.visibility === "students_only" && (
                <span className="px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                  ویژه دانشجویان عضو
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white leading-tight tracking-tight">
              {courseDetail.title}
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {courseDetail.description || "مجموعه مدون مقالات، پروتکل‌های بالینی و آزمون‌های ارزیابی تخصصی بر اساس منابع مرجع دندانپزشکی."}
            </p>

            {/* Real Course Metadata Row */}
            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-slate-600 dark:text-slate-300">
              {courseDetail.instructorName && (
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span className="font-bold">مدرس: {courseDetail.instructorName}</span>
                </div>
              )}
              <div className="flex items-center gap-2 tabular-nums">
                <BookOpen className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span className="font-bold">{coursePosts.length.toLocaleString("fa-IR")} درس و مقاله</span>
              </div>
              <div className="flex items-center gap-2 tabular-nums">
                <Users className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span className="font-bold">{enrollmentCount.toLocaleString("fa-IR")} دانش‌پذیر ثبت‌نام‌شده</span>
              </div>
            </div>

            {/* Primary CTA */}
            <div className="pt-3 flex flex-wrap items-center gap-3">
              {currentUser ? (
                <>
                  <button
                    type="button"
                    disabled={enrollLoading}
                    onClick={handleToggleEnroll}
                    className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-black transition-colors cursor-pointer ${
                      isEnrolled
                        ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100"
                        : "bg-teal-600 hover:bg-teal-700 text-white"
                    }`}
                  >
                    <UserCheck className="w-4 h-4" />
                    {enrollLoading
                      ? "در حال پردازش..."
                      : isEnrolled
                      ? "ثبت‌نام‌شده (لغو عضویت)"
                      : "ثبت‌نام در این دوره"}
                  </button>
                  {isEnrolled && onGoToPanel && (
                    <button
                      type="button"
                      onClick={onGoToPanel}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-black bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      ادامه یادگیری در پنل دانشجویی <ArrowLeft className="w-4 h-4" />
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onStudentRegister || onStudentLogin}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black transition-colors cursor-pointer"
                  >
                    ثبت‌نام دانشجو و شرکت در دوره <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onStudentLogin}
                    className="inline-flex items-center gap-2 px-5 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    حساب دارید؟ ورود
                  </button>
                </>
              )}
            </div>

            {enrollMessage && (
              <p className="text-xs font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 rounded-lg px-4 py-2.5">
                {enrollMessage}
              </p>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 aspect-16/10">
              <img
                src={thumbnail}
                alt={courseDetail.title}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Main Body Tabs */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-8">
        <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          {[
            { id: "curriculum" as const, label: "سرفصل‌ها و اهداف دوره", count: chapters.length || syllabus.length },
            { id: "articles" as const, label: "مقالات و درسنامه‌ها", count: coursePosts.length },
            { id: "reviews" as const, label: "دیدگاه دانش‌پذیران", count: reviews.length },
            { id: "qna" as const, label: "پرسش و پاسخ علمی", count: qnaList.length }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-2 ${
                activeTab === tab.id
                  ? "bg-teal-600 text-white"
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <span>{tab.label}</span>
              <span className={`tabular-nums text-[11px] px-1.5 py-0.5 rounded ${activeTab === tab.id ? "bg-teal-700 text-teal-50" : "bg-slate-100 dark:bg-slate-800 text-slate-500"}`}>
                {tab.count.toLocaleString("fa-IR")}
              </span>
            </button>
          ))}
        </div>

        {/* Tab 1: Curriculum & Objectives */}
        {activeTab === "curriculum" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-6">
              {chapters.length > 0 ? (
                <div className="space-y-4">
                  <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <Layers className="w-5 h-5 text-teal-600" />
                    فصل‌ها و مسیر مطالعه دوره
                  </h2>
                  {chapters.map((chap, idx) => {
                    const chapPosts = chap.lessonPostIds
                      .map((id) => coursePosts.find((p) => p._id === id))
                      .filter((p): p is IPost => Boolean(p));

                    return (
                      <div
                        key={chap.id || idx}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="text-[11px] font-bold text-teal-600 dark:text-teal-400">
                              فصل {(idx + 1).toLocaleString("fa-IR")}
                            </span>
                            <h3 className="text-base font-black text-slate-800 dark:text-slate-100 mt-0.5">
                              {chap.title}
                            </h3>
                            {chap.description && (
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                                {chap.description}
                              </p>
                            )}
                          </div>
                          <span className="text-[11px] font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md tabular-nums shrink-0">
                            {chapPosts.length.toLocaleString("fa-IR")} درس
                          </span>
                        </div>

                        {chapPosts.length > 0 && (
                          <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800 pt-2">
                            {chapPosts.map((lesson, lIdx) => (
                              <button
                                key={lesson._id}
                                type="button"
                                onClick={() => onSelectPost(lesson)}
                                className="w-full py-2.5 px-2 flex items-center justify-between gap-3 text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 rounded-lg transition-colors cursor-pointer group"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className="w-6 h-6 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 text-[11px] font-bold flex items-center justify-center tabular-nums shrink-0">
                                    {(lIdx + 1).toLocaleString("fa-IR")}
                                  </span>
                                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 group-hover:text-teal-600 dark:group-hover:text-teal-400 truncate">
                                    {lesson.title}
                                  </span>
                                </div>
                                <ArrowLeft className="w-4 h-4 text-slate-400 group-hover:text-teal-600 shrink-0" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                  <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <Layers className="w-5 h-5 text-teal-600" />
                    سرفصل‌های مصوب و مباحث کلیدی
                  </h2>
                  {syllabus.length === 0 ? (
                    <p className="text-xs text-slate-500">سرفصل‌های این دوره به زودی تکمیل می‌شوند.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {syllabus.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-3 p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 rounded-lg"
                        >
                          <span className="w-6 h-6 rounded-md bg-teal-600 text-white text-xs font-bold flex items-center justify-center tabular-nums shrink-0">
                            {(idx + 1).toLocaleString("fa-IR")}
                          </span>
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{item}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="lg:col-span-4 space-y-6">
              {objectives.length > 0 && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">اهداف یادگیری بالینی</h3>
                  <ul className="space-y-3">
                    {objectives.map((obj, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
                <h3 className="text-sm font-black text-slate-900 dark:text-white">ارزیابی و آزمون پایانی</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  پس از مطالعه مقالات این دوره می‌توانید از بخش پنل دانشجویی در آزمون تستی استاندارد دوره شرکت کرده و تحلیل علمی پاسخ‌ها را دریافت کنید.
                </p>
                <button
                  type="button"
                  onClick={currentUser ? onGoToPanel : onStudentLogin}
                  className="w-full py-2.5 bg-slate-100 hover:bg-teal-600 hover:text-white dark:bg-slate-800 dark:hover:bg-teal-600 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg transition-colors cursor-pointer"
                >
                  {currentUser ? "ورود به بخش آزمون دوره" : "ورود برای شرکت در آزمون"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Course Articles */}
        {activeTab === "articles" && (
          <div className="space-y-6">
            {coursePosts.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-12 text-center space-y-2">
                <BookOpen className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
                <h3 className="text-sm font-black text-slate-700 dark:text-slate-200">هنوز مقاله‌ای برای این دوره منتشر نشده است</h3>
                <p className="text-xs text-slate-500">مقالات در دست بازبینی علمی هستند و پس از تایید اینجا نمایش داده می‌شوند.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {coursePosts.map((post) => {
                  const authorObj = typeof post.author === "object" ? post.author : null;
                  const authorName = authorObj?.name || "نویسنده آکادمی";
                  const authorAvatar = resolveAuthorAvatar(authorObj?.profilePicture);
                  const cover = sanitizeClientUrl(post.coverImage, { allowDataImage: true });
                  const firstText = post.content?.find((b) => b.type === "text");
                  const excerpt =
                    post.summary ||
                    (typeof firstText?.value === "object" ? firstText.value?.text : firstText?.value) ||
                    "مشاهده متن کامل درسنامه بالینی...";

                  return (
                    <article
                      key={post._id}
                      onClick={() => onSelectPost(post)}
                      className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-500 transition-colors overflow-hidden flex flex-col justify-between cursor-pointer group"
                    >
                      {cover && (
                        <div className="aspect-16/9 bg-slate-100 dark:bg-slate-800 overflow-hidden border-b border-slate-100 dark:border-slate-800">
                          <img src={cover} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                        </div>
                      )}
                      <div className="p-5 space-y-3 flex-1">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                          <span className="font-bold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded">
                            {courseDetail.title}
                          </span>
                          <span className="tabular-nums flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {new Date(post.createdAt || "").toLocaleDateString("fa-IR")}
                          </span>
                        </div>
                        <h3 className="font-black text-base text-slate-800 dark:text-slate-100 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors leading-snug line-clamp-2">
                          {post.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-3 leading-relaxed">
                          {excerpt}
                        </p>
                      </div>
                      <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img src={authorAvatar} alt={authorName} className="w-7 h-7 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0" />
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">{authorName}</span>
                        </div>
                        <ArrowLeft className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Reviews */}
        {activeTab === "reviews" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-4">
              <h2 className="text-base font-black text-slate-900 dark:text-white">بازخورد دانش‌پذیران</h2>
              {reviews.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-xs text-slate-500">
                  هنوز بازخوردی برای این دوره ثبت نشده است.
                </div>
              ) : (
                reviews.map((rev, idx) => (
                  <div key={rev._id || idx} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-800 dark:text-slate-100">{rev.studentName}</span>
                      <div className="flex items-center gap-1 text-amber-500">
                        {Array.from({ length: 5 }).map((_, sIdx) => (
                          <Star key={sIdx} className={`w-3.5 h-3.5 ${sIdx < rev.rating ? "fill-amber-400 text-amber-400" : "text-slate-300 dark:text-slate-700"}`} />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{rev.comment}</p>
                  </div>
                ))
              )}
            </div>

            <div className="lg:col-span-5">
              <form onSubmit={handleReviewSubmit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-black text-slate-900 dark:text-white">ثبت دیدگاه درباره دوره</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={revName}
                    onChange={(e) => setRevName(e.target.value)}
                    placeholder="نام و نام خانوادگی"
                    className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                    required
                  />
                  <input
                    type="email"
                    value={revEmail}
                    onChange={(e) => setRevEmail(e.target.value)}
                    placeholder="email@example.com"
                    dir="ltr"
                    className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-left"
                    required
                  />
                </div>
                <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700">
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300">امتیاز کیفیت علمی:</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRevRating(star)}
                        className="p-0.5 cursor-pointer"
                      >
                        <Star className={`w-4 h-4 ${star <= revRating ? "fill-amber-400 text-amber-400" : "text-slate-300 dark:text-slate-600"}`} />
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="تجربه آموزشی خود از مطالعه سرفصل‌ها و مقالات این دوره را بنویسید..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs h-24 resize-none"
                  required
                />
                {revFeedback && (
                  <p className="text-xs font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50 p-2.5 rounded-lg">
                    {revFeedback}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={submittingRev}
                  className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-black rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submittingRev ? "در حال ثبت..." : "ثبت دیدگاه"}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Tab 4: Q&A */}
        {activeTab === "qna" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-4">
              <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-teal-600" />
                پرسش‌های مطرح‌شده در دوره
              </h2>
              {qnaList.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-xs text-slate-500">
                  هنوز پرسشی برای این دوره ثبت نشده است.
                </div>
              ) : (
                qnaList.map((item, idx) => (
                  <div key={item._id || idx} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-black text-slate-800 dark:text-slate-100">{item.studentName}</span>
                      {item.createdAt && (
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          {new Date(item.createdAt).toLocaleDateString("fa-IR")}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{item.question}</p>
                    {item.answer && (
                      <div className="p-3 bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/70 dark:border-teal-900 rounded-lg space-y-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-teal-700 dark:text-teal-300">
                          <CornerDownLeft className="w-3.5 h-3.5" />
                          <span>پاسخ {item.repliedBy || "تیم علمی دنتالفای"}</span>
                        </div>
                        <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{item.answer}</p>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="lg:col-span-5">
              <form onSubmit={handleQnaSubmit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-black text-slate-900 dark:text-white">طرح پرسش علمی از مدرس دوره</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={qnaName}
                    onChange={(e) => setQnaName(e.target.value)}
                    placeholder="نام و نام خانوادگی"
                    className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                    required
                  />
                  <input
                    type="email"
                    value={qnaEmail}
                    onChange={(e) => setQnaEmail(e.target.value)}
                    placeholder="email@example.com"
                    dir="ltr"
                    className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-left"
                    required
                  />
                </div>
                <textarea
                  value={qnaQuestion}
                  onChange={(e) => setQnaQuestion(e.target.value)}
                  placeholder="سوال بالینی یا ابهام خود درباره این مبحث درسی را مطرح کنید..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs h-24 resize-none"
                  required
                />
                {qnaFeedback && (
                  <p className="text-xs font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50 p-2.5 rounded-lg">
                    {qnaFeedback}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={submittingQna}
                  className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-black rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submittingQna ? "در حال ارسال..." : "ارسال پرسش علمی"}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
