import React, { useState, useEffect, useCallback } from "react";
import { Shield, Key, Lock, Moon, Sun, ArrowRight, UserPlus, CheckCircle } from "lucide-react";
import { PublicHome } from "./components/PublicHome";
import { PostDetail } from "./components/PostDetail";
import { PanelDashboard } from "./components/PanelDashboard";
import { StudentPanel } from "./components/StudentPanel";
import { Chatbot } from "./components/Chatbot";
import { IUser, ICourse, IPost, ISiteSettings } from "./types";
import { parseJsonResponse } from "./utils/safety";

const BASE_CANONICAL_ORIGIN = "https://dentalfy.ir";
const THEME_STORAGE_KEY = "dentalfy_theme";

function upsertHeadMeta(selector: string, attrs: Record<string, string>) {
  let el = document.head.querySelector(selector) as HTMLElement | null;
  if (!el) {
    el = document.createElement(selector.startsWith("link") ? "link" : "meta");
    Object.entries(attrs).forEach(([k, v]) => {
      if (k !== "content" && k !== "href") el!.setAttribute(k, v);
    });
    document.head.appendChild(el);
  }
  Object.entries(attrs).forEach(([k, v]) => el!.setAttribute(k, v));
}

export default function App() {
  const [activeView, setActiveView] = useState<"home" | "post" | "panel">("home");
  const [selectedCourseRouteId, setSelectedCourseRouteId] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === "dark";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDarkMode ? "dark" : "light");
    } catch {
      // ignore storage quota errors
    }
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDarkMode]);

  const toggleDarkMode = useCallback(() => setIsDarkMode((prev) => !prev), []);

  const [settings, setSettings] = useState<ISiteSettings>({
    siteName: "dentalfy",
    heroText: "آکادمی آموزش تخصصی دندانپزشکی",
    contactEmail: "dentalfyweb@gmail.com",
    adminEmail: "dentalfyweb@gmail.com",
    contactPhone: "",
    address: "",
    footerText:
      "پلتفرمی تحت وب برای یکپارچه‌سازی فرآیندهای آموزشی رفرنس دندانپزشکی و دسترسی به محتوای بالینی بازنگری‌شده.",
    colorTheme: {
      primary: "#14b8a6",
      secondary: "#0d9488",
      clinicalBlue: "#0284c7"
    },
    stats: {
      coursesCount: 0,
      postsCount: 0,
      authorsCount: 0
    }
  });
  const [courses, setCourses] = useState<ICourse[]>([]);
  const [posts, setPosts] = useState<IPost[]>([]);
  const [selectedPost, setSelectedPost] = useState<IPost | null>(null);

  // Authentication States
  const [currentUser, setCurrentUser] = useState<IUser | null>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  // Forgot & Reset Password States
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState("");
  const [forgotMode, setForgotMode] = useState<"email" | "admin_request">("email");
  const [showForgotForm, setShowForgotForm] = useState(false);
  const [forgotMessage, setForgotMessage] = useState<string | null>(null);
  const [forgotError, setForgotError] = useState<string | null>(null);

  const [resetTokenFromUrl, setResetTokenFromUrl] = useState<string | null>(null);
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetConfirmPassword, setResetConfirmPassword] = useState("");
  const [resetStatusMsg, setResetStatusMsg] = useState<string | null>(null);
  const [resetStatusError, setResetStatusError] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

  // Portal Toggle & Registration States
  const [isStudentMode, setIsStudentMode] = useState(false);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [registerRole, setRegisterRole] = useState<"student" | "author">("student");
  const [registerSuccessMsg, setRegisterSuccessMsg] = useState<string | null>(null);

  const [studentName, setStudentName] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [studentPassword, setStudentPassword] = useState("");
  const [studentPhone, setStudentPhone] = useState("");
  const [studentGender, setStudentGender] = useState("");
  const [studentOtpCode, setStudentOtpCode] = useState("");
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [simulatedOtpCode, setSimulatedOtpCode] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);

  const syncRouteFromLocation = useCallback(async (loadedPosts: IPost[], loadedCourses: ICourse[]) => {
    const pathname = window.location.pathname || "/";
    const searchParams = new URLSearchParams(window.location.search);
    const rToken = searchParams.get("resetToken");

    if (rToken) {
      setResetTokenFromUrl(rToken);
      setActiveView("panel");
      return;
    }

    if (pathname.startsWith("/panel")) {
      setActiveView("panel");
      return;
    }

    if (pathname.startsWith("/blog/")) {
      const slugOrId = decodeURIComponent(pathname.replace(/^\/blog\//, "").replace(/\/$/, ""));
      if (slugOrId) {
        const matched = loadedPosts.find((p) => p.slug === slugOrId || p._id === slugOrId);
        if (matched) {
          setSelectedPost(matched);
          setActiveView("post");
          return;
        }
        try {
          const res = await fetch(`/api/posts/${encodeURIComponent(slugOrId)}`, { credentials: "include" });
          const fetched = await parseJsonResponse<IPost>(res);
          if (fetched && fetched._id) {
            setSelectedPost(fetched);
            setActiveView("post");
            return;
          }
        } catch {
          // fallback home
        }
      }
    }

    if (pathname.startsWith("/courses/")) {
      const cId = decodeURIComponent(pathname.replace(/^\/courses\//, "").replace(/\/$/, ""));
      if (cId && loadedCourses.some((c) => c._id === cId)) {
        setSelectedCourseRouteId(cId);
      }
      setActiveView("home");
      return;
    }

    setSelectedPost(null);
    setSelectedCourseRouteId(null);
    setActiveView("home");
  }, []);

  const fetchInitialData = useCallback(async () => {
    try {
      setIsLoading(true);
      setDbError(null);

      const [initRes, coursesRes, postsRes, meRes] = await Promise.all([
        fetch("/api/init", { credentials: "include" }),
        fetch("/api/courses", { credentials: "include" }),
        fetch("/api/posts", { credentials: "include" }),
        fetch("/api/auth/me", { credentials: "include" })
      ]);

      const isHtmlWarmup = [initRes, coursesRes, postsRes].some((r) => {
        const ct = (r.headers.get("content-type") || "").toLowerCase();
        return r.ok && !ct.includes("application/json");
      });

      if (initRes.status === 503 || coursesRes.status === 503 || isHtmlWarmup) {
        setDbError("سرویس سرور یا پایگاه داده در حال راه‌اندازی است یا در دسترس نیست. لطفاً چند ثانیه بعد مجدداً تلاش کنید.");
      }

      const initData = await parseJsonResponse<{ settings?: ISiteSettings }>(initRes);
      if (initData?.settings) setSettings(initData.settings);

      const coursesData = await parseJsonResponse<ICourse[]>(coursesRes);
      const loadedCourses: ICourse[] = Array.isArray(coursesData) ? coursesData : [];
      if (coursesData) setCourses(loadedCourses);

      const postsData = await parseJsonResponse<IPost[]>(postsRes);
      const loadedPosts: IPost[] = Array.isArray(postsData) ? postsData : [];
      if (postsData) setPosts(loadedPosts);

      const meData = await parseJsonResponse<{ user?: IUser }>(meRes);
      setCurrentUser(meData?.user || null);

      await syncRouteFromLocation(loadedPosts, loadedCourses);
    } catch (err) {
      console.error("Error loading dentalfy initial data:", err);
      setDbError("خطا در بارگذاری اطلاعات اولیه پلتفرم.");
    } finally {
      setIsLoading(false);
    }
  }, [syncRouteFromLocation]);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  useEffect(() => {
    const onPopState = () => {
      syncRouteFromLocation(posts, courses);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [posts, courses, syncRouteFromLocation]);

  const navigatePath = (nextPath: string) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, "", nextPath);
    }
  };

  useEffect(() => {
    let title = "آکادمی دنتالفای | Dentalfy Academy";
    let description = "مرجع تخصصی آموزش دندانپزشکی، ترمیمی، ادهزیو و جراحی در آکادمی دنتالفای";
    let canonical = `${BASE_CANONICAL_ORIGIN}/`;
    let ogType = "website";
    let ogImage = `${BASE_CANONICAL_ORIGIN}/logo.png`;
    let pageJsonLd: Record<string, any> | null = null;

    if (activeView === "post" && selectedPost) {
      title = `${selectedPost.seoTitle || selectedPost.title} | آکادمی دنتالفای`;
      description = selectedPost.seoDescription || selectedPost.summary || description;
      const slugOrId = selectedPost.slug || selectedPost._id;
      canonical = `${BASE_CANONICAL_ORIGIN}/blog/${encodeURIComponent(slugOrId)}`;
      ogType = "article";
      if (selectedPost.coverImage && selectedPost.coverImage.startsWith("http")) {
        ogImage = selectedPost.coverImage;
      }
      const authorName = typeof selectedPost.author === "object" ? selectedPost.author?.name : "Dentalfy Faculty";
      pageJsonLd = {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: selectedPost.title,
        description,
        image: ogImage,
        datePublished: selectedPost.createdAt,
        dateModified: selectedPost.updatedAt || selectedPost.createdAt,
        author: { "@type": "Person", name: authorName },
        publisher: {
          "@type": "Organization",
          name: "آکادمی دنتالفای",
          logo: { "@type": "ImageObject", url: `${BASE_CANONICAL_ORIGIN}/logo.png` }
        },
        mainEntityOfPage: canonical
      };
    } else if (activeView === "home" && selectedCourseRouteId) {
      const courseObj = courses.find((c) => c._id === selectedCourseRouteId);
      if (courseObj) {
        title = `${courseObj.title} | دروس تخصصی آکادمی دنتالفای`;
        description = courseObj.description || description;
        canonical = `${BASE_CANONICAL_ORIGIN}/courses/${encodeURIComponent(courseObj._id)}`;
        pageJsonLd = {
          "@context": "https://schema.org",
          "@type": "Course",
          name: courseObj.title,
          description,
          provider: { "@type": "Organization", name: "آکادمی دنتالفای", sameAs: BASE_CANONICAL_ORIGIN }
        };
      }
    } else if (activeView === "panel") {
      title = "پنل کاربری و آموزشی | آکادمی دنتالفای";
      canonical = `${BASE_CANONICAL_ORIGIN}/panel`;
    }

    document.title = title;
    upsertHeadMeta('meta[name="description"]', { name: "description", content: description });
    upsertHeadMeta('link[rel="canonical"]', { rel: "canonical", href: canonical });
    upsertHeadMeta('meta[property="og:type"]', { property: "og:type", content: ogType });
    upsertHeadMeta('meta[property="og:url"]', { property: "og:url", content: canonical });
    upsertHeadMeta('meta[property="og:title"]', { property: "og:title", content: title });
    upsertHeadMeta('meta[property="og:description"]', { property: "og:description", content: description });
    upsertHeadMeta('meta[property="og:image"]', { property: "og:image", content: ogImage });
    upsertHeadMeta('meta[name="twitter:title"]', { name: "twitter:title", content: title });
    upsertHeadMeta('meta[name="twitter:description"]', { name: "twitter:description", content: description });
    upsertHeadMeta('meta[name="twitter:image"]', { name: "twitter:image", content: ogImage });

    const existingDynLd = document.getElementById("dentalfy-dynamic-jsonld");
    if (existingDynLd) existingDynLd.remove();
    if (pageJsonLd) {
      const script = document.createElement("script");
      script.id = "dentalfy-dynamic-jsonld";
      script.type = "application/ld+json";
      script.textContent = JSON.stringify(pageJsonLd);
      document.head.appendChild(script);
    }
  }, [activeView, selectedPost, selectedCourseRouteId, courses]);

  const handleOpenPost = async (post: IPost) => {
    setSelectedPost(post);
    setActiveView("post");
    const slugOrId = post.slug || post._id;
    navigatePath(`/blog/${encodeURIComponent(slugOrId)}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(slugOrId)}`, { credentials: "include" });
      const updated = await parseJsonResponse<IPost>(res);
      if (res.ok && updated?._id) setSelectedPost(updated);
    } catch {
      // keep preview object
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!loginEmail || !loginPassword) {
      setLoginError("پر کردن تمامی فیلدها الزامی است.");
      return;
    }

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword })
      });
      const data = await parseJsonResponse<{ success?: boolean; user?: IUser; error?: string }>(res);
      if (res.ok && data?.success && data.user) {
        setCurrentUser(data.user);
        setLoginEmail("");
        setLoginPassword("");
      } else {
        setLoginError(data?.error || "خطا در تأیید هویت کاربری");
      }
    } catch {
      setLoginError("خطا در برقراری ارتباط با سرور");
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError(null);
    setForgotMessage(null);
    if (!forgotPasswordEmail) return;

    const endpoint = forgotMode === "email" ? "/api/auth/forgot-password" : "/api/auth/reset-request";

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotPasswordEmail })
      });
      const data = await parseJsonResponse<{ message?: string; error?: string }>(res);
      if (res.ok) {
        setForgotMessage(
          data?.message ||
            (forgotMode === "email"
              ? "در صورت ثبت این ایمیل، لینک بازیابی رمز عبور ارسال خواهد شد."
              : "درخواست بازیابی رمز عبور برای مدیر ثبت شد.")
        );
        setForgotPasswordEmail("");
      } else {
        setForgotError(data?.error || "خطا در ثبت درخواست بازیابی");
      }
    } catch {
      setForgotError("خطا در برقراری ارتباط با سرور");
    }
  };

  const handleCompletePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetStatusError(null);
    setResetStatusMsg(null);
    if (!resetTokenFromUrl) return;
    if (resetNewPassword.length < 8) {
      setResetStatusError("رمز عبور جدید باید حداقل ۸ کاراکتر باشد.");
      return;
    }
    if (resetNewPassword !== resetConfirmPassword) {
      setResetStatusError("رمز عبور و تکرار آن مطابقت ندارند.");
      return;
    }
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: resetTokenFromUrl, newPassword: resetNewPassword })
      });
      const data = await parseJsonResponse<{ success?: boolean; error?: string }>(res);
      if (res.ok && data?.success) {
        setResetStatusMsg("رمز عبور با موفقیت تغییر یافت. اکنون می‌توانید وارد شوید.");
        setResetNewPassword("");
        setResetConfirmPassword("");
        setTimeout(() => {
          setResetTokenFromUrl(null);
          window.history.replaceState({}, "", "/panel");
        }, 2000);
      } else {
        setResetStatusError(data?.error || "توکن نامعتبر یا منقضی شده است.");
      }
    } catch {
      setResetStatusError("خطا در برقراری ارتباط با سرور");
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError(null);
    setSimulatedOtpCode(null);
    if (!studentEmail) {
      setOtpError("آدرس ایمیل الزامی است.");
      return;
    }
    setSendingOtp(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: studentEmail })
      });
      const data = await parseJsonResponse<{ code?: string; error?: string }>(res);
      if (res.ok) {
        setIsOtpSent(true);
        if (data?.code) setSimulatedOtpCode(data.code);
      } else {
        setOtpError(data?.error || "خطا در ارسال ایمیل تایید");
      }
    } catch {
      setOtpError("خطا در ارتباط با سرور");
    } finally {
      setSendingOtp(false);
    }
  };

  const handleRegisterStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError(null);
    setRegisterSuccessMsg(null);
    if (!studentName || !studentEmail || !studentPassword || !studentPhone || !studentOtpCode || !studentGender) {
      setOtpError("پر کردن تمامی فیلدهای الزامی است.");
      return;
    }

    try {
      const url = registerRole === "author" ? "/api/auth/register-author" : "/api/auth/register-student";
      const res = await fetch(url, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: studentName,
          email: studentEmail,
          password: studentPassword,
          phoneNumber: studentPhone,
          gender: studentGender,
          otpCode: studentOtpCode,
          bio: registerRole === "author" ? "درخواست حساب کاربری هیئت علمی" : undefined
        })
      });
      const data = await parseJsonResponse<{ success?: boolean; user?: IUser; message?: string; error?: string }>(res);
      if (res.ok && data?.success) {
        if (registerRole === "author") {
          setOtpError(null);
          setRegisterSuccessMsg(
            data.message || "درخواست عضویت هیئت علمی شما ثبت شد و پس از تایید مدیریت فعال می‌گردد."
          );
          setIsOtpSent(false);
          setSimulatedOtpCode(null);
          setStudentOtpCode("");
          return;
        }
        if (data.user) setCurrentUser(data.user);
        setStudentName("");
        setStudentEmail("");
        setStudentPassword("");
        setStudentPhone("");
        setStudentOtpCode("");
        setIsOtpSent(false);
        setSimulatedOtpCode(null);
      } else {
        setOtpError(data?.error || `خطا در ${registerRole === "author" ? "ثبت نام نویسنده" : "ثبت نام دانشجو"}`);
      }
    } catch {
      setOtpError("خطا در ثبت نام. لطفاً مجدداً بررسی کنید.");
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include"
      });
    } catch {
      // ignore network error on logout
    }
    setCurrentUser(null);
    setActiveView("home");
    navigatePath("/");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 md:p-12 space-y-8 animate-pulse" dir="rtl">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="h-9 w-40 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          <div className="h-9 w-28 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        </div>
        <div className="max-w-7xl mx-auto space-y-4">
          <div className="h-12 w-2/3 bg-slate-200 dark:bg-slate-800 rounded-xl" />
          <div className="h-5 w-1/2 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        </div>
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-72 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4"
            >
              <div className="h-32 bg-slate-100 dark:bg-slate-800 rounded-lg" />
              <div className="h-5 w-3/4 bg-slate-100 dark:bg-slate-800 rounded" />
              <div className="h-4 w-full bg-slate-100 dark:bg-slate-800 rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans selection:bg-teal-100 selection:text-teal-900">
      {dbError && (
        <div className="bg-rose-600 text-white text-xs font-bold text-center py-2.5 px-4" dir="rtl">
          {dbError}
        </div>
      )}

      {activeView === "home" && (
        <PublicHome
          settings={settings}
          courses={courses}
          posts={posts}
          currentUser={currentUser}
          initialCourseId={selectedCourseRouteId}
          isDarkMode={isDarkMode}
          onToggleDarkMode={toggleDarkMode}
          onSelectCourse={(course) => {
            if (course) {
              setSelectedCourseRouteId(course._id);
              navigatePath(`/courses/${encodeURIComponent(course._id)}`);
            } else {
              setSelectedCourseRouteId(null);
              navigatePath("/");
            }
          }}
          onSelectPost={handleOpenPost}
          onGoToPanel={() => {
            setActiveView("panel");
            navigatePath("/panel");
          }}
          onRegisterAuthor={() => {
            setIsStudentMode(false);
            setIsRegisterMode(true);
            setRegisterRole("author");
            setActiveView("panel");
            navigatePath("/panel");
          }}
          onStudentLogin={() => {
            setIsStudentMode(true);
            setIsRegisterMode(false);
            setActiveView("panel");
            navigatePath("/panel");
          }}
          onStudentRegister={() => {
            setIsStudentMode(true);
            setIsRegisterMode(true);
            setRegisterRole("student");
            setActiveView("panel");
            navigatePath("/panel");
          }}
          onRefreshData={fetchInitialData}
        />
      )}

      {activeView === "post" && selectedPost && (
        <PostDetail
          post={selectedPost}
          allPosts={posts}
          isDarkMode={isDarkMode}
          onToggleDarkMode={toggleDarkMode}
          onSelectPost={handleOpenPost}
          onSelectCourse={(cId) => {
            setSelectedPost(null);
            setSelectedCourseRouteId(cId);
            setActiveView("home");
            navigatePath(`/courses/${encodeURIComponent(cId)}`);
          }}
          onBack={() => {
            setSelectedPost(null);
            setActiveView("home");
            navigatePath(selectedCourseRouteId ? `/courses/${encodeURIComponent(selectedCourseRouteId)}` : "/");
          }}
        />
      )}

      {activeView === "panel" && (
        <>
          {currentUser ? (
            currentUser.role === "student" ? (
              <StudentPanel
                currentUser={currentUser}
                settings={settings}
                courses={courses}
                posts={posts}
                isDarkMode={isDarkMode}
                onToggleDarkMode={toggleDarkMode}
                onGoHome={() => {
                  setActiveView("home");
                  navigatePath("/");
                }}
                onLogout={handleLogout}
                onRefreshData={fetchInitialData}
                onUpdateCurrentUser={(updated) => setCurrentUser((prev) => (prev ? { ...prev, ...updated } : prev))}
              />
            ) : (
              <PanelDashboard
                currentUser={currentUser}
                settings={settings}
                courses={courses}
                posts={posts}
                isDarkMode={isDarkMode}
                onToggleDarkMode={toggleDarkMode}
                onGoHome={() => {
                  setActiveView("home");
                  navigatePath("/");
                }}
                onLogout={handleLogout}
                onRefreshData={fetchInitialData}
                onUpdateCurrentUser={(updated) => setCurrentUser((prev) => (prev ? { ...prev, ...updated } : prev))}
              />
            )
          ) : (
            <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-slate-50 dark:bg-slate-950 font-sans" dir="rtl">
              <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden p-6 sm:p-8 space-y-6">
                <div className="flex justify-between items-center">
                  <button
                    type="button"
                    onClick={() => {
                      setResetTokenFromUrl(null);
                      setActiveView("home");
                      navigatePath("/");
                    }}
                    className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4" /> بازگشت به سایت
                  </button>

                  <button
                    type="button"
                    onClick={toggleDarkMode}
                    aria-label="تغییر تم"
                    className="p-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  </button>
                </div>

                {resetTokenFromUrl ? (
                  <form onSubmit={handleCompletePasswordReset} className="space-y-5">
                    <div className="text-center space-y-1.5">
                      <div className="w-12 h-12 bg-teal-50 dark:bg-teal-950 text-teal-600 dark:text-teal-400 rounded-xl flex items-center justify-center mx-auto">
                        <Lock className="w-6 h-6" />
                      </div>
                      <h3 className="font-black text-lg text-slate-900 dark:text-white">تعیین رمز عبور جدید</h3>
                      <p className="text-xs text-slate-500">لطفاً رمز عبور جدید (حداقل ۸ کاراکتر) را وارد نمایید</p>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-600 dark:text-slate-300">رمز عبور جدید</label>
                      <input
                        type="password"
                        value={resetNewPassword}
                        onChange={(e) => setResetNewPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:border-teal-500"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-600 dark:text-slate-300">تکرار رمز عبور جدید</label>
                      <input
                        type="password"
                        value={resetConfirmPassword}
                        onChange={(e) => setResetConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:border-teal-500"
                        required
                      />
                    </div>

                    {resetStatusMsg && (
                      <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 rounded-xl font-bold text-xs text-center">
                        {resetStatusMsg}
                      </div>
                    )}
                    {resetStatusError && (
                      <div className="p-3 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded-xl font-bold text-xs text-center">
                        {resetStatusError}
                      </div>
                    )}

                    <button
                      type="submit"
                      className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white font-black rounded-xl text-xs sm:text-sm transition-colors cursor-pointer"
                    >
                      ذخیره رمز عبور جدید
                    </button>
                  </form>
                ) : (
                  <>
                    {/* Segment Selector */}
                    <div className="grid grid-cols-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                      <button
                        type="button"
                        onClick={() => {
                          setIsStudentMode(true);
                          setIsRegisterMode(false);
                          setShowForgotForm(false);
                          setRegisterRole("student");
                          setLoginError(null);
                          setRegisterSuccessMsg(null);
                        }}
                        className={`py-2.5 rounded-lg text-xs font-black transition-colors cursor-pointer ${
                          isStudentMode
                            ? "bg-white dark:bg-slate-900 text-teal-600 dark:text-teal-400"
                            : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
                        }`}
                      >
                        پورتال دانشجویان
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsStudentMode(false);
                          setIsRegisterMode(false);
                          setShowForgotForm(false);
                          setLoginError(null);
                          setRegisterSuccessMsg(null);
                        }}
                        className={`py-2.5 rounded-lg text-xs font-black transition-colors cursor-pointer ${
                          !isStudentMode
                            ? "bg-white dark:bg-slate-900 text-teal-600 dark:text-teal-400"
                            : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
                        }`}
                      >
                        پنل اساتید و مدیریت
                      </button>
                    </div>

                    {showForgotForm ? (
                      <form onSubmit={handleForgotSubmit} className="space-y-5">
                        <div className="text-center space-y-1.5">
                          <div className="w-12 h-12 bg-teal-50 dark:bg-teal-950 text-teal-600 dark:text-teal-400 rounded-xl flex items-center justify-center mx-auto">
                            <Lock className="w-6 h-6" />
                          </div>
                          <h3 className="font-black text-base text-slate-900 dark:text-white">بازیابی دسترسی حساب</h3>
                          <p className="text-xs text-slate-500">انتخاب روش بازیابی رمز عبور</p>
                        </div>

                        {!isStudentMode && (
                          <div className="grid grid-cols-2 gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                            <button
                              type="button"
                              onClick={() => setForgotMode("email")}
                              className={`py-2 rounded-lg text-[11px] font-bold cursor-pointer ${
                                forgotMode === "email"
                                  ? "bg-white dark:bg-slate-900 text-teal-600"
                                  : "text-slate-500"
                              }`}
                            >
                              لینک بازیابی ایمیلی
                            </button>
                            <button
                              type="button"
                              onClick={() => setForgotMode("admin_request")}
                              className={`py-2 rounded-lg text-[11px] font-bold cursor-pointer ${
                                forgotMode === "admin_request"
                                  ? "bg-white dark:bg-slate-900 text-teal-600"
                                  : "text-slate-500"
                              }`}
                            >
                              درخواست از مدیریت
                            </button>
                          </div>
                        )}

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-600 dark:text-slate-300">ایمیل ثبت‌نامی</label>
                          <input
                            type="email"
                            value={forgotPasswordEmail}
                            onChange={(e) => setForgotPasswordEmail(e.target.value)}
                            placeholder="example@dentalfy.ir"
                            className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-left focus:outline-none focus:border-teal-500"
                            dir="ltr"
                            required
                          />
                        </div>

                        {forgotMessage && (
                          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 rounded-xl font-bold text-xs text-center leading-relaxed">
                            {forgotMessage}
                          </div>
                        )}
                        {forgotError && (
                          <div className="p-3 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded-xl font-bold text-xs text-center">
                            {forgotError}
                          </div>
                        )}

                        <div className="space-y-2.5">
                          <button
                            type="submit"
                            className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white font-black rounded-xl text-xs sm:text-sm transition-colors cursor-pointer"
                          >
                            {forgotMode === "email" || isStudentMode
                              ? "ارسال لینک بازیابی به ایمیل"
                              : "ثبت درخواست بازیابی برای مدیر"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowForgotForm(false);
                              setForgotError(null);
                              setForgotMessage(null);
                            }}
                            className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                          >
                            بازگشت به فرم ورود
                          </button>
                        </div>
                      </form>
                    ) : isStudentMode ? (
                      isRegisterMode ? (
                        <form onSubmit={handleRegisterStudentSubmit} className="space-y-4">
                          <div className="text-center space-y-1">
                            <div className="w-12 h-12 bg-teal-50 dark:bg-teal-950 text-teal-600 dark:text-teal-400 rounded-xl flex items-center justify-center mx-auto">
                              <UserPlus className="w-6 h-6" />
                            </div>
                            <h3 className="font-black text-base text-slate-900 dark:text-white">ثبت‌نام دانشجوی جدید</h3>
                            <p className="text-xs text-slate-500">تایید حساب با کد یک‌بارمصرف ایمیلی</p>
                          </div>

                          <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-600 dark:text-slate-300">نام و نام خانوادگی</label>
                            <input
                              type="text"
                              value={studentName}
                              onChange={(e) => setStudentName(e.target.value)}
                              placeholder="مثال: دکتر علیرضا رضایی"
                              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:border-teal-500"
                              required
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-600 dark:text-slate-300">جنسیت</label>
                            <select
                              value={studentGender}
                              onChange={(e) => setStudentGender(e.target.value)}
                              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:border-teal-500"
                              required
                            >
                              <option value="">انتخاب کنید</option>
                              <option value="male">آقا</option>
                              <option value="female">خانم</option>
                            </select>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">شماره تماس</label>
                              <input
                                type="tel"
                                value={studentPhone}
                                onChange={(e) => setStudentPhone(e.target.value)}
                                placeholder="09123456789"
                                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-center text-xs font-mono focus:outline-none focus:border-teal-500"
                                dir="ltr"
                                required
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">رمز عبور (حداقل ۸ کاراکتر)</label>
                              <input
                                type="password"
                                value={studentPassword}
                                onChange={(e) => setStudentPassword(e.target.value)}
                                placeholder="••••••••"
                                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:border-teal-500"
                                required
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-600 dark:text-slate-300">ایمیل</label>
                            <div className="flex gap-2">
                              <input
                                type="email"
                                value={studentEmail}
                                onChange={(e) => setStudentEmail(e.target.value)}
                                placeholder="dr.example@gmail.com"
                                className="flex-1 px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-left focus:outline-none focus:border-teal-500"
                                dir="ltr"
                                disabled={isOtpSent}
                                required
                              />
                              <button
                                type="button"
                                onClick={handleSendOtp}
                                disabled={sendingOtp || isOtpSent || !studentEmail}
                                className="px-4 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold rounded-xl cursor-pointer whitespace-nowrap disabled:opacity-50"
                              >
                                {sendingOtp ? "ارسال..." : isOtpSent ? "ارسال شد" : "دریافت کد"}
                              </button>
                            </div>
                          </div>

                          {isOtpSent && (
                            <div className="space-y-3">
                              <div className="p-3 bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 rounded-xl text-xs font-bold text-teal-800 dark:text-teal-300 text-center space-y-1">
                                <span className="flex items-center justify-center gap-1.5">
                                  <CheckCircle className="w-4 h-4" /> کد تایید ۶ رقمی ارسال شد
                                </span>
                                {simulatedOtpCode && (
                                  <div className="pt-1 border-t border-teal-200/70 dark:border-teal-800 font-mono text-sm tracking-widest">
                                    {simulatedOtpCode}
                                  </div>
                                )}
                              </div>
                              <input
                                type="text"
                                value={studentOtpCode}
                                onChange={(e) => setStudentOtpCode(e.target.value)}
                                placeholder="کد ۶ رقمی"
                                dir="ltr"
                                className="w-full px-4 py-3 bg-white dark:bg-slate-900 border-2 border-teal-200 dark:border-teal-800 rounded-xl text-center font-black tracking-[0.4em] text-base focus:outline-none focus:border-teal-500"
                                maxLength={6}
                                required
                              />
                            </div>
                          )}

                          {otpError && (
                            <div className="p-3 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded-xl font-bold text-xs text-center">
                              {otpError}
                            </div>
                          )}
                          {registerSuccessMsg && (
                            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 rounded-xl font-bold text-xs text-center">
                              {registerSuccessMsg}
                            </div>
                          )}

                          <button
                            type="submit"
                            disabled={!isOtpSent}
                            className="w-full py-3 bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white font-black rounded-xl text-xs sm:text-sm transition-colors cursor-pointer"
                          >
                            تکمیل ثبت‌نام و ورود به آکادمی
                          </button>

                          <div className="text-center pt-3 border-t border-slate-100 dark:border-slate-800">
                            <button
                              type="button"
                              onClick={() => {
                                setIsRegisterMode(false);
                                setOtpError(null);
                              }}
                              className="text-xs text-slate-500 hover:text-teal-600 font-bold cursor-pointer"
                            >
                              قبلاً عضو شده‌اید؟ بازگشت به فرم ورود
                            </button>
                          </div>
                        </form>
                      ) : (
                        <form onSubmit={handleLoginSubmit} className="space-y-5">
                          <div className="text-center space-y-1">
                            <div className="w-12 h-12 bg-teal-50 dark:bg-teal-950 text-teal-600 dark:text-teal-400 rounded-xl flex items-center justify-center mx-auto">
                              <Shield className="w-6 h-6" />
                            </div>
                            <h3 className="font-black text-base text-slate-900 dark:text-white">ورود دانش‌پذیران</h3>
                            <p className="text-xs text-slate-500">دسترسی به دوره‌ها، آزمون‌ها و سابقه مطالعه</p>
                          </div>

                          <div className="space-y-4">
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">ایمیل</label>
                              <input
                                type="email"
                                value={loginEmail}
                                onChange={(e) => setLoginEmail(e.target.value)}
                                placeholder="student@dentalfy.ir"
                                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-left focus:outline-none focus:border-teal-500"
                                dir="ltr"
                                required
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">رمز عبور</label>
                              <input
                                type="password"
                                value={loginPassword}
                                onChange={(e) => setLoginPassword(e.target.value)}
                                placeholder="••••••••"
                                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:border-teal-500"
                                required
                              />
                            </div>
                          </div>

                          {loginError && (
                            <div className="p-3 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded-xl font-bold text-xs text-center">
                              {loginError}
                            </div>
                          )}

                          <button
                            type="submit"
                            className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white font-black rounded-xl text-xs sm:text-sm transition-colors cursor-pointer"
                          >
                            ورود به پنل دانشجویی
                          </button>

                          <div className="flex justify-between items-center text-xs font-bold pt-3 border-t border-slate-100 dark:border-slate-800">
                            <button
                              type="button"
                              onClick={() => {
                                setIsRegisterMode(true);
                                setRegisterRole("student");
                                setLoginError(null);
                              }}
                              className="text-teal-600 hover:text-teal-700 cursor-pointer"
                            >
                              ثبت‌نام دانشجو جدید
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setShowForgotForm(true);
                                setForgotMode("email");
                                setLoginError(null);
                              }}
                              className="text-slate-500 hover:text-teal-600 cursor-pointer"
                            >
                              فراموشی رمز عبور؟
                            </button>
                          </div>
                        </form>
                      )
                    ) : isRegisterMode ? (
                      <form onSubmit={handleRegisterStudentSubmit} className="space-y-4">
                        <div className="text-center space-y-1">
                          <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center mx-auto">
                            <UserPlus className="w-6 h-6" />
                          </div>
                          <h3 className="font-black text-base text-slate-900 dark:text-white">درخواست همکاری علمی</h3>
                          <p className="text-xs text-slate-500">عضویت اساتید، رزیدنت‌ها و نویسندگان تخصصی</p>
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-600 dark:text-slate-300">نام و نام خانوادگی</label>
                          <input
                            type="text"
                            value={studentName}
                            onChange={(e) => setStudentName(e.target.value)}
                            placeholder="دکتر ..."
                            className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:border-teal-500"
                            required
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-600 dark:text-slate-300">جنسیت</label>
                          <select
                            value={studentGender}
                            onChange={(e) => setStudentGender(e.target.value)}
                            className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:border-teal-500"
                            required
                          >
                            <option value="">انتخاب کنید</option>
                            <option value="male">آقا</option>
                            <option value="female">خانم</option>
                          </select>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-600 dark:text-slate-300">شماره تماس</label>
                            <input
                              type="tel"
                              value={studentPhone}
                              onChange={(e) => setStudentPhone(e.target.value)}
                              placeholder="09123456789"
                              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-center text-xs font-mono focus:outline-none focus:border-teal-500"
                              dir="ltr"
                              required
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-600 dark:text-slate-300">رمز عبور (حداقل ۸ کاراکتر)</label>
                            <input
                              type="password"
                              value={studentPassword}
                              onChange={(e) => setStudentPassword(e.target.value)}
                              placeholder="••••••••"
                              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:border-teal-500"
                              required
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-600 dark:text-slate-300">ایمیل</label>
                          <div className="flex gap-2">
                            <input
                              type="email"
                              value={studentEmail}
                              onChange={(e) => setStudentEmail(e.target.value)}
                              placeholder="faculty@example.com"
                              className="flex-1 px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-left focus:outline-none focus:border-teal-500"
                              dir="ltr"
                              disabled={isOtpSent}
                              required
                            />
                            <button
                              type="button"
                              onClick={handleSendOtp}
                              disabled={sendingOtp || isOtpSent || !studentEmail}
                              className="px-4 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold rounded-xl cursor-pointer whitespace-nowrap disabled:opacity-50"
                            >
                              {sendingOtp ? "ارسال..." : isOtpSent ? "ارسال شد" : "دریافت کد"}
                            </button>
                          </div>
                        </div>

                        {isOtpSent && (
                          <div className="space-y-3">
                            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs font-bold text-emerald-700 dark:text-emerald-300 text-center">
                              کد تایید ۶ رقمی ارسال شد
                              {simulatedOtpCode && (
                                <div className="mt-1 font-mono text-sm tracking-widest">{simulatedOtpCode}</div>
                              )}
                            </div>
                            <input
                              type="text"
                              value={studentOtpCode}
                              onChange={(e) => setStudentOtpCode(e.target.value)}
                              placeholder="کد ۶ رقمی"
                              dir="ltr"
                              className="w-full px-4 py-3 bg-white dark:bg-slate-900 border-2 border-emerald-200 dark:border-emerald-800 rounded-xl text-center font-black tracking-[0.4em] text-base focus:outline-none focus:border-emerald-500"
                              maxLength={6}
                              required
                            />
                          </div>
                        )}

                        {otpError && (
                          <div className="p-3 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded-xl font-bold text-xs text-center">
                            {otpError}
                          </div>
                        )}
                        {registerSuccessMsg && (
                          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 rounded-xl font-bold text-xs text-center leading-relaxed">
                            {registerSuccessMsg}
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={!isOtpSent}
                          className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-black rounded-xl text-xs sm:text-sm transition-colors cursor-pointer"
                        >
                          ثبت درخواست عضویت هیئت علمی
                        </button>

                        <div className="text-center pt-3 border-t border-slate-100 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() => {
                              setIsRegisterMode(false);
                              setOtpError(null);
                              setRegisterSuccessMsg(null);
                            }}
                            className="text-xs text-slate-500 hover:text-emerald-600 font-bold cursor-pointer"
                          >
                            حساب دارید؟ ورود به پنل اساتید و مدیریت
                          </button>
                        </div>
                      </form>
                    ) : (
                      <form onSubmit={handleLoginSubmit} className="space-y-5">
                        <div className="text-center space-y-1">
                          <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl flex items-center justify-center mx-auto">
                            <Key className="w-6 h-6" />
                          </div>
                          <h3 className="font-black text-base text-slate-900 dark:text-white">پنل اساتید و مدیران</h3>
                          <p className="text-xs text-slate-500">دسترسی نویسندگان، ویراستاران و مدیران</p>
                        </div>

                        <div className="space-y-4">
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-600 dark:text-slate-300">ایمیل</label>
                            <input
                              type="email"
                              value={loginEmail}
                              onChange={(e) => setLoginEmail(e.target.value)}
                              placeholder="admin@dentalfy.ir"
                              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-left focus:outline-none focus:border-teal-500"
                              dir="ltr"
                              required
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-600 dark:text-slate-300">رمز عبور</label>
                            <input
                              type="password"
                              value={loginPassword}
                              onChange={(e) => setLoginPassword(e.target.value)}
                              placeholder="••••••••"
                              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:border-teal-500"
                              required
                            />
                          </div>
                        </div>

                        {loginError && (
                          <div className="p-3 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded-xl font-bold text-xs text-center">
                            {loginError}
                          </div>
                        )}

                        <button
                          type="submit"
                          className="w-full py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black rounded-xl text-xs sm:text-sm transition-colors cursor-pointer"
                        >
                          ورود به پنل مدیریت و نویسندگی
                        </button>

                        <div className="flex justify-between items-center text-xs font-bold pt-3 border-t border-slate-100 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() => {
                              setIsStudentMode(false);
                              setIsRegisterMode(true);
                              setRegisterRole("author");
                              setLoginError(null);
                            }}
                            className="text-teal-600 hover:text-teal-700 cursor-pointer"
                          >
                            ثبت نام نویسنده جدید
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowForgotForm(true);
                              setLoginError(null);
                            }}
                            className="text-slate-500 hover:text-teal-600 cursor-pointer"
                          >
                            فراموشی رمز عبور؟
                          </button>
                        </div>
                      </form>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {activeView !== "panel" && <Chatbot />}
    </div>
  );
}
