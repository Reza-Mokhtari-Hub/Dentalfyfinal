import React, { useState, useEffect, useMemo } from "react";
import {
  LayoutDashboard,
  BookOpen,
  Bookmark,
  Clock,
  FileText,
  User,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
  Home,
  Bell,
  Search,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  Trash2,
  HelpCircle,
  Star,
  Award,
  Layers,
  ExternalLink,
  Image as ImageIcon,
  Send,
  PlayCircle,
} from "lucide-react";
import {
  IUser,
  ICourse,
  IPost,
  ISiteSettings,
  ILibraryDoc,
  INotification,
  IQuiz,
  IQuizAttempt,
  IReview,
  IQna,
} from "../types";
import { ClinicalHtmlRenderer } from "./ClinicalHtmlRenderer";
import {
  StatCard,
  RoleLabel,
  ToastBanner,
  ConfirmModal,
  EmptyState,
} from "./ui/UiPrimitives";
import { parseJsonResponse, sanitizeClientUrl, toSafeVideoEmbedUrl } from "../utils/safety";
import { resolveAuthorAvatar, resolveCourseThumbnail, resolveClinicalImage } from "../utils/mediaAssets";

export interface StudentPanelProps {
  currentUser: IUser;
  settings: ISiteSettings;
  courses: ICourse[];
  posts: IPost[];
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
  onGoHome?: () => void;
  onLogout: () => void;
  onRefreshData: () => Promise<void> | void;
  onUpdateCurrentUser?: (user: Partial<IUser>) => void;
}

type StudentTab = "dashboard" | "courses" | "bookmarks" | "history" | "library" | "profile";
type CoursePlayerTab = "lessons" | "quiz" | "reviews" | "qna";

const InlineBlockQuiz: React.FC<{ value: any }> = ({ value }) => {
  const [selected, setSelected] = useState<number | null>(null);
  const options: string[] = Array.isArray(value?.options) ? value.options : [];
  const correctIdx = Number(value?.correctAnswer ?? value?.correctAnswerIndex ?? 0);
  const question = value?.question || value?.questionText || "خودآزمایی بالینی";

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3">
      <p className="text-xs font-extrabold text-teal-700 dark:text-teal-300">خودآزمایی حین مطالعه</p>
      <p className="text-sm font-black text-slate-900 dark:text-white">{question}</p>
      <div className="space-y-2">
        {options.map((opt, idx) => {
          const isChosen = selected === idx;
          const isCorrect = idx === correctIdx;
          let cls = "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-teal-400";
          if (selected !== null) {
            if (isCorrect) cls = "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-800 dark:text-emerald-200";
            else if (isChosen) cls = "bg-rose-50 dark:bg-rose-950/40 border-rose-500 text-rose-800 dark:text-rose-200";
          }
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setSelected(idx)}
              className={`w-full text-right px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${cls}`}
            >
              {opt}
            </button>
          );
        })}
      </div>
      {selected !== null && value?.explanation && (
        <p className="text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
          {value.explanation}
        </p>
      )}
    </div>
  );
}

export function StudentPanel({
  currentUser,
  settings,
  courses,
  posts,
  isDarkMode = false,
  onToggleDarkMode,
  onGoHome,
  onLogout,
  onRefreshData,
  onUpdateCurrentUser,
}: StudentPanelProps) {
  const userId = currentUser.id || currentUser._id || "";
  const [activeTab, setActiveTab] = useState<StudentTab>("dashboard");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Student Workspace States
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<string[]>(
    Array.isArray(currentUser.enrolledCourses) ? currentUser.enrolledCourses : []
  );
  const [bookmarks, setBookmarks] = useState<string[]>(
    Array.isArray(currentUser.bookmarks) ? currentUser.bookmarks : []
  );
  const [bookmarkedPosts, setBookmarkedPosts] = useState<IPost[]>([]);
  const [readingHistory, setReadingHistory] = useState<any[]>(
    Array.isArray(currentUser.readingHistory) ? currentUser.readingHistory : []
  );
  const [userProgress, setUserProgress] = useState<any[]>(
    Array.isArray(currentUser.progress) ? currentUser.progress : []
  );
  const [libraryDocs, setLibraryDocs] = useState<ILibraryDoc[]>([]);
  const [notifications, setNotifications] = useState<INotification[]>([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);

  // Courses Catalog & Course Player States
  const [courseFilterMode, setCourseFilterMode] = useState<"all" | "enrolled">("all");
  const [courseSearch, setCourseSearch] = useState("");
  const [selectedCourse, setSelectedCourse] = useState<ICourse | null>(null);
  const [coursePlayerTab, setCoursePlayerTab] = useState<CoursePlayerTab>("lessons");
  const [activeLessonPost, setActiveLessonPost] = useState<IPost | null>(null);
  const [isMobileChapterDrawerOpen, setIsMobileChapterDrawerOpen] = useState(false);
  const [enrollingCourseId, setEnrollingCourseId] = useState<string | null>(null);

  // Course Quiz States
  const [courseQuiz, setCourseQuiz] = useState<IQuiz | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);
  const [showSubmitQuizConfirm, setShowSubmitQuizConfirm] = useState(false);
  const [quizSubmitResult, setQuizSubmitResult] = useState<{
    score: number;
    correctCount: number;
    totalQuestions: number;
    passed: boolean;
    passingPercentage: number;
    results: boolean[];
    explanations: string[];
    correctAnswers: number[];
    submittedAnswers: number[];
  } | null>(null);
  const [quizAttempts, setQuizAttempts] = useState<IQuizAttempt[]>([]);

  // Course Reviews & Q&A States
  const [courseReviews, setCourseReviews] = useState<IReview[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [courseQnas, setCourseQnas] = useState<IQna[]>([]);
  const [qnaQuestionInput, setQnaQuestionInput] = useState("");

  // Standalone Reader Modal (for Bookmarks / History)
  const [modalPost, setModalPost] = useState<IPost | null>(null);

  // Profile Form States
  const [profileName, setProfileName] = useState(currentUser.name || "");
  const [profileEmail, setProfileEmail] = useState(currentUser.email || "");
  const [profileSpecialty, setProfileSpecialty] = useState(currentUser.specialty || "");
  const [profileBio, setProfileBio] = useState(currentUser.bio || "");
  const [profileGender, setProfileGender] = useState<string>(currentUser.gender || "");
  const [profilePicture, setProfilePicture] = useState(currentUser.profilePicture || "");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Toast & Confirm
  const [toast, setToast] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel?: string;
    tone?: "danger" | "warning" | "primary";
    onConfirm: () => Promise<void> | void;
  } | null>(null);
  const [isConfirmBusy, setIsConfirmBusy] = useState(false);

  const showToast = (text: string, type: "success" | "error" | "info" = "success") => {
    setToast({ text, type });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  useEffect(() => {
    setEnrolledCourseIds(Array.isArray(currentUser.enrolledCourses) ? currentUser.enrolledCourses : []);
    setBookmarks(Array.isArray(currentUser.bookmarks) ? currentUser.bookmarks : []);
    setReadingHistory(Array.isArray(currentUser.readingHistory) ? currentUser.readingHistory : []);
    setUserProgress(Array.isArray(currentUser.progress) ? currentUser.progress : []);
    setProfileName(currentUser.name || "");
    setProfileEmail(currentUser.email || "");
    setProfileSpecialty(currentUser.specialty || "");
    setProfileBio(currentUser.bio || "");
    setProfileGender(currentUser.gender || "");
    setProfilePicture(currentUser.profilePicture || "");
  }, [currentUser]);

  const fetchStudentData = async () => {
    try {
      const [bRes, hRes, lRes, nRes] = await Promise.all([
        fetch(`/api/student/bookmarks/${userId}`, { credentials: "include" }),
        fetch(`/api/student/history/${userId}`, { credentials: "include" }),
        fetch("/api/library", { credentials: "include" }),
        fetch("/api/notifications", { credentials: "include" }),
      ]);
      if (bRes.ok) {
        const d = await parseJsonResponse<IPost[]>(bRes);
        if (Array.isArray(d)) setBookmarkedPosts(d);
      }
      if (hRes.ok) {
        const d = await parseJsonResponse<any[]>(hRes);
        if (Array.isArray(d)) setReadingHistory(d);
      }
      if (lRes.ok) {
        const d = await parseJsonResponse<ILibraryDoc[]>(lRes);
        if (Array.isArray(d)) setLibraryDocs(d);
      }
      if (nRes.ok) {
        const d = await parseJsonResponse<INotification[]>(nRes);
        if (Array.isArray(d)) setNotifications(d);
      }
    } catch {
      // Keep UI resilient
    }
  };

  useEffect(() => {
    if (userId) fetchStudentData();
  }, [userId]);

  const publishedCourses = useMemo(
    () => (courses || []).filter((c) => c.status !== "draft"),
    [courses]
  );

  const publishedPosts = useMemo(
    () => (posts || []).filter((p) => p.status === "published"),
    [posts]
  );

  // Course-specific posts & chapters when selectedCourse changes
  const selectedCoursePosts = useMemo(() => {
    if (!selectedCourse) return [];
    return publishedPosts.filter((p) => String(p.course?._id || p.course || "") === selectedCourse._id);
  }, [selectedCourse, publishedPosts]);

  const selectedCourseChapters = useMemo(() => {
    if (!selectedCourse) return [];
    const rawChapters = Array.isArray(selectedCourse.chapters) ? selectedCourse.chapters : [];
    const postMap = new Map(publishedPosts.map((p) => [p._id, p]));
    const mapped = rawChapters
      .map((ch) => ({
        ...ch,
        lessons: (ch.lessonPostIds || []).map((id) => postMap.get(id)).filter(Boolean) as IPost[],
      }))
      .filter((ch) => ch.title);

    const assignedIds = new Set(mapped.flatMap((ch) => ch.lessons.map((l) => l._id)));
    const remaining = selectedCoursePosts.filter((p) => !assignedIds.has(p._id));
    if (remaining.length > 0) {
      mapped.push({
        id: "ungrouped",
        title: mapped.length > 0 ? "سایر دروس دوره" : "دروس آموزشی دوره",
        description: "",
        lessonPostIds: remaining.map((r) => r._id),
        lessons: remaining,
      });
    }
    return mapped;
  }, [selectedCourse, selectedCoursePosts, publishedPosts]);

  const orderedLessons = useMemo(
    () => selectedCourseChapters.flatMap((ch) => ch.lessons),
    [selectedCourseChapters]
  );

  const loadCourseExtras = async (course: ICourse) => {
    setQuizSubmitResult(null);
    setQuizAnswers({});
    setCourseQuiz(null);
    setQuizAttempts([]);
    try {
      const [qRes, attRes, revRes, qnaRes] = await Promise.all([
        fetch(`/api/courses/${course._id}/quiz`, { credentials: "include" }),
        fetch(`/api/courses/${course._id}/quiz/attempts`, { credentials: "include" }),
        fetch(`/api/courses/${course._id}/reviews`, { credentials: "include" }),
        fetch(`/api/courses/${course._id}/qna`, { credentials: "include" }),
      ]);
      if (qRes.ok) {
        const q = await parseJsonResponse<IQuiz | null>(qRes);
        setCourseQuiz(q);
      }
      if (attRes.ok) {
        const a = await parseJsonResponse<IQuizAttempt[]>(attRes);
        if (Array.isArray(a)) setQuizAttempts(a);
      }
      if (revRes.ok) {
        const r = await parseJsonResponse<IReview[]>(revRes);
        if (Array.isArray(r)) setCourseReviews(r);
      }
      if (qnaRes.ok) {
        const qn = await parseJsonResponse<IQna[]>(qnaRes);
        if (Array.isArray(qn)) setCourseQnas(qn);
      }
    } catch {
      // Ignore network errors cleanly
    }
  };

  const openCoursePlayer = (course: ICourse) => {
    setSelectedCourse(course);
    setCoursePlayerTab("lessons");
    const firstCoursePost = publishedPosts.find(
      (p) => String(p.course?._id || p.course || "") === course._id
    );
    setActiveLessonPost(firstCoursePost || null);
    if (firstCoursePost) {
      handleAddToHistory(firstCoursePost._id, firstCoursePost.title);
    }
    loadCourseExtras(course);
  };

  const handleToggleEnroll = async (course: ICourse, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const isEnrolled = enrolledCourseIds.includes(course._id);
    setEnrollingCourseId(course._id);
    try {
      const res = await fetch(`/api/courses/${course._id}/enroll`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action: isEnrolled ? "unenroll" : "enroll" }),
      });
      const data = await parseJsonResponse<{
        success?: boolean;
        enrolledCourses?: string[];
        message?: string;
        error?: string;
      }>(res);
      if (!res.ok || !data?.success) {
        showToast(data?.error || "خطا در تغییر وضعیت ثبت‌نام", "error");
        return;
      }
      const next = Array.isArray(data.enrolledCourses) ? data.enrolledCourses : [];
      setEnrolledCourseIds(next);
      onUpdateCurrentUser?.({ enrolledCourses: next });
      showToast(data.message || "وضعیت ثبت‌نام بروزرسانی شد", "success");
      await onRefreshData();
    } finally {
      setEnrollingCourseId(null);
    }
  };

  const handleToggleBookmark = async (postId: string) => {
    const res = await fetch("/api/student/bookmark", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ postId }),
    });
    const data = await parseJsonResponse<{ success?: boolean; bookmarks?: string[] }>(res);
    if (res.ok && data?.success && Array.isArray(data.bookmarks)) {
      setBookmarks(data.bookmarks);
      onUpdateCurrentUser?.({ bookmarks: data.bookmarks });
      showToast(
        data.bookmarks.includes(postId) ? "به مقالات نشان‌شده اضافه شد" : "از نشان‌شده‌ها حذف شد",
        "info"
      );
      await fetchStudentData();
    }
  };

  const handleAddToHistory = async (itemId: string, title: string) => {
    const res = await fetch("/api/student/history", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ itemId, itemType: "post", title }),
    });
    if (res.ok) {
      const data = await parseJsonResponse<{ history?: any[] }>(res);
      if (Array.isArray(data?.history)) {
        setReadingHistory(data.history);
      }
    }
  };

  const handleToggleLessonProgress = async (courseId: string, postId: string) => {
    const res = await fetch("/api/student/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ courseId, postId }),
    });
    const data = await parseJsonResponse<{ success?: boolean; progress?: any }>(res);
    if (res.ok && data?.success && data.progress) {
      setUserProgress((prev) => {
        const others = prev.filter((p) => p.courseId !== courseId);
        const next = [...others, data.progress];
        onUpdateCurrentUser?.({ progress: next });
        return next;
      });
      showToast("پیشرفت مطالعه شما ثبت شد", "success");
    }
  };

  const handleSubmitCourseQuiz = async () => {
    if (!selectedCourse || !courseQuiz || isSubmittingQuiz) return;
    setIsSubmittingQuiz(true);
    setShowSubmitQuizConfirm(false);
    try {
      const answersArray = courseQuiz.questions.map((_, idx) =>
        quizAnswers[idx] !== undefined ? quizAnswers[idx] : -1
      );
      const res = await fetch(`/api/courses/${selectedCourse._id}/quiz/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ answers: answersArray }),
      });
      const data = await parseJsonResponse<any>(res);
      if (!res.ok || !data?.success) {
        showToast(data?.error || "خطا در ثبت آزمون", "error");
        return;
      }
      setQuizSubmitResult({
        score: data.score,
        correctCount: data.correctCount,
        totalQuestions: data.totalQuestions,
        passed: data.passed,
        passingPercentage: data.passingPercentage,
        results: Array.isArray(data.results) ? data.results : [],
        explanations: Array.isArray(data.explanations) ? data.explanations : [],
        correctAnswers: Array.isArray(data.correctAnswers) ? data.correctAnswers : [],
        submittedAnswers: answersArray,
      });
      showToast(data.passed ? "تبریک! آزمون دوره را با موفقیت گذراندید." : "پاسخ‌های شما ثبت شد.", data.passed ? "success" : "info");
      await loadCourseExtras(selectedCourse);
    } finally {
      setIsSubmittingQuiz(false);
    }
  };

  const totalCompletedLessons = useMemo(() => {
    const set = new Set<string>();
    userProgress.forEach((p) => {
      if (Array.isArray(p.completedLessons)) {
        p.completedLessons.forEach((id: string) => set.add(id));
      }
    });
    return set.size;
  }, [userProgress]);

  const unreadNotifsCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const filteredCourses = useMemo(() => {
    return publishedCourses.filter((c) => {
      if (courseFilterMode === "enrolled" && !enrolledCourseIds.includes(c._id)) return false;
      if (courseSearch.trim()) {
        const q = courseSearch.trim().toLowerCase();
        if (!`${c.title || ""} ${c.description || ""} ${c.category || ""}`.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [publishedCourses, courseFilterMode, enrolledCourseIds, courseSearch]);

  const navItems: { id: StudentTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "dashboard", label: "نمای کلی", icon: LayoutDashboard },
    { id: "courses", label: "دروس و دوره‌ها", icon: BookOpen },
    { id: "bookmarks", label: "مقالات نشان‌شده", icon: Bookmark },
    { id: "history", label: "تاریخچه مطالعه", icon: Clock },
    { id: "library", label: "کتابخانه فرم‌ها", icon: FileText },
    { id: "profile", label: "پروفایل من", icon: User },
  ];

  const renderPostBlocks = (post: IPost) => (
    <div className="space-y-4">
      {(post.content || []).map((block, idx) => {
        if (block.type === "heading") {
          const val = typeof block.value === "object" ? block.value : { text: block.value, level: "h2" };
          return (
            <h3 key={block.id || idx} className="text-base sm:text-lg font-black text-slate-900 dark:text-white border-r-4 border-teal-600 pr-3 pt-2">
              {val?.text || ""}
            </h3>
          );
        }
        if (block.type === "text") {
          const txt = typeof block.value === "object" ? block.value?.text : block.value;
          return (
            <p key={block.id || idx} className="text-sm leading-8 text-slate-700 dark:text-slate-200 whitespace-pre-line">
              {txt}
            </p>
          );
        }
        if (block.type === "quote") {
          const val = typeof block.value === "object" ? block.value : { text: block.value, author: "" };
          return (
            <blockquote key={block.id || idx} className="p-4 bg-teal-50 dark:bg-teal-950/30 border-r-4 border-teal-600 rounded-xl text-sm leading-relaxed">
              {val?.text}
              {val?.author && <cite className="block mt-1 text-xs font-bold text-teal-700 dark:text-teal-300 not-italic">— {val.author}</cite>}
            </blockquote>
          );
        }
        if (block.type === "list") {
          const items = Array.isArray(block.value?.items) ? block.value.items : Array.isArray(block.value) ? block.value : [];
          return (
            <ul key={block.id || idx} className="list-disc pr-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-200">
              {items.map((it: string, i: number) => (
                <li key={i}>{it}</li>
              ))}
            </ul>
          );
        }
        if (block.type === "code") {
          const code = typeof block.value === "object" ? block.value?.code : block.value;
          return (
            <pre key={block.id || idx} dir="ltr" className="p-4 rounded-xl bg-slate-950 text-emerald-300 text-xs font-mono overflow-x-auto">
              <code>{String(code || "")}</code>
            </pre>
          );
        }
        if (block.type === "html") {
          const code = typeof block.value === "object" ? block.value?.code : block.value;
          return <ClinicalHtmlRenderer key={block.id || idx} htmlCode={String(code || "")} />;
        }
        if (block.type === "image") {
          const src = sanitizeClientUrl(typeof block.value === "object" ? block.value?.url : block.value, { allowDataImage: true });
          return src ? <img key={block.id || idx} src={src} alt="تصویر آموزشی" className="rounded-2xl max-h-96 object-contain mx-auto border border-slate-200 dark:border-slate-700" /> : null;
        }
        if (block.type === "video") {
          const embed = toSafeVideoEmbedUrl(typeof block.value === "object" ? block.value?.url : block.value);
          return embed ? (
            <div key={block.id || idx} className="aspect-video rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700">
              <iframe src={embed} className="w-full h-full" allowFullScreen title="ویدیوی آموزشی" />
            </div>
          ) : null;
        }
        if (block.type === "pdf") {
          const href = sanitizeClientUrl(typeof block.value === "object" ? block.value?.url : block.value, { allowDataPdf: true });
          return href ? (
            <a key={block.id || idx} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 text-xs font-bold">
              <ExternalLink className="w-4 h-4" /> دریافت پیوست PDF درس
            </a>
          ) : null;
        }
        if (block.type === "quiz") {
          return <InlineBlockQuiz key={block.id || idx} value={block.value} />;
        }
        if (block.type === "divider") {
          return <hr key={block.id || idx} className="border-slate-200 dark:border-slate-800 my-4" />;
        }
        return null;
      })}

      {Array.isArray(post.references) && post.references.length > 0 && (
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <h4 className="text-xs font-black text-slate-800 dark:text-slate-100">منابع علمی</h4>
          <ul className="space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
            {post.references.map((ref, idx) => (
              <li key={idx}>
                {ref.title} {ref.source ? `— ${ref.source}` : ""} {ref.year ? `(${ref.year})` : ""}
                {ref.doi && <span className="font-mono mx-1" dir="ltr">DOI: {ref.doi}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  const resolvedAvatar = resolveAuthorAvatar(currentUser.profilePicture);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex font-sans" dir="rtl">
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-40 lg:hidden" onClick={() => setIsMobileSidebarOpen(false)} />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed lg:sticky top-0 right-0 h-screen w-72 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 z-50 flex flex-col justify-between transition-transform duration-200 shrink-0 ${
          isMobileSidebarOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-5 space-y-6 overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center font-black shrink-0">
                د
              </div>
              <div className="min-w-0">
                <h1 className="font-black text-sm text-slate-900 dark:text-white truncate">{settings.siteName}</h1>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">پورتال دانشجویی</p>
              </div>
            </div>
            <button type="button" onClick={() => setIsMobileSidebarOpen(false)} className="lg:hidden p-1.5 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
            <img src={resolvedAvatar} alt={currentUser.name} className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0" />
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">{currentUser.name}</p>
              <RoleLabel role={currentUser.role} />
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setSelectedCourse(null);
                    setIsMobileSidebarOpen(false);
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-colors cursor-pointer ${
                    isActive
                      ? "bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800/70"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 border border-transparent"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
          {onGoHome && (
            <button
              type="button"
              onClick={onGoHome}
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>سایت</span>
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="flex-1 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>خروج</span>
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={() => setIsMobileSidebarOpen(true)} className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
              {selectedCourse ? selectedCourse.title : navItems.find((n) => n.id === activeTab)?.label}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0 relative">
            <button
              type="button"
              onClick={() => setShowNotifDropdown((v) => !v)}
              className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="اعلان‌ها"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifsCount > 0 && (
                <span className="absolute -top-1.5 -left-1.5 min-w-4 h-4 px-1 rounded-md bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                  {unreadNotifsCount}
                </span>
              )}
            </button>
            {showNotifDropdown && (
              <div className="absolute left-0 top-12 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-4 z-50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black">اعلان‌ها</span>
                  {unreadNotifsCount > 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch("/api/notifications/read-all", { method: "POST", credentials: "include" });
                        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
                      }}
                      className="text-[11px] font-bold text-teal-600 cursor-pointer"
                    >
                      خواندن همه
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-4">اعلانی ثبت نشده است.</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {notifications.slice(0, 8).map((n, i) => (
                      <div key={n._id || i} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs space-y-1">
                        <p className="font-extrabold">{n.title}</p>
                        <p className="text-[11px] text-slate-500">{n.content}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {onToggleDarkMode && (
              <button type="button" onClick={onToggleDarkMode} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>
            )}
            {onGoHome && (
              <button
                type="button"
                onClick={onGoHome}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>بازگشت به سایت</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* TAB 1: DASHBOARD */}
          {activeTab === "dashboard" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <StatCard
                  title="دوره‌های ثبت‌نام‌شده"
                  value={enrolledCourseIds.length}
                  subtitle={`از ${publishedCourses.length.toLocaleString("fa-IR")} دوره فعال`}
                  icon={BookOpen}
                  tone="teal"
                  onClick={() => {
                    setCourseFilterMode("enrolled");
                    setActiveTab("courses");
                  }}
                />
                <StatCard
                  title="درس‌های تکمیل‌شده"
                  value={totalCompletedLessons}
                  subtitle="بر اساس تیک اتمام درس"
                  icon={CheckCircle2}
                  tone="sky"
                />
                <StatCard
                  title="مقالات نشان‌شده"
                  value={bookmarks.length}
                  subtitle="دسترسی سریع در مطب"
                  icon={Bookmark}
                  tone="amber"
                  onClick={() => setActiveTab("bookmarks")}
                />
                <StatCard
                  title="مطالعات اخیر"
                  value={readingHistory.length}
                  subtitle="آخرین مقالات بازدیدشده"
                  icon={Clock}
                  tone="slate"
                  onClick={() => setActiveTab("history")}
                />
              </div>

              {/* Continue Learning */}
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black">دوره‌های من و ادامه یادگیری</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab("courses")}
                    className="text-xs font-bold text-teal-600 cursor-pointer"
                  >
                    مشاهده کاتالوگ دوره‌ها
                  </button>
                </div>

                {enrolledCourseIds.length === 0 ? (
                  <EmptyState
                    title="هنوز در دوره‌ای ثبت‌نام نکرده‌اید"
                    description="از کاتالوگ دوره‌ها، دوره‌های تخصصی مورد نظر خود را انتخاب و ثبت‌نام کنید تا پیشرفت یادگیری شما ثبت شود."
                    action={
                      <button
                        type="button"
                        onClick={() => setActiveTab("courses")}
                        className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                      >
                        مرور دوره‌های آکادمیک
                      </button>
                    }
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {publishedCourses
                      .filter((c) => enrolledCourseIds.includes(c._id))
                      .map((c) => {
                        const prog = userProgress.find((p) => p.courseId === c._id);
                        const pct = Number(prog?.percentage || 0);
                        return (
                          <div
                            key={c._id}
                            className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 flex flex-col justify-between"
                          >
                            <div className="space-y-2">
                              <h4 className="text-sm font-black line-clamp-1">{c.title}</h4>
                              <div className="space-y-1">
                                <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
                                  <span>پیشرفت دوره</span>
                                  <span>{pct.toLocaleString("fa-IR")}٪</span>
                                </div>
                                <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                  <div className="h-full bg-teal-600 rounded-full" style={{ width: `${pct}%` }} />
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveTab("courses");
                                openCoursePlayer(c);
                              }}
                              className="w-full py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                            >
                              ادامه کلاس و دروس
                            </button>
                          </div>
                        );
                      })}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 2: COURSES & STRUCTURED COURSE PLAYER */}
          {activeTab === "courses" && !selectedCourse && (
            <div className="space-y-5">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row gap-3 justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={courseSearch}
                    onChange={(e) => setCourseSearch(e.target.value)}
                    placeholder="جستجو در دوره‌های تخصصی..."
                    className="w-full pr-9 pl-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCourseFilterMode("all")}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      courseFilterMode === "all" ? "bg-teal-600 text-white border-teal-600" : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    همه دوره‌ها ({publishedCourses.length.toLocaleString("fa-IR")})
                  </button>
                  <button
                    type="button"
                    onClick={() => setCourseFilterMode("enrolled")}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      courseFilterMode === "enrolled" ? "bg-teal-600 text-white border-teal-600" : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    ثبت‌نام‌شده‌های من ({enrolledCourseIds.length.toLocaleString("fa-IR")})
                  </button>
                </div>
              </div>

              {filteredCourses.length === 0 ? (
                <EmptyState title="دوره‌ای یافت نشد" description="فیلتر یا عبارت جستجو را تغییر دهید." icon={BookOpen} />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredCourses.map((c) => {
                    const isEnrolled = enrolledCourseIds.includes(c._id);
                    return (
                      <div
                        key={c._id}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between"
                      >
                        <div>
                          <div className="h-44 overflow-hidden bg-slate-100 dark:bg-slate-800">
                            <img
                              src={resolveCourseThumbnail(c.title, c.thumbnail)}
                              alt={c.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="p-5 space-y-2.5">
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-bold text-slate-600 dark:text-slate-300">
                                {c.category || "دوره بالینی"}
                              </span>
                              {isEnrolled && (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold">
                                  ثبت‌نام‌شده
                                </span>
                              )}
                            </div>
                            <h4 className="text-sm font-black text-slate-900 dark:text-white leading-snug">{c.title}</h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">{c.description}</p>
                            <div className="flex items-center gap-3 text-[11px] text-slate-400 tabular-nums pt-1">
                              <span>{(c.publishedPostsCount || 0).toLocaleString("fa-IR")} درس</span>
                              <span>{(c.enrollmentCount || 0).toLocaleString("fa-IR")} دانشجو</span>
                            </div>
                          </div>
                        </div>

                        <div className="p-5 pt-0 flex gap-2">
                          <button
                            type="button"
                            onClick={() => openCoursePlayer(c)}
                            className="flex-1 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <PlayCircle className="w-4 h-4" />
                            <span>ورود به کلاس</span>
                          </button>
                          <button
                            type="button"
                            disabled={enrollingCourseId === c._id}
                            onClick={(e) => handleToggleEnroll(c, e)}
                            className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border cursor-pointer disabled:opacity-50 ${
                              isEnrolled
                                ? "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-rose-50 hover:text-rose-600"
                                : "border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300"
                            }`}
                          >
                            {isEnrolled ? "لغو ثبت‌نام" : "ثبت‌نام"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* STRUCTURED COURSE PLAYER */}
          {activeTab === "courses" && selectedCourse && (
            <div className="space-y-5">
              {/* Course Player Top Header */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedCourse(null)}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <ChevronRight className="w-4 h-4" />
                    <span>لیست دوره‌ها</span>
                  </button>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-black truncate">{selectedCourse.title}</h3>
                    <p className="text-[11px] text-slate-400">
                      {selectedCourse.instructorName ? `مدرس: ${selectedCourse.instructorName}` : "آکادمی دنتالفای"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={enrollingCourseId === selectedCourse._id}
                    onClick={() => handleToggleEnroll(selectedCourse)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      enrolledCourseIds.includes(selectedCourse._id)
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300"
                        : "bg-teal-600 text-white border-teal-600"
                    }`}
                  >
                    {enrolledCourseIds.includes(selectedCourse._id) ? "ثبت‌نام‌شده ✓" : "ثبت‌نام در دوره"}
                  </button>
                  <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                    {[
                      { id: "lessons", label: "دروس دوره" },
                      { id: "quiz", label: "آزمون آنلاین" },
                      { id: "reviews", label: "نظرات" },
                      { id: "qna", label: "پرسش و پاسخ" },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setCoursePlayerTab(t.id as CoursePlayerTab)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                          coursePlayerTab === t.id ? "bg-white dark:bg-slate-900 shadow-xs text-teal-600" : "text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* COURSE SUB-TAB 1: LESSONS PLAYER */}
              {coursePlayerTab === "lessons" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Curriculum Chapters Sidebar */}
                  <aside className="lg:col-span-4 space-y-3">
                    <div className="lg:hidden">
                      <button
                        type="button"
                        onClick={() => setIsMobileChapterDrawerOpen((v) => !v)}
                        className="w-full px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Layers className="w-4 h-4 text-teal-600" />
                          سرفصل‌ها و دروس ({orderedLessons.length.toLocaleString("fa-IR")})
                        </span>
                        <ChevronLeft className={`w-4 h-4 transition-transform ${isMobileChapterDrawerOpen ? "-rotate-90" : ""}`} />
                      </button>
                    </div>

                    <div className={`${isMobileChapterDrawerOpen ? "block" : "hidden lg:block"} bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-4`}>
                      <h4 className="text-xs font-black text-slate-700 dark:text-slate-200">ساختار فصل‌ها و دروس</h4>
                      {selectedCourseChapters.length === 0 ? (
                        selectedCourse.syllabus && selectedCourse.syllabus.length > 0 ? (
                          <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                            {selectedCourse.syllabus.map((s, i) => (
                              <li key={i} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800">{s}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-slate-400">هنوز درسی برای این دوره منتشر نشده است.</p>
                        )
                      ) : (
                        <div className="space-y-4">
                          {selectedCourseChapters.map((ch) => (
                            <div key={ch.id} className="space-y-1.5">
                              <p className="text-xs font-black text-teal-700 dark:text-teal-300 px-1">{ch.title}</p>
                              <div className="space-y-1">
                                {ch.lessons.map((lesson) => {
                                  const isSelected = activeLessonPost?._id === lesson._id;
                                  const completedList = userProgress.find((p) => p.courseId === selectedCourse._id)?.completedLessons || [];
                                  const isDone = completedList.includes(lesson._id);
                                  return (
                                    <button
                                      key={lesson._id}
                                      type="button"
                                      onClick={() => {
                                        setActiveLessonPost(lesson);
                                        setIsMobileChapterDrawerOpen(false);
                                        handleAddToHistory(lesson._id, lesson.title);
                                      }}
                                      className={`w-full text-right px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 cursor-pointer border ${
                                        isSelected
                                          ? "bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-200"
                                          : "border-transparent hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                                      }`}
                                    >
                                      <span className="truncate">{lesson.title}</span>
                                      {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </aside>

                  {/* Lesson Reader Pane */}
                  <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-8 space-y-6">
                    {!activeLessonPost ? (
                      <EmptyState title="درسی انتخاب نشده است" description="از فهرست فصل‌ها یک درس را برای مطالعه انتخاب کنید." icon={BookOpen} />
                    ) : (
                      <>
                        <div className="space-y-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-snug">
                              {activeLessonPost.title}
                            </h2>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleToggleBookmark(activeLessonPost._id)}
                                className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                                  bookmarks.includes(activeLessonPost._id)
                                    ? "bg-amber-50 border-amber-300 text-amber-700 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300"
                                    : "border-slate-200 dark:border-slate-700"
                                }`}
                              >
                                <Bookmark className="w-3.5 h-3.5" />
                                <span>{bookmarks.includes(activeLessonPost._id) ? "نشان‌شده" : "نشان‌گذاری"}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleLessonProgress(selectedCourse._id, activeLessonPost._id)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                                  (userProgress.find((p) => p.courseId === selectedCourse._id)?.completedLessons || []).includes(activeLessonPost._id)
                                    ? "bg-emerald-600 text-white"
                                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                                }`}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>تکمیل درس</span>
                              </button>
                            </div>
                          </div>
                          {activeLessonPost.summary && (
                            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                              {activeLessonPost.summary}
                            </p>
                          )}
                        </div>

                        {renderPostBlocks(activeLessonPost)}

                        {/* Next / Prev Lesson Nav */}
                        {orderedLessons.length > 1 && (() => {
                          const idx = orderedLessons.findIndex((l) => l._id === activeLessonPost._id);
                          const prevLesson = idx > 0 ? orderedLessons[idx - 1] : null;
                          const nextLesson = idx >= 0 && idx < orderedLessons.length - 1 ? orderedLessons[idx + 1] : null;
                          return (
                            <div className="pt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                              {prevLesson ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveLessonPost(prevLesson);
                                    handleAddToHistory(prevLesson._id, prevLesson.title);
                                  }}
                                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                                >
                                  <ChevronRight className="w-4 h-4" />
                                  <span>درس قبلی</span>
                                </button>
                              ) : <div />}
                              {nextLesson && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveLessonPost(nextLesson);
                                    handleAddToHistory(nextLesson._id, nextLesson.title);
                                  }}
                                  className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                                >
                                  <span>درس بعدی</span>
                                  <ChevronLeft className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          );
                        })()}
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* COURSE SUB-TAB 2: QUIZ RUNNER */}
              {coursePlayerTab === "quiz" && (
                <div className="space-y-6">
                  {!courseQuiz || courseQuiz.isAvailable === false || !courseQuiz.questions?.length ? (
                    <EmptyState
                      title="آزمونی برای این دوره در دسترس نیست"
                      description="مدرس یا مدیریت هنوز آزمونی برای این دوره فعال نکرده است."
                      icon={Award}
                    />
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                      <div className="lg:col-span-8 space-y-4">
                        {quizSubmitResult ? (
                          <div className="space-y-4">
                            <div
                              className={`p-6 rounded-2xl border space-y-2 ${
                                quizSubmitResult.passed
                                  ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800"
                                  : "bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <h3 className="text-base font-black">
                                  {quizSubmitResult.passed ? "قبول در آزمون دوره" : "نیاز به مرور مجدد مطالب"}
                                </h3>
                                <span className="text-2xl font-black tabular-nums">
                                  {quizSubmitResult.score.toLocaleString("fa-IR")}٪
                                </span>
                              </div>
                              <p className="text-xs">
                                پاسخ صحیح: {quizSubmitResult.correctCount.toLocaleString("fa-IR")} از{" "}
                                {quizSubmitResult.totalQuestions.toLocaleString("fa-IR")} سوال (حد نصاب قبولی:{" "}
                                {quizSubmitResult.passingPercentage.toLocaleString("fa-IR")}٪)
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  setQuizSubmitResult(null);
                                  setQuizAnswers({});
                                }}
                                className="mt-2 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                              >
                                شرکت مجدد در آزمون
                              </button>
                            </div>

                            {courseQuiz.questions.map((q, qIdx) => {
                              const userChoice = quizSubmitResult.submittedAnswers[qIdx];
                              const correctChoice = quizSubmitResult.correctAnswers[qIdx];
                              const isCorrect = quizSubmitResult.results[qIdx];
                              const explanation = quizSubmitResult.explanations[qIdx];
                              return (
                                <div key={qIdx} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                                  <div className="flex items-start justify-between gap-2">
                                    <h4 className="text-sm font-black">
                                      {(qIdx + 1).toLocaleString("fa-IR")}. {q.questionText}
                                    </h4>
                                    {isCorrect ? (
                                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                                    ) : (
                                      <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                                    )}
                                  </div>
                                  <div className="space-y-1.5 text-xs">
                                    {q.options.map((opt, optIdx) => {
                                      const isUser = userChoice === optIdx;
                                      const isRight = correctChoice === optIdx;
                                      return (
                                        <div
                                          key={optIdx}
                                          className={`px-3 py-2 rounded-xl border font-bold ${
                                            isRight
                                              ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-800 dark:text-emerald-200"
                                              : isUser
                                              ? "bg-rose-50 dark:bg-rose-950/40 border-rose-500 text-rose-800 dark:text-rose-200"
                                              : "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700"
                                          }`}
                                        >
                                          {opt}
                                          {isRight && " (پاسخ صحیح)"}
                                          {isUser && !isRight && " (انتخاب شما)"}
                                        </div>
                                      );
                                    })}
                                  </div>
                                  {explanation && (
                                    <p className="text-xs text-slate-600 dark:text-slate-300 bg-sky-50/70 dark:bg-sky-950/30 p-3 rounded-xl border border-sky-200 dark:border-sky-800">
                                      توضیح علمی: {explanation}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-center justify-between">
                              <div>
                                <h3 className="text-sm font-black">{courseQuiz.title || `آزمون ${selectedCourse.title}`}</h3>
                                <p className="text-xs text-slate-400 tabular-nums">
                                  تعداد سوالات: {courseQuiz.questions.length.toLocaleString("fa-IR")} • حد نصاب قبولی:{" "}
                                  {(courseQuiz.passingPercentage || 70).toLocaleString("fa-IR")}٪
                                </p>
                              </div>
                            </div>

                            {courseQuiz.questions.map((q, qIdx) => (
                              <div key={qIdx} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                                <h4 className="text-sm font-black">
                                  {(qIdx + 1).toLocaleString("fa-IR")}. {q.questionText}
                                </h4>
                                <div className="space-y-2">
                                  {q.options.map((opt, optIdx) => {
                                    const isSelected = quizAnswers[qIdx] === optIdx;
                                    return (
                                      <button
                                        key={optIdx}
                                        type="button"
                                        onClick={() => setQuizAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))}
                                        className={`w-full text-right px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                                          isSelected
                                            ? "bg-teal-50 dark:bg-teal-950/50 border-teal-500 text-teal-800 dark:text-teal-200"
                                            : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-teal-300"
                                        }`}
                                      >
                                        {opt}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}

                            <div className="flex justify-end">
                              <button
                                type="button"
                                disabled={isSubmittingQuiz}
                                onClick={() => setShowSubmitQuizConfirm(true)}
                                className="px-6 py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-50"
                              >
                                {isSubmittingQuiz ? "در حال تصحیح..." : "پایان و ثبت نهایی آزمون"}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Question Navigator & Past Attempts */}
                      <aside className="lg:col-span-4 space-y-4">
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                          <h4 className="text-xs font-black">نقشه سوالات</h4>
                          <div className="grid grid-cols-5 gap-2">
                            {courseQuiz.questions.map((_, idx) => {
                              const answered = quizAnswers[idx] !== undefined;
                              return (
                                <div
                                  key={idx}
                                  className={`h-9 rounded-lg flex items-center justify-center text-xs font-black tabular-nums border ${
                                    answered
                                      ? "bg-teal-600 text-white border-teal-600"
                                      : "bg-slate-50 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700"
                                  }`}
                                >
                                  {(idx + 1).toLocaleString("fa-IR")}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                          <h4 className="text-xs font-black">سوابق آزمون شما در این دوره</h4>
                          {quizAttempts.length === 0 ? (
                            <p className="text-xs text-slate-400">هنوز آزمونی ثبت نکرده‌اید.</p>
                          ) : (
                            <div className="space-y-2 text-xs">
                              {quizAttempts.map((att, idx) => (
                                <div key={att._id || idx} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-between">
                                  <span className="text-slate-400 tabular-nums">
                                    {att.createdAt ? new Date(att.createdAt).toLocaleDateString("fa-IR") : "ثبت‌شده"}
                                  </span>
                                  <span className={`font-black tabular-nums ${att.passed ? "text-emerald-600" : "text-rose-600"}`}>
                                    {att.score.toLocaleString("fa-IR")}٪ ({att.passed ? "قبول" : "مردود"})
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </aside>
                    </div>
                  )}
                </div>
              )}

              {/* COURSE SUB-TAB 3: REVIEWS */}
              {coursePlayerTab === "reviews" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await fetch(`/api/courses/${selectedCourse._id}/review`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        credentials: "include",
                        body: JSON.stringify({ rating: reviewRating, comment: reviewComment }),
                      });
                      if (res.ok) {
                        setReviewComment("");
                        showToast("ارزیابی شما ثبت شد", "success");
                        await loadCourseExtras(selectedCourse);
                      }
                    }}
                    className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 h-fit"
                  >
                    <h4 className="text-sm font-black">ثبت نظر و امتیاز</h4>
                    <select
                      value={reviewRating}
                      onChange={(e) => setReviewRating(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n.toLocaleString("fa-IR")} ستاره
                        </option>
                      ))}
                    </select>
                    <textarea
                      rows={3}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="تجربه یادگیری شما در این دوره..."
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    />
                    <button type="submit" className="w-full py-2.5 bg-teal-600 text-white rounded-xl text-xs font-bold cursor-pointer">
                      ثبت ارزیابی
                    </button>
                  </form>

                  <div className="lg:col-span-7 space-y-3">
                    {courseReviews.length === 0 ? (
                      <EmptyState title="نظری ثبت نشده" description="اولین نفری باشید که دیدگاه خود را درباره این دوره می‌نویسد." icon={Star} />
                    ) : (
                      courseReviews.map((r, i) => (
                        <div key={r._id || i} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-1.5">
                          <div className="flex justify-between text-xs font-black">
                            <span>{r.studentName}</span>
                            <span className="text-amber-500 tabular-nums">{r.rating} / ۵</span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300">{r.comment}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* COURSE SUB-TAB 4: Q&A */}
              {coursePlayerTab === "qna" && (
                <div className="space-y-4">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!qnaQuestionInput.trim()) return;
                      const res = await fetch(`/api/courses/${selectedCourse._id}/qna`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        credentials: "include",
                        body: JSON.stringify({ question: qnaQuestionInput.trim() }),
                      });
                      if (res.ok) {
                        setQnaQuestionInput("");
                        showToast("پرسش شما ثبت شد", "success");
                        await loadCourseExtras(selectedCourse);
                      }
                    }}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex gap-2"
                  >
                    <input
                      type="text"
                      value={qnaQuestionInput}
                      onChange={(e) => setQnaQuestionInput(e.target.value)}
                      placeholder="پرسش علمی خود را از مدرس دوره بپرسید..."
                      className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    />
                    <button type="submit" className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                      <Send className="w-3.5 h-3.5" />
                      ارسال
                    </button>
                  </form>

                  {courseQnas.length === 0 ? (
                    <EmptyState title="پرسشی ثبت نشده است" description="سوالات علمی دانشجویان و پاسخ اساتید اینجا نمایش داده می‌شوند." icon={HelpCircle} />
                  ) : (
                    courseQnas.map((q, i) => (
                      <div key={q._id || i} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
                        <p className="text-xs font-black">{q.studentName}: {q.question}</p>
                        {q.answer && (
                          <p className="text-xs text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/30 p-3 rounded-xl">
                            پاسخ ({q.repliedBy || "استاد"}): {q.answer}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: BOOKMARKS */}
          {activeTab === "bookmarks" && (
            <div className="space-y-4">
              {bookmarkedPosts.length === 0 ? (
                <EmptyState title="مقاله‌ای نشان‌گذاری نشده است" description="در حین مطالعه مقالات دروس، روی دکمه نشان‌گذاری کلیک کنید تا اینجا ذخیره شوند." icon={Bookmark} />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {bookmarkedPosts.map((p) => (
                    <div
                      key={p._id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <img
                          src={resolveClinicalImage(p.coverImage)}
                          alt={p.title}
                          className="w-full h-36 object-cover rounded-xl"
                        />
                        <h4 className="text-sm font-black line-clamp-2">{p.title}</h4>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setModalPost(p);
                            handleAddToHistory(p._id, p.title);
                          }}
                          className="flex-1 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                        >
                          مطالعه مقاله
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleBookmark(p._id)}
                          className="p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl cursor-pointer"
                          title="حذف نشانک"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: READING HISTORY */}
          {activeTab === "history" && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center justify-between">
                <h3 className="text-sm font-black">تاریخچه مطالعات اخیر</h3>
                {readingHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmState({
                        title: "پاک کردن تاریخچه مطالعه",
                        message: "آیا کل تاریخچه مطالعه شما پاک شود؟",
                        confirmLabel: "پاک کردن همه",
                        tone: "danger",
                        onConfirm: async () => {
                          const res = await fetch(`/api/student/history/${userId}`, { method: "DELETE", credentials: "include" });
                          if (res.ok) {
                            setReadingHistory([]);
                            showToast("تاریخچه مطالعه پاک شد", "success");
                          }
                        },
                      })
                    }
                    className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/40 text-rose-600 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    پاک کردن تاریخچه
                  </button>
                )}
              </div>

              {readingHistory.length === 0 ? (
                <EmptyState title="تاریخچه مطالعه خالی است" description="با مطالعه مقالات، سوابق بازدید شما در اینجا ثبت می‌شود." icon={Clock} />
              ) : (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
                  {readingHistory.map((item, idx) => (
                    <div key={item.itemId || idx} className="p-4 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          const found = publishedPosts.find((p) => p._id === item.itemId);
                          if (found) setModalPost(found);
                        }}
                        className="text-right min-w-0 flex-1 cursor-pointer"
                      >
                        <p className="text-xs font-extrabold truncate hover:text-teal-600">{item.title}</p>
                        <p className="text-[11px] text-slate-400 tabular-nums">
                          {item.visitedAt ? new Date(item.visitedAt).toLocaleString("fa-IR") : ""}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch(`/api/student/history/${userId}/${item.itemId}`, { method: "DELETE", credentials: "include" });
                          if (res.ok) {
                            const d = await parseJsonResponse<{ history?: any[] }>(res);
                            if (Array.isArray(d?.history)) setReadingHistory(d.history);
                          }
                        }}
                        className="p-1.5 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: LIBRARY */}
          {activeTab === "library" && (
            <div className="space-y-4">
              {libraryDocs.length === 0 ? (
                <EmptyState title="سندی در کتابخانه وجود ندارد" description="فرم‌ها و اسناد کلینیکی قابل دانلود در اینجا قرار می‌گیرند." icon={FileText} />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {libraryDocs.map((doc) => {
                    const safeUrl = sanitizeClientUrl(doc.file, { allowDataPdf: true });
                    return (
                      <div key={doc._id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold truncate">{doc.title}</p>
                          <p className="text-[11px] text-slate-400 tabular-nums">{doc.size}</p>
                        </div>
                        {safeUrl && (
                          <a
                            href={safeUrl}
                            download={`${doc.title}.pdf`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2.5 bg-teal-50 dark:bg-teal-950/40 text-teal-600 rounded-xl shrink-0"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: PROFILE */}
          {activeTab === "profile" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (newPassword && newPassword !== confirmPassword) {
                  showToast("تکرار رمز عبور جدید مطابقت ندارد", "error");
                  return;
                }
                setIsSavingProfile(true);
                try {
                  const res = await fetch("/api/profile/update", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify({
                      name: profileName,
                      email: profileEmail,
                      specialty: profileSpecialty,
                      bio: profileBio,
                      gender: profileGender,
                      profilePicture,
                      ...(newPassword ? { oldPassword, newPassword } : {}),
                    }),
                  });
                  const data = await parseJsonResponse<{ success?: boolean; user?: IUser; error?: string }>(res);
                  if (res.ok && data?.success) {
                    if (data.user) onUpdateCurrentUser?.(data.user);
                    setOldPassword("");
                    setNewPassword("");
                    setConfirmPassword("");
                    showToast("پروفایل با موفقیت ذخیره شد", "success");
                  } else {
                    showToast(data?.error || "خطا در ذخیره پروفایل", "error");
                  }
                } finally {
                  setIsSavingProfile(false);
                }
              }}
              className="max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5"
            >
              <div className="flex items-center gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                <img
                  src={resolveAuthorAvatar(profilePicture)}
                  alt={profileName}
                  className="w-16 h-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-bold cursor-pointer">
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>تغییر تصویر پروفایل</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (!f) return;
                      const base64 = await new Promise<string>((resolve) => {
                        const r = new FileReader();
                        r.onload = () => resolve(String(r.result || ""));
                        r.readAsDataURL(f);
                      });
                      const res = await fetch("/api/media/upload", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        credentials: "include",
                        body: JSON.stringify({ title: `پروفایل ${profileName}`, file: base64 }),
                      });
                      const data = await parseJsonResponse<{ success?: boolean; url?: string }>(res);
                      if (res.ok && data?.url) setProfilePicture(data.url);
                    }}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder="نام و نام خانوادگی"
                  className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                />
                <input
                  type="text"
                  value={profileSpecialty}
                  onChange={(e) => setProfileSpecialty(e.target.value)}
                  placeholder="مقطع / گرایش تحصیلی"
                  className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="email"
                  required
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-left"
                  dir="ltr"
                />
                <select
                  value={profileGender}
                  onChange={(e) => setProfileGender(e.target.value)}
                  className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                >
                  <option value="">جنسیت (نامشخص)</option>
                  <option value="male">آقا</option>
                  <option value="female">خانم</option>
                </select>
              </div>

              <textarea
                rows={3}
                value={profileBio}
                onChange={(e) => setProfileBio(e.target.value)}
                placeholder="معرفی کوتاه یا علایق بالینی..."
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <input
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="رمز عبور فعلی"
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="رمز عبور جدید"
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="تکرار رمز جدید"
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={isSavingProfile}
                className="px-6 py-2.5 bg-teal-600 text-white rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {isSavingProfile ? "در حال ذخیره..." : "ذخیره اطلاعات"}
              </button>
            </form>
          )}
        </main>
      </div>

      {/* Standalone Post Reader Modal */}
      {modalPost && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <h3 className="text-sm sm:text-base font-black truncate">{modalPost.title}</h3>
              <button type="button" onClick={() => setModalPost(null)} className="p-1.5 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 sm:p-7 overflow-y-auto">{renderPostBlocks(modalPost)}</div>
          </div>
        </div>
      )}

      {/* Confirm Quiz Submit Modal */}
      <ConfirmModal
        open={showSubmitQuizConfirm}
        title="ثبت نهایی آزمون دوره"
        message={`شما به ${Object.keys(quizAnswers).length.toLocaleString("fa-IR")} از ${(courseQuiz?.questions?.length || 0).toLocaleString("fa-IR")} سوال پاسخ داده‌اید. آیا برای ثبت نهایی و تصحیح آزمون اطمینان دارید؟`}
        confirmLabel="بله، ثبت و تصحیح شود"
        tone="primary"
        isBusy={isSubmittingQuiz}
        onCancel={() => setShowSubmitQuizConfirm(false)}
        onConfirm={handleSubmitCourseQuiz}
      />

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title || ""}
        message={confirmState?.message || ""}
        confirmLabel={confirmState?.confirmLabel || "تایید"}
        tone={confirmState?.tone || "danger"}
        isBusy={isConfirmBusy}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          if (!confirmState) return;
          setIsConfirmBusy(true);
          try {
            await confirmState.onConfirm();
            setConfirmState(null);
          } finally {
            setIsConfirmBusy(false);
          }
        }}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
