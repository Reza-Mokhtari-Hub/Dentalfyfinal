import React, { useState, useEffect, useMemo } from "react";
import {
  FileText,
  PlusCircle,
  LayoutDashboard,
  FolderOpen,
  Bell,
  User,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
  Home,
  Search,
  Edit3,
  Trash2,
  Eye,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Upload,
  Copy,
  Check,
  Shield,
  BookOpen,
  Image as ImageIcon,
  File as FileIcon,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import {
  IUser,
  ICourse,
  IPost,
  ISiteSettings,
  ICategory,
  IMediaAsset,
  INotification,
  PostStatus,
} from "../types";
import { ArticleEditor } from "./ArticleEditor";
import { ClinicalHtmlRenderer } from "./ClinicalHtmlRenderer";
import {
  StatCard,
  StatusBadge,
  RoleLabel,
  ToastBanner,
  ConfirmModal,
  EmptyState,
  PaginationBar,
} from "./ui/UiPrimitives";
import { parseJsonResponse, sanitizeClientUrl } from "../utils/safety";
import { resolveAuthorAvatar, resolveClinicalImage } from "../utils/mediaAssets";

export interface AuthorDashboardProps {
  currentUser: IUser;
  settings: ISiteSettings;
  courses: ICourse[];
  posts: IPost[];
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
  onGoHome?: () => void;
  onSwitchToAdmin?: () => void;
  onLogout: () => void;
  onRefreshData: () => Promise<void> | void;
  onUpdateCurrentUser?: (user: Partial<IUser>) => void;
}

type AuthorTab = "overview" | "posts" | "editor" | "media" | "profile";

export function AuthorDashboard({
  currentUser,
  settings,
  courses,
  posts,
  isDarkMode = false,
  onToggleDarkMode,
  onGoHome,
  onSwitchToAdmin,
  onLogout,
  onRefreshData,
  onUpdateCurrentUser,
}: AuthorDashboardProps) {
  const userId = currentUser.id || currentUser._id || "";
  const isAdmin = currentUser.role === "admin";
  const userPerms = Array.isArray(currentUser.permissions) ? currentUser.permissions : [];
  const canPublishDirect = isAdmin || userPerms.includes("posts:publish");

  const [activeTab, setActiveTab] = useState<AuthorTab>("overview");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Data states
  const [authorPosts, setAuthorPosts] = useState<IPost[]>([]);
  const [allCourses, setAllCourses] = useState<ICourse[]>(courses);
  const [allCategories, setAllCategories] = useState<ICategory[]>([]);
  const [mediaAssets, setMediaAssets] = useState<IMediaAsset[]>([]);
  const [notifications, setNotifications] = useState<INotification[]>([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);

  // Editor & preview states
  const [editingPost, setEditingPost] = useState<IPost | null>(null);
  const [previewPost, setPreviewPost] = useState<IPost | null>(null);

  // Posts filters & pagination
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [postsPage, setPostsPage] = useState(1);
  const POSTS_PER_PAGE = 8;

  // Media library states
  const [mediaSearch, setMediaSearch] = useState("");
  const [mediaTypeFilter, setMediaTypeFilter] = useState<"all" | "image" | "raw">("all");
  const [mediaTitleInput, setMediaTitleInput] = useState("");
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [copiedMediaId, setCopiedMediaId] = useState<string | null>(null);

  // Profile form states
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

  // Feedback & modal states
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
    setProfileName(currentUser.name || "");
    setProfileEmail(currentUser.email || "");
    setProfileSpecialty(currentUser.specialty || "");
    setProfileBio(currentUser.bio || "");
    setProfileGender(currentUser.gender || "");
    setProfilePicture(currentUser.profilePicture || "");
  }, [currentUser]);

  useEffect(() => {
    setAllCourses(courses);
  }, [courses]);

  const fetchAuthorWorkspace = async () => {
    setIsLoadingPosts(true);
    try {
      const [postsRes, crsRes, catRes, notifRes, mediaRes] = await Promise.all([
        fetch(`/api/posts?authorId=${encodeURIComponent(userId)}`, { credentials: "include" }),
        fetch("/api/courses", { credentials: "include" }),
        fetch("/api/categories", { credentials: "include" }),
        fetch("/api/notifications", { credentials: "include" }),
        fetch("/api/media/list", { credentials: "include" }),
      ]);

      if (postsRes.ok) {
        const list = await parseJsonResponse<IPost[]>(postsRes);
        if (Array.isArray(list)) setAuthorPosts(list);
      } else {
        setAuthorPosts(
          (posts || []).filter((p) => {
            const aid = typeof p.author === "object" ? p.author?._id || p.author?.id : p.author;
            return String(aid || "") === userId;
          })
        );
      }
      if (crsRes.ok) {
        const list = await parseJsonResponse<ICourse[]>(crsRes);
        if (Array.isArray(list)) setAllCourses(list);
      }
      if (catRes.ok) {
        const list = await parseJsonResponse<ICategory[]>(catRes);
        if (Array.isArray(list)) setAllCategories(list);
      }
      if (notifRes.ok) {
        const list = await parseJsonResponse<INotification[]>(notifRes);
        if (Array.isArray(list)) setNotifications(list);
      }
      if (mediaRes.ok) {
        const list = await parseJsonResponse<IMediaAsset[]>(mediaRes);
        if (Array.isArray(list)) setMediaAssets(list);
      }
    } catch {
      // Keep existing state safely
    } finally {
      setIsLoadingPosts(false);
    }
  };

  useEffect(() => {
    fetchAuthorWorkspace();
  }, [userId]);

  const stats = useMemo(() => {
    const published = authorPosts.filter((p) => p.status === "published").length;
    const pending = authorPosts.filter((p) => p.status === "pending" || p.status === "approved").length;
    const needsAction = authorPosts.filter((p) => p.status === "revision_required" || p.status === "rejected").length;
    const drafts = authorPosts.filter((p) => p.status === "draft").length;
    const totalViews = authorPosts.reduce((sum, p) => sum + Number(p.views || 0), 0);
    return { published, pending, needsAction, drafts, totalViews };
  }, [authorPosts]);

  const feedbackPosts = useMemo(
    () => authorPosts.filter((p) => p.status === "revision_required" || p.status === "rejected"),
    [authorPosts]
  );

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const filteredPosts = useMemo(() => {
    return authorPosts.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${p.title || ""} ${p.summary || ""} ${p.category || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [authorPosts, statusFilter, searchQuery]);

  const paginatedPosts = useMemo(() => {
    const start = (postsPage - 1) * POSTS_PER_PAGE;
    return filteredPosts.slice(start, start + POSTS_PER_PAGE);
  }, [filteredPosts, postsPage]);

  useEffect(() => {
    setPostsPage(1);
  }, [statusFilter, searchQuery]);

  const filteredMedia = useMemo(() => {
    return mediaAssets.filter((m) => {
      if (mediaTypeFilter !== "all" && m.resourceType !== mediaTypeFilter) return false;
      if (mediaSearch.trim()) {
        const q = mediaSearch.trim().toLowerCase();
        if (!`${m.title || ""} ${m.uploadedBy || ""}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [mediaAssets, mediaTypeFilter, mediaSearch]);

  const handleOpenCreateEditor = () => {
    setEditingPost(null);
    setActiveTab("editor");
    setIsMobileSidebarOpen(false);
  };

  const handleOpenEditEditor = (post: IPost) => {
    setEditingPost(post);
    setActiveTab("editor");
    setIsMobileSidebarOpen(false);
  };

  const handleDeletePost = (post: IPost) => {
    setConfirmState({
      title: "حذف مقاله",
      message: `آیا از حذف مقاله «${post.title}» اطمینان دارید؟ این عملیات قابل بازگشت نیست.`,
      confirmLabel: "حذف مقاله",
      tone: "danger",
      onConfirm: async () => {
        const res = await fetch(`/api/posts/${post._id}`, {
          method: "DELETE",
          credentials: "include",
        });
        const data = await parseJsonResponse<{ success?: boolean; error?: string }>(res);
        if (!res.ok || !data?.success) {
          showToast(data?.error || "خطا در حذف مقاله", "error");
          return;
        }
        showToast("مقاله با موفقیت حذف شد", "success");
        await fetchAuthorWorkspace();
        await onRefreshData();
      },
    });
  };

  const handleMediaFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast("حداکثر حجم مجاز فایل ۵ مگابایت است", "error");
      return;
    }

    setIsUploadingMedia(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("خطا در خواندن فایل"));
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/media/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title: mediaTitleInput.trim() || file.name,
          file: base64,
        }),
      });
      const data = await parseJsonResponse<{ success?: boolean; error?: string; warning?: string }>(res);
      if (!res.ok || !data?.success) {
        showToast(data?.error || "آپلود فایل ناموفق بود", "error");
        return;
      }
      setMediaTitleInput("");
      showToast(data.warning || "فایل با موفقیت در کتابخانه رسانه ذخیره شد", data.warning ? "info" : "success");
      await fetchAuthorWorkspace();
    } catch {
      showToast("خطا در ارتباط با سرور هنگام آپلود", "error");
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const handleDeleteMedia = (asset: IMediaAsset) => {
    setConfirmState({
      title: "حذف فایل از کتابخانه رسانه",
      message: `فایل «${asset.title}» حذف شود؟ در صورت استفاده در مقالات منتشرشده، لینک قبلی ممکن است از دسترس خارج شود.`,
      confirmLabel: "حذف فایل",
      tone: "danger",
      onConfirm: async () => {
        const res = await fetch(`/api/media/${asset._id}`, {
          method: "DELETE",
          credentials: "include",
        });
        const data = await parseJsonResponse<{ success?: boolean; error?: string }>(res);
        if (!res.ok || !data?.success) {
          showToast(data?.error || "خطا در حذف فایل", "error");
          return;
        }
        showToast("فایل با موفقیت حذف شد", "success");
        setMediaAssets((prev) => prev.filter((a) => a._id !== asset._id));
      },
    });
  };

  const handleUploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      showToast("حداکثر حجم مجاز تصویر پروفایل ۳ مگابایت است", "error");
      return;
    }
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("read failed"));
        reader.readAsDataURL(file);
      });
      const res = await fetch("/api/media/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ title: `آواتار ${profileName}`, file: base64 }),
      });
      const data = await parseJsonResponse<{ success?: boolean; url?: string; error?: string }>(res);
      if (res.ok && data?.success && data.url) {
        setProfilePicture(data.url);
        showToast("تصویر آپلود شد؛ برای ذخیره نهایی دکمه بروزرسانی پروفایل را بزنید", "info");
      } else {
        showToast(data?.error || "خطا در آپلود تصویر", "error");
      }
    } catch {
      showToast("خطا در خواندن فایل تصویر", "error");
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword && newPassword !== confirmPassword) {
      showToast("تکرار رمز عبور جدید مطابقت ندارد", "error");
      return;
    }
    if (newPassword && !oldPassword) {
      showToast("برای تغییر رمز عبور، وارد کردن رمز فعلی الزامی است", "error");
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
      const data = await parseJsonResponse<{ success?: boolean; user?: IUser; error?: string; message?: string }>(res);
      if (!res.ok || !data?.success) {
        showToast(data?.error || "خطا در بروزرسانی پروفایل", "error");
        return;
      }
      if (data.user && onUpdateCurrentUser) {
        onUpdateCurrentUser(data.user);
      }
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast(data.message || "پروفایل با موفقیت بروزرسانی شد", "success");
      await onRefreshData();
    } catch {
      showToast("خطا در ارتباط با سرور", "error");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    const res = await fetch("/api/notifications/read-all", {
      method: "POST",
      credentials: "include",
    });
    if (res.ok) {
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      showToast("تمامی اعلان‌ها به عنوان خوانده‌شده علامت‌گذاری شدند", "success");
    }
  };

  const handleMarkNotificationRead = async (id?: string) => {
    if (!id) return;
    await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ notificationId: id }),
    });
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
  };

  const navItems: { id: AuthorTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    { id: "overview", label: "نمای کلی نویسنده", icon: LayoutDashboard },
    { id: "posts", label: "مقالات من", icon: FileText, badge: stats.needsAction > 0 ? stats.needsAction : undefined },
    { id: "editor", label: editingPost ? "ویرایش مقاله" : "نگارش مقاله جدید", icon: PlusCircle },
    { id: "media", label: "کتابخانه رسانه", icon: FolderOpen },
    { id: "profile", label: "اعلان‌ها و پروفایل", icon: Bell, badge: unreadNotificationsCount > 0 ? unreadNotificationsCount : undefined },
  ];

  const statusTabs: { key: string; label: string; count: number }[] = [
    { key: "all", label: "همه", count: authorPosts.length },
    { key: "revision_required", label: "نیازمند اصلاح", count: authorPosts.filter((p) => p.status === "revision_required").length },
    { key: "pending", label: "در صف بازبینی", count: authorPosts.filter((p) => p.status === "pending").length },
    { key: "draft", label: "پیش‌نویس", count: authorPosts.filter((p) => p.status === "draft").length },
    { key: "approved", label: "تاییدشده", count: authorPosts.filter((p) => p.status === "approved").length },
    { key: "published", label: "منتشرشده", count: authorPosts.filter((p) => p.status === "published").length },
    { key: "rejected", label: "ردشده", count: authorPosts.filter((p) => p.status === "rejected").length },
  ];

  const resolvedAvatar = resolveAuthorAvatar(currentUser.profilePicture);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex font-sans" dir="rtl">
      {/* Mobile Sidebar Backdrop */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 right-0 h-screen w-72 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 z-50 flex flex-col justify-between transition-transform duration-200 shrink-0 ${
          isMobileSidebarOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-5 space-y-6 overflow-y-auto">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center font-black shrink-0">
                د
              </div>
              <div className="min-w-0">
                <h1 className="font-black text-sm text-slate-900 dark:text-white truncate">{settings.siteName}</h1>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">میز کار نویسندگان علمی</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
            <img
              src={resolvedAvatar}
              alt={currentUser.name}
              className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">{currentUser.name}</p>
              <RoleLabel role={currentUser.role} />
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenCreateEditor}
            className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>نگارش مقاله جدید</span>
          </button>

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
                    setIsMobileSidebarOpen(false);
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    isActive
                      ? "bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800/70"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 border border-transparent"
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold tabular-nums bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 shrink-0">
                      {item.badge.toLocaleString("fa-IR")}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          {onSwitchToAdmin && (
            <button
              type="button"
              onClick={onSwitchToAdmin}
              className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Shield className="w-4 h-4 text-teal-600" />
              <span>ورود به مرکز مدیریت کل</span>
            </button>
          )}
          <div className="flex items-center gap-2">
            {onGoHome && (
              <button
                type="button"
                onClick={onGoHome}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>صفحه اصلی</span>
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="flex-1 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/50 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Topbar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
              aria-label="منو"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onSwitchToAdmin && (
              <button
                type="button"
                onClick={onSwitchToAdmin}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5 text-teal-600" />
                <span>پنل مدیریت</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="اعلان‌ها"
            >
              <Bell className="w-4 h-4" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1.5 -left-1.5 min-w-4 h-4 px-1 rounded-md bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>
            {onToggleDarkMode && (
              <button
                type="button"
                onClick={onToggleDarkMode}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title={isDarkMode ? "حالت روشن" : "حالت تاریک"}
              >
                {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>
            )}
            {onGoHome && (
              <button
                type="button"
                onClick={onGoHome}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>مشاهده سایت</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleOpenCreateEditor}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold whitespace-nowrap cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span className="hidden sm:inline">مقاله جدید</span>
            </button>
          </div>
        </header>

        {/* Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* TAB 1: OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <StatCard
                  title="مقالات منتشرشده"
                  value={stats.published}
                  subtitle={`مجموع بازدید: ${stats.totalViews.toLocaleString("fa-IR")}`}
                  icon={CheckCircle2}
                  tone="teal"
                  onClick={() => {
                    setStatusFilter("published");
                    setActiveTab("posts");
                  }}
                />
                <StatCard
                  title="در صف بازبینی علمی"
                  value={stats.pending}
                  subtitle="منتظر تایید یا انتشار دبیر"
                  icon={Clock}
                  tone="sky"
                  onClick={() => {
                    setStatusFilter("pending");
                    setActiveTab("posts");
                  }}
                />
                <StatCard
                  title="نیازمند اصلاح / بازگشت"
                  value={stats.needsAction}
                  subtitle="نیاز به ویرایش و ارسال مجدد"
                  icon={AlertTriangle}
                  tone={stats.needsAction > 0 ? "amber" : "slate"}
                  onClick={() => {
                    setStatusFilter("revision_required");
                    setActiveTab("posts");
                  }}
                />
                <StatCard
                  title="پیش‌نویس‌های ذخیره"
                  value={stats.drafts}
                  subtitle="آماده تکمیل در ویرایشگر"
                  icon={FileText}
                  tone="slate"
                  onClick={() => {
                    setStatusFilter("draft");
                    setActiveTab("posts");
                  }}
                />
              </div>

              {/* Editorial Feedback Queue */}
              {feedbackPosts.length > 0 && (
                <section className="bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <div>
                        <h3 className="text-sm font-black text-slate-900 dark:text-white">
                          صف بازخورد تحریریه ({feedbackPosts.length.toLocaleString("fa-IR")} مورد)
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          مقالات زیر توسط دبیر علمی بازبینی شده‌اند و برای انتشار نیازمند اصلاح هستند.
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {feedbackPosts.map((post) => (
                      <div
                        key={post._id}
                        className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/50 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge status={post.status} />
                            <h4 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{post.title}</h4>
                          </div>
                          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                            <span className="font-bold text-amber-700 dark:text-amber-300">یادداشت داوری: </span>
                            {post.revisionNote || post.rejectionReason || "لطفاً متن و منابع مقاله را مجدداً بررسی کنید."}
                          </p>
                          {post.reviewedBy && (
                            <p className="text-[11px] text-slate-400">
                              بررسی‌کننده: {post.reviewedBy}
                              {post.reviewedAt ? ` • ${new Date(post.reviewedAt).toLocaleDateString("fa-IR")}` : ""}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenEditEditor(post)}
                          className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          اصلاح و ارسال مجدد
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Posts */}
                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-slate-900 dark:text-white">آخرین مقالات من</h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab("posts")}
                      className="text-xs font-bold text-teal-600 hover:text-teal-700 cursor-pointer"
                    >
                      مشاهده همه
                    </button>
                  </div>
                  {authorPosts.length === 0 ? (
                    <EmptyState
                      title="هنوز مقاله‌ای ثبت نکرده‌اید"
                      description="اولین مقاله تخصصی خود را در ویرایشگر بالینی دنتالفای بنویسید."
                      action={
                        <button
                          type="button"
                          onClick={handleOpenCreateEditor}
                          className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                        >
                          شروع نگارش
                        </button>
                      }
                    />
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {authorPosts.slice(0, 5).map((p) => (
                        <div key={p._id} className="py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">{p.title}</p>
                            <div className="flex items-center gap-2 text-[11px] text-slate-400">
                              <StatusBadge status={p.status} />
                              <span className="tabular-nums">{(p.views || 0).toLocaleString("fa-IR")} بازدید</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleOpenEditEditor(p)}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold shrink-0 cursor-pointer"
                          >
                            ویرایش
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Recent Notifications */}
                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-slate-900 dark:text-white">اعلان‌های تحریریه</h3>
                    {unreadNotificationsCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllNotificationsRead}
                        className="text-xs font-bold text-teal-600 hover:text-teal-700 cursor-pointer"
                      >
                        خواندن همه
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <EmptyState title="اعلانی وجود ندارد" description="پیام‌های تایید انتشار یا درخواست اصلاح مقالات در اینجا نمایش داده می‌شوند." icon={Bell} />
                  ) : (
                    <div className="space-y-2.5">
                      {notifications.slice(0, 5).map((n, idx) => (
                        <div
                          key={n._id || idx}
                          onClick={() => handleMarkNotificationRead(n._id)}
                          className={`p-3 rounded-xl border text-xs space-y-1 cursor-pointer transition-colors ${
                            n.isRead
                              ? "bg-slate-50/50 dark:bg-slate-800/30 border-slate-200 dark:border-slate-800 text-slate-500"
                              : "bg-teal-50/60 dark:bg-teal-950/30 border-teal-200 dark:border-teal-800 text-slate-800 dark:text-slate-100"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold">{n.title}</span>
                            {n.createdAt && (
                              <span className="text-[10px] text-slate-400 tabular-nums">
                                {new Date(n.createdAt).toLocaleDateString("fa-IR")}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] leading-relaxed">{n.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}

          {/* TAB 2: MY POSTS */}
          {activeTab === "posts" && (
            <div className="space-y-5">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="جستجو در عنوان، خلاصه یا دسته‌بندی مقالات..."
                      className="w-full pr-10 pl-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:border-teal-500"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={fetchAuthorWorkspace}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoadingPosts ? "animate-spin" : ""}`} />
                      <span>بروزرسانی</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenCreateEditor}
                      className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>مقاله جدید</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {statusTabs.map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStatusFilter(tab.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer border transition-colors ${
                        statusFilter === tab.key
                          ? "bg-teal-600 text-white border-teal-600"
                          : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span className="tabular-nums opacity-80">({tab.count.toLocaleString("fa-IR")})</span>
                    </button>
                  ))}
                </div>
              </div>

              {paginatedPosts.length === 0 ? (
                <EmptyState
                  title="مقاله‌ای با این فیلتر یافت نشد"
                  description="فیلتر وضعیت یا عبارت جستجو را تغییر دهید یا مقاله جدیدی بنویسید."
                />
              ) : (
                <div className="space-y-3">
                  {paginatedPosts.map((post) => {
                    const thumb = resolveClinicalImage(post.coverImage);
                    const feedbackText = post.revisionNote || post.rejectionReason;
                    return (
                      <div
                        key={post._id}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <img
                            src={thumb}
                            alt={post.title}
                            className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                          <div className="min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <StatusBadge status={post.status} />
                              {post.category && (
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                  {post.category}
                                </span>
                              )}
                              {post.course && typeof post.course === "object" && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 dark:text-sky-300">
                                  <BookOpen className="w-3 h-3" />
                                  {post.course.title}
                                </span>
                              )}
                            </div>
                            <h4 className="text-sm font-black text-slate-900 dark:text-white truncate">{post.title}</h4>
                            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 tabular-nums">
                              <span>بازدید: {(post.views || 0).toLocaleString("fa-IR")}</span>
                              <span>آخرین ویرایش: {new Date(post.updatedAt || post.createdAt).toLocaleDateString("fa-IR")}</span>
                            </div>
                            {feedbackText && (
                              <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1.5 rounded-lg border border-amber-200 dark:border-amber-800/50">
                                بازخورد تحریریه: {feedbackText}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          <button
                            type="button"
                            onClick={() => setPreviewPost(post)}
                            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>پیش‌نمایش</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditEditor(post)}
                            className="px-3 py-2 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 hover:bg-teal-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>ویرایش</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePost(post)}
                            className="p-2 rounded-xl border border-rose-200 dark:border-rose-900/50 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                            title="حذف مقاله"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  <PaginationBar
                    page={postsPage}
                    totalItems={filteredPosts.length}
                    pageSize={POSTS_PER_PAGE}
                    onPageChange={setPostsPage}
                  />
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ARTICLE EDITOR */}
          {activeTab === "editor" && (
            <ArticleEditor
              currentUser={currentUser}
              initialPost={editingPost}
              courses={allCourses}
              categories={allCategories}
              canPublishDirect={canPublishDirect}
              onCancel={() => {
                setEditingPost(null);
                setActiveTab("posts");
              }}
              onSaved={async () => {
                await fetchAuthorWorkspace();
                await onRefreshData();
                setEditingPost(null);
                setActiveTab("posts");
              }}
              onRefreshCourses={fetchAuthorWorkspace}
              onNotify={(msg, type) => showToast(msg, type || "success")}
            />
          )}

          {/* TAB 4: MEDIA LIBRARY */}
          {activeTab === "media" && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-black text-slate-900 dark:text-white">آپلود تصویر یا فایل PDF جدید</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      فایل‌های بارگذاری‌شده بلافاصله در ویرایشگر مقالات در دسترس خواهند بود.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={mediaTitleInput}
                      onChange={(e) => setMediaTitleInput(e.target.value)}
                      placeholder="عنوان فایل (اختیاری)"
                      className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs w-48"
                    />
                    <label className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-extrabold flex items-center gap-2 cursor-pointer">
                      <Upload className="w-4 h-4" />
                      <span>{isUploadingMedia ? "در حال آپلود..." : "انتخاب و آپلود فایل"}</span>
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        className="hidden"
                        disabled={isUploadingMedia}
                        onChange={handleMediaFileUpload}
                      />
                    </label>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={mediaSearch}
                      onChange={(e) => setMediaSearch(e.target.value)}
                      placeholder="جستجو در کتابخانه رسانه..."
                      className="w-full pr-9 pl-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    />
                  </div>
                  <div className="flex gap-1.5">
                    {[
                      { id: "all", label: "همه" },
                      { id: "image", label: "تصاویر" },
                      { id: "raw", label: "اسناد PDF" },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setMediaTypeFilter(f.id as "all" | "image" | "raw")}
                        className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer border ${
                          mediaTypeFilter === f.id
                            ? "bg-teal-600 text-white border-teal-600"
                            : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {filteredMedia.length === 0 ? (
                <EmptyState title="فایلی در کتابخانه یافت نشد" description="تصاویر کلینیکی یا فایل‌های PDF خود را برای استفاده در مقالات آپلود کنید." icon={FolderOpen} />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredMedia.map((asset) => {
                    const isOwner = String(asset.uploadedById || "") === userId || isAdmin;
                    const safeAssetUrl = sanitizeClientUrl(asset.url, { allowDataImage: true, allowDataPdf: true });
                    return (
                      <div
                        key={asset._id}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between"
                      >
                        <div className="h-36 bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden">
                          {asset.resourceType === "image" && safeAssetUrl ? (
                            <img src={safeAssetUrl} alt={asset.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="flex flex-col items-center gap-2 text-slate-400">
                              <FileIcon className="w-8 h-8 text-teal-600" />
                              <span className="text-[11px] font-bold">سند PDF</span>
                            </div>
                          )}
                        </div>
                        <div className="p-3.5 space-y-3">
                          <div className="space-y-1">
                            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white truncate">{asset.title}</h4>
                            <p className="text-[11px] text-slate-400 flex items-center justify-between">
                              <span>{asset.uploadedBy}</span>
                              <span className="tabular-nums">{asset.sizeLabel}</span>
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(asset.url);
                                setCopiedMediaId(asset._id);
                                showToast("نشانی فایل کپی شد", "info");
                                setTimeout(() => setCopiedMediaId(null), 2000);
                              }}
                              className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                            >
                              {copiedMediaId === asset._id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                              <span>کپی لینک</span>
                            </button>
                            {isOwner && (
                              <button
                                type="button"
                                onClick={() => handleDeleteMedia(asset)}
                                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 cursor-pointer"
                                title="حذف فایل"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: NOTIFICATIONS & PROFILE */}
          {activeTab === "profile" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Notifications Column */}
              <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 h-fit">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">صندوق اعلان‌ها</h3>
                  {unreadNotificationsCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllNotificationsRead}
                      className="text-xs font-bold text-teal-600 hover:text-teal-700 cursor-pointer"
                    >
                      علامت‌گذاری همه به عنوان خوانده‌شده
                    </button>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <EmptyState title="پیامی ثبت نشده است" description="اعلان‌های سیستم و بازخورد مقالات در اینجا نمایش داده می‌شود." icon={Bell} />
                ) : (
                  <div className="space-y-2.5 max-h-[540px] overflow-y-auto">
                    {notifications.map((n, idx) => (
                      <div
                        key={n._id || idx}
                        onClick={() => handleMarkNotificationRead(n._id)}
                        className={`p-3.5 rounded-xl border text-xs space-y-1.5 cursor-pointer ${
                          n.isRead
                            ? "bg-slate-50/70 dark:bg-slate-800/30 border-slate-200 dark:border-slate-800 text-slate-500"
                            : "bg-teal-50/70 dark:bg-teal-950/30 border-teal-200 dark:border-teal-800 text-slate-900 dark:text-slate-100"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold">{n.title}</span>
                          {!n.isRead && <span className="text-[10px] font-bold text-teal-700 dark:text-teal-300">جدید</span>}
                        </div>
                        <p className="text-[11px] leading-relaxed">{n.content}</p>
                        {n.createdAt && (
                          <span className="text-[10px] text-slate-400 block tabular-nums">
                            {new Date(n.createdAt).toLocaleDateString("fa-IR")}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Profile Form Column */}
              <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
                <div className="flex items-center gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <img
                    src={resolveAuthorAvatar(profilePicture)}
                    alt={profileName}
                    className="w-16 h-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
                  />
                  <div className="space-y-2">
                    <h3 className="text-sm font-black text-slate-900 dark:text-white">اطلاعات عمومی نویسنده و پروفایل</h3>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-xs font-bold cursor-pointer">
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>آپلود تصویر پروفایل جدید</span>
                      <input type="file" accept="image/*" className="hidden" onChange={handleUploadAvatar} />
                    </label>
                  </div>
                </div>

                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">نام و نام خانوادگی</label>
                      <input
                        type="text"
                        required
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">تخصص بالینی</label>
                      <input
                        type="text"
                        value={profileSpecialty}
                        onChange={(e) => setProfileSpecialty(e.target.value)}
                        placeholder="مثال: متخصص دندانپزشکی ترمیمی و زیبایی"
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">ایمیل</label>
                      <input
                        type="email"
                        required
                        value={profileEmail}
                        onChange={(e) => setProfileEmail(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-left"
                        dir="ltr"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">جنسیت</label>
                      <select
                        value={profileGender}
                        onChange={(e) => setProfileGender(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                      >
                        <option value="">نامشخص</option>
                        <option value="male">آقا</option>
                        <option value="female">خانم</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">بیوگرافی علمی (نمایش در صفحه مقالات و اساتید)</label>
                    <textarea
                      rows={3}
                      value={profileBio}
                      onChange={(e) => setProfileBio(e.target.value)}
                      placeholder="سوابق تحصیلی، پژوهشی و بالینی خود را بنویسید..."
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">لینک مستقیم تصویر پروفایل</label>
                    <input
                      type="text"
                      value={profilePicture}
                      onChange={(e) => setProfilePicture(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-left"
                      dir="ltr"
                    />
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <h4 className="text-xs font-black text-slate-700 dark:text-slate-300">تغییر رمز عبور (اختیاری)</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={isSavingProfile}
                      className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-50"
                    >
                      {isSavingProfile ? "در حال ذخیره..." : "ذخیره تغییرات پروفایل"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Article Preview Modal */}
      {previewPost && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <StatusBadge status={previewPost.status} />
                <h3 className="text-sm font-black text-slate-900 dark:text-white truncate">{previewPost.title}</h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const target = previewPost;
                    setPreviewPost(null);
                    handleOpenEditEditor(target);
                  }}
                  className="px-3 py-1.5 bg-teal-600 text-white rounded-lg text-xs font-bold cursor-pointer"
                >
                  ویرایش
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewPost(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="p-5 sm:p-7 overflow-y-auto space-y-5">
              {previewPost.summary && (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl leading-relaxed">
                  {previewPost.summary}
                </p>
              )}
              <div className="space-y-4">
                {(previewPost.content || []).map((block, idx) => {
                  if (block.type === "heading") {
                    const val = typeof block.value === "object" ? block.value : { text: block.value, level: "h2" };
                    return (
                      <h3 key={block.id || idx} className="text-base font-black text-slate-900 dark:text-white border-r-4 border-teal-600 pr-3">
                        {val?.text || ""}
                      </h3>
                    );
                  }
                  if (block.type === "text") {
                    const txt = typeof block.value === "object" ? block.value?.text : block.value;
                    return <p key={block.id || idx} className="text-sm leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-line">{txt}</p>;
                  }
                  if (block.type === "html") {
                    const code = typeof block.value === "object" ? block.value?.code : block.value;
                    return <ClinicalHtmlRenderer key={block.id || idx} htmlCode={String(code || "")} />;
                  }
                  if (block.type === "code") {
                    const code = typeof block.value === "object" ? block.value?.code : block.value;
                    return (
                      <pre key={block.id || idx} dir="ltr" className="p-4 rounded-xl bg-slate-950 text-emerald-300 text-xs font-mono overflow-x-auto">
                        <code>{String(code || "")}</code>
                      </pre>
                    );
                  }
                  if (block.type === "quote") {
                    const val = typeof block.value === "object" ? block.value : { text: block.value, author: "" };
                    return (
                      <blockquote key={block.id || idx} className="p-4 bg-teal-50 dark:bg-teal-950/30 border-r-4 border-teal-600 rounded-xl text-xs leading-relaxed">
                        {val?.text}
                      </blockquote>
                    );
                  }
                  if (block.type === "list") {
                    const items = Array.isArray(block.value?.items) ? block.value.items : Array.isArray(block.value) ? block.value : [];
                    return (
                      <ul key={block.id || idx} className="list-disc pr-5 space-y-1 text-sm text-slate-700 dark:text-slate-200">
                        {items.map((it: string, i: number) => (
                          <li key={i}>{it}</li>
                        ))}
                      </ul>
                    );
                  }
                  if (block.type === "image") {
                    const src = sanitizeClientUrl(typeof block.value === "object" ? block.value?.url : block.value, { allowDataImage: true });
                    return src ? <img key={block.id || idx} src={src} alt="تصویر مقاله" className="rounded-xl max-h-80 object-contain mx-auto" /> : null;
                  }
                  if (block.type === "pdf") {
                    const href = sanitizeClientUrl(typeof block.value === "object" ? block.value?.url : block.value, { allowDataPdf: true });
                    return href ? (
                      <a key={block.id || idx} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-xs font-bold text-teal-600">
                        <ExternalLink className="w-4 h-4" /> مشاهده پیوست PDF
                      </a>
                    ) : null;
                  }
                  return null;
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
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
