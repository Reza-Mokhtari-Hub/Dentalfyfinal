import React, { useState, useEffect, useMemo } from "react";
import {
  Shield,
  LayoutDashboard,
  FileText,
  BookOpen,
  Users,
  FolderTree,
  MessageSquare,
  FolderOpen,
  UserCheck,
  Settings,
  User,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
  Home,
  PenTool,
  PlusCircle,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Edit3,
  Trash2,
  Eye,
  Key,
  Lock,
  Unlock,
  Activity,
  Download,
  RefreshCw,
  Copy,
  Check,
  Sparkles,
  Upload,
  Send,
  Star,
  HelpCircle,
  Clock,
  SlidersHorizontal,
  BarChart3,
  File as FileIcon,
} from "lucide-react";
import {
  IUser,
  ICourse,
  ICourseChapter,
  IPost,
  ISiteSettings,
  IAccountRequest,
  ILibraryDoc,
  IMediaAsset,
  IComment,
  IFAQ,
  IReview,
  IQna,
  ICategory,
  IApiToken,
  IAuditLog,
  IQuizQuestion,
} from "../types";
import { ArticleEditor } from "./ArticleEditor";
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
import { resolveAuthorAvatar, resolveCourseThumbnail, resolveClinicalImage } from "../utils/mediaAssets";

export interface AdminDashboardProps {
  currentUser: IUser;
  settings: ISiteSettings;
  courses: ICourse[];
  posts: IPost[];
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
  onGoHome?: () => void;
  onSwitchToAuthor?: () => void;
  onLogout: () => void;
  onRefreshData: () => Promise<void> | void;
  onUpdateCurrentUser?: (user: Partial<IUser>) => void;
}

type AdminTab =
  | "overview"
  | "posts"
  | "courses"
  | "users"
  | "categories"
  | "moderation"
  | "mediaAndLibrary"
  | "requests"
  | "settings"
  | "profile";

interface AnalyticsData {
  viewsData: { name: string; views: number }[];
  monthlySignups: { month: string; count: number }[];
  postStatusCounts: Record<string, number>;
  categoryDistribution: { name: string; count: number }[];
  counters: {
    totalStudents: number;
    totalUsers: number;
    totalCourses: number;
    totalPosts: number;
    publishedPosts: number;
    pendingPosts: number;
    revisionPosts: number;
    totalReviews: number;
    totalQuizAttempts: number;
    totalEnrollments: number;
    pendingComments: number;
    pendingReviews: number;
    pendingAccountRequests: number;
  };
}

interface IntegrationStatus {
  emailConfigured: boolean;
  gmailUserMasked: string;
  cloudinaryConfigured: boolean;
  geminiConfigured: boolean;
}

const AVAILABLE_PERMISSIONS = [
  { key: "posts:create", label: "نگارش و ایجاد مقالات علمی جدید", group: "مقالات" },
  { key: "posts:publish", label: "انتشار و داوری نهایی مقالات", group: "مقالات" },
  { key: "posts:edit_all", label: "ویرایش و بازبینی مقالات تمامی نویسندگان", group: "مقالات" },
  { key: "posts:delete", label: "حذف مقالات علمی از سیستم", group: "مقالات" },
  { key: "courses:manage", label: "مدیریت سرفصل‌ها، دروس و آزمون‌ها", group: "دروس" },
  { key: "comments:manage", label: "تایید، پاسخ و مدیریت دیدگاه‌ها و پرسش‌ها", group: "دیدگاه‌ها" },
  { key: "users:manage", label: "مدیریت کاربران، نقش‌ها و درخواست‌ها", group: "کاربران" },
  { key: "settings:manage", label: "تنظیمات عمومی سامانه، کتابخانه و قوانین", group: "سیستم" },
];

export function AdminDashboard({
  currentUser,
  settings,
  courses,
  posts,
  isDarkMode = false,
  onToggleDarkMode,
  onGoHome,
  onSwitchToAuthor,
  onLogout,
  onRefreshData,
  onUpdateCurrentUser,
}: AdminDashboardProps) {
  const isAdmin = currentUser.role === "admin";
  const userPerms = Array.isArray(currentUser.permissions) ? currentUser.permissions : [];
  const hasPerm = (perm: string) => isAdmin || userPerms.includes(perm);
  const canPublish = hasPerm("posts:publish");
  const canEditAllPosts = hasPerm("posts:edit_all") || currentUser.role === "editor";
  const canDeletePosts = hasPerm("posts:delete");
  const canManageCourses = hasPerm("courses:manage");
  const canManageComments = hasPerm("comments:manage") || currentUser.role === "editor";
  const canManageUsers = hasPerm("users:manage");
  const canManageSettings = hasPerm("settings:manage");
  const canModeratePosts = canPublish || canEditAllPosts;

  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Core Lists
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [allPosts, setAllPosts] = useState<IPost[]>(posts);
  const [allCourses, setAllCourses] = useState<ICourse[]>(courses);
  const [allUsers, setAllUsers] = useState<IUser[]>([]);
  const [allCategories, setAllCategories] = useState<ICategory[]>([]);
  const [allComments, setAllComments] = useState<IComment[]>([]);
  const [allReviews, setAllReviews] = useState<IReview[]>([]);
  const [allQnas, setAllQnas] = useState<IQna[]>([]);
  const [allRequests, setAllRequests] = useState<IAccountRequest[]>([]);
  const [resetRequests, setResetRequests] = useState<IUser[]>([]);
  const [allLibraryDocs, setAllLibraryDocs] = useState<ILibraryDoc[]>([]);
  const [allFaqs, setAllFaqs] = useState<IFAQ[]>([]);
  const [mediaAssets, setMediaAssets] = useState<IMediaAsset[]>([]);
  const [auditLogs, setAuditLogs] = useState<IAuditLog[]>([]);
  const [automationTokens, setAutomationTokens] = useState<IApiToken[]>([]);
  const [integrationStatus, setIntegrationStatus] = useState<IntegrationStatus | null>(null);

  // Post management & Editor states
  const [isEditingPost, setIsEditingPost] = useState(false);
  const [editingPost, setEditingPost] = useState<IPost | null>(null);
  const [postSearch, setPostSearch] = useState("");
  const [postStatusFilter, setPostStatusFilter] = useState("all");
  const [postAuthorFilter, setPostAuthorFilter] = useState("all");
  const [postsPage, setPostsPage] = useState(1);

  // Editorial Feedback Modal (Request Revision / Reject)
  const [editorialModal, setEditorialModal] = useState<{
    post: IPost;
    action: "request_revision" | "reject";
    reason: string;
  } | null>(null);

  // Course Builder states
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courseTitle, setCourseTitle] = useState("");
  const [courseDesc, setCourseDesc] = useState("");
  const [courseCategory, setCourseCategory] = useState("");
  const [courseInstructor, setCourseInstructor] = useState("");
  const [courseStatus, setCourseStatus] = useState<"published" | "draft">("published");
  const [courseVisibility, setCourseVisibility] = useState<"public" | "students_only">("public");
  const [courseThumbnail, setCourseThumbnail] = useState("");
  const [courseSyllabus, setCourseSyllabus] = useState<string[]>([]);
  const [syllabusInput, setSyllabusInput] = useState("");
  const [courseObjectives, setCourseObjectives] = useState<string[]>([]);
  const [objectiveInput, setObjectiveInput] = useState("");
  const [courseChapters, setCourseChapters] = useState<ICourseChapter[]>([]);
  const [newChapterTitle, setNewChapterTitle] = useState("");
  const [newChapterDesc, setNewChapterDesc] = useState("");
  const [isSavingCourse, setIsSavingCourse] = useState(false);

  // Quiz Manager Modal states
  const [quizModalCourse, setQuizModalCourse] = useState<ICourse | null>(null);
  const [quizModalTab, setQuizModalTab] = useState<"editor" | "stats">("editor");
  const [quizTitle, setQuizTitle] = useState("");
  const [quizIsAvailable, setQuizIsAvailable] = useState(true);
  const [quizPassingPct, setQuizPassingPct] = useState(70);
  const [quizQuestions, setQuizQuestions] = useState<IQuizQuestion[]>([]);
  const [quizStats, setQuizStats] = useState<{
    totalAttempts: number;
    passedCount: number;
    passRate: number;
    averageScore: number;
    recentAttempts: any[];
  } | null>(null);
  const [isQuizBusy, setIsQuizBusy] = useState(false);

  // User Management states
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("all");
  const [userStatusFilter, setUserStatusFilter] = useState("all");
  const [usersPage, setUsersPage] = useState(1);
  const [roleModalUser, setRoleModalUser] = useState<IUser | null>(null);
  const [targetRole, setTargetRole] = useState<"admin" | "editor" | "author" | "student">("author");
  const [targetPermissions, setTargetPermissions] = useState<string[]>([]);
  const [passwordModalUser, setPasswordModalUser] = useState<IUser | null>(null);
  const [tempPasswordInput, setTempPasswordInput] = useState("");
  const [activityDrawerData, setActivityDrawerData] = useState<any | null>(null);

  // Category states
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catParent, setCatParent] = useState("");

  // Moderation sub-tab & replies
  const [modSubTab, setModSubTab] = useState<"comments" | "reviews" | "qna">("comments");
  const [replyingCommentId, setReplyingCommentId] = useState<string | null>(null);
  const [commentReplyText, setCommentReplyText] = useState("");
  const [answeringQnaId, setAnsweringQnaId] = useState<string | null>(null);
  const [qnaAnswerText, setQnaAnswerText] = useState("");

  // Media, Library & FAQs sub-tab
  const [resourceSubTab, setResourceSubTab] = useState<"media" | "library" | "faqs">("media");
  const [mediaTitleInput, setMediaTitleInput] = useState("");
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [libTitle, setLibTitle] = useState("");
  const [libFile, setLibFile] = useState("");
  const [libSize, setLibSize] = useState("1.0 MB");
  const [faqQuestion, setFaqQuestion] = useState("");
  const [faqAnswer, setFaqAnswer] = useState("");

  // Requests modal states
  const [reqActionModal, setReqActionModal] = useState<{
    req: IAccountRequest;
    action: "approve" | "reject";
    message: string;
  } | null>(null);
  const [resetResultModal, setResetResultModal] = useState<{ name: string; email: string; password: string } | null>(null);

  // Settings, Broadcast, Tokens, Audit states
  const [siteNameInput, setSiteNameInput] = useState(settings.siteName || "");
  const [heroTextInput, setHeroTextInput] = useState(settings.heroText || "");
  const [contactEmailInput, setContactEmailInput] = useState(settings.contactEmail || "");
  const [adminEmailInput, setAdminEmailInput] = useState(settings.adminEmail || "");
  const [contactPhoneInput, setContactPhoneInput] = useState(settings.contactPhone || "");
  const [addressInput, setAddressInput] = useState(settings.address || "");
  const [footerTextInput, setFooterTextInput] = useState(settings.footerText || "");
  const [primaryColor, setPrimaryColor] = useState(settings.colorTheme?.primary || "#14b8a6");
  const [secondaryColor, setSecondaryColor] = useState(settings.colorTheme?.secondary || "#0d9488");
  const [clinicalBlue, setClinicalBlue] = useState(settings.colorTheme?.clinicalBlue || "#0284c7");
  const [adminNewPwd, setAdminNewPwd] = useState("");
  const [adminRecoveryCodeInput, setAdminRecoveryCodeInput] = useState("");
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastContent, setBroadcastContent] = useState("");
  const [broadcastRole, setBroadcastRole] = useState("");
  const [newTokenName, setNewTokenName] = useState("AI Content Pipeline Bot");
  const [newTokenDays, setNewTokenDays] = useState("90");
  const [createdTokenPlain, setCreatedTokenPlain] = useState<string | null>(null);
  const [auditSearch, setAuditSearch] = useState("");
  const [auditPage, setAuditPage] = useState(1);

  // Admin Profile states
  const [profileName, setProfileName] = useState(currentUser.name || "");
  const [profileEmail, setProfileEmail] = useState(currentUser.email || "");
  const [profileSpecialty, setProfileSpecialty] = useState(currentUser.specialty || "");
  const [profileBio, setProfileBio] = useState(currentUser.bio || "");
  const [profileGender, setProfileGender] = useState<string>(currentUser.gender || "");
  const [profilePicture, setProfilePicture] = useState(currentUser.profilePicture || "");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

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
    setSiteNameInput(settings.siteName || "");
    setHeroTextInput(settings.heroText || "");
    setContactEmailInput(settings.contactEmail || "");
    setAdminEmailInput(settings.adminEmail || "");
    setContactPhoneInput(settings.contactPhone || "");
    setAddressInput(settings.address || "");
    setFooterTextInput(settings.footerText || "");
    setPrimaryColor(settings.colorTheme?.primary || "#14b8a6");
    setSecondaryColor(settings.colorTheme?.secondary || "#0d9488");
    setClinicalBlue(settings.colorTheme?.clinicalBlue || "#0284c7");
  }, [settings]);

  const fetchAllAdminData = async () => {
    try {
      const requests: Promise<void>[] = [];

      requests.push(
        fetch("/api/analytics", { credentials: "include" }).then(async (r) => {
          if (r.ok) {
            const d = await parseJsonResponse<AnalyticsData>(r);
            if (d) setAnalytics(d);
          }
        })
      );

      const postEndpoint = canEditAllPosts ? "/api/posts?role=admin" : `/api/posts?authorId=${currentUser.id || currentUser._id}`;
      requests.push(
        fetch(postEndpoint, { credentials: "include" }).then(async (r) => {
          if (r.ok) {
            const d = await parseJsonResponse<IPost[]>(r);
            if (Array.isArray(d)) setAllPosts(d);
          }
        })
      );

      requests.push(
        fetch("/api/courses", { credentials: "include" }).then(async (r) => {
          if (r.ok) {
            const d = await parseJsonResponse<ICourse[]>(r);
            if (Array.isArray(d)) setAllCourses(d);
          }
        }),
        fetch("/api/categories", { credentials: "include" }).then(async (r) => {
          if (r.ok) {
            const d = await parseJsonResponse<ICategory[]>(r);
            if (Array.isArray(d)) setAllCategories(d);
          }
        }),
        fetch("/api/library", { credentials: "include" }).then(async (r) => {
          if (r.ok) {
            const d = await parseJsonResponse<ILibraryDoc[]>(r);
            if (Array.isArray(d)) setAllLibraryDocs(d);
          }
        }),
        fetch("/api/faqs", { credentials: "include" }).then(async (r) => {
          if (r.ok) {
            const d = await parseJsonResponse<IFAQ[]>(r);
            if (Array.isArray(d)) setAllFaqs(d);
          }
        }),
        fetch("/api/media/list", { credentials: "include" }).then(async (r) => {
          if (r.ok) {
            const d = await parseJsonResponse<IMediaAsset[]>(r);
            if (Array.isArray(d)) setMediaAssets(d);
          }
        })
      );

      if (canManageUsers) {
        requests.push(
          fetch("/api/users", { credentials: "include" }).then(async (r) => {
            if (r.ok) {
              const d = await parseJsonResponse<IUser[]>(r);
              if (Array.isArray(d)) setAllUsers(d);
            }
          }),
          fetch("/api/requests/list", { credentials: "include" }).then(async (r) => {
            if (r.ok) {
              const d = await parseJsonResponse<IAccountRequest[]>(r);
              if (Array.isArray(d)) setAllRequests(d);
            }
          }),
          fetch("/api/auth/reset-requests", { credentials: "include" }).then(async (r) => {
            if (r.ok) {
              const d = await parseJsonResponse<IUser[]>(r);
              if (Array.isArray(d)) setResetRequests(d);
            }
          })
        );
      }

      if (canManageComments || canManageCourses) {
        if (canManageComments) {
          requests.push(
            fetch("/api/comments", { credentials: "include" }).then(async (r) => {
              if (r.ok) {
                const d = await parseJsonResponse<IComment[]>(r);
                if (Array.isArray(d)) setAllComments(d);
              }
            })
          );
        }
        requests.push(
          fetch("/api/reviews/all", { credentials: "include" }).then(async (r) => {
            if (r.ok) {
              const d = await parseJsonResponse<IReview[]>(r);
              if (Array.isArray(d)) setAllReviews(d);
            }
          }),
          fetch("/api/qnas/all", { credentials: "include" }).then(async (r) => {
            if (r.ok) {
              const d = await parseJsonResponse<IQna[]>(r);
              if (Array.isArray(d)) setAllQnas(d);
            }
          })
        );
      }

      if (canManageSettings || canManageUsers) {
        requests.push(
          fetch("/api/audit-logs", { credentials: "include" }).then(async (r) => {
            if (r.ok) {
              const d = await parseJsonResponse<IAuditLog[]>(r);
              if (Array.isArray(d)) setAuditLogs(d);
            }
          })
        );
      }

      if (isAdmin) {
        requests.push(
          fetch("/api/automation/tokens", { credentials: "include" }).then(async (r) => {
            if (r.ok) {
              const d = await parseJsonResponse<IApiToken[]>(r);
              if (Array.isArray(d)) setAutomationTokens(d);
            }
          }),
          fetch("/api/settings/email-status", { credentials: "include" }).then(async (r) => {
            if (r.ok) {
              const d = await parseJsonResponse<IntegrationStatus>(r);
              if (d) setIntegrationStatus(d);
            }
          })
        );
      }

      await Promise.all(requests);
    } catch {
      // Keep UI stable
    }
  };

  useEffect(() => {
    fetchAllAdminData();
  }, [currentUser.id]);

  // Derived counters & filters
  const activeAdminsCount = useMemo(
    () => allUsers.filter((u) => u.role === "admin" && !u.isSuspended).length,
    [allUsers]
  );

  const uniqueAuthorsFromPosts = useMemo(() => {
    const map = new Map<string, string>();
    allPosts.forEach((p) => {
      if (p.author && typeof p.author === "object") {
        const id = String(p.author._id || p.author.id || "");
        if (id) map.set(id, p.author.name || id);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [allPosts]);

  const filteredPosts = useMemo(() => {
    return allPosts.filter((p) => {
      if (postStatusFilter !== "all" && p.status !== postStatusFilter) return false;
      if (postAuthorFilter !== "all") {
        const aid = typeof p.author === "object" ? String(p.author?._id || p.author?.id || "") : String(p.author || "");
        if (aid !== postAuthorFilter) return false;
      }
      if (postSearch.trim()) {
        const q = postSearch.trim().toLowerCase();
        const authorName = typeof p.author === "object" ? p.author?.name || "" : "";
        const hay = `${p.title || ""} ${p.category || ""} ${authorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allPosts, postStatusFilter, postAuthorFilter, postSearch]);

  const paginatedPosts = useMemo(() => {
    const start = (postsPage - 1) * 10;
    return filteredPosts.slice(start, start + 10);
  }, [filteredPosts, postsPage]);

  useEffect(() => setPostsPage(1), [postStatusFilter, postAuthorFilter, postSearch]);

  const filteredUsers = useMemo(() => {
    return allUsers.filter((u) => {
      if (userRoleFilter !== "all" && u.role !== userRoleFilter) return false;
      if (userStatusFilter === "active" && u.isSuspended) return false;
      if (userStatusFilter === "suspended" && !u.isSuspended) return false;
      if (userSearch.trim()) {
        const q = userSearch.trim().toLowerCase();
        if (!`${u.name || ""} ${u.email || ""} ${u.specialty || ""}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [allUsers, userRoleFilter, userStatusFilter, userSearch]);

  const paginatedUsers = useMemo(() => {
    const start = (usersPage - 1) * 10;
    return filteredUsers.slice(start, start + 10);
  }, [filteredUsers, usersPage]);

  useEffect(() => setUsersPage(1), [userRoleFilter, userStatusFilter, userSearch]);

  const filteredAuditLogs = useMemo(() => {
    if (!auditSearch.trim()) return auditLogs;
    const q = auditSearch.trim().toLowerCase();
    return auditLogs.filter((l) =>
      `${l.actorName || ""} ${l.action || ""} ${l.target || ""} ${l.details || ""}`.toLowerCase().includes(q)
    );
  }, [auditLogs, auditSearch]);

  const paginatedAuditLogs = useMemo(() => {
    const start = (auditPage - 1) * 15;
    return filteredAuditLogs.slice(start, start + 15);
  }, [filteredAuditLogs, auditPage]);

  // --- ACTIONS ---
  const handlePostAction = async (
    postId: string,
    action: "publish" | "approve_only" | "unpublish" | "request_revision" | "reject",
    reason = ""
  ) => {
    const res = await fetch("/api/posts/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ postId, action, reason }),
    });
    const data = await parseJsonResponse<{ success?: boolean; error?: string; message?: string }>(res);
    if (!res.ok || !data?.success) {
      showToast(data?.error || "خطا در تغییر وضعیت مقاله", "error");
      return;
    }
    showToast(data.message || "وضعیت مقاله با موفقیت تغییر یافت", "success");
    await fetchAllAdminData();
    await onRefreshData();
  };

  const handleDeletePost = (post: IPost) => {
    setConfirmState({
      title: "حذف دائمی مقاله",
      message: `آیا از حذف مقاله «${post.title}» اطمینان دارید؟`,
      confirmLabel: "حذف مقاله",
      tone: "danger",
      onConfirm: async () => {
        const res = await fetch(`/api/posts/${post._id}`, { method: "DELETE", credentials: "include" });
        const data = await parseJsonResponse<{ success?: boolean; error?: string }>(res);
        if (!res.ok || !data?.success) {
          showToast(data?.error || "خطا در حذف مقاله", "error");
          return;
        }
        showToast("مقاله حذف شد", "success");
        await fetchAllAdminData();
        await onRefreshData();
      },
    });
  };

  // --- COURSE BUILDER ---
  const resetCourseForm = () => {
    setEditingCourseId(null);
    setCourseTitle("");
    setCourseDesc("");
    setCourseCategory("");
    setCourseInstructor("");
    setCourseStatus("published");
    setCourseVisibility("public");
    setCourseThumbnail("");
    setCourseSyllabus([]);
    setSyllabusInput("");
    setCourseObjectives([]);
    setObjectiveInput("");
    setCourseChapters([]);
    setNewChapterTitle("");
    setNewChapterDesc("");
  };

  const loadCourseIntoForm = (c: ICourse) => {
    setEditingCourseId(c._id);
    setCourseTitle(c.title || "");
    setCourseDesc(c.description || "");
    setCourseCategory(c.category || "");
    setCourseInstructor(c.instructorName || "");
    setCourseStatus(c.status === "draft" ? "draft" : "published");
    setCourseVisibility(c.visibility === "students_only" ? "students_only" : "public");
    setCourseThumbnail(c.thumbnail || "");
    setCourseSyllabus(Array.isArray(c.syllabus) ? [...c.syllabus] : []);
    setCourseObjectives(Array.isArray(c.objectives) ? [...c.objectives] : []);
    setCourseChapters(Array.isArray(c.chapters) ? c.chapters.map((ch) => ({ ...ch, lessonPostIds: [...(ch.lessonPostIds || [])] })) : []);
  };

  const handleUploadCourseThumbnail = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const base64 = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.readAsDataURL(file);
    });
    const res = await fetch("/api/media/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ title: `کاور دوره ${courseTitle || "جدید"}`, file: base64 }),
    });
    const data = await parseJsonResponse<{ success?: boolean; url?: string; error?: string }>(res);
    if (res.ok && data?.success && data.url) {
      setCourseThumbnail(data.url);
      showToast("تصویر دوره بارگذاری شد", "success");
    } else {
      showToast(data?.error || "خطا در آپلود تصویر دوره", "error");
    }
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseTitle.trim()) {
      showToast("عنوان دوره الزامی است", "error");
      return;
    }
    setIsSavingCourse(true);
    try {
      const endpoint = editingCourseId ? "/api/courses/update" : "/api/courses/create";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...(editingCourseId ? { courseId: editingCourseId } : {}),
          title: courseTitle.trim(),
          description: courseDesc.trim(),
          category: courseCategory.trim(),
          instructorName: courseInstructor.trim(),
          status: courseStatus,
          visibility: courseVisibility,
          thumbnail: courseThumbnail.trim(),
          syllabus: courseSyllabus,
          objectives: courseObjectives,
          chapters: courseChapters,
        }),
      });
      const data = await parseJsonResponse<{ success?: boolean; error?: string; message?: string }>(res);
      if (!res.ok || !data?.success) {
        showToast(data?.error || "خطا در ذخیره دوره", "error");
        return;
      }
      showToast(data.message || "دوره ذخیره شد", "success");
      resetCourseForm();
      await fetchAllAdminData();
      await onRefreshData();
    } finally {
      setIsSavingCourse(false);
    }
  };

  const handleDeleteCourse = (c: ICourse) => {
    setConfirmState({
      title: "حذف دوره آموزشی",
      message: `دوره «${c.title}» حذف شود؟ ارتباط مقالات این دوره نیز قطع خواهد شد.`,
      confirmLabel: "حذف دوره",
      tone: "danger",
      onConfirm: async () => {
        const res = await fetch(`/api/courses/${c._id}`, { method: "DELETE", credentials: "include" });
        const data = await parseJsonResponse<{ success?: boolean; error?: string }>(res);
        if (!res.ok || !data?.success) {
          showToast(data?.error || "خطا در حذف دوره", "error");
          return;
        }
        showToast("دوره حذف شد", "success");
        if (editingCourseId === c._id) resetCourseForm();
        await fetchAllAdminData();
        await onRefreshData();
      },
    });
  };

  // --- QUIZ MANAGER ---
  const openQuizModal = async (course: ICourse) => {
    setQuizModalCourse(course);
    setQuizModalTab("editor");
    setIsQuizBusy(true);
    setQuizStats(null);
    try {
      const [quizRes, statsRes] = await Promise.all([
        fetch(`/api/courses/${course._id}/quiz`, { credentials: "include" }),
        fetch(`/api/courses/${course._id}/quiz/stats`, { credentials: "include" }),
      ]);
      if (quizRes.ok) {
        const q = await parseJsonResponse<any>(quizRes);
        if (q) {
          setQuizTitle(q.title || `آزمون دوره ${course.title}`);
          setQuizIsAvailable(q.isAvailable !== false);
          setQuizPassingPct(Number(q.passingPercentage || 70));
          setQuizQuestions(Array.isArray(q.questions) ? q.questions : []);
        } else {
          setQuizTitle(`آزمون دوره ${course.title}`);
          setQuizIsAvailable(true);
          setQuizPassingPct(70);
          setQuizQuestions([
            { questionText: "", options: ["", "", "", ""], correctAnswerIndex: 0, explanation: "" },
          ]);
        }
      }
      if (statsRes.ok) {
        const st = await parseJsonResponse<any>(statsRes);
        if (st) setQuizStats(st);
      }
    } finally {
      setIsQuizBusy(false);
    }
  };

  const handleSaveQuiz = async () => {
    if (!quizModalCourse) return;
    setIsQuizBusy(true);
    try {
      const res = await fetch(`/api/courses/${quizModalCourse._id}/quiz/manual`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title: quizTitle,
          isAvailable: quizIsAvailable,
          passingPercentage: quizPassingPct,
          questions: quizQuestions,
        }),
      });
      const data = await parseJsonResponse<{ success?: boolean; error?: string }>(res);
      if (!res.ok || !data?.success) {
        showToast(data?.error || "خطا در ذخیره آزمون", "error");
        return;
      }
      showToast("آزمون دوره با موفقیت ذخیره شد", "success");
    } finally {
      setIsQuizBusy(false);
    }
  };

  const handleGenerateAiQuiz = async () => {
    if (!quizModalCourse) return;
    setIsQuizBusy(true);
    try {
      const res = await fetch(`/api/courses/${quizModalCourse._id}/quiz/generate-ai`, {
        method: "POST",
        credentials: "include",
      });
      const data = await parseJsonResponse<{ success?: boolean; quiz?: any; error?: string }>(res);
      if (res.ok && data?.success && data.quiz?.questions) {
        setQuizQuestions(data.quiz.questions);
        showToast("سوالات پیشنهادی آزمون تولید شدند (برای ثبت نهایی دکمه ذخیره را بزنید)", "info");
      } else {
        showToast(data?.error || "خطا در تولید سوالات آزمون", "error");
      }
    } finally {
      setIsQuizBusy(false);
    }
  };

  // --- USER ACTIONS ---
  const handleSaveUserRole = async () => {
    if (!roleModalUser) return;
    const uid = roleModalUser.id || roleModalUser._id || "";
    const res = await fetch(`/api/users/${uid}/role`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ role: targetRole, permissions: targetPermissions }),
    });
    const data = await parseJsonResponse<{ success?: boolean; error?: string; message?: string }>(res);
    if (!res.ok || !data?.success) {
      showToast(data?.error || "خطا در تغییر نقش و دسترسی کاربر", "error");
      return;
    }
    showToast(data.message || "نقش کاربر بروزرسانی شد", "success");
    setRoleModalUser(null);
    await fetchAllAdminData();
  };

  const handleUserAction = async (userId: string, action: "suspend" | "unsuspend" | "delete" | "changePassword", newPassword?: string) => {
    const res = await fetch("/api/users/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ userId, action, newPassword }),
    });
    const data = await parseJsonResponse<{ success?: boolean; error?: string; message?: string }>(res);
    if (!res.ok || !data?.success) {
      showToast(data?.error || "عملیات انجام نشد", "error");
      return false;
    }
    showToast(data.message || "عملیات با موفقیت انجام شد", "success");
    await fetchAllAdminData();
    return true;
  };

  const handleInspectUserActivity = async (user: IUser) => {
    const uid = user.id || user._id || "";
    const res = await fetch(`/api/users/${uid}/activity`, { credentials: "include" });
    const data = await parseJsonResponse<any>(res);
    if (res.ok && data) {
      setActivityDrawerData(data);
    } else {
      showToast("خطا در دریافت سوابق فعالیت کاربر", "error");
    }
  };

  // --- NAVIGATION ---
  const navItems: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    visible: boolean;
    badge?: number;
  }[] = [
    { id: "overview", label: "نمای کلی و آمار", icon: LayoutDashboard, visible: true },
    {
      id: "posts",
      label: "مدیریت مقالات و تحریریه",
      icon: FileText,
      visible: canModeratePosts || hasPerm("posts:create"),
      badge: allPosts.filter((p) => p.status === "pending").length || undefined,
    },
    { id: "courses", label: "دروس، سرفصل‌ها و آزمون‌ها", icon: BookOpen, visible: canManageCourses },
    { id: "users", label: "کاربران و دسترسی‌ها", icon: Users, visible: canManageUsers },
    { id: "categories", label: "دسته‌بندی‌ها", icon: FolderTree, visible: canManageCourses || canManageSettings },
    {
      id: "moderation",
      label: "نظرات، نقدها و پرسش‌ها",
      icon: MessageSquare,
      visible: canManageComments || canManageCourses,
      badge:
        allComments.filter((c) => !c.isApproved).length +
          allReviews.filter((r) => !r.isApproved).length +
          allQnas.filter((q) => !q.isApproved).length || undefined,
    },
    { id: "mediaAndLibrary", label: "رسانه، کتابخانه و FAQ", icon: FolderOpen, visible: canManageCourses || canManageSettings || isAdmin },
    {
      id: "requests",
      label: "درخواست‌ها و بازیابی رمز",
      icon: UserCheck,
      visible: canManageUsers,
      badge: allRequests.filter((r) => r.status === "pending").length + resetRequests.length || undefined,
    },
    { id: "settings", label: "تنظیمات، امنیت و اتوماسیون", icon: Settings, visible: canManageSettings || isAdmin },
    { id: "profile", label: "پروفایل من", icon: User, visible: true },
  ];

  const visibleNavItems = navItems.filter((n) => n.visible);
  const resolvedAvatar = resolveAuthorAvatar(currentUser.profilePicture);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex font-sans" dir="rtl">
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed lg:sticky top-0 right-0 h-screen w-72 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 z-50 flex flex-col justify-between transition-transform duration-200 shrink-0 ${
          isMobileSidebarOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-4 space-y-5 overflow-y-auto">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-teal-600 text-white flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h1 className="font-black text-sm text-slate-900 dark:text-white truncate">{settings.siteName}</h1>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">مرکز کنترل مدیریت</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
            <img
              src={resolvedAvatar}
              alt={currentUser.name}
              className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">{currentUser.name}</p>
              <RoleLabel role={currentUser.role} />
            </div>
          </div>

          <nav className="space-y-1">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setIsEditingPost(false);
                    setIsMobileSidebarOpen(false);
                  }}
                  className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    isActive
                      ? "bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800/70"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 border border-transparent"
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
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
          {onSwitchToAuthor && (
            <button
              type="button"
              onClick={onSwitchToAuthor}
              className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <PenTool className="w-3.5 h-3.5 text-teal-600" />
              <span>میز کار نویسندگی من</span>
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
        </div>
      </aside>

      {/* MAIN AREA */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
              {visibleNavItems.find((n) => n.id === activeTab)?.label}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={fetchAllAdminData}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="بروزرسانی داده‌ها"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            {onToggleDarkMode && (
              <button
                type="button"
                onClick={onToggleDarkMode}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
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
                <span>نمایش سایت</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* TAB 1: OVERVIEW & REAL ANALYTICS */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                  title="مقالات منتشرشده"
                  value={analytics?.counters.publishedPosts ?? allPosts.filter((p) => p.status === "published").length}
                  subtitle={`در صف بررسی: ${(analytics?.counters.pendingPosts ?? 0).toLocaleString("fa-IR")}`}
                  icon={FileText}
                  tone="teal"
                  onClick={() => canModeratePosts && setActiveTab("posts")}
                />
                <StatCard
                  title="دانشجویان و ثبت‌نام دوره‌ها"
                  value={analytics?.counters.totalStudents ?? 0}
                  subtitle={`مجموع ثبت‌نام دوره‌ها: ${(analytics?.counters.totalEnrollments ?? 0).toLocaleString("fa-IR")}`}
                  icon={Users}
                  tone="sky"
                  onClick={() => canManageUsers && setActiveTab("users")}
                />
                <StatCard
                  title="دوره‌ها و آزمون‌های کلینیکی"
                  value={analytics?.counters.totalCourses ?? allCourses.length}
                  subtitle={`مجموع شرکت در آزمون: ${(analytics?.counters.totalQuizAttempts ?? 0).toLocaleString("fa-IR")}`}
                  icon={BookOpen}
                  tone="amber"
                  onClick={() => canManageCourses && setActiveTab("courses")}
                />
                <StatCard
                  title="موارد نیازمند رسیدگی"
                  value={
                    (analytics?.counters.pendingPosts ?? 0) +
                    (analytics?.counters.pendingAccountRequests ?? 0) +
                    (analytics?.counters.pendingComments ?? 0) +
                    (analytics?.counters.pendingReviews ?? 0)
                  }
                  subtitle="مقالات، عضویت‌ها و دیدگاه‌های منتظر"
                  icon={AlertTriangle}
                  tone="rose"
                />
              </div>

              {/* Charts Row (100% Real Data) */}
              {analytics && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Top Viewed Posts Chart */}
                  <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-teal-600" />
                        <span>پربازدیدترین مقالات منتشرشده (آمار واقعی)</span>
                      </h3>
                    </div>
                    {analytics.viewsData.length === 0 ? (
                      <EmptyState title="داده‌ای ثبت نشده" description="هنوز بازدیدی برای مقالات منتشرشده ثبت نشده است." />
                    ) : (
                      <div className="space-y-3">
                        {analytics.viewsData.map((item, idx) => {
                          const maxV = Math.max(1, ...analytics.viewsData.map((v) => v.views));
                          const pct = Math.max(4, Math.round((item.views / maxV) * 100));
                          return (
                            <div key={idx} className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-slate-700 dark:text-slate-200 truncate max-w-[75%]">{item.name}</span>
                                <span className="font-extrabold text-teal-600 tabular-nums">{item.views.toLocaleString("fa-IR")}</span>
                              </div>
                              <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                <div className="h-full bg-teal-600 rounded-full" style={{ width: `${pct}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* Monthly Signups + Status Breakdown */}
                  <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
                    <h3 className="text-sm font-black text-slate-900 dark:text-white">ثبت‌نام دانشجویان در ۶ ماه اخیر</h3>
                    <div className="h-36 flex items-end justify-between gap-2 pt-4 border-b border-slate-100 dark:border-slate-800 pb-2">
                      {analytics.monthlySignups.map((m, idx) => {
                        const maxC = Math.max(1, ...analytics.monthlySignups.map((x) => x.count));
                        const hPct = m.count > 0 ? Math.max(12, Math.round((m.count / maxC) * 100)) : 4;
                        return (
                          <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                            <span className="text-[10px] font-bold text-slate-500 tabular-nums">{m.count.toLocaleString("fa-IR")}</span>
                            <div
                              className={`w-full max-w-[36px] rounded-t-lg transition-all ${
                                m.count > 0 ? "bg-sky-600 dark:bg-sky-500" : "bg-slate-200 dark:bg-slate-800"
                              }`}
                              style={{ height: `${hPct}%` }}
                            />
                            <span className="text-[10px] font-bold text-slate-500 truncate">{m.month}</span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-extrabold text-slate-700 dark:text-slate-300">تفکیک وضعیت مقالات</h4>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                        {[
                          { k: "published", label: "منتشرشده" },
                          { k: "pending", label: "در صف بازبینی" },
                          { k: "revision_required", label: "نیازمند اصلاح" },
                          { k: "approved", label: "تاییدشده" },
                          { k: "draft", label: "پیش‌نویس" },
                          { k: "rejected", label: "ردشده" },
                        ].map((st) => (
                          <div key={st.k} className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 flex items-center justify-between">
                            <span className="text-slate-600 dark:text-slate-300">{st.label}</span>
                            <span className="font-black tabular-nums">
                              {(analytics.postStatusCounts?.[st.k] || 0).toLocaleString("fa-IR")}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>
                </div>
              )}

              {/* Quick Pending Queues */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {canModeratePosts && (
                  <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-black text-slate-900 dark:text-white">مقالات در انتظار بررسی</h3>
                      <button
                        type="button"
                        onClick={() => {
                          setPostStatusFilter("pending");
                          setActiveTab("posts");
                        }}
                        className="text-xs font-bold text-teal-600 cursor-pointer"
                      >
                        مشاهده صف
                      </button>
                    </div>
                    {allPosts.filter((p) => p.status === "pending").length === 0 ? (
                      <p className="text-xs text-slate-400 py-4 text-center">مقاله منتظر بررسی وجود ندارد.</p>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {allPosts
                          .filter((p) => p.status === "pending")
                          .slice(0, 5)
                          .map((p) => (
                            <div key={p._id} className="py-2.5 flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold truncate">{p.title}</p>
                                <p className="text-[11px] text-slate-400">
                                  نویسنده: {typeof p.author === "object" ? p.author?.name : "نامشخص"}
                                </p>
                              </div>
                              {canPublish && (
                                <button
                                  type="button"
                                  onClick={() => handlePostAction(p._id, "publish")}
                                  className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-[11px] font-bold shrink-0 cursor-pointer"
                                >
                                  انتشار
                                </button>
                              )}
                            </div>
                          ))}
                      </div>
                    )}
                  </section>
                )}

                {canManageUsers && (
                  <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-black text-slate-900 dark:text-white">درخواست‌های عضویت نویسندگان</h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab("requests")}
                        className="text-xs font-bold text-teal-600 cursor-pointer"
                      >
                        مدیریت درخواست‌ها
                      </button>
                    </div>
                    {allRequests.filter((r) => r.status === "pending").length === 0 ? (
                      <p className="text-xs text-slate-400 py-4 text-center">درخواست در انتظار تاییدی وجود ندارد.</p>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {allRequests
                          .filter((r) => r.status === "pending")
                          .slice(0, 5)
                          .map((req) => (
                            <div key={req._id} className="py-2.5 flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold truncate">{req.name}</p>
                                <p className="text-[11px] text-slate-400 font-mono truncate">{req.email}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setReqActionModal({ req, action: "approve", message: "" })}
                                className="px-3 py-1.5 bg-teal-600 text-white rounded-lg text-[11px] font-bold shrink-0 cursor-pointer"
                              >
                                بررسی
                              </button>
                            </div>
                          ))}
                      </div>
                    )}
                  </section>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: EDITORIAL & POSTS MANAGEMENT */}
          {activeTab === "posts" && (
            <div className="space-y-5">
              {isEditingPost ? (
                <ArticleEditor
                  currentUser={currentUser}
                  initialPost={editingPost}
                  courses={allCourses}
                  categories={allCategories}
                  canPublishDirect={canPublish}
                  onCancel={() => {
                    setIsEditingPost(false);
                    setEditingPost(null);
                  }}
                  onSaved={async () => {
                    setIsEditingPost(false);
                    setEditingPost(null);
                    await fetchAllAdminData();
                    await onRefreshData();
                  }}
                  onRefreshCourses={fetchAllAdminData}
                  onNotify={(msg, type) => showToast(msg, type || "success")}
                />
              ) : (
                <>
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-4">
                    <div className="flex flex-col md:flex-row gap-3 justify-between">
                      <div className="flex flex-col sm:flex-row gap-3 flex-1">
                        <div className="relative flex-1">
                          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={postSearch}
                            onChange={(e) => setPostSearch(e.target.value)}
                            placeholder="جستجو در عنوان، دسته‌بندی یا نام نویسنده..."
                            className="w-full pr-9 pl-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                          />
                        </div>
                        <select
                          value={postAuthorFilter}
                          onChange={(e) => setPostAuthorFilter(e.target.value)}
                          className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
                        >
                          <option value="all">همه نویسندگان</option>
                          {uniqueAuthorsFromPosts.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPost(null);
                          setIsEditingPost(true);
                        }}
                        className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <PlusCircle className="w-4 h-4" />
                        <span>نگارش مقاله جدید</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { key: "all", label: "همه" },
                        { key: "pending", label: "در صف بازبینی" },
                        { key: "revision_required", label: "نیازمند اصلاح" },
                        { key: "approved", label: "تاییدشده" },
                        { key: "published", label: "منتشرشده" },
                        { key: "draft", label: "پیش‌نویس" },
                        { key: "rejected", label: "ردشده" },
                      ].map((st) => {
                        const count = st.key === "all" ? allPosts.length : allPosts.filter((p) => p.status === st.key).length;
                        return (
                          <button
                            key={st.key}
                            type="button"
                            onClick={() => setPostStatusFilter(st.key)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                              postStatusFilter === st.key
                                ? "bg-teal-600 text-white border-teal-600"
                                : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                            }`}
                          >
                            {st.label} ({count.toLocaleString("fa-IR")})
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {paginatedPosts.length === 0 ? (
                    <EmptyState title="مقاله‌ای یافت نشد" description="فیلتر وضعیت یا جستجو را تغییر دهید." />
                  ) : (
                    <div className="space-y-3">
                      {paginatedPosts.map((post) => {
                        const authorName = typeof post.author === "object" ? post.author?.name : "نامشخص";
                        return (
                          <div
                            key={post._id}
                            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                          >
                            <div className="flex items-start gap-3.5 min-w-0">
                              <img
                                src={resolveClinicalImage(post.coverImage)}
                                alt={post.title}
                                className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                              />
                              <div className="min-w-0 space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <StatusBadge status={post.status} />
                                  {post.isAiGenerated && (
                                    <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold">
                                      اتوماسیون AI
                                    </span>
                                  )}
                                  {post.category && (
                                    <span className="text-[11px] font-bold text-slate-500">{post.category}</span>
                                  )}
                                </div>
                                <h4 className="text-sm font-black text-slate-900 dark:text-white truncate">{post.title}</h4>
                                <p className="text-[11px] text-slate-400 flex flex-wrap items-center gap-3 tabular-nums">
                                  <span>نویسنده: {authorName}</span>
                                  <span>بازدید: {(post.views || 0).toLocaleString("fa-IR")}</span>
                                  <span>تاریخ: {new Date(post.updatedAt || post.createdAt).toLocaleDateString("fa-IR")}</span>
                                </p>
                                {(post.revisionNote || post.rejectionReason) && (
                                  <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1 rounded-lg">
                                    بازخورد: {post.revisionNote || post.rejectionReason}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              {canPublish && post.status !== "published" && (
                                <button
                                  type="button"
                                  onClick={() => handlePostAction(post._id, "publish")}
                                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                                >
                                  انتشار فوری
                                </button>
                              )}
                              {canPublish && post.status === "pending" && (
                                <button
                                  type="button"
                                  onClick={() => handlePostAction(post._id, "approve_only")}
                                  className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                                >
                                  تایید علمی
                                </button>
                              )}
                              {canPublish && post.status === "published" && (
                                <button
                                  type="button"
                                  onClick={() => handlePostAction(post._id, "unpublish")}
                                  className="px-3 py-1.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 text-slate-700 dark:text-slate-200 rounded-lg text-[11px] font-bold cursor-pointer"
                                >
                                  خروج از انتشار
                                </button>
                              )}
                              {canPublish && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setEditorialModal({ post, action: "request_revision", reason: "" })}
                                    className="px-3 py-1.5 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 rounded-lg text-[11px] font-bold cursor-pointer"
                                  >
                                    درخواست اصلاح
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditorialModal({ post, action: "reject", reason: "" })}
                                    className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded-lg text-[11px] font-bold cursor-pointer"
                                  >
                                    رد مقاله
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPost(post);
                                  setIsEditingPost(true);
                                }}
                                className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg text-[11px] font-bold cursor-pointer"
                              >
                                ویرایش
                              </button>
                              {canDeletePosts && (
                                <button
                                  type="button"
                                  onClick={() => handleDeletePost(post)}
                                  className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                                  title="حذف مقاله"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      <PaginationBar
                        page={postsPage}
                        totalItems={filteredPosts.length}
                        pageSize={10}
                        onPageChange={setPostsPage}
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* TAB 3: COURSES, CHAPTERS & QUIZZES */}
          {activeTab === "courses" && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              {/* Course Form */}
              <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5 h-fit">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    {editingCourseId ? "ویرایش دوره و سرفصل‌ها" : "ایجاد دوره آموزشی جدید"}
                  </h3>
                  {editingCourseId && (
                    <button type="button" onClick={resetCourseForm} className="text-xs font-bold text-rose-600 cursor-pointer">
                      انصراف از ویرایش
                    </button>
                  )}
                </div>

                <form onSubmit={handleSaveCourse} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">عنوان دوره</label>
                    <input
                      type="text"
                      required
                      value={courseTitle}
                      onChange={(e) => setCourseTitle(e.target.value)}
                      placeholder="مثال: جامع ترمیمی و زیبایی پیشرفته"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">توضیحات دوره</label>
                    <textarea
                      rows={3}
                      value={courseDesc}
                      onChange={(e) => setCourseDesc(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 dark:text-slate-300">دسته‌بندی</label>
                      <input
                        type="text"
                        value={courseCategory}
                        onChange={(e) => setCourseCategory(e.target.value)}
                        placeholder="دندانپزشکی ترمیمی"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 dark:text-slate-300">مدرس دوره</label>
                      <input
                        type="text"
                        value={courseInstructor}
                        onChange={(e) => setCourseInstructor(e.target.value)}
                        placeholder="دکتر ..."
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 dark:text-slate-300">وضعیت انتشار</label>
                      <select
                        value={courseStatus}
                        onChange={(e) => setCourseStatus(e.target.value as "published" | "draft")}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                      >
                        <option value="published">منتشرشده (قابل مشاهده)</option>
                        <option value="draft">پیش‌نویس (مخفی برای عموم)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 dark:text-slate-300">دسترسی</label>
                      <select
                        value={courseVisibility}
                        onChange={(e) => setCourseVisibility(e.target.value as "public" | "students_only")}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                      >
                        <option value="public">عمومی</option>
                        <option value="students_only">فقط دانشجویان ثبت‌نام‌شده</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">تصویر کاور دوره</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={courseThumbnail}
                        onChange={(e) => setCourseThumbnail(e.target.value)}
                        placeholder="لینک تصویر یا آپلود..."
                        className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-left"
                        dir="ltr"
                      />
                      <label className="px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold cursor-pointer shrink-0">
                        آپلود
                        <input type="file" accept="image/*" className="hidden" onChange={handleUploadCourseThumbnail} />
                      </label>
                    </div>
                  </div>

                  {/* Objectives */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">اهداف یادگیری</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={objectiveInput}
                        onChange={(e) => setObjectiveInput(e.target.value)}
                        placeholder="افزودن هدف یادگیری..."
                        className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!objectiveInput.trim()) return;
                          setCourseObjectives((prev) => [...prev, objectiveInput.trim()]);
                          setObjectiveInput("");
                        }}
                        className="px-3 py-2 bg-slate-200 dark:bg-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        افزودن
                      </button>
                    </div>
                    {courseObjectives.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {courseObjectives.map((obj, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 rounded-lg text-[11px]"
                          >
                            {obj}
                            <button
                              type="button"
                              onClick={() => setCourseObjectives((prev) => prev.filter((_, i) => i !== idx))}
                              className="cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Syllabus */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">رئوس مطالب (Syllabus)</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={syllabusInput}
                        onChange={(e) => setSyllabusInput(e.target.value)}
                        placeholder="افزودن عنوان سرفصل..."
                        className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!syllabusInput.trim()) return;
                          setCourseSyllabus((prev) => [...prev, syllabusInput.trim()]);
                          setSyllabusInput("");
                        }}
                        className="px-3 py-2 bg-slate-200 dark:bg-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        افزودن
                      </button>
                    </div>
                    {courseSyllabus.length > 0 && (
                      <div className="space-y-1">
                        {courseSyllabus.map((s, idx) => (
                          <div key={idx} className="flex items-center justify-between px-3 py-1.5 bg-slate-50 dark:bg-slate-800 rounded-lg text-xs">
                            <span>{s}</span>
                            <button
                              type="button"
                              onClick={() => setCourseSyllabus((prev) => prev.filter((_, i) => i !== idx))}
                              className="text-rose-500 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Interactive Chapters Builder */}
                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <label className="text-xs font-black text-slate-800 dark:text-slate-100">ساختار فصل‌ها و تخصیص مقالات درسی</label>
                    <div className="space-y-2 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
                      <input
                        type="text"
                        value={newChapterTitle}
                        onChange={(e) => setNewChapterTitle(e.target.value)}
                        placeholder="عنوان فصل (مثال: فصل اول - مبانی ادهزیو)"
                        className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                      />
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newChapterDesc}
                          onChange={(e) => setNewChapterDesc(e.target.value)}
                          placeholder="توضیح کوتاه فصل (اختیاری)"
                          className="flex-1 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newChapterTitle.trim()) return;
                            setCourseChapters((prev) => [
                              ...prev,
                              {
                                id: `ch-${Date.now()}`,
                                title: newChapterTitle.trim(),
                                description: newChapterDesc.trim(),
                                lessonPostIds: [],
                              },
                            ]);
                            setNewChapterTitle("");
                            setNewChapterDesc("");
                          }}
                          className="px-3 py-2 bg-teal-600 text-white rounded-lg text-xs font-bold cursor-pointer"
                        >
                          + فصل
                        </button>
                      </div>
                    </div>

                    {courseChapters.map((ch, cIdx) => (
                      <div key={ch.id} className="p-3 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold">{ch.title}</span>
                          <button
                            type="button"
                            onClick={() => setCourseChapters((prev) => prev.filter((_, i) => i !== cIdx))}
                            className="text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <select
                          value=""
                          onChange={(e) => {
                            const pid = e.target.value;
                            if (!pid) return;
                            setCourseChapters((prev) =>
                              prev.map((item, i) =>
                                i === cIdx && !item.lessonPostIds.includes(pid)
                                  ? { ...item, lessonPostIds: [...item.lessonPostIds, pid] }
                                  : item
                              )
                            );
                          }}
                          className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px]"
                        >
                          <option value="">+ افزودن مقاله درسی به این فصل...</option>
                          {allPosts
                            .filter((p) => p.status === "published")
                            .map((p) => (
                              <option key={p._id} value={p._id}>
                                {p.title}
                              </option>
                            ))}
                        </select>
                        {ch.lessonPostIds.length > 0 && (
                          <div className="space-y-1">
                            {ch.lessonPostIds.map((pid) => {
                              const found = allPosts.find((p) => p._id === pid);
                              return (
                                <div key={pid} className="flex items-center justify-between text-[11px] bg-slate-50 dark:bg-slate-800 px-2.5 py-1 rounded-md">
                                  <span className="truncate">{found?.title || pid}</span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCourseChapters((prev) =>
                                        prev.map((item, i) =>
                                          i === cIdx ? { ...item, lessonPostIds: item.lessonPostIds.filter((x) => x !== pid) } : item
                                        )
                                      )
                                    }
                                    className="text-rose-500 cursor-pointer"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={isSavingCourse}
                    className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-50"
                  >
                    {isSavingCourse ? "در حال ذخیره..." : editingCourseId ? "بروزرسانی دوره" : "ایجاد دوره"}
                  </button>
                </form>
              </div>

              {/* Courses List */}
              <div className="xl:col-span-7 space-y-4">
                {allCourses.length === 0 ? (
                  <EmptyState title="دوره‌ای ثبت نشده است" description="اولین دوره آموزشی را از فرم کنار صفحه ایجاد کنید." icon={BookOpen} />
                ) : (
                  allCourses.map((c) => (
                    <div
                      key={c._id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <img
                          src={resolveCourseThumbnail(c.title, c.thumbnail)}
                          alt={c.title}
                          className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                c.status === "draft"
                                  ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                                  : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                              }`}
                            >
                              {c.status === "draft" ? "پیش‌نویس" : "منتشرشده"}
                            </span>
                            {c.category && <span className="text-[11px] font-bold text-slate-400">{c.category}</span>}
                          </div>
                          <h4 className="text-sm font-black text-slate-900 dark:text-white truncate">{c.title}</h4>
                          <p className="text-[11px] text-slate-400 flex flex-wrap gap-3 tabular-nums">
                            <span>فصل‌ها: {(c.chapters?.length || 0).toLocaleString("fa-IR")}</span>
                            <span>مقالات منتشرشده: {(c.publishedPostsCount || 0).toLocaleString("fa-IR")}</span>
                            <span>ثبت‌نام‌شده: {(c.enrollmentCount || 0).toLocaleString("fa-IR")}</span>
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openQuizModal(c)}
                          className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-xl text-xs font-bold cursor-pointer"
                        >
                          آزمون و نتایج
                        </button>
                        <button
                          type="button"
                          onClick={() => loadCourseIntoForm(c)}
                          className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                        >
                          ویرایش
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCourse(c)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 4: USERS & PERMISSIONS */}
          {activeTab === "users" && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="جستجوی نام، ایمیل یا تخصص..."
                    className="w-full pr-9 pl-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  />
                </div>
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
                >
                  <option value="all">همه نقش‌ها</option>
                  <option value="admin">مدیر ارشد</option>
                  <option value="editor">دبیر علمی</option>
                  <option value="author">نویسنده</option>
                  <option value="student">دانشجو</option>
                </select>
                <select
                  value={userStatusFilter}
                  onChange={(e) => setUserStatusFilter(e.target.value)}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
                >
                  <option value="all">همه وضعیت‌ها</option>
                  <option value="active">فعال</option>
                  <option value="suspended">تعلیق‌شده</option>
                </select>
              </div>

              {paginatedUsers.length === 0 ? (
                <EmptyState title="کاربری یافت نشد" description="عبارت جستجو یا فیلتر نقش را تغییر دهید." icon={Users} />
              ) : (
                <div className="space-y-3">
                  {paginatedUsers.map((u) => {
                    const uid = u.id || u._id || "";
                    const isSelf = uid === (currentUser.id || currentUser._id);
                    const isSoleActiveAdmin = u.role === "admin" && !u.isSuspended && activeAdminsCount <= 1;
                    return (
                      <div
                        key={uid}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={resolveAuthorAvatar(u.profilePicture)}
                            alt={u.name}
                            className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-black text-slate-900 dark:text-white">{u.name}</span>
                              <RoleLabel role={u.role} />
                              {u.isSuspended && (
                                <span className="px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-[10px] font-bold">
                                  تعلیق‌شده
                                </span>
                              )}
                              {isSoleActiveAdmin && (
                                <span className="text-[10px] font-bold text-slate-400">تنها مدیر فعال (محافظت‌شده)</span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 font-mono truncate">{u.email}</p>
                            {u.lastLoginAt && (
                              <p className="text-[10px] text-slate-400 tabular-nums">
                                آخرین ورود: {new Date(u.lastLoginAt).toLocaleDateString("fa-IR")}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleInspectUserActivity(u)}
                            className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Activity className="w-3.5 h-3.5 text-teal-600" />
                            <span>سوابق</span>
                          </button>
                          <button
                            type="button"
                            disabled={isSoleActiveAdmin}
                            onClick={() => {
                              setRoleModalUser(u);
                              setTargetRole(u.role);
                              setTargetPermissions(Array.isArray(u.permissions) ? u.permissions : []);
                            }}
                            className="px-3 py-1.5 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 rounded-lg text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                          >
                            نقش و دسترسی
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPasswordModalUser(u);
                              setTempPasswordInput("");
                            }}
                            className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] font-bold cursor-pointer"
                          >
                            تغییر رمز
                          </button>
                          <button
                            type="button"
                            disabled={isSelf || isSoleActiveAdmin}
                            onClick={() => handleUserAction(uid, u.isSuspended ? "unsuspend" : "suspend")}
                            className="px-3 py-1.5 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 rounded-lg text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                          >
                            {u.isSuspended ? "رفع تعلیق" : "تعلیق"}
                          </button>
                          {!isSelf && u.role !== "admin" && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({
                                  title: "حذف کاربر",
                                  message: `آیا حساب کاربری «${u.name}» به صورت کامل حذف شود؟`,
                                  confirmLabel: "حذف کاربر",
                                  tone: "danger",
                                  onConfirm: async () => {
                                    await handleUserAction(uid, "delete");
                                  },
                                })
                              }
                              className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <PaginationBar page={usersPage} totalItems={filteredUsers.length} pageSize={10} onPageChange={setUsersPage} />
                </div>
              )}
            </div>
          )}

          {/* TAB 5: CATEGORIES */}
          {activeTab === "categories" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 h-fit">
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  {editingCatId ? "ویرایش دسته‌بندی" : "افزودن دسته‌بندی"}
                </h3>
                <div className="space-y-3">
                  <input
                    type="text"
                    value={catName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCatName(val);
                      if (!editingCatId) {
                        setCatSlug(val.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^\w\u0600-\u06FF-]/g, ""));
                      }
                    }}
                    placeholder="نام دسته‌بندی (مثال: اندودنتیکس)"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  />
                  <input
                    type="text"
                    value={catSlug}
                    onChange={(e) => setCatSlug(e.target.value)}
                    placeholder="اسلاگ (مثال: endodontics)"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-left"
                    dir="ltr"
                  />
                  <select
                    value={catParent}
                    onChange={(e) => setCatParent(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  >
                    <option value="">بدون دسته والد (دسته اصلی)</option>
                    {allCategories
                      .filter((c) => c._id !== editingCatId)
                      .map((c) => (
                        <option key={c._id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        if (!catName.trim() || !catSlug.trim()) {
                          showToast("نام و اسلاگ دسته‌بندی الزامی هستند", "error");
                          return;
                        }
                        const url = editingCatId ? `/api/categories/${editingCatId}` : "/api/categories";
                        const method = editingCatId ? "PUT" : "POST";
                        const res = await fetch(url, {
                          method,
                          headers: { "Content-Type": "application/json" },
                          credentials: "include",
                          body: JSON.stringify({ name: catName.trim(), slug: catSlug.trim(), parent: catParent || null }),
                        });
                        const data = await parseJsonResponse<{ success?: boolean; error?: string }>(res);
                        if (!res.ok || !data?.success) {
                          showToast(data?.error || "خطا در ذخیره دسته‌بندی", "error");
                          return;
                        }
                        showToast("دسته‌بندی ذخیره شد", "success");
                        setEditingCatId(null);
                        setCatName("");
                        setCatSlug("");
                        setCatParent("");
                        await fetchAllAdminData();
                      }}
                      className="flex-1 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                    >
                      {editingCatId ? "ذخیره ویرایش" : "ثبت دسته‌بندی"}
                    </button>
                    {editingCatId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(null);
                          setCatName("");
                          setCatSlug("");
                          setCatParent("");
                        }}
                        className="px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        انصراف
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch("/api/categories/seed-defaults", { method: "POST", credentials: "include" });
                      if (res.ok) {
                        showToast("دسته‌بندی‌های تخصصی استاندارد افزوده شدند", "success");
                        await fetchAllAdminData();
                      }
                    }}
                    className="w-full py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    افزودن دسته‌های تخصصی پیش‌فرض
                  </button>
                </div>
              </div>

              <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  لیست دسته‌بندی‌ها ({allCategories.length.toLocaleString("fa-IR")})
                </h3>
                {allCategories.length === 0 ? (
                  <EmptyState title="دسته‌بندی ثبت نشده" description="از دکمه دسته‌های پیش‌فرض یا فرم کنار استفاده کنید." />
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {allCategories.map((c) => (
                      <div key={c._id} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-extrabold">{c.name}</p>
                          <p className="text-[11px] text-slate-400 font-mono">
                            /{c.slug} {c.parent ? `• زیرمجموعه ${c.parent}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCatId(c._id || null);
                              setCatName(c.name);
                              setCatSlug(c.slug);
                              setCatParent(c.parent || "");
                            }}
                            className="px-2.5 py-1 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] font-bold cursor-pointer"
                          >
                            ویرایش
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: "حذف دسته‌بندی",
                                message: `دسته‌بندی «${c.name}» حذف شود؟`,
                                onConfirm: async () => {
                                  const res = await fetch(`/api/categories/${c._id}`, { method: "DELETE", credentials: "include" });
                                  if (res.ok) {
                                    showToast("حذف شد", "success");
                                    await fetchAllAdminData();
                                  }
                                },
                              })
                            }
                            className="p-1.5 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 6: MODERATION (COMMENTS, REVIEWS, QNA) */}
          {activeTab === "moderation" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "comments", label: `دیدگاه‌های مقالات (${allComments.length.toLocaleString("fa-IR")})` },
                  { id: "reviews", label: `نقد و بررسی دوره‌ها (${allReviews.length.toLocaleString("fa-IR")})` },
                  { id: "qna", label: `پرسش و پاسخ دوره‌ها (${allQnas.length.toLocaleString("fa-IR")})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setModSubTab(t.id as "comments" | "reviews" | "qna")}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      modSubTab === t.id
                        ? "bg-teal-600 text-white border-teal-600"
                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {modSubTab === "comments" && (
                <div className="space-y-3">
                  {allComments.length === 0 ? (
                    <EmptyState title="دیدگاهی وجود ندارد" description="هنوز دیدگاهی روی مقالات ثبت نشده است." icon={MessageSquare} />
                  ) : (
                    allComments.map((c) => (
                      <div key={c._id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black">{c.name}</span>
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                  c.isApproved ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                                }`}
                              >
                                {c.isApproved ? "تاییدشده" : "در انتظار تایید"}
                              </span>
                            </div>
                            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{c.text}</p>
                            {c.reply && (
                              <p className="text-[11px] text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/30 p-2 rounded-lg">
                                پاسخ ({c.repliedBy || "مدیریت"}): {c.reply}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {!c.isApproved && (
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await fetch(`/api/comments/${c._id}/approve`, { method: "POST", credentials: "include" });
                                  if (res.ok) {
                                    showToast("دیدگاه تایید شد", "success");
                                    await fetchAllAdminData();
                                  }
                                }}
                                className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                              >
                                تایید
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setReplyingCommentId(replyingCommentId === c._id ? null : c._id);
                                setCommentReplyText(c.reply || "");
                              }}
                              className="px-2.5 py-1 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] font-bold cursor-pointer"
                            >
                              پاسخ
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await fetch(`/api/comments/${c._id}`, { method: "DELETE", credentials: "include" });
                                if (res.ok) {
                                  showToast("حذف شد", "success");
                                  await fetchAllAdminData();
                                }
                              }}
                              className="p-1.5 text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {replyingCommentId === c._id && (
                          <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                            <input
                              type="text"
                              value={commentReplyText}
                              onChange={(e) => setCommentReplyText(e.target.value)}
                              placeholder="متن پاسخ علمی شما..."
                              className="flex-1 px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await fetch(`/api/comments/${c._id}/reply`, {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  credentials: "include",
                                  body: JSON.stringify({ reply: commentReplyText }),
                                });
                                if (res.ok) {
                                  showToast("پاسخ ثبت شد", "success");
                                  setReplyingCommentId(null);
                                  await fetchAllAdminData();
                                }
                              }}
                              className="px-3 py-1.5 bg-teal-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                            >
                              ارسال پاسخ
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {modSubTab === "reviews" && (
                <div className="space-y-3">
                  {allReviews.length === 0 ? (
                    <EmptyState title="نقدی ثبت نشده است" description="نظرات دانشجویان درباره دوره‌ها اینجا نمایش داده می‌شوند." icon={Star} />
                  ) : (
                    allReviews.map((rev) => (
                      <div key={rev._id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black">{rev.studentName}</span>
                            <span className="text-xs font-bold text-amber-500 tabular-nums">{rev.rating} / ۵</span>
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${rev.isApproved ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                              {rev.isApproved ? "منتشرشده" : "منتظر تایید"}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300">{rev.comment}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {!rev.isApproved && (
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await fetch(`/api/reviews/${rev._id}/approve`, { method: "POST", credentials: "include" });
                                if (res.ok) {
                                  showToast("نقد تایید شد", "success");
                                  await fetchAllAdminData();
                                }
                              }}
                              className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                            >
                              تایید
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch(`/api/reviews/${rev._id}`, { method: "DELETE", credentials: "include" });
                              if (res.ok) {
                                showToast("حذف شد", "success");
                                await fetchAllAdminData();
                              }
                            }}
                            className="p-1.5 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {modSubTab === "qna" && (
                <div className="space-y-3">
                  {allQnas.length === 0 ? (
                    <EmptyState title="پرسشی ثبت نشده است" description="سوالات دانشجویان در صفحات دوره‌ها اینجا ظاهر می‌شوند." icon={HelpCircle} />
                  ) : (
                    allQnas.map((q) => (
                      <div key={q._id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black">{q.studentName}</span>
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${q.isApproved ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                                {q.isApproved ? "تاییدشده" : "منتظر تایید"}
                              </span>
                            </div>
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">{q.question}</p>
                            {q.answer && (
                              <p className="text-[11px] text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/30 p-2 rounded-lg">
                                پاسخ ({q.repliedBy || "استاد"}): {q.answer}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {!q.isApproved && (
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await fetch(`/api/qnas/${q._id}/approve`, { method: "POST", credentials: "include" });
                                  if (res.ok) {
                                    showToast("تایید شد", "success");
                                    await fetchAllAdminData();
                                  }
                                }}
                                className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                              >
                                تایید
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setAnsweringQnaId(answeringQnaId === q._id ? null : q._id || null);
                                setQnaAnswerText(q.answer || "");
                              }}
                              className="px-2.5 py-1 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] font-bold cursor-pointer"
                            >
                              پاسخ
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await fetch(`/api/qnas/${q._id}`, { method: "DELETE", credentials: "include" });
                                if (res.ok) {
                                  showToast("حذف شد", "success");
                                  await fetchAllAdminData();
                                }
                              }}
                              className="p-1.5 text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {answeringQnaId === q._id && (
                          <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                            <input
                              type="text"
                              value={qnaAnswerText}
                              onChange={(e) => setQnaAnswerText(e.target.value)}
                              placeholder="پاسخ تخصصی استاد..."
                              className="flex-1 px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await fetch(`/api/qnas/${q._id}/answer`, {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  credentials: "include",
                                  body: JSON.stringify({ answer: qnaAnswerText }),
                                });
                                if (res.ok) {
                                  showToast("پاسخ ثبت شد", "success");
                                  setAnsweringQnaId(null);
                                  await fetchAllAdminData();
                                }
                              }}
                              className="px-3 py-1.5 bg-teal-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                            >
                              ثبت پاسخ
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 7: MEDIA, LIBRARY DOCS & FAQS */}
          {activeTab === "mediaAndLibrary" && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "media", label: `کتابخانه رسانه (${mediaAssets.length.toLocaleString("fa-IR")})` },
                  { id: "library", label: `اسناد و فرم‌های PDF (${allLibraryDocs.length.toLocaleString("fa-IR")})` },
                  { id: "faqs", label: `سوالات متداول (${allFaqs.length.toLocaleString("fa-IR")})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setResourceSubTab(t.id as "media" | "library" | "faqs")}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      resourceSubTab === t.id
                        ? "bg-teal-600 text-white border-teal-600"
                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {resourceSubTab === "media" && (
                <div className="space-y-4">
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                    <input
                      type="text"
                      value={mediaTitleInput}
                      onChange={(e) => setMediaTitleInput(e.target.value)}
                      placeholder="عنوان فایل جدید..."
                      className="flex-1 min-w-[200px] px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    />
                    <label className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer">
                      <Upload className="w-4 h-4" />
                      <span>{isUploadingMedia ? "در حال آپلود..." : "آپلود فایل"}</span>
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        className="hidden"
                        disabled={isUploadingMedia}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          setIsUploadingMedia(true);
                          try {
                            const base64 = await new Promise<string>((resolve) => {
                              const r = new FileReader();
                              r.onload = () => resolve(String(r.result || ""));
                              r.readAsDataURL(file);
                            });
                            const res = await fetch("/api/media/upload", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              credentials: "include",
                              body: JSON.stringify({ title: mediaTitleInput || file.name, file: base64 }),
                            });
                            const data = await parseJsonResponse<any>(res);
                            if (res.ok && data?.success) {
                              setMediaTitleInput("");
                              showToast("فایل ذخیره شد", "success");
                              await fetchAllAdminData();
                            } else {
                              showToast(data?.error || "آپلود ناموفق بود", "error");
                            }
                          } finally {
                            setIsUploadingMedia(false);
                          }
                        }}
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {mediaAssets.map((m) => (
                      <div key={m._id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                        <div className="h-32 bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden">
                          {m.resourceType === "image" ? (
                            <img src={sanitizeClientUrl(m.url, { allowDataImage: true })} alt={m.title} className="w-full h-full object-cover" />
                          ) : (
                            <FileIcon className="w-8 h-8 text-teal-600" />
                          )}
                        </div>
                        <div className="p-3 space-y-2">
                          <p className="text-xs font-extrabold truncate">{m.title}</p>
                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span>{m.uploadedBy}</span>
                            <span>{m.sizeLabel}</span>
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(m.url);
                                setCopiedId(m._id);
                                showToast("لینک کپی شد", "info");
                                setTimeout(() => setCopiedId(null), 1500);
                              }}
                              className="flex-1 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                            >
                              {copiedId === m._id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                              کپی
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await fetch(`/api/media/${m._id}`, { method: "DELETE", credentials: "include" });
                                if (res.ok) {
                                  showToast("فایل حذف شد", "success");
                                  await fetchAllAdminData();
                                }
                              }}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {resourceSubTab === "library" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 h-fit">
                    <h3 className="text-sm font-black">افزودن سند بالینی / فرم PDF</h3>
                    <input
                      type="text"
                      value={libTitle}
                      onChange={(e) => setLibTitle(e.target.value)}
                      placeholder="عنوان سند (مثال: رضایت‌نامه جراحی ایمپلنت)"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    />
                    <input
                      type="text"
                      value={libFile}
                      onChange={(e) => setLibFile(e.target.value)}
                      placeholder="لینک فایل PDF یا آپلود..."
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-left"
                      dir="ltr"
                    />
                    <div className="flex gap-2">
                      <label className="px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold cursor-pointer">
                        انتخاب PDF
                        <input
                          type="file"
                          accept="application/pdf"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setLibSize(`${(f.size / 1048576).toFixed(1)} MB`);
                            const r = new FileReader();
                            r.onload = () => setLibFile(String(r.result || ""));
                            r.readAsDataURL(f);
                          }}
                        />
                      </label>
                      <input
                        type="text"
                        value={libSize}
                        onChange={(e) => setLibSize(e.target.value)}
                        placeholder="حجم فایل"
                        className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch("/api/library/create", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          credentials: "include",
                          body: JSON.stringify({ title: libTitle, file: libFile, size: libSize }),
                        });
                        const data = await parseJsonResponse<any>(res);
                        if (res.ok && data?.success) {
                          setLibTitle("");
                          setLibFile("");
                          showToast("سند به کتابخانه افزوده شد", "success");
                          await fetchAllAdminData();
                          await onRefreshData();
                        } else {
                          showToast(data?.error || "خطا در ثبت سند", "error");
                        }
                      }}
                      className="w-full py-2.5 bg-teal-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                    >
                      افزودن به کتابخانه
                    </button>
                  </div>

                  <div className="lg:col-span-7 space-y-2.5">
                    {allLibraryDocs.map((doc) => (
                      <div key={doc._id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-extrabold">{doc.title}</p>
                          <p className="text-[11px] text-slate-400">{doc.size}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch(`/api/library/${doc._id}`, { method: "DELETE", credentials: "include" });
                            if (res.ok) {
                              showToast("سند حذف شد", "success");
                              await fetchAllAdminData();
                              await onRefreshData();
                            }
                          }}
                          className="p-1.5 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {resourceSubTab === "faqs" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 h-fit">
                    <h3 className="text-sm font-black">افزودن پرسش متداول</h3>
                    <input
                      type="text"
                      value={faqQuestion}
                      onChange={(e) => setFaqQuestion(e.target.value)}
                      placeholder="متن پرسش..."
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    />
                    <textarea
                      rows={3}
                      value={faqAnswer}
                      onChange={(e) => setFaqAnswer(e.target.value)}
                      placeholder="پاسخ..."
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch("/api/faqs/create", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          credentials: "include",
                          body: JSON.stringify({ question: faqQuestion, answer: faqAnswer }),
                        });
                        if (res.ok) {
                          setFaqQuestion("");
                          setFaqAnswer("");
                          showToast("سوال افزوده شد", "success");
                          await fetchAllAdminData();
                          await onRefreshData();
                        }
                      }}
                      className="w-full py-2.5 bg-teal-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                    >
                      ثبت پرسش
                    </button>
                  </div>
                  <div className="lg:col-span-7 space-y-2.5">
                    {allFaqs.map((f) => (
                      <div key={f._id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <p className="text-xs font-extrabold">{f.question}</p>
                          <p className="text-xs text-slate-500">{f.answer}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch(`/api/faqs/${f._id}`, { method: "DELETE", credentials: "include" });
                            if (res.ok) {
                              showToast("حذف شد", "success");
                              await fetchAllAdminData();
                              await onRefreshData();
                            }
                          }}
                          className="p-1.5 text-rose-600 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 8: ACCOUNT & RESET REQUESTS */}
          {activeTab === "requests" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-black">درخواست‌های عضویت هیئت علمی و نویسندگان</h3>
                {allRequests.length === 0 ? (
                  <EmptyState title="درخواستی وجود ندارد" description="درخواست‌های عضویت جدید اینجا نمایش داده می‌شوند." />
                ) : (
                  <div className="space-y-3">
                    {allRequests.map((req) => (
                      <div key={req._id} className="p-4 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-extrabold">{req.name}</p>
                            <p className="text-[11px] text-slate-400 font-mono">{req.email}</p>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              req.status === "approved"
                                ? "bg-emerald-50 text-emerald-700"
                                : req.status === "rejected"
                                ? "bg-rose-50 text-rose-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {req.status === "approved" ? "تاییدشده" : req.status === "rejected" ? "ردشده" : "در انتظار"}
                          </span>
                        </div>
                        {req.bio && <p className="text-xs text-slate-600 dark:text-slate-300">{req.bio}</p>}
                        {req.status === "pending" && (
                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setReqActionModal({ req, action: "approve", message: "" })}
                              className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                            >
                              تایید عضویت
                            </button>
                            <button
                              type="button"
                              onClick={() => setReqActionModal({ req, action: "reject", message: "" })}
                              className="px-3 py-1.5 bg-rose-50 text-rose-700 rounded-lg text-[11px] font-bold cursor-pointer"
                            >
                              رد درخواست
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-black">درخواست‌های بازیابی رمز عبور</h3>
                {resetRequests.length === 0 ? (
                  <EmptyState title="درخواست بازیابی وجود ندارد" description="درخواست‌های رمز موقت توسط کاربران اینجا ظاهر می‌شود." icon={Key} />
                ) : (
                  <div className="space-y-3">
                    {resetRequests.map((u) => {
                      const uid = u.id || u._id || "";
                      return (
                        <div key={uid} className="p-4 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-between gap-3">
                          <div>
                            <p className="text-xs font-extrabold">{u.name}</p>
                            <p className="text-[11px] text-slate-400 font-mono">{u.email}</p>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch("/api/auth/reset-approve", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                credentials: "include",
                                body: JSON.stringify({ userId: uid }),
                              });
                              const data = await parseJsonResponse<{ success?: boolean; generatedTempPassword?: string; error?: string }>(res);
                              if (res.ok && data?.success) {
                                setResetResultModal({
                                  name: u.name,
                                  email: u.email,
                                  password: data.generatedTempPassword || "",
                                });
                                await fetchAllAdminData();
                              } else {
                                showToast(data?.error || "خطا در صدور رمز موقت", "error");
                              }
                            }}
                            className="px-3 py-1.5 bg-teal-600 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                          >
                            صدور رمز موقت
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 9: SETTINGS, INTEGRATIONS, BROADCAST, AUTOMATION TOKENS, AUDIT LOGS */}
          {activeTab === "settings" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* General Settings */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await fetch("/api/settings/update", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      credentials: "include",
                      body: JSON.stringify({
                        siteName: siteNameInput,
                        heroText: heroTextInput,
                        contactEmail: contactEmailInput,
                        adminEmail: adminEmailInput,
                        contactPhone: contactPhoneInput,
                        address: addressInput,
                        footerText: footerTextInput,
                        primaryColor,
                        secondaryColor,
                        clinicalBlueColor: clinicalBlue,
                        ...(isAdmin && adminNewPwd ? { adminPassword: adminNewPwd } : {}),
                        ...(isAdmin && adminRecoveryCodeInput ? { adminRecoveryCode: adminRecoveryCodeInput } : {}),
                      }),
                    });
                    const data = await parseJsonResponse<{ success?: boolean; error?: string; message?: string }>(res);
                    if (res.ok && data?.success) {
                      setAdminNewPwd("");
                      setAdminRecoveryCodeInput("");
                      showToast(data.message || "تنظیمات ذخیره شد", "success");
                      await onRefreshData();
                    } else {
                      showToast(data?.error || "خطا در ذخیره تنظیمات", "error");
                    }
                  }}
                  className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
                >
                  <h3 className="text-sm font-black">تنظیمات عمومی و برندینگ پلتفرم</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 dark:text-slate-300">نام سایت</label>
                      <input
                        type="text"
                        value={siteNameInput}
                        onChange={(e) => setSiteNameInput(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 dark:text-slate-300">ایمیل تماس</label>
                      <input
                        type="email"
                        value={contactEmailInput}
                        onChange={(e) => setContactEmailInput(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-left"
                        dir="ltr"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">متن صفحه اصلی (Hero)</label>
                    <input
                      type="text"
                      value={heroTextInput}
                      onChange={(e) => setHeroTextInput(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={contactPhoneInput}
                      onChange={(e) => setContactPhoneInput(e.target.value)}
                      placeholder="شماره تماس"
                      className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    />
                    <input
                      type="text"
                      value={addressInput}
                      onChange={(e) => setAddressInput(e.target.value)}
                      placeholder="نشانی"
                      className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={footerTextInput}
                    onChange={(e) => setFooterTextInput(e.target.value)}
                    placeholder="متن فوتر..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  />
                  {isAdmin && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <input
                        type="password"
                        value={adminNewPwd}
                        onChange={(e) => setAdminNewPwd(e.target.value)}
                        placeholder="تغییر رمز مدیر کل (حداقل ۸ کاراکتر)"
                        className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                      />
                      <input
                        type="password"
                        value={adminRecoveryCodeInput}
                        onChange={(e) => setAdminRecoveryCodeInput(e.target.value)}
                        placeholder="کد بازیابی اضطراری جدید (حداقل ۸ کاراکتر)"
                        className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                      />
                    </div>
                  )}
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-extrabold cursor-pointer"
                  >
                    ذخیره تنظیمات سامانه
                  </button>
                </form>

                {/* Integrations + Broadcast + Backup */}
                <div className="lg:col-span-5 space-y-5">
                  {integrationStatus && (
                    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                      <h3 className="text-sm font-black">وضعیت سرویس‌های متصل</h3>
                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                          <span>سرویس ایمیل (Gmail SMTP)</span>
                          <span className={`font-bold ${integrationStatus.emailConfigured ? "text-emerald-600" : "text-amber-600"}`}>
                            {integrationStatus.emailConfigured ? `متصل (${integrationStatus.gmailUserMasked})` : "تنظیم‌نشده"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                          <span>فضای ابری Cloudinary</span>
                          <span className={`font-bold ${integrationStatus.cloudinaryConfigured ? "text-emerald-600" : "text-slate-500"}`}>
                            {integrationStatus.cloudinaryConfigured ? "فعال" : "ذخیره محلی"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                          <span>هوش مصنوعی Gemini</span>
                          <span className={`font-bold ${integrationStatus.geminiConfigured ? "text-emerald-600" : "text-amber-600"}`}>
                            {integrationStatus.geminiConfigured ? "فعال" : "غیرفعال"}
                          </span>
                        </div>
                      </div>
                    </section>
                  )}

                  <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                    <h3 className="text-sm font-black">ارسال اعلان همگانی به کاربران</h3>
                    <input
                      type="text"
                      value={broadcastTitle}
                      onChange={(e) => setBroadcastTitle(e.target.value)}
                      placeholder="عنوان اعلان..."
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    />
                    <textarea
                      rows={2}
                      value={broadcastContent}
                      onChange={(e) => setBroadcastContent(e.target.value)}
                      placeholder="متن پیام..."
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    />
                    <div className="flex gap-2">
                      <select
                        value={broadcastRole}
                        onChange={(e) => setBroadcastRole(e.target.value)}
                        className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                      >
                        <option value="">همه کاربران</option>
                        <option value="student">دانشجویان</option>
                        <option value="author">نویسندگان</option>
                        <option value="editor">دبیران</option>
                      </select>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch("/api/notifications/broadcast", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            credentials: "include",
                            body: JSON.stringify({
                              title: broadcastTitle,
                              content: broadcastContent,
                              targetRole: broadcastRole || null,
                            }),
                          });
                          const data = await parseJsonResponse<any>(res);
                          if (res.ok && data?.success) {
                            setBroadcastTitle("");
                            setBroadcastContent("");
                            showToast("اعلان همگانی ارسال شد", "success");
                          } else {
                            showToast(data?.error || "خطا در ارسال اعلان", "error");
                          }
                        }}
                        className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        ارسال
                      </button>
                    </div>
                  </section>

                  {isAdmin && (
                    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-black">پشتیبان‌گیری JSON</h3>
                        <p className="text-xs text-slate-400">دریافت نسخه پشتیبان کامل (بدون کلیدهای محرمانه)</p>
                      </div>
                      <a
                        href="/api/system/export"
                        download
                        className="px-4 py-2 bg-slate-900 dark:bg-teal-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
                      >
                        <Download className="w-4 h-4" />
                        دانلود
                      </a>
                    </section>
                  )}
                </div>
              </div>

              {/* Phase 10 Automation API Tokens */}
              {isAdmin && (
                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-black">توکن‌های API اتوماسیون انتشار مقاله</h3>
                      <p className="text-xs text-slate-400">
                        مقالات ارسالی با این توکن‌ها همیشه با وضعیت در صف بازبینی یا پیش‌نویس ثبت می‌شوند و بدون تایید انسانی منتشر نمی‌شوند.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={newTokenName}
                        onChange={(e) => setNewTokenName(e.target.value)}
                        placeholder="نام توکن"
                        className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                      />
                      <input
                        type="number"
                        value={newTokenDays}
                        onChange={(e) => setNewTokenDays(e.target.value)}
                        placeholder="روز اعتبار"
                        className="w-24 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch("/api/automation/tokens", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            credentials: "include",
                            body: JSON.stringify({ name: newTokenName, expiresInDays: Number(newTokenDays || 0) }),
                          });
                          const data = await parseJsonResponse<{ success?: boolean; token?: string; error?: string }>(res);
                          if (res.ok && data?.success && data.token) {
                            setCreatedTokenPlain(data.token);
                            showToast("توکن جدید صادر شد (فقط همین یک‌بار نمایش داده می‌شود)", "info");
                            await fetchAllAdminData();
                          } else {
                            showToast(data?.error || "خطا در صدور توکن", "error");
                          }
                        }}
                        className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                      >
                        صدور توکن
                      </button>
                    </div>
                  </div>

                  {createdTokenPlain && (
                    <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl flex items-center justify-between gap-3">
                      <code dir="ltr" className="text-xs font-mono text-amber-900 dark:text-amber-200 break-all">
                        {createdTokenPlain}
                      </code>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(createdTokenPlain);
                          showToast("توکن کپی شد", "success");
                        }}
                        className="px-3 py-1.5 bg-amber-600 text-white rounded-lg text-xs font-bold shrink-0 cursor-pointer"
                      >
                        کپی توکن
                      </button>
                    </div>
                  )}

                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {automationTokens.map((t) => (
                      <div key={t._id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div>
                          <span className="font-extrabold">{t.name}</span>
                          <span className="mx-2 font-mono text-slate-400" dir="ltr">
                            {t.tokenPrefix}...
                          </span>
                          {t.isRevoked && <span className="text-rose-600 font-bold">(باطل‌شده)</span>}
                        </div>
                        {!t.isRevoked && (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await fetch(`/api/automation/tokens/${t._id}/rotate`, { method: "POST", credentials: "include" });
                                const data = await parseJsonResponse<{ success?: boolean; token?: string }>(res);
                                if (res.ok && data?.token) {
                                  setCreatedTokenPlain(data.token);
                                  await fetchAllAdminData();
                                }
                              }}
                              className="px-2.5 py-1 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] font-bold cursor-pointer"
                            >
                              چرخش کلید
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await fetch(`/api/automation/tokens/${t._id}`, { method: "DELETE", credentials: "include" });
                                if (res.ok) {
                                  showToast("توکن باطل شد", "success");
                                  await fetchAllAdminData();
                                }
                              }}
                              className="px-2.5 py-1 text-rose-600 border border-rose-200 dark:border-rose-900 rounded-lg text-[11px] font-bold cursor-pointer"
                            >
                              ابطال
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Audit Logs */}
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h3 className="text-sm font-black">گزارش وقایع و ممیزی امنیتی (Audit Logs)</h3>
                  <input
                    type="text"
                    value={auditSearch}
                    onChange={(e) => setAuditSearch(e.target.value)}
                    placeholder="جستجو در رویدادها..."
                    className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs w-full sm:w-64"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400">
                        <th className="py-2 px-3">کاربر</th>
                        <th className="py-2 px-3">رویداد</th>
                        <th className="py-2 px-3">هدف</th>
                        <th className="py-2 px-3">زمان</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {paginatedAuditLogs.map((l, idx) => (
                        <tr key={l._id || idx}>
                          <td className="py-2.5 px-3 font-bold">{l.actorName || "سیستم"}</td>
                          <td className="py-2.5 px-3">{l.action}</td>
                          <td className="py-2.5 px-3 text-slate-500">{l.target}</td>
                          <td className="py-2.5 px-3 text-slate-400 tabular-nums">
                            {l.createdAt ? new Date(l.createdAt).toLocaleString("fa-IR") : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PaginationBar page={auditPage} totalItems={filteredAuditLogs.length} pageSize={15} onPageChange={setAuditPage} />
              </section>
            </div>
          )}

          {/* TAB 10: PROFILE */}
          {activeTab === "profile" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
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
                  if (data.user && onUpdateCurrentUser) onUpdateCurrentUser(data.user);
                  setOldPassword("");
                  setNewPassword("");
                  showToast("پروفایل بروزرسانی شد", "success");
                } else {
                  showToast(data?.error || "خطا در بروزرسانی پروفایل", "error");
                }
              }}
              className="max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
            >
              <h3 className="text-sm font-black">پروفایل و تنظیمات حساب من</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder="نام و نام خانوادگی"
                  className="px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                />
                <input
                  type="text"
                  value={profileSpecialty}
                  onChange={(e) => setProfileSpecialty(e.target.value)}
                  placeholder="تخصص علمی"
                  className="px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                />
              </div>
              <input
                type="email"
                value={profileEmail}
                onChange={(e) => setProfileEmail(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-left"
                dir="ltr"
              />
              <textarea
                rows={3}
                value={profileBio}
                onChange={(e) => setProfileBio(e.target.value)}
                placeholder="بیوگرافی علمی..."
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="رمز عبور فعلی (اختیاری)"
                  className="px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="رمز عبور جدید"
                  className="px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                />
              </div>
              <button type="submit" className="px-5 py-2.5 bg-teal-600 text-white rounded-xl text-xs font-extrabold cursor-pointer">
                ذخیره اطلاعات
              </button>
            </form>
          )}
        </main>
      </div>

      {/* EDITORIAL REVISION / REJECT MODAL */}
      <ConfirmModal
        open={Boolean(editorialModal)}
        title={editorialModal?.action === "request_revision" ? "درخواست اصلاح و بازبینی مقاله" : "رد مقاله علمی"}
        message={
          editorialModal
            ? `پیام شما برای نویسنده مقاله «${editorialModal.post.title}» به عنوان اعلان ارسال خواهد شد.`
            : ""
        }
        confirmLabel={editorialModal?.action === "request_revision" ? "ارسال جهت اصلاح" : "تایید رد مقاله"}
        tone={editorialModal?.action === "request_revision" ? "warning" : "danger"}
        requireInputLabel="یادداشت و توضیحات دبیر تحریریه"
        inputValue={editorialModal?.reason || ""}
        onInputChange={(val) => setEditorialModal((prev) => (prev ? { ...prev, reason: val } : prev))}
        onCancel={() => setEditorialModal(null)}
        onConfirm={async () => {
          if (!editorialModal) return;
          const { post, action, reason } = editorialModal;
          setEditorialModal(null);
          await handlePostAction(post._id, action, reason);
        }}
      />

      {/* QUIZ MANAGER MODAL */}
      {quizModalCourse && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black">مدیریت آزمون دوره: {quizModalCourse.title}</h3>
                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => setQuizModalTab("editor")}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      quizModalTab === "editor" ? "bg-teal-600 text-white" : "bg-slate-100 dark:bg-slate-800"
                    }`}
                  >
                    سوالات و تنظیمات
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuizModalTab("stats")}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      quizModalTab === "stats" ? "bg-teal-600 text-white" : "bg-slate-100 dark:bg-slate-800"
                    }`}
                  >
                    آمار و نتایج دانشجویان
                  </button>
                </div>
              </div>
              <button type="button" onClick={() => setQuizModalCourse(null)} className="p-1.5 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {quizModalTab === "editor" ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={quizTitle}
                      onChange={(e) => setQuizTitle(e.target.value)}
                      placeholder="عنوان آزمون"
                      className="sm:col-span-2 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={quizPassingPct}
                      onChange={(e) => setQuizPassingPct(Number(e.target.value))}
                      placeholder="حد نصاب قبولی (%)"
                      className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs tabular-nums"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={quizIsAvailable}
                        onChange={(e) => setQuizIsAvailable(e.target.checked)}
                      />
                      <span>آزمون برای دانشجویان فعال و در دسترس باشد</span>
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={isQuizBusy}
                        onClick={handleGenerateAiQuiz}
                        className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        تولید با AI
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setQuizQuestions((prev) => [
                            ...prev,
                            { questionText: "", options: ["", "", "", ""], correctAnswerIndex: 0, explanation: "" },
                          ])
                        }
                        className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        + سوال جدید
                      </button>
                    </div>
                  </div>

                  {quizQuestions.map((q, qIdx) => (
                    <div key={qIdx} className="p-4 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black">سوال {(qIdx + 1).toLocaleString("fa-IR")}</span>
                        <button
                          type="button"
                          onClick={() => setQuizQuestions((prev) => prev.filter((_, i) => i !== qIdx))}
                          className="text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={q.questionText}
                        onChange={(e) =>
                          setQuizQuestions((prev) =>
                            prev.map((item, i) => (i === qIdx ? { ...item, questionText: e.target.value } : item))
                          )
                        }
                        placeholder="صورت سوال..."
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {[0, 1, 2, 3].map((optIdx) => (
                          <div key={optIdx} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`correct-${qIdx}`}
                              checked={Number(q.correctAnswerIndex || 0) === optIdx}
                              onChange={() =>
                                setQuizQuestions((prev) =>
                                  prev.map((item, i) => (i === qIdx ? { ...item, correctAnswerIndex: optIdx } : item))
                                )
                              }
                            />
                            <input
                              type="text"
                              value={q.options?.[optIdx] || ""}
                              onChange={(e) =>
                                setQuizQuestions((prev) =>
                                  prev.map((item, i) => {
                                    if (i !== qIdx) return item;
                                    const nextOpts = [...(item.options || ["", "", "", ""])];
                                    nextOpts[optIdx] = e.target.value;
                                    return { ...item, options: nextOpts };
                                  })
                                )
                              }
                              placeholder={`گزینه ${(optIdx + 1).toLocaleString("fa-IR")}`}
                              className="flex-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                            />
                          </div>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={q.explanation || ""}
                        onChange={(e) =>
                          setQuizQuestions((prev) =>
                            prev.map((item, i) => (i === qIdx ? { ...item, explanation: e.target.value } : item))
                          )
                        }
                        placeholder="توضیح علمی پاسخ (نمایش پس از ثبت آزمون دانشجو)"
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                      />
                    </div>
                  ))}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={isQuizBusy}
                      onClick={handleSaveQuiz}
                      className="px-5 py-2.5 bg-teal-600 text-white rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-50"
                    >
                      {isQuizBusy ? "در حال ذخیره..." : "ذخیره آزمون دوره"}
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-center">
                      <p className="text-[11px] text-slate-400">تعداد شرکت</p>
                      <p className="text-lg font-black tabular-nums">{(quizStats?.totalAttempts || 0).toLocaleString("fa-IR")}</p>
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-center">
                      <p className="text-[11px] text-slate-400">قبول‌شده‌ها</p>
                      <p className="text-lg font-black tabular-nums text-emerald-600">{(quizStats?.passedCount || 0).toLocaleString("fa-IR")}</p>
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-center">
                      <p className="text-[11px] text-slate-400">نرخ قبولی</p>
                      <p className="text-lg font-black tabular-nums">{(quizStats?.passRate || 0).toLocaleString("fa-IR")}٪</p>
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-center">
                      <p className="text-[11px] text-slate-400">میانگین نمره</p>
                      <p className="text-lg font-black tabular-nums">{(quizStats?.averageScore || 0).toLocaleString("fa-IR")}٪</p>
                    </div>
                  </div>
                  {(quizStats?.recentAttempts || []).length === 0 ? (
                    <EmptyState title="آزمونی ثبت نشده" description="هنوز دانشجویی در این آزمون شرکت نکرده است." />
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {quizStats!.recentAttempts.map((a: any, idx: number) => (
                        <div key={a._id || idx} className="py-2.5 flex items-center justify-between">
                          <span>{a.studentName || "دانشجو"}</span>
                          <span className={`font-bold tabular-nums ${a.passed ? "text-emerald-600" : "text-rose-600"}`}>
                            {a.score}٪ ({a.passed ? "قبول" : "مردود"})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ROLE & PERMISSIONS MODAL */}
      {roleModalUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black">تنظیم نقش و دسترسی: {roleModalUser.name}</h3>
              <button type="button" onClick={() => setRoleModalUser(null)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value as any)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
            >
              <option value="student">دانشجو</option>
              <option value="author">نویسنده</option>
              <option value="editor">دبیر علمی</option>
              {isAdmin && <option value="admin">مدیر ارشد</option>}
            </select>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {AVAILABLE_PERMISSIONS.map((perm) => {
                const checked = targetPermissions.includes(perm.key);
                return (
                  <label key={perm.key} className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setTargetPermissions((prev) =>
                          prev.includes(perm.key) ? prev.filter((k) => k !== perm.key) : [...prev, perm.key]
                        )
                      }
                    />
                    <span>{perm.label}</span>
                  </label>
                );
              })}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRoleModalUser(null)} className="px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold cursor-pointer">
                انصراف
              </button>
              <button type="button" onClick={handleSaveUserRole} className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold cursor-pointer">
                ذخیره دسترسی‌ها
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PASSWORD MODAL */}
      {passwordModalUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-sm w-full p-6 space-y-4">
            <h3 className="text-sm font-black">تغییر رمز عبور: {passwordModalUser.name}</h3>
            <input
              type="password"
              value={tempPasswordInput}
              onChange={(e) => setTempPasswordInput(e.target.value)}
              placeholder="رمز عبور جدید (حداقل ۶ کاراکتر)"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPasswordModalUser(null)} className="px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold cursor-pointer">
                انصراف
              </button>
              <button
                type="button"
                onClick={async () => {
                  const ok = await handleUserAction(passwordModalUser.id || passwordModalUser._id || "", "changePassword", tempPasswordInput);
                  if (ok) setPasswordModalUser(null);
                }}
                className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                ثبت رمز جدید
              </button>
            </div>
          </div>
        </div>
      )}

      {/* USER ACTIVITY MODAL */}
      {activityDrawerData && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-black">سوابق فعالیت: {activityDrawerData.user?.name}</h3>
              <button type="button" onClick={() => setActivityDrawerData(null)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-center">
                  <p className="text-slate-400">مقالات</p>
                  <p className="text-base font-black tabular-nums">{(activityDrawerData.postsCount || 0).toLocaleString("fa-IR")}</p>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-center">
                  <p className="text-slate-400">آزمون‌ها</p>
                  <p className="text-base font-black tabular-nums">{(activityDrawerData.quizAttemptsCount || 0).toLocaleString("fa-IR")}</p>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-center">
                  <p className="text-slate-400">دوره‌های ثبت‌نامی</p>
                  <p className="text-base font-black tabular-nums">{(activityDrawerData.enrolledCourses?.length || 0).toLocaleString("fa-IR")}</p>
                </div>
              </div>
              {activityDrawerData.posts?.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="font-black">آخرین مقالات</h4>
                  {activityDrawerData.posts.map((p: any) => (
                    <div key={p._id} className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl flex items-center justify-between">
                      <span className="truncate">{p.title}</span>
                      <StatusBadge status={p.status} />
                    </div>
                  ))}
                </div>
              )}
              {activityDrawerData.auditLogs?.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="font-black">رویدادهای ثبت‌شده</h4>
                  {activityDrawerData.auditLogs.map((l: any, i: number) => (
                    <div key={i} className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg flex justify-between gap-2">
                      <span>{l.action}: {l.target}</span>
                      <span className="text-slate-400 tabular-nums">{l.createdAt ? new Date(l.createdAt).toLocaleDateString("fa-IR") : ""}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* REQUEST ACTION MODAL */}
      <ConfirmModal
        open={Boolean(reqActionModal)}
        title={reqActionModal?.action === "approve" ? "تایید درخواست عضویت نویسنده" : "رد درخواست عضویت"}
        message={`درخواست ${reqActionModal?.req.name || ""} (${reqActionModal?.req.email || ""})`}
        confirmLabel={reqActionModal?.action === "approve" ? "تایید و ایجاد حساب" : "رد درخواست"}
        tone={reqActionModal?.action === "approve" ? "primary" : "danger"}
        requireInputLabel="پیام اختیاری برای ارسال ایمیل به متقاضی"
        inputValue={reqActionModal?.message || ""}
        onInputChange={(val) => setReqActionModal((prev) => (prev ? { ...prev, message: val } : prev))}
        onCancel={() => setReqActionModal(null)}
        onConfirm={async () => {
          if (!reqActionModal) return;
          const res = await fetch("/api/requests/action", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
              requestId: reqActionModal.req._id,
              action: reqActionModal.action,
              adminMessage: reqActionModal.message,
            }),
          });
          const data = await parseJsonResponse<any>(res);
          setReqActionModal(null);
          if (res.ok && data?.success) {
            showToast(data.message || "درخواست پردازش شد", "success");
            await fetchAllAdminData();
            await onRefreshData();
          } else {
            showToast(data?.error || "خطا در پردازش درخواست", "error");
          }
        }}
      />

      {/* TEMP PASSWORD RESULT MODAL */}
      {resetResultModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-sm w-full p-6 space-y-4 text-center">
            <h3 className="text-sm font-black">رمز عبور موقت صادر شد</h3>
            <p className="text-xs text-slate-500">
              کاربر: {resetResultModal.name} ({resetResultModal.email})
            </p>
            <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl font-mono text-sm font-black" dir="ltr">
              {resetResultModal.password}
            </div>
            <div className="flex gap-2 justify-center">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(resetResultModal.password);
                  showToast("رمز موقت کپی شد", "success");
                }}
                className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                کپی رمز
              </button>
              <button
                type="button"
                onClick={() => setResetResultModal(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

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
