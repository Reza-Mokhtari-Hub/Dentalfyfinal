import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  FileText,
  Code,
  Eye,
  Sparkles,
  SlidersHorizontal,
  PlusCircle,
  Trash2,
  ArrowUp,
  ArrowDown,
  Upload,
  FolderOpen,
  CheckCircle,
  AlertTriangle,
  BookOpen,
  ChevronRight,
  Monitor,
  Smartphone,
  Moon,
  Sun,
  Terminal,
  Copy,
  Check,
  Wand2,
  X,
  RefreshCw,
  Code2,
  HelpCircle,
  ExternalLink
} from "lucide-react";
import {
  IUser,
  ICourse,
  ICategory,
  IPost,
  IBlock,
  IPostReference,
  IMediaAsset,
  PostStatus
} from "../types";
import { ClinicalHtmlRenderer } from "./ClinicalHtmlRenderer";
import { parseJsonResponse, sanitizeClientUrl, toSafeVideoEmbedUrl } from "../utils/safety";
import { resolveAuthorAvatar } from "../utils/mediaAssets";

interface ArticleEditorProps {
  currentUser: IUser;
  initialPost?: IPost | null;
  courses: ICourse[];
  categories: ICategory[];
  canPublishDirect: boolean;
  onCancel: () => void;
  onSaved: (savedPost?: IPost) => void;
  onRefreshCourses?: () => Promise<void> | void;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

function generateSlugFromTitle(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^\w\u0600-\u06FF\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 70);
  return cleaned || `article-${Date.now().toString().slice(-5)}`;
}

function convertBlocksToHtml(blocks: IBlock[]): string {
  if (!blocks || blocks.length === 0) return "<!-- محتوای مقاله -->";
  return blocks
    .map((b) => {
      switch (b.type) {
        case "heading": {
          const val = typeof b.value === "object" ? b.value : { text: b.value || "", level: "h2" };
          const tag = val.level === "h3" ? "h3" : "h2";
          const cls =
            val.level === "h3"
              ? "text-lg font-bold text-slate-800 dark:text-slate-100 border-r-4 border-emerald-500 pr-2 my-4"
              : "text-xl font-black text-slate-900 dark:text-slate-100 border-r-4 border-teal-600 pr-3 my-5";
          return `<${tag} class="${cls}">${val.text || ""}</${tag}>`;
        }
        case "text": {
          const text = typeof b.value === "object" ? b.value?.text || "" : b.value || "";
          return `<p class="my-4 text-slate-700 dark:text-slate-200 leading-relaxed">${String(text).replace(/\n/g, "<br/>")}</p>`;
        }
        case "quote": {
          const val = typeof b.value === "object" ? b.value : { text: b.value || "", author: "دنتالفای" };
          return `<blockquote class="p-4 my-4 bg-teal-50 dark:bg-slate-800 border-r-4 border-teal-600 rounded-lg text-teal-900 dark:text-teal-200">\n  <p>«${val.text || ""}»</p>\n  ${val.author ? `<cite class="block mt-2 text-xs font-bold text-teal-700 dark:text-teal-400 not-italic">— ${val.author}</cite>` : ""}\n</blockquote>`;
        }
        case "code": {
          const val = typeof b.value === "object" ? b.value : { code: String(b.value || ""), language: "clinical" };
          return `<pre dir="ltr" class="p-4 my-4 bg-slate-950 text-emerald-300 rounded-xl text-xs font-mono overflow-x-auto"><code>${val.code || ""}</code></pre>`;
        }
        case "list": {
          const val =
            typeof b.value === "object" && !Array.isArray(b.value)
              ? b.value
              : { items: Array.isArray(b.value) ? b.value : [""], listType: "bullet" };
          const tag = val.listType === "ordered" ? "ol" : "ul";
          const listCls =
            val.listType === "ordered"
              ? "list-decimal pr-6 my-4 space-y-2 text-slate-700 dark:text-slate-200 text-sm"
              : "list-disc pr-6 my-4 space-y-2 text-slate-700 dark:text-slate-200 text-sm";
          const items = (val.items || []).map((it: string) => `  <li>${it}</li>`).join("\n");
          return `<${tag} class="${listCls}">\n${items}\n</${tag}>`;
        }
        case "image": {
          const val = typeof b.value === "object" ? b.value : { url: b.value || "", caption: "" };
          return `<figure class="my-6 text-center">\n  <img src="${val.url || ""}" alt="${val.caption || "تصویر بالینی"}" class="rounded-xl border border-slate-200 dark:border-slate-700 max-h-96 mx-auto object-cover"/>\n  ${val.caption ? `<figcaption class="mt-2 text-xs text-slate-500">${val.caption}</figcaption>` : ""}\n</figure>`;
        }
        case "video": {
          const val = typeof b.value === "object" ? b.value : { url: b.value || "", caption: "" };
          return `<div class="my-6 aspect-video rounded-xl overflow-hidden bg-slate-950 border border-slate-800">\n  <iframe src="${val.url || ""}" class="w-full h-full" allowfullscreen></iframe>\n</div>`;
        }
        case "pdf": {
          const val = typeof b.value === "object" ? b.value : { url: b.value || "", name: "فایل راهنما" };
          return `<div class="my-4 p-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between">\n  <span class="font-bold text-xs text-teal-700 dark:text-teal-300">${val.name || "سند ضمیمه"}</span>\n  <a href="${val.url || "#"}" download class="px-4 py-2 bg-teal-600 text-white font-bold text-xs rounded-lg">دانلود PDF</a>\n</div>`;
        }
        case "divider":
          return `<hr class="my-6 border-t border-dashed border-slate-300 dark:border-slate-700"/>`;
        case "html":
          return typeof b.value === "object" ? b.value?.code || b.value?.text || "" : b.value || "";
        default:
          return "";
      }
    })
    .filter(Boolean)
    .join("\n\n");
}

export function ArticleEditor({
  currentUser,
  initialPost = null,
  courses,
  categories,
  canPublishDirect,
  onCancel,
  onSaved,
  onRefreshCourses,
  onNotify
}: ArticleEditorProps) {
  const [subTab, setSubTab] = useState<"edit" | "html_code" | "preview">("edit");

  // Core Post State
  const [activePostId, setActivePostId] = useState<string | null>(initialPost?._id || null);
  const [currentPostStatus, setCurrentPostStatus] = useState<PostStatus>(initialPost?.status || "draft");
  const [serverUpdatedAt, setServerUpdatedAt] = useState<string | null>(initialPost?.updatedAt || null);

  const [title, setTitle] = useState<string>(initialPost?.title || "");
  const [slug, setSlug] = useState<string>(initialPost?.slug || "");
  const [category, setCategory] = useState<string>(
    initialPost?.category || categories[0]?.name || categories[0]?.slug || "ترمیمی و زیبایی"
  );
  const [courseId, setCourseId] = useState<string>(
    initialPost
      ? typeof initialPost.course === "object"
        ? initialPost.course?._id || ""
        : (initialPost.course as string) || ""
      : courses[0]?._id || ""
  );
  const [tags, setTags] = useState<string>(Array.isArray(initialPost?.tags) ? initialPost!.tags!.join("، ") : "");
  const [summary, setSummary] = useState<string>(initialPost?.summary || "");
  const [coverImage, setCoverImage] = useState<string>(initialPost?.coverImage || "");
  const [blocks, setBlocks] = useState<IBlock[]>(
    initialPost?.content && initialPost.content.length > 0
      ? initialPost.content
      : [{ id: `b-${Date.now()}`, type: "text", value: "" }]
  );
  const [references, setReferences] = useState<IPostReference[]>(
    Array.isArray(initialPost?.references) ? initialPost!.references! : []
  );

  // SEO State
  const [showSeo, setShowSeo] = useState(false);
  const [seoTitle, setSeoTitle] = useState<string>(initialPost?.seoTitle || "");
  const [seoDescription, setSeoDescription] = useState<string>(initialPost?.seoDescription || "");
  const [seoKeywords, setSeoKeywords] = useState<string>(
    Array.isArray(initialPost?.seoKeywords) ? initialPost!.seoKeywords!.join(", ") : ""
  );

  // Reference Form Inputs
  const [newRefTitle, setNewRefTitle] = useState("");
  const [newRefAuthors, setNewRefAuthors] = useState("");
  const [newRefSource, setNewRefSource] = useState("");
  const [newRefYear, setNewRefYear] = useState("");
  const [newRefDoi, setNewRefDoi] = useState("");
  const [newRefUrl, setNewRefUrl] = useState("");

  // Quick Add Course
  const [showQuickAddCourse, setShowQuickAddCourse] = useState(false);
  const [quickCourseTitle, setQuickCourseTitle] = useState("");
  const [quickCourseAdding, setQuickCourseAdding] = useState(false);

  // HTML5 Studio State
  const [fullHtmlInput, setFullHtmlInput] = useState<string>(() =>
    convertBlocksToHtml(initialPost?.content || [])
  );
  const [htmlPreviewDevice, setHtmlPreviewDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [htmlPreviewTheme, setHtmlPreviewTheme] = useState<"light" | "dark">("light");
  const [htmlCopied, setHtmlCopied] = useState(false);

  // Live Article Preview Viewport State
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [previewDark, setPreviewDark] = useState<boolean>(false);

  // AI Draft Generator State
  const [aiTopic, setAiTopic] = useState("");
  const [aiShowAdvanced, setAiShowAdvanced] = useState(false);
  const [aiAudience, setAiAudience] = useState<"specialists" | "patients">("specialists");
  const [aiFormat, setAiFormat] = useState("comprehensive_article");
  const [aiDepth, setAiDepth] = useState("ultra_deep");
  const [aiIncludeInteractive, setAiIncludeInteractive] = useState(true);
  const [aiGenerating, setAiGenerating] = useState(false);

  // Media Library Picker Modal State
  const [mediaTarget, setMediaTarget] = useState<null | "cover" | { blockId: string; mode: "image" | "pdf" }>(null);
  const [mediaList, setMediaList] = useState<IMediaAsset[]>([]);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  // Saving, Autosave & Conflict State
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState<"idle" | "saving" | "saved" | "error" | "conflict">("idle");
  const [lastAutosavedAt, setLastAutosavedAt] = useState<string | null>(null);
  const [conflictServerTime, setConflictServerTime] = useState<string | null>(null);

  const isFirstMount = useRef(true);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const markDirty = useCallback(() => {
    setIsDirty(true);
    setAutosaveStatus((prev) => (prev === "conflict" ? "conflict" : "idle"));
  }, []);

  // Watch content fields for dirty tracking
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    markDirty();
  }, [title, slug, category, courseId, tags, summary, coverImage, blocks, references, seoTitle, seoDescription, seoKeywords, markDirty]);

  const buildPayload = useCallback(
    (targetStatus: PostStatus, extra?: Record<string, any>) => ({
      postId: activePostId,
      title: title.trim(),
      slug: slug.trim() || undefined,
      content: blocks,
      courseId: courseId || undefined,
      category: category || undefined,
      authorId: currentUser.id || currentUser._id,
      status: targetStatus,
      tags: tags
        .split(/[,،]/)
        .map((t) => t.trim())
        .filter(Boolean),
      summary: summary.trim(),
      coverImage: coverImage.trim(),
      references,
      seoTitle: seoTitle.trim() || undefined,
      seoDescription: seoDescription.trim() || undefined,
      seoKeywords: seoKeywords
        .split(/[,،]/)
        .map((k) => k.trim())
        .filter(Boolean),
      ...extra
    }),
    [activePostId, title, slug, blocks, courseId, category, currentUser, tags, summary, coverImage, references, seoTitle, seoDescription, seoKeywords]
  );

  // Debounced Real Autosave (2.5s inactivity)
  useEffect(() => {
    if (!isDirty || isSaving || autosaveStatus === "conflict") return;
    if (title.trim().length < 3) return;

    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(async () => {
      setAutosaveStatus("saving");
      try {
        if (!activePostId) {
          const res = await fetch("/api/posts/create", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(buildPayload("draft"))
          });
          const data = await parseJsonResponse<{ post?: IPost }>(res);
          if (res.ok && data?.post?._id) {
            setActivePostId(data.post._id);
            setCurrentPostStatus(data.post.status);
            setServerUpdatedAt(data.post.updatedAt);
            setIsDirty(false);
            setAutosaveStatus("saved");
            setLastAutosavedAt(new Date().toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" }));
          } else {
            setAutosaveStatus("error");
          }
        } else {
          // Preserve current status so autosaving a published post doesn't downgrade it,
          // unless it's draft/revision_required/rejected where draft/current status is safe.
          const safeAutosaveStatus: PostStatus =
            currentPostStatus === "published" || currentPostStatus === "approved" || currentPostStatus === "pending"
              ? currentPostStatus
              : "draft";
          const res = await fetch("/api/posts/update", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(
              buildPayload(safeAutosaveStatus, {
                isAutosave: true,
                expectedUpdatedAt: serverUpdatedAt || undefined
              })
            )
          });
          const data = await parseJsonResponse<{
            conflict?: boolean;
            serverUpdatedAt?: string;
            post?: IPost;
          }>(res);

          if (res.status === 409 && data?.conflict) {
            setConflictServerTime(data.serverUpdatedAt || null);
            setAutosaveStatus("conflict");
          } else if (res.ok && data?.post) {
            setServerUpdatedAt(data.post.updatedAt);
            setIsDirty(false);
            setAutosaveStatus("saved");
            setLastAutosavedAt(new Date().toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" }));
          } else {
            setAutosaveStatus("error");
          }
        }
      } catch {
        setAutosaveStatus("error");
      }
    }, 2500);

    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, [isDirty, isSaving, autosaveStatus, title, activePostId, currentPostStatus, serverUpdatedAt, buildPayload]);

  const loadMediaLibrary = async () => {
    setLoadingMedia(true);
    try {
      const res = await fetch("/api/media/list", { credentials: "include" });
      const data = await parseJsonResponse<IMediaAsset[]>(res);
      if (Array.isArray(data)) setMediaList(data);
    } catch {
      onNotify("خطا در بارگذاری کتابخانه رسانه.", "error");
    } finally {
      setLoadingMedia(false);
    }
  };

  const openMediaModal = (target: "cover" | { blockId: string; mode: "image" | "pdf" }) => {
    setMediaTarget(target);
    loadMediaLibrary();
  };

  const applyUploadedOrPickedUrl = (url: string, titleHint?: string) => {
    if (!mediaTarget) return;
    if (mediaTarget === "cover") {
      setCoverImage(url);
    } else {
      setBlocks((prev) =>
        prev.map((b) => {
          if (b.id !== mediaTarget.blockId) return b;
          if (mediaTarget.mode === "image") {
            const cur = typeof b.value === "object" ? b.value : { url: "", caption: "" };
            return { ...b, value: { ...cur, url } };
          }
          const cur = typeof b.value === "object" ? b.value : { url: "", name: "" };
          return { ...b, value: { ...cur, url, name: cur.name || titleHint || "فایل راهنمای بالینی" } };
        })
      );
    }
    setMediaTarget(null);
  };

  const uploadFileToServer = async (
    file: File,
    fileType: "image" | "pdf",
    onUrlReady: (url: string, name?: string) => void
  ) => {
    setUploadingMedia(true);
    try {
      const base64String = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Read error"));
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/media/upload", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          file: base64String,
          fileType,
          title: file.name
        })
      });
      const data = await parseJsonResponse<{ url?: string; error?: string }>(res);
      if (res.ok && data?.url) {
        onUrlReady(data.url, file.name);
        onNotify("فایل با موفقیت آپلود شد.");
      } else {
        onNotify(data?.error || "آپلود فایل ناموفق بود.", "error");
      }
    } catch {
      onNotify("خطا در آپلود فایل.", "error");
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleSaveExplicit = async (targetStatus: "draft" | "pending" | "published", forceOverwrite = false) => {
    if (isSaving) return;
    if (!title.trim()) {
      onNotify("عنوان مقاله الزامی است.", "error");
      return;
    }

    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    setIsSaving(true);

    try {
      const endpoint = activePostId ? "/api/posts/update" : "/api/posts/create";
      const payload = buildPayload(
        targetStatus,
        activePostId && !forceOverwrite && serverUpdatedAt ? { expectedUpdatedAt: serverUpdatedAt } : {}
      );
      const res = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await parseJsonResponse<{
        success?: boolean;
        post?: IPost;
        message?: string;
        error?: string;
        conflict?: boolean;
        serverUpdatedAt?: string;
      }>(res);

      if (res.status === 409 && data?.conflict) {
        setConflictServerTime(data.serverUpdatedAt || null);
        setAutosaveStatus("conflict");
        onNotify("این مقاله همزمان در پنجره یا نشست دیگری ویرایش شده است. لطفاً وضعیت تعارض را بررسی کنید.", "error");
        return;
      }

      if (res.ok && data?.success) {
        setIsDirty(false);
        setAutosaveStatus("saved");
        if (data.post?._id) setActivePostId(data.post._id);
        if (data.post?.updatedAt) setServerUpdatedAt(data.post.updatedAt);
        if (data.post?.status) setCurrentPostStatus(data.post.status);
        onNotify(data.message || "مقاله با موفقیت ذخیره شد.");
        onSaved(data.post);
      } else {
        onNotify(data?.error || "خطا در ذخیره مقاله.", "error");
      }
    } catch {
      onNotify("خطا در برقراری ارتباط با سرور.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleReloadServerCopy = async () => {
    if (!activePostId) return;
    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(activePostId)}`, { credentials: "include" });
      const latest = await parseJsonResponse<IPost>(res);
      if (res.ok && latest?._id) {
        setTitle(latest.title);
        setSlug(latest.slug || "");
        setSummary(latest.summary || "");
        setCoverImage(latest.coverImage || "");
        setBlocks(latest.content || []);
        setReferences(latest.references || []);
        setServerUpdatedAt(latest.updatedAt);
        setCurrentPostStatus(latest.status);
        setConflictServerTime(null);
        setAutosaveStatus("idle");
        setIsDirty(false);
        onNotify("آخرین نسخه سرور بارگذاری شد.");
      }
    } catch {
      onNotify("خطا در بارگذاری نسخه سرور.", "error");
    }
  };

  const handleQuickAddCourse = async () => {
    if (!quickCourseTitle.trim()) return;
    setQuickCourseAdding(true);
    try {
      const res = await fetch("/api/courses/create", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: quickCourseTitle.trim(),
          description: "سرفصل آموزشی دنتالفای"
        })
      });
      const data = await parseJsonResponse<{ success?: boolean; course?: ICourse; error?: string }>(res);
      if (res.ok && data?.success && data.course?._id) {
        setQuickCourseTitle("");
        setShowQuickAddCourse(false);
        await onRefreshCourses?.();
        setCourseId(data.course._id);
        onNotify(`درس «${data.course.title}» ایجاد و انتخاب شد.`);
      } else {
        onNotify(data?.error || "خطا در ایجاد درس.", "error");
      }
    } catch {
      onNotify("خطا در اتصال به سرور.", "error");
    } finally {
      setQuickCourseAdding(false);
    }
  };

  const handleAIGenerate = async () => {
    if (!aiTopic.trim()) {
      onNotify("لطفاً موضوع مقاله را وارد کنید.", "error");
      return;
    }
    setAiGenerating(true);
    try {
      const res = await fetch("/api/ai/generate-post", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: aiTopic.trim(),
          audience: aiAudience,
          format: aiFormat,
          depth: aiDepth,
          includeInteractive: aiIncludeInteractive
        })
      });
      const data = await parseJsonResponse<{
        success?: boolean;
        title?: string;
        summary?: string;
        tags?: string;
        blocks?: IBlock[];
        error?: string;
      }>(res);
      if (res.ok && data?.success) {
        if (data.title) {
          setTitle(data.title);
          if (!slug) setSlug(generateSlugFromTitle(data.title));
        }
        if (data.summary) setSummary(data.summary);
        if (data.tags) setTags(data.tags);
        if (Array.isArray(data.blocks) && data.blocks.length > 0) setBlocks(data.blocks);
        onNotify("پیش‌نویس تخصصی مقاله توسط دستیار هوشمند تولید شد.");
      } else {
        onNotify(data?.error || "سرویس تولید هوشمند در حال حاضر در دسترس نیست.", "error");
      }
    } catch {
      onNotify("خطا در ارتباط با سرویس هوش مصنوعی.", "error");
    } finally {
      setAiGenerating(false);
    }
  };

  const addBlock = (type: IBlock["type"]) => {
    let defaultValue: any = "";
    if (type === "heading") defaultValue = { text: "", level: "h2" };
    else if (type === "list") defaultValue = { items: [""], listType: "bullet" };
    else if (type === "quote") defaultValue = { text: "", author: currentUser.name };
    else if (type === "code") defaultValue = { code: "", language: "clinical-protocol" };
    else if (type === "image") defaultValue = { url: "", caption: "" };
    else if (type === "video") defaultValue = { url: "", caption: "" };
    else if (type === "pdf") defaultValue = { url: "", name: "" };
    else if (type === "quiz")
      defaultValue = {
        question: "",
        options: ["", "", "", ""],
        correctAnswer: 0,
        explanation: ""
      };
    else if (type === "html")
      defaultValue = {
        code: `<div class="p-4 bg-teal-50 dark:bg-slate-800 border-r-4 border-teal-600 rounded-xl my-4">\n  <h4 class="font-bold text-sm mb-1 text-teal-800 dark:text-teal-300">نکته بالینی</h4>\n  <p class="text-xs leading-relaxed">متن نکته تخصصی را اینجا بنویسید...</p>\n</div>`
      };

    setBlocks((prev) => [
      ...prev,
      { id: `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, type, value: defaultValue }
    ]);
  };

  const updateBlock = (id: string, val: any) => {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, value: val } : b)));
  };

  const moveBlock = (index: number, dir: "up" | "down") => {
    const target = dir === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= blocks.length) return;
    const copy = [...blocks];
    const tmp = copy[index];
    copy[index] = copy[target];
    copy[target] = tmp;
    setBlocks(copy);
  };

  const removeBlock = (id: string) => {
    setBlocks((prev) => prev.filter((b) => b.id !== id));
  };

  const handleAddReference = () => {
    if (!newRefTitle.trim()) {
      onNotify("عنوان رفرنس علمی الزامی است.", "error");
      return;
    }
    const cleanUrl = newRefUrl.trim() ? sanitizeClientUrl(newRefUrl.trim()) : "";
    if (newRefUrl.trim() && !cleanUrl) {
      onNotify("آدرس URL رفرنس باید با http یا https شروع شود.", "error");
      return;
    }
    setReferences((prev) => [
      ...prev,
      {
        title: newRefTitle.trim(),
        authors: newRefAuthors.trim() || undefined,
        source: newRefSource.trim() || undefined,
        year: newRefYear.trim() || undefined,
        doi: newRefDoi.trim() || undefined,
        url: cleanUrl || undefined
      }
    ]);
    setNewRefTitle("");
    setNewRefAuthors("");
    setNewRefSource("");
    setNewRefYear("");
    setNewRefDoi("");
    setNewRefUrl("");
  };

  const handleBeautifyHtml = () => {
    if (!fullHtmlInput.trim()) return;
    let indent = 0;
    const lines = fullHtmlInput.replace(/>\s*</g, ">\n<").split("\n");
    const formatted = lines
      .map((line) => {
        const trimmed = line.trim();
        if (!trimmed) return "";
        if (/^<\//.test(trimmed)) indent = Math.max(0, indent - 1);
        const out = "  ".repeat(indent) + trimmed;
        if (/^<[^\/!?][^>]*[^\/]>$/.test(trimmed) && !/^<(img|hr|br|input|meta|link|source)/i.test(trimmed)) {
          indent++;
        }
        return out;
      })
      .filter(Boolean)
      .join("\n");
    setFullHtmlInput(formatted);
    onNotify("کد HTML مرتب‌سازی شد.");
  };

  const handleApplyHtmlStudio = () => {
    if (!fullHtmlInput.trim()) return;
    setBlocks([
      {
        id: `b-html-${Date.now()}`,
        type: "html",
        value: { code: fullHtmlInput }
      }
    ]);
    setSubTab("edit");
    onNotify("ساختار HTML در مقاله اعمال شد.");
  };

  const feedbackText = initialPost?.revisionNote || initialPost?.rejectionReason;

  return (
    <div className="space-y-6 max-w-5xl mx-auto" dir="rtl">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-bold cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" /> بازگشت به فهرست
          </button>

          <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
            {autosaveStatus === "saving" && (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-teal-600" />
                <span className="text-teal-600">در حال ذخیره خودکار...</span>
              </>
            )}
            {autosaveStatus === "saved" && lastAutosavedAt && (
              <>
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-600">ذخیره خودکار ({lastAutosavedAt})</span>
              </>
            )}
            {autosaveStatus === "error" && (
              <span className="text-amber-600">خطا در ذخیره خودکار — لطفاً دستی ذخیره کنید</span>
            )}
            {autosaveStatus === "idle" && isDirty && <span className="text-slate-400">تغییرات ذخیره‌نشده</span>}
          </div>
        </div>

        {/* Sub-view Switcher */}
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700 gap-1">
          <button
            type="button"
            onClick={() => setSubTab("edit")}
            className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              subTab === "edit"
                ? "bg-white dark:bg-slate-900 text-teal-600 dark:text-teal-400"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-300"
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> ویرایشگر بلوکی
          </button>
          <button
            type="button"
            onClick={() => {
              setFullHtmlInput(convertBlocksToHtml(blocks));
              setSubTab("html_code");
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              subTab === "html_code"
                ? "bg-slate-900 text-emerald-400"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-300"
            }`}
          >
            <Code className="w-3.5 h-3.5" /> استودیو HTML5
          </button>
          <button
            type="button"
            onClick={() => setSubTab("preview")}
            className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              subTab === "preview"
                ? "bg-white dark:bg-slate-900 text-teal-600 dark:text-teal-400"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-300"
            }`}
          >
            <Eye className="w-3.5 h-3.5" /> پیش‌نمایش زنده
          </button>
        </div>
      </div>

      {/* Optimistic Concurrency Conflict Banner */}
      {autosaveStatus === "conflict" && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <div>
              <p className="font-black">تعارض همزمانی ویرایش (نسخه جدیدتر در سرور موجود است)</p>
              <p className="mt-0.5 text-[11px]">
                {conflictServerTime
                  ? `آخرین تغییر سرور: ${new Date(conflictServerTime).toLocaleString("fa-IR")}`
                  : "نسخه جدیدتری روی سرور ثبت شده است."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleReloadServerCopy}
              className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-700 text-rose-700 dark:text-rose-300 rounded-lg text-xs font-bold cursor-pointer"
            >
              بارگذاری نسخه سرور
            </button>
            <button
              type="button"
              onClick={() => handleSaveExplicit("draft", true)}
              className="px-3 py-1.5 bg-rose-600 text-white rounded-lg text-xs font-bold cursor-pointer"
            >
              بازنویسی با نسخه من
            </button>
          </div>
        </div>
      )}

      {/* Editorial Revision / Rejection Feedback Banner */}
      {feedbackText && (initialPost?.status === "revision_required" || initialPost?.status === "rejected") && (
        <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl space-y-1">
          <div className="flex items-center gap-2 text-xs font-black text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4" />
            {initialPost.status === "revision_required"
              ? "بازخورد سردبیر (نیازمند اصلاح و ارسال مجدد):"
              : "دلیل رد مقاله:"}
          </div>
          <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed pr-6">{feedbackText}</p>
        </div>
      )}

      {/* TAB 1: BLOCK EDITOR */}
      {subTab === "edit" && (
        <div className="space-y-6">
          {/* AI Writing Assistant */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 bg-teal-600 text-white rounded-lg flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                    دستیار تولید پیش‌نویس علمی با هوش مصنوعی
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    ساختاردهی مقاله بالینی با سرفصل، جدول مقایسه‌ای و سوال خودآزمایی
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAiShowAdvanced(!aiShowAdvanced)}
                className="text-xs font-bold text-teal-600 dark:text-teal-400 flex items-center gap-1 cursor-pointer self-start sm:self-auto"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {aiShowAdvanced ? "بستن تنظیمات" : "تنظیمات پیشرفته"}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="موضوع علمی مقاله (مثال: پروتکل باندینگ یونیورسال در ترمیم کامپوزیت کلاس ۲)..."
                className="flex-1 px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:outline-none focus:border-teal-500"
              />
              <button
                type="button"
                disabled={aiGenerating}
                onClick={handleAIGenerate}
                className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                {aiGenerating ? "در حال تولید..." : "تولید پیش‌نویس"}
              </button>
            </div>

            {aiShowAdvanced && (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <select
                  value={aiAudience}
                  onChange={(e: any) => setAiAudience(e.target.value)}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold"
                >
                  <option value="specialists">دندانپزشکان و دانشجویان</option>
                  <option value="patients">بیماران و عموم</option>
                </select>
                <select
                  value={aiFormat}
                  onChange={(e) => setAiFormat(e.target.value)}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold"
                >
                  <option value="comprehensive_article">مقاله جامع بالینی</option>
                  <option value="case_report">گزارش کیس (Case Report)</option>
                  <option value="step_by_step">پروتکل گام‌به‌گام</option>
                  <option value="faq_guide">راهنمای پرسش و پاسخ</option>
                </select>
                <select
                  value={aiDepth}
                  onChange={(e) => setAiDepth(e.target.value)}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold"
                >
                  <option value="ultra_deep">جامع و عمیق</option>
                  <option value="standard">استاندارد و خلاصه</option>
                </select>
                <label className="flex items-center gap-2 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aiIncludeInteractive}
                    onChange={(e) => setAiIncludeInteractive(e.target.checked)}
                    className="rounded text-teal-600"
                  />
                  <span>کوییز + جدول بالینی</span>
                </label>
              </div>
            )}
          </div>

          {/* Core Metadata Panel */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">عنوان مقاله *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="عنوان دقیق علمی مقاله..."
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-bold focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300">نامک URL (Slug)</label>
                  <button
                    type="button"
                    onClick={() => setSlug(generateSlugFromTitle(title))}
                    className="text-[11px] font-bold text-teal-600 hover:underline cursor-pointer"
                  >
                    تولید خودکار از عنوان
                  </button>
                </div>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="adhesive-bonding-protocol"
                  dir="ltr"
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono text-left focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">دسته‌بندی علمی</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold focus:outline-none focus:border-teal-500"
                >
                  <option value="">-- انتخاب دسته‌بندی --</option>
                  {categories.length > 0 ? (
                    categories.map((cat) => (
                      <option key={cat._id || cat.slug} value={cat.name || cat.slug}>
                        {cat.name}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="ترمیمی و زیبایی">ترمیمی و زیبایی</option>
                      <option value="اندودنتیکس">اندودنتیکس</option>
                      <option value="جراحی و ایمپلنت">جراحی و ایمپلنت</option>
                      <option value="پروتزهای دندانی">پروتزهای دندانی</option>
                      <option value="ارتودنسی">ارتودنسی</option>
                      <option value="پریودنتیکس">پریودنتیکس</option>
                    </>
                  )}
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300">درس مرتبط</label>
                  <button
                    type="button"
                    onClick={() => setShowQuickAddCourse(!showQuickAddCourse)}
                    className="text-[11px] font-bold text-teal-600 hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <PlusCircle className="w-3 h-3" /> درس جدید
                  </button>
                </div>
                {showQuickAddCourse && (
                  <div className="flex gap-2 pb-1">
                    <input
                      type="text"
                      value={quickCourseTitle}
                      onChange={(e) => setQuickCourseTitle(e.target.value)}
                      placeholder="عنوان درس جدید..."
                      className="flex-1 px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-teal-300 dark:border-teal-700 rounded-lg text-xs"
                    />
                    <button
                      type="button"
                      disabled={quickCourseAdding}
                      onClick={handleQuickAddCourse}
                      className="px-3 py-1.5 bg-teal-600 text-white rounded-lg text-xs font-bold cursor-pointer"
                    >
                      {quickCourseAdding ? "..." : "ثبت"}
                    </button>
                  </div>
                )}
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold focus:outline-none focus:border-teal-500"
                >
                  <option value="">-- مقاله عمومی (بدون درس خاص) --</option>
                  {courses.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">برچسب‌ها (جدا شده با کاما)</label>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="مثال: ادهزیو، کامپوزیت، درمان ریشه"
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">خلاصه و چکیده بالینی</label>
                <textarea
                  rows={2}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="خلاصه‌ای کوتاه برای نمایش در کارت مقاله و متای سئو..."
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:outline-none focus:border-teal-500"
                />
              </div>

              {/* Cover Image Field */}
              <div className="md:col-span-2 space-y-2">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">تصویر شاخص مقاله</label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={coverImage}
                    onChange={(e) => setCoverImage(e.target.value)}
                    placeholder="آدرس تصویر یا انتخاب از گالری / آپلود فایل..."
                    dir="ltr"
                    className="flex-1 min-w-[200px] px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-left"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> آپلود
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) uploadFileToServer(file, "image", (url) => setCoverImage(url));
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => openMediaModal("cover")}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300 rounded-lg text-xs font-bold cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" /> گالری رسانه
                  </button>
                </div>
                {coverImage && sanitizeClientUrl(coverImage, { allowDataImage: true }) && (
                  <div className="relative w-full max-w-sm h-36 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
                    <img
                      src={sanitizeClientUrl(coverImage, { allowDataImage: true })}
                      alt="Cover preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setCoverImage("")}
                      className="absolute top-2 left-2 p-1 bg-slate-900/80 text-white rounded-md cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* SEO Accordion */}
            <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
              <button
                type="button"
                onClick={() => setShowSeo(!showSeo)}
                className="text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-teal-600 cursor-pointer"
              >
                {showSeo ? "▼ بستن تنظیمات سئو (SEO)" : "◀ تنظیمات اختصاصی سئو (SEO Title / Description)"}
              </button>
              {showSeo && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3">
                  <input
                    type="text"
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    placeholder="عنوان سئو (Meta Title)"
                    className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                  />
                  <input
                    type="text"
                    value={seoKeywords}
                    onChange={(e) => setSeoKeywords(e.target.value)}
                    placeholder="کلمات کلیدی سئو (با کاما)"
                    className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                  />
                  <textarea
                    rows={2}
                    value={seoDescription}
                    onChange={(e) => setSeoDescription(e.target.value)}
                    placeholder="توضیحات متا (Meta Description)"
                    className="md:col-span-2 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Blocks List */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">بدنه و بلوک‌های محتوا</h3>
              <span className="text-[11px] text-slate-400 tabular-nums">{blocks.length.toLocaleString("fa-IR")} بلوک</span>
            </div>

            <div className="space-y-4">
              {blocks.map((block, index) => (
                <div
                  key={block.id}
                  className="p-4 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-black text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded">
                      {block.type === "heading"
                        ? "تیتر بخش"
                        : block.type === "text"
                        ? "پاراگراف متنی"
                        : block.type === "list"
                        ? "فهرست / لیست"
                        : block.type === "quote"
                        ? "نقل‌قول علمی"
                        : block.type === "code"
                        ? "کد / پروتکل ساخت‌یافته"
                        : block.type === "image"
                        ? "تصویر بالینی"
                        : block.type === "video"
                        ? "ویدیو آموزشی"
                        : block.type === "pdf"
                        ? "پیوست PDF"
                        : block.type === "html"
                        ? "کد HTML سفارشی"
                        : block.type === "quiz"
                        ? "تست خودآزمایی مقاله"
                        : "جداکننده"}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveBlock(index, "up")}
                        disabled={index === 0}
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                        title="انتقال به بالا"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveBlock(index, "down")}
                        disabled={index === blocks.length - 1}
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                        title="انتقال به پایین"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeBlock(block.id)}
                        className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                        title="حذف بلوک"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {block.type === "heading" && (
                    <div className="flex gap-2">
                      <select
                        value={typeof block.value === "object" ? block.value?.level || "h2" : "h2"}
                        onChange={(e) =>
                          updateBlock(block.id, {
                            text: typeof block.value === "object" ? block.value?.text || "" : String(block.value || ""),
                            level: e.target.value
                          })
                        }
                        className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold"
                      >
                        <option value="h2">تیتر اصلی (H2)</option>
                        <option value="h3">زیرتیتر (H3)</option>
                      </select>
                      <input
                        type="text"
                        value={typeof block.value === "object" ? block.value?.text || "" : String(block.value || "")}
                        onChange={(e) =>
                          updateBlock(block.id, {
                            level: typeof block.value === "object" ? block.value?.level || "h2" : "h2",
                            text: e.target.value
                          })
                        }
                        placeholder="متن تیتر..."
                        className="flex-1 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold"
                      />
                    </div>
                  )}

                  {block.type === "text" && (
                    <textarea
                      rows={4}
                      value={typeof block.value === "object" ? block.value?.text || "" : String(block.value || "")}
                      onChange={(e) => updateBlock(block.id, e.target.value)}
                      placeholder="متن علمی پاراگراف..."
                      className="w-full px-3 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs leading-relaxed"
                    />
                  )}

                  {block.type === "quote" && (
                    <div className="space-y-2">
                      <textarea
                        rows={2}
                        value={typeof block.value === "object" ? block.value?.text || "" : String(block.value || "")}
                        onChange={(e) =>
                          updateBlock(block.id, {
                            text: e.target.value,
                            author: typeof block.value === "object" ? block.value?.author || "" : ""
                          })
                        }
                        placeholder="متن نقل‌قول یا نکته کلیدی..."
                        className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                      />
                      <input
                        type="text"
                        value={typeof block.value === "object" ? block.value?.author || "" : ""}
                        onChange={(e) =>
                          updateBlock(block.id, {
                            text: typeof block.value === "object" ? block.value?.text || "" : String(block.value || ""),
                            author: e.target.value
                          })
                        }
                        placeholder="منبع یا نویسنده نقل‌قول"
                        className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                      />
                    </div>
                  )}

                  {block.type === "code" && (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={typeof block.value === "object" ? block.value?.language || "" : "clinical"}
                        onChange={(e) =>
                          updateBlock(block.id, {
                            language: e.target.value,
                            code: typeof block.value === "object" ? block.value?.code || "" : String(block.value || "")
                          })
                        }
                        placeholder="زبان / برچسب (مثلاً clinical-protocol یا json)"
                        dir="ltr"
                        className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono text-left"
                      />
                      <textarea
                        rows={4}
                        dir="ltr"
                        value={typeof block.value === "object" ? block.value?.code || "" : String(block.value || "")}
                        onChange={(e) =>
                          updateBlock(block.id, {
                            language: typeof block.value === "object" ? block.value?.language || "clinical" : "clinical",
                            code: e.target.value
                          })
                        }
                        placeholder="Code or structured clinical steps..."
                        className="w-full px-3 py-2 bg-slate-950 text-emerald-300 border border-slate-800 rounded-lg text-xs font-mono text-left"
                      />
                    </div>
                  )}

                  {block.type === "list" && (() => {
                    const listVal =
                      typeof block.value === "object" && !Array.isArray(block.value)
                        ? block.value
                        : { items: Array.isArray(block.value) ? block.value : [""], listType: "bullet" };
                    const items: string[] = Array.isArray(listVal.items) ? listVal.items : [""];
                    return (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <select
                            value={listVal.listType || "bullet"}
                            onChange={(e) => updateBlock(block.id, { ...listVal, listType: e.target.value })}
                            className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold"
                          >
                            <option value="bullet">فهرست نقطه‌ای</option>
                            <option value="ordered">فهرست شماره‌دار</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => updateBlock(block.id, { ...listVal, items: [...items, ""] })}
                            className="px-2.5 py-1.5 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 rounded-lg text-xs font-bold cursor-pointer"
                          >
                            + افزودن مورد
                          </button>
                        </div>
                        {items.map((item, iIdx) => (
                          <div key={iIdx} className="flex gap-2">
                            <input
                              type="text"
                              value={item}
                              onChange={(e) => {
                                const next = [...items];
                                next[iIdx] = e.target.value;
                                updateBlock(block.id, { ...listVal, items: next });
                              }}
                              placeholder={`مورد ${(iIdx + 1).toLocaleString("fa-IR")}`}
                              className="flex-1 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                            />
                            {items.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlock(block.id, {
                                    ...listVal,
                                    items: items.filter((_, idx) => idx !== iIdx)
                                  })
                                }
                                className="px-2 text-rose-500 cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    );
                  })()}

                  {block.type === "image" && (() => {
                    const imgVal =
                      typeof block.value === "object" ? block.value : { url: String(block.value || ""), caption: "" };
                    return (
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-2">
                          <input
                            type="text"
                            value={imgVal.url || ""}
                            onChange={(e) => updateBlock(block.id, { ...imgVal, url: e.target.value })}
                            placeholder="آدرس تصویر..."
                            dir="ltr"
                            className="flex-1 min-w-[180px] px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-left"
                          />
                          <label className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1">
                            <Upload className="w-3.5 h-3.5" /> آپلود
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file)
                                  uploadFileToServer(file, "image", (url) =>
                                    updateBlock(block.id, { ...imgVal, url })
                                  );
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => openMediaModal({ blockId: block.id, mode: "image" })}
                            className="px-3 py-2 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1"
                          >
                            <FolderOpen className="w-3.5 h-3.5" /> گالری
                          </button>
                        </div>
                        <input
                          type="text"
                          value={imgVal.caption || ""}
                          onChange={(e) => updateBlock(block.id, { ...imgVal, caption: e.target.value })}
                          placeholder="توضیح زیر تصویر (Caption)"
                          className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                        />
                      </div>
                    );
                  })()}

                  {block.type === "video" && (() => {
                    const vidVal =
                      typeof block.value === "object" ? block.value : { url: String(block.value || ""), caption: "" };
                    return (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={vidVal.url || ""}
                          onChange={(e) => updateBlock(block.id, { ...vidVal, url: e.target.value })}
                          placeholder="لینک آپارات، یوتیوب یا فایل ویدیو..."
                          dir="ltr"
                          className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-left"
                        />
                        <input
                          type="text"
                          value={vidVal.caption || ""}
                          onChange={(e) => updateBlock(block.id, { ...vidVal, caption: e.target.value })}
                          placeholder="عنوان ویدیو"
                          className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                        />
                      </div>
                    );
                  })()}

                  {block.type === "pdf" && (() => {
                    const pdfVal =
                      typeof block.value === "object" ? block.value : { url: String(block.value || ""), name: "" };
                    return (
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-2">
                          <input
                            type="text"
                            value={pdfVal.url || ""}
                            onChange={(e) => updateBlock(block.id, { ...pdfVal, url: e.target.value })}
                            placeholder="لینک فایل PDF..."
                            dir="ltr"
                            className="flex-1 min-w-[180px] px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-left"
                          />
                          <label className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1">
                            <Upload className="w-3.5 h-3.5" /> آپلود PDF
                            <input
                              type="file"
                              accept=".pdf"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file)
                                  uploadFileToServer(file, "pdf", (url, name) =>
                                    updateBlock(block.id, { ...pdfVal, url, name: pdfVal.name || name || "" })
                                  );
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => openMediaModal({ blockId: block.id, mode: "pdf" })}
                            className="px-3 py-2 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1"
                          >
                            <FolderOpen className="w-3.5 h-3.5" /> گالری
                          </button>
                        </div>
                        <input
                          type="text"
                          value={pdfVal.name || ""}
                          onChange={(e) => updateBlock(block.id, { ...pdfVal, name: e.target.value })}
                          placeholder="نام نمایشی سند پیوست"
                          className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                        />
                      </div>
                    );
                  })()}

                  {block.type === "html" && (
                    <textarea
                      rows={5}
                      dir="ltr"
                      value={typeof block.value === "object" ? block.value?.code || block.value?.text || "" : String(block.value || "")}
                      onChange={(e) => updateBlock(block.id, { code: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 text-emerald-300 border border-slate-800 rounded-lg text-xs font-mono text-left"
                    />
                  )}

                  {block.type === "quiz" && (() => {
                    const qVal = block.value || { question: "", options: ["", "", "", ""], correctAnswer: 0, explanation: "" };
                    const opts: string[] = Array.isArray(qVal.options) ? qVal.options : ["", "", "", ""];
                    return (
                      <div className="space-y-2.5">
                        <input
                          type="text"
                          value={qVal.question || ""}
                          onChange={(e) => updateBlock(block.id, { ...qVal, question: e.target.value })}
                          placeholder="صورت سوال خودآزمایی بالینی..."
                          className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {opts.map((o, oIdx) => (
                            <div key={oIdx} className="flex items-center gap-2">
                              <input
                                type="radio"
                                name={`quiz-${block.id}`}
                                checked={(qVal.correctAnswer ?? 0) === oIdx}
                                onChange={() => updateBlock(block.id, { ...qVal, correctAnswer: oIdx })}
                                title="گزینه صحیح"
                              />
                              <input
                                type="text"
                                value={o}
                                onChange={(e) => {
                                  const next = [...opts];
                                  next[oIdx] = e.target.value;
                                  updateBlock(block.id, { ...qVal, options: next });
                                }}
                                placeholder={`گزینه ${(oIdx + 1).toLocaleString("fa-IR")}`}
                                className="flex-1 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                              />
                            </div>
                          ))}
                        </div>
                        <input
                          type="text"
                          value={qVal.explanation || ""}
                          onChange={(e) => updateBlock(block.id, { ...qVal, explanation: e.target.value })}
                          placeholder="توضیح و تحلیل علمی پاسخ صحیح (اختیاری)"
                          className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                        />
                      </div>
                    );
                  })()}

                  {block.type === "divider" && (
                    <hr className="border-t border-dashed border-slate-300 dark:border-slate-700 my-2" />
                  )}
                </div>
              ))}
            </div>

            {/* Add Block Toolbar */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
              {[
                { type: "heading" as const, label: "+ تیتر" },
                { type: "text" as const, label: "+ پاراگراف" },
                { type: "list" as const, label: "+ فهرست" },
                { type: "quote" as const, label: "+ نقل‌قول" },
                { type: "code" as const, label: "+ کد / پروتکل" },
                { type: "image" as const, label: "+ تصویر" },
                { type: "video" as const, label: "+ ویدیو" },
                { type: "pdf" as const, label: "+ فایل PDF" },
                { type: "html" as const, label: "+ HTML سفارشی" },
                { type: "quiz" as const, label: "+ تست خودآزمایی" },
                { type: "divider" as const, label: "+ خط جداکننده" }
              ].map((btn) => (
                <button
                  key={btn.type}
                  type="button"
                  onClick={() => addBlock(btn.type)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-teal-600 hover:text-white dark:bg-slate-800 dark:hover:bg-teal-600 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg transition-colors cursor-pointer"
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          {/* Scientific References */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-teal-600" />
              منابع و رفرنس‌های علمی (References)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-6 gap-2.5">
              <input
                type="text"
                value={newRefTitle}
                onChange={(e) => setNewRefTitle(e.target.value)}
                placeholder="عنوان مقاله یا کتاب مرجع *"
                className="sm:col-span-3 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
              <input
                type="text"
                value={newRefAuthors}
                onChange={(e) => setNewRefAuthors(e.target.value)}
                placeholder="نویسندگان"
                className="sm:col-span-2 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
              <input
                type="text"
                value={newRefYear}
                onChange={(e) => setNewRefYear(e.target.value)}
                placeholder="سال"
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
              <input
                type="text"
                value={newRefSource}
                onChange={(e) => setNewRefSource(e.target.value)}
                placeholder="ژورنال / ناشر (مثلاً JADA)"
                className="sm:col-span-2 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
              <input
                type="text"
                value={newRefDoi}
                onChange={(e) => setNewRefDoi(e.target.value)}
                placeholder="DOI (اختیاری)"
                dir="ltr"
                className="sm:col-span-2 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono text-left"
              />
              <input
                type="url"
                value={newRefUrl}
                onChange={(e) => setNewRefUrl(e.target.value)}
                placeholder="https://pubmed..."
                dir="ltr"
                className="sm:col-span-2 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-left"
              />
            </div>

            <button
              type="button"
              onClick={handleAddReference}
              className="px-4 py-2 bg-slate-100 hover:bg-teal-600 hover:text-white dark:bg-slate-800 dark:hover:bg-teal-600 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg transition-colors cursor-pointer"
            >
              + افزودن به فهرست منابع
            </button>

            {references.length > 0 && (
              <ul className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                {references.map((ref, rIdx) => (
                  <li
                    key={rIdx}
                    className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-slate-800 dark:text-slate-100">{ref.title}</span>
                      {(ref.authors || ref.source || ref.year) && (
                        <span className="text-slate-500 mr-2">
                          {[ref.authors, ref.source, ref.year].filter(Boolean).join(" • ")}
                        </span>
                      )}
                      {ref.doi && (
                        <span className="font-mono text-[11px] text-teal-600 mr-2" dir="ltr">
                          DOI: {ref.doi}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setReferences((prev) => prev.filter((_, idx) => idx !== rIdx))}
                      className="text-rose-500 hover:text-rose-700 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: HTML5 STUDIO */}
      {subTab === "html_code" && (
        <div className="bg-slate-900 text-slate-100 rounded-xl border border-slate-800 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2.5">
              <Terminal className="w-5 h-5 text-emerald-400" />
              <div>
                <h3 className="text-sm font-black text-white">استودیو کد HTML5 بالینی</h3>
                <p className="text-[11px] text-slate-400">ویرایش مستقیم ساختار و مشاهده رندر امن همزمان</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleBeautifyHtml}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" /> مرتب‌سازی کد
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(fullHtmlInput);
                  setHtmlCopied(true);
                  setTimeout(() => setHtmlCopied(false), 2000);
                }}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
              >
                {htmlCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {htmlCopied ? "کپی شد" : "کپی"}
              </button>
              <button
                type="button"
                onClick={handleApplyHtmlStudio}
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle className="w-4 h-4" /> اعمال و ذخیره در مقاله
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              {
                label: "کادر نکته بالینی",
                code: `<div class="p-4 my-4 bg-teal-50 dark:bg-slate-800 border-r-4 border-teal-600 rounded-xl">\n  <h4 class="font-bold text-xs mb-1 text-teal-800 dark:text-teal-300">نکته کلیدی بالینی</h4>\n  <p class="text-xs leading-relaxed">متن نکته تخصصی...</p>\n</div>`
              },
              {
                label: "هشدار درمانی",
                code: `<div class="p-4 my-4 bg-amber-50 dark:bg-amber-950/40 border-r-4 border-amber-500 rounded-xl">\n  <h4 class="font-bold text-xs mb-1 text-amber-800 dark:text-amber-300">هشدار و احتیاط بالینی</h4>\n  <p class="text-xs leading-relaxed">کنترااندیکاسیون‌ها و موارد احتیاط...</p>\n</div>`
              },
              {
                label: "جدول مقایسه‌ای",
                code: `<div class="overflow-x-auto my-4">\n  <table class="w-full border-collapse border border-slate-200 dark:border-slate-700 text-right text-xs">\n    <thead>\n      <tr class="bg-teal-600 text-white font-bold">\n        <th class="p-2.5 border border-teal-700">شاخص</th>\n        <th class="p-2.5 border border-teal-700">گزینه اول</th>\n        <th class="p-2.5 border border-teal-700">گزینه دوم</th>\n      </tr>\n    </thead>\n    <tbody>\n      <tr>\n        <td class="p-2.5 border border-slate-200 dark:border-slate-700 font-bold">استحکام باند</td>\n        <td class="p-2.5 border border-slate-200 dark:border-slate-700">بالا</td>\n        <td class="p-2.5 border border-slate-200 dark:border-slate-700">متوسط</td>\n      </tr>\n    </tbody>\n  </table>\n</div>`
              },
              {
                label: "آکاردئون پرسش و پاسخ",
                code: `<details class="my-4 border border-slate-200 dark:border-slate-700 rounded-xl p-4">\n  <summary class="font-bold text-teal-700 dark:text-teal-400 cursor-pointer">پرسش: مدت زمان اچینگ عاج چقدر است؟</summary>\n  <p class="mt-2 text-xs leading-relaxed">پاسخ: حداکثر ۱۵ ثانیه با اسید فسفریک ۳۷٪.</p>\n</details>`
              }
            ].map((snip, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setFullHtmlInput((prev) => (prev ? `${prev}\n\n` : "") + snip.code)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold rounded-lg cursor-pointer"
              >
                + {snip.label}
              </button>
            ))}
          </div>

          <textarea
            dir="ltr"
            value={fullHtmlInput}
            onChange={(e) => setFullHtmlInput(e.target.value)}
            className="w-full min-h-[320px] p-4 bg-slate-950 border border-slate-800 rounded-xl font-mono text-xs text-emerald-300 focus:outline-none focus:border-teal-500 text-left leading-relaxed"
          />

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-slate-300">پیش‌نمایش زنده خروجی HTML</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setHtmlPreviewTheme(htmlPreviewTheme === "light" ? "dark" : "light")}
                  className="px-2.5 py-1 bg-slate-800 rounded text-[11px] font-bold cursor-pointer"
                >
                  {htmlPreviewTheme === "light" ? "حالت روشن" : "حالت تاریک"}
                </button>
                {(["desktop", "tablet", "mobile"] as const).map((dev) => (
                  <button
                    key={dev}
                    type="button"
                    onClick={() => setHtmlPreviewDevice(dev)}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                      htmlPreviewDevice === dev ? "bg-teal-600 text-white" : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {dev === "desktop" ? "دسکتاپ" : dev === "tablet" ? "تبلت" : "موبایل"}
                  </button>
                ))}
              </div>
            </div>
            <div
              dir="rtl"
              className={`p-5 rounded-xl border ${
                htmlPreviewTheme === "dark"
                  ? "bg-slate-900 text-slate-100 border-slate-800"
                  : "bg-white text-slate-800 border-slate-200"
              } ${
                htmlPreviewDevice === "mobile"
                  ? "max-w-[375px] mx-auto"
                  : htmlPreviewDevice === "tablet"
                  ? "max-w-[768px] mx-auto"
                  : "w-full"
              }`}
            >
              <ClinicalHtmlRenderer htmlCode={fullHtmlInput} />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: FAITHFUL LIVE PREVIEW */}
      {subTab === "preview" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3">
            <span className="text-xs font-black text-slate-700 dark:text-slate-200">
              پیش‌نمایش دقیق صفحه مقاله (فقط جهت بازبینی — منتشر نشده)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewDevice("desktop")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  previewDevice === "desktop"
                    ? "bg-teal-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                <Monitor className="w-3.5 h-3.5" /> دسکتاپ
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice("mobile")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  previewDevice === "mobile"
                    ? "bg-teal-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" /> موبایل
              </button>
              <button
                type="button"
                onClick={() => setPreviewDark(!previewDark)}
                className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                title="تغییر تم پیش‌نمایش"
              >
                {previewDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div
            className={`rounded-2xl border p-6 sm:p-10 space-y-6 transition-all ${
              previewDark
                ? "dark bg-slate-900 text-slate-100 border-slate-800"
                : "bg-white text-slate-800 border-slate-200"
            } ${previewDevice === "mobile" ? "max-w-[390px] mx-auto" : "w-full"}`}
          >
            {coverImage && sanitizeClientUrl(coverImage, { allowDataImage: true }) && (
              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 max-h-72">
                <img
                  src={sanitizeClientUrl(coverImage, { allowDataImage: true })}
                  alt={title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-1 bg-teal-50 text-teal-700 rounded-md font-bold">
                {courses.find((c) => c._id === courseId)?.title || category || "مقاله علمی"}
              </span>
              {slug && <span className="font-mono text-[11px] text-slate-400">/{slug}</span>}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black leading-snug">
              {title || "عنوان مقاله هنوز وارد نشده است"}
            </h1>

            {summary && (
              <div className="p-4 bg-teal-50/60 dark:bg-teal-950/30 border-r-4 border-teal-600 rounded-l-xl text-sm leading-relaxed">
                {summary}
              </div>
            )}

            <div className="flex items-center gap-3 p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200/70 dark:border-slate-700">
              <img
                src={resolveAuthorAvatar(currentUser.profilePicture)}
                alt={currentUser.name}
                className="w-10 h-10 rounded-full object-cover"
              />
              <div>
                <div className="text-xs font-black">{currentUser.name}</div>
                <div className="text-[11px] text-slate-400">{currentUser.specialty || "نویسنده آکادمی دنتالفای"}</div>
              </div>
            </div>

            <div className="space-y-5 text-sm leading-relaxed">
              {blocks.map((block, idx) => {
                if (block.type === "heading") {
                  const h = typeof block.value === "object" ? block.value : { text: block.value, level: "h2" };
                  return h.level === "h3" ? (
                    <h3 key={block.id || idx} className="text-lg font-black border-r-3 border-emerald-500 pr-2.5">
                      {h.text}
                    </h3>
                  ) : (
                    <h2 key={block.id || idx} className="text-xl font-black border-r-4 border-teal-600 pr-3">
                      {h.text}
                    </h2>
                  );
                }
                if (block.type === "text") {
                  const txt = typeof block.value === "object" ? block.value?.text || "" : block.value || "";
                  return (
                    <p key={block.id || idx} className="whitespace-pre-line leading-loose opacity-90">
                      {txt}
                    </p>
                  );
                }
                if (block.type === "quote") {
                  const q = typeof block.value === "object" ? block.value : { text: block.value, author: "" };
                  return (
                    <blockquote
                      key={block.id || idx}
                      className="p-4 bg-teal-50/50 dark:bg-teal-950/30 border-r-4 border-teal-600 rounded-l-xl"
                    >
                      <p>{q.text}</p>
                      {q.author && <footer className="text-xs opacity-70 mt-1">— {q.author}</footer>}
                    </blockquote>
                  );
                }
                if (block.type === "code") {
                  const c = typeof block.value === "object" ? block.value : { code: block.value, language: "code" };
                  return (
                    <div key={block.id || idx} dir="ltr" className="rounded-xl bg-slate-950 text-emerald-300 p-4 text-xs font-mono">
                      <div className="text-[10px] text-slate-400 mb-1 flex items-center gap-1">
                        <Code2 className="w-3 h-3" /> {c.language || "code"}
                      </div>
                      <pre className="overflow-x-auto">{c.code}</pre>
                    </div>
                  );
                }
                if (block.type === "list") {
                  const l =
                    typeof block.value === "object" && !Array.isArray(block.value)
                      ? block.value
                      : { items: Array.isArray(block.value) ? block.value : [], listType: "bullet" };
                  const ListTag = l.listType === "ordered" ? "ol" : "ul";
                  return (
                    <ListTag
                      key={block.id || idx}
                      className={`${l.listType === "ordered" ? "list-decimal" : "list-disc"} pr-6 space-y-1.5`}
                    >
                      {(l.items || []).map((it: string, i: number) => (
                        <li key={i}>{it}</li>
                      ))}
                    </ListTag>
                  );
                }
                if (block.type === "image") {
                  const im = typeof block.value === "object" ? block.value : { url: block.value, caption: "" };
                  const safeImg = sanitizeClientUrl(im.url, { allowDataImage: true });
                  return safeImg ? (
                    <figure key={block.id || idx} className="text-center space-y-1">
                      <img src={safeImg} alt={im.caption || ""} className="rounded-xl max-h-80 mx-auto object-cover" />
                      {im.caption && <figcaption className="text-xs opacity-60">{im.caption}</figcaption>}
                    </figure>
                  ) : null;
                }
                if (block.type === "video") {
                  const v = typeof block.value === "object" ? block.value : { url: block.value, caption: "" };
                  const embed = toSafeVideoEmbedUrl(v.url);
                  const safe = sanitizeClientUrl(v.url);
                  return embed ? (
                    <div key={block.id || idx} className="aspect-video rounded-xl overflow-hidden bg-black">
                      <iframe src={embed} className="w-full h-full" title={v.caption || "video"} allowFullScreen />
                    </div>
                  ) : safe ? (
                    <a
                      key={block.id || idx}
                      href={safe}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-teal-600 font-bold text-xs"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> مشاهده ویدیو
                    </a>
                  ) : null;
                }
                if (block.type === "pdf") {
                  const p = typeof block.value === "object" ? block.value : { url: block.value, name: "PDF" };
                  return p.url ? (
                    <div key={block.id || idx} className="p-3 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-bold">
                      فایل پیوست: {p.name || p.url}
                    </div>
                  ) : null;
                }
                if (block.type === "html") {
                  const hc = typeof block.value === "object" ? block.value?.code || block.value?.text || "" : block.value || "";
                  return <ClinicalHtmlRenderer key={block.id || idx} htmlCode={hc} />;
                }
                if (block.type === "quiz") {
                  const q = block.value || {};
                  return (
                    <div key={block.id || idx} className="p-4 bg-slate-900 text-white rounded-xl space-y-2 text-xs">
                      <div className="flex items-center gap-1.5 text-teal-400 font-bold">
                        <HelpCircle className="w-4 h-4" /> سوال خودآزمایی
                      </div>
                      <p className="font-bold">{q.question}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(q.options || []).map((opt: string, oIdx: number) => (
                          <div
                            key={oIdx}
                            className={`p-2 rounded border ${
                              oIdx === (q.correctAnswer ?? 0)
                                ? "border-emerald-500 bg-emerald-950/60"
                                : "border-slate-700 bg-slate-800"
                            }`}
                          >
                            {oIdx + 1}. {opt}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }
                if (block.type === "divider") {
                  return <hr key={block.id || idx} className="border-dashed border-slate-300 dark:border-slate-700" />;
                }
                return null;
              })}
            </div>

            {references.length > 0 && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-700 space-y-2 text-xs">
                <h4 className="font-black">منابع علمی</h4>
                <ol className="list-decimal pr-5 space-y-1">
                  {references.map((r, i) => (
                    <li key={i}>
                      {r.title} {r.source ? `— ${r.source}` : ""} {r.year ? `(${r.year})` : ""}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom Sticky Action Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-500">
          وضعیت فعلی:{" "}
          <span className="font-bold text-slate-800 dark:text-slate-200">
            {currentPostStatus === "published"
              ? "منتشرشده"
              : currentPostStatus === "pending"
              ? "در صف بازبینی"
              : currentPostStatus === "revision_required"
              ? "نیازمند اصلاح"
              : currentPostStatus === "approved"
              ? "تاییدشده"
              : currentPostStatus === "rejected"
              ? "ردشده"
              : "پیش‌نویس"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSaveExplicit("draft")}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            ذخیره پیش‌نویس
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSaveExplicit("pending")}
            className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-black rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            ارسال برای بازبینی علمی
          </button>

          {canPublishDirect && (
            <button
              type="button"
              disabled={isSaving}
              onClick={() => handleSaveExplicit("published")}
              className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-black rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              انتشار مستقیم مقاله
            </button>
          )}
        </div>
      </div>

      {/* Media Library Picker Modal */}
      {mediaTarget && (
        <div
          className="fixed inset-0 z-110 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          dir="rtl"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-6 space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">انتخاب از کتابخانه رسانه</h3>
              <button
                type="button"
                onClick={() => setMediaTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">فایل‌های آپلودشده در پلتفرم</span>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploadingMedia ? "در حال آپلود..." : "آپلود فایل جدید"}
                <input
                  type="file"
                  accept={mediaTarget !== "cover" && mediaTarget.mode === "pdf" ? ".pdf" : "image/*"}
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const mode = mediaTarget !== "cover" && mediaTarget.mode === "pdf" ? "pdf" : "image";
                      uploadFileToServer(file, mode, (url, name) => applyUploadedOrPickedUrl(url, name));
                    }
                  }}
                />
              </label>
            </div>

            <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-3 py-2">
              {loadingMedia ? (
                <div className="col-span-full py-10 text-center text-xs text-slate-400">در حال بارگذاری رسانه...</div>
              ) : mediaList.length === 0 ? (
                <div className="col-span-full py-10 text-center text-xs text-slate-400">
                  فایلی در کتابخانه یافت نشد. می‌توانید از دکمه بالا آپلود کنید.
                </div>
              ) : (
                mediaList
                  .filter((asset) =>
                    mediaTarget !== "cover" && mediaTarget.mode === "pdf"
                      ? asset.resourceType === "raw" || asset.mimeType.includes("pdf")
                      : asset.resourceType === "image"
                  )
                  .map((asset) => (
                    <button
                      key={asset._id}
                      type="button"
                      onClick={() => applyUploadedOrPickedUrl(asset.url, asset.title)}
                      className="border border-slate-200 dark:border-slate-700 hover:border-teal-500 rounded-xl overflow-hidden text-right bg-slate-50 dark:bg-slate-800 transition-colors cursor-pointer flex flex-col"
                    >
                      {asset.resourceType === "image" ? (
                        <div className="aspect-4/3 w-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <img src={asset.url} alt={asset.title} className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className="aspect-4/3 w-full bg-teal-50 dark:bg-teal-950/40 flex items-center justify-center text-teal-600">
                          <FileText className="w-8 h-8" />
                        </div>
                      )}
                      <div className="p-2 text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate w-full">
                        {asset.title}
                      </div>
                    </button>
                  ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
