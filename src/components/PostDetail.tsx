import React, { useState, useEffect, useMemo } from "react";
import {
  ArrowRight,
  Calendar,
  BookOpen,
  Quote,
  Download,
  FileText,
  MessageSquare,
  Send,
  CornerDownLeft,
  HelpCircle,
  CheckCircle2,
  XCircle,
  Share2,
  Check,
  Eye,
  ExternalLink,
  Tag,
  Clock,
  List,
  Moon,
  Sun,
  ArrowLeft,
  Code2
} from "lucide-react";
import { IPost, IComment } from "../types";
import { ClinicalHtmlRenderer } from "./ClinicalHtmlRenderer";
import { parseJsonResponse, sanitizeClientUrl, toSafeVideoEmbedUrl } from "../utils/safety";
import { resolveAuthorAvatar } from "../utils/mediaAssets";

const InteractivePostQuiz: React.FC<{ quizVal: any }> = ({ quizVal }) => {
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const question = quizVal?.question || quizVal?.questionText || "سوال خودآزمایی بالینی";
  const options = Array.isArray(quizVal?.options) ? quizVal.options : ["گزینه ۱", "گزینه ۲", "گزینه ۳", "گزینه ۴"];
  const correctIdx =
    typeof quizVal?.correctAnswer === "number"
      ? quizVal.correctAnswer
      : typeof quizVal?.correctAnswerIndex === "number"
      ? quizVal.correctAnswerIndex
      : 0;
  const explanation = quizVal?.explanation || "";

  return (
    <div className="my-6 p-5 bg-slate-900 text-white rounded-xl border border-slate-800 space-y-4" dir="rtl">
      <div className="flex items-center gap-2 text-teal-400 text-xs font-black">
        <HelpCircle className="w-4 h-4 text-teal-400" />
        خودآزمایی بالینی مقاله
      </div>
      <h4 className="text-sm font-bold text-slate-100 leading-relaxed">{question}</h4>
      <div className="space-y-2">
        {options.map((opt: string, idx: number) => {
          let btnStyle = "bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-800";
          if (submitted) {
            if (idx === correctIdx) {
              btnStyle = "bg-emerald-950/90 border-emerald-500 text-emerald-200 font-bold";
            } else if (idx === selectedOpt) {
              btnStyle = "bg-rose-950/90 border-rose-500 text-rose-200";
            } else {
              btnStyle = "bg-slate-800/40 border-slate-800 text-slate-500 opacity-60";
            }
          } else if (selectedOpt === idx) {
            btnStyle = "bg-teal-900/60 border-teal-500 text-teal-100 font-bold";
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={submitted}
              onClick={() => setSelectedOpt(idx)}
              className={`w-full p-3 rounded-lg border text-xs text-right transition-colors flex items-center justify-between cursor-pointer ${btnStyle}`}
            >
              <span>{opt}</span>
              <span className="w-5 h-5 rounded-md border border-slate-600 flex items-center justify-center font-mono text-[10px] shrink-0 mr-2 tabular-nums">
                {idx + 1}
              </span>
            </button>
          );
        })}
      </div>

      {!submitted ? (
        <button
          type="button"
          disabled={selectedOpt === null}
          onClick={() => setSubmitted(true)}
          className="w-full py-2.5 bg-teal-600 hover:bg-teal-500 disabled:opacity-40 text-white text-xs font-black rounded-lg transition-colors cursor-pointer"
        >
          ثبت و بررسی پاسخ
        </button>
      ) : (
        <div className="pt-2 border-t border-slate-800 space-y-2">
          <div
            className={`p-3 rounded-lg text-xs font-bold flex items-center gap-2 ${
              selectedOpt === correctIdx
                ? "bg-emerald-900/30 text-emerald-300 border border-emerald-500/30"
                : "bg-rose-900/30 text-rose-300 border border-rose-500/30"
            }`}
          >
            {selectedOpt === correctIdx ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                پاسخ شما صحیح است.
              </>
            ) : (
              <>
                <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                پاسخ نادرست است. گزینه {(correctIdx + 1).toLocaleString("fa-IR")} صحیح می‌باشد.
              </>
            )}
          </div>
          {explanation && (
            <p className="text-xs text-slate-300 bg-slate-800/70 p-3 rounded-lg leading-relaxed">
              <span className="font-bold text-teal-400">تحلیل علمی: </span>
              {explanation}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

interface PostDetailProps {
  post: IPost;
  allPosts?: IPost[];
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
  onSelectPost?: (post: IPost) => void;
  onSelectCourse?: (courseId: string) => void;
  onBack: () => void;
}

export function PostDetail({
  post,
  allPosts = [],
  isDarkMode,
  onToggleDarkMode,
  onSelectPost,
  onSelectCourse,
  onBack
}: PostDetailProps) {
  const authorObj = typeof post.author === "object" ? post.author : null;
  const authorName = authorObj?.name || "نویسنده آکادمی";
  const authorPic = resolveAuthorAvatar(authorObj?.profilePicture);
  const authorSpecialty = authorObj?.specialty || "هیئت علمی و نویسنده تخصصی آکادمی دنتالفای";
  const authorBio = authorObj?.bio || "";
  const courseObj = typeof post.course === "object" ? post.course : null;
  const courseTitle = courseObj?.title || "مباحث تخصصی دندانپزشکی";
  const safeCoverImage = sanitizeClientUrl(post.coverImage, { allowDataImage: true });

  const [comments, setComments] = useState<IComment[]>([]);
  const [commentName, setCommentName] = useState("");
  const [commentEmail, setCommentEmail] = useState("");
  const [commentText, setCommentText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    fetch(`/api/posts/${post._id}/comments`, { credentials: "include" })
      .then((res) => parseJsonResponse<IComment[]>(res))
      .then((data) => {
        if (Array.isArray(data)) setComments(data);
      })
      .catch((err) => console.error(err));
  }, [post._id]);

  const { tocItems, readingMinutes } = useMemo(() => {
    const headings: { id: string; text: string; level: string }[] = [];
    let wordCount = (post.title || "").split(/\s+/).length + (post.summary || "").split(/\s+/).length;

    if (Array.isArray(post.content)) {
      post.content.forEach((block, index) => {
        if (block.type === "heading") {
          const hVal =
            block.value && typeof block.value === "object"
              ? block.value
              : { text: String(block.value || ""), level: "h2" };
          if (hVal.text) {
            headings.push({
              id: `heading-${block.id || index}`,
              text: hVal.text,
              level: hVal.level === "h3" ? "h3" : "h2"
            });
            wordCount += String(hVal.text).split(/\s+/).length;
          }
        } else if (block.type === "text" || block.type === "quote") {
          const txt = typeof block.value === "object" ? block.value?.text || "" : String(block.value || "");
          wordCount += txt.split(/\s+/).filter(Boolean).length;
        } else if (block.type === "list") {
          const items = Array.isArray(block.value?.items)
            ? block.value.items
            : Array.isArray(block.value)
            ? block.value
            : [];
          wordCount += items.join(" ").split(/\s+/).filter(Boolean).length;
        } else if (block.type === "html") {
          const raw = typeof block.value === "object" ? block.value?.code || block.value?.text || "" : String(block.value || "");
          const stripped = raw.replace(/<[^>]+>/g, " ");
          wordCount += stripped.split(/\s+/).filter(Boolean).length;
        }
      });
    }

    return {
      tocItems: headings,
      readingMinutes: Math.max(1, Math.ceil(wordCount / 180))
    };
  }, [post]);

  const relatedPosts = useMemo(() => {
    if (!Array.isArray(allPosts) || allPosts.length === 0) return [];
    const currentCourseId = courseObj?._id || (typeof post.course === "string" ? post.course : "");
    return allPosts
      .filter((p) => {
        if (p._id === post._id) return false;
        const pCourseId = typeof p.course === "object" ? p.course?._id : p.course;
        if (currentCourseId && pCourseId === currentCourseId) return true;
        if (post.category && p.category === post.category) return true;
        return false;
      })
      .slice(0, 3);
  }, [allPosts, post, courseObj]);

  const handleCopyCanonical = async () => {
    const slugOrId = post.slug || post._id;
    const shareUrl = `${window.location.origin}/blog/${encodeURIComponent(slugOrId)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentName.trim() || !commentEmail.trim() || !commentText.trim()) return;
    setIsSubmitting(true);
    setSubmitMsg(null);

    try {
      const res = await fetch(`/api/posts/${post._id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: commentName.trim(),
          email: commentEmail.trim(),
          text: commentText.trim()
        })
      });
      const data = await parseJsonResponse<{ comment?: IComment; error?: string }>(res);
      if (res.ok && data?.comment) {
        setComments((prev) => [data.comment!, ...prev]);
        setCommentText("");
        setSubmitMsg("پرسش / نظر شما ثبت شد و پس از تایید نمایش داده می‌شود.");
      } else {
        setSubmitMsg(data?.error || "ثبت نظر ناموفق بود.");
      }
    } catch {
      setSubmitMsg("خطا در اتصال به سرور.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans pb-16" dir="rtl">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0"
            >
              <ArrowRight className="w-4 h-4" /> بازگشت
            </button>
            <nav className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              <button type="button" onClick={onBack} className="hover:text-teal-600 cursor-pointer">
                خانه
              </button>
              <span>/</span>
              {courseObj?._id && onSelectCourse ? (
                <button
                  type="button"
                  onClick={() => onSelectCourse(courseObj._id)}
                  className="hover:text-teal-600 cursor-pointer truncate max-w-[160px]"
                >
                  {courseTitle}
                </button>
              ) : (
                <span className="truncate max-w-[160px]">{courseTitle}</span>
              )}
              <span>/</span>
              <span className="text-slate-800 dark:text-slate-200 font-bold truncate max-w-[220px]">{post.title}</span>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleDarkMode && (
              <button
                type="button"
                onClick={onToggleDarkMode}
                aria-label="تغییر تم"
                className="p-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={handleCopyCanonical}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-bold transition-colors cursor-pointer"
            >
              {copiedLink ? <Check className="w-4 h-4 text-emerald-500" /> : <Share2 className="w-4 h-4 text-teal-600" />}
              <span>{copiedLink ? "کپی شد" : "اشتراک‌گذاری"}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sticky Table of Contents (Desktop Sidebar) */}
        {tocItems.length > 0 && (
          <aside className="lg:col-span-3 lg:sticky lg:top-24 order-2 lg:order-2 space-y-4">
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-black text-slate-800 dark:text-slate-100 pb-2 border-b border-slate-100 dark:border-slate-800">
                <List className="w-4 h-4 text-teal-600" />
                فهرست مطالب مقاله
              </div>
              <nav className="space-y-1.5">
                {tocItems.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className={`block text-xs hover:text-teal-600 dark:hover:text-teal-400 transition-colors py-1 leading-snug ${
                      item.level === "h3"
                        ? "pr-4 text-slate-500 dark:text-slate-400"
                        : "font-bold text-slate-700 dark:text-slate-200"
                    }`}
                  >
                    {item.text}
                  </a>
                ))}
              </nav>
            </div>
          </aside>
        )}

        {/* Main Editorial Article */}
        <div className={`${tocItems.length > 0 ? "lg:col-span-9" : "lg:col-span-12 max-w-4xl mx-auto w-full"} order-1 space-y-8`}>
          <article className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            {/* Header Meta Strip */}
            <div className="bg-slate-50 dark:bg-slate-900/70 px-6 sm:px-8 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {courseObj?._id && onSelectCourse ? (
                  <button
                    type="button"
                    onClick={() => onSelectCourse(courseObj._id)}
                    className="text-xs font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-800 px-2.5 py-1 rounded-md hover:bg-teal-100 transition-colors cursor-pointer"
                  >
                    {courseTitle}
                  </button>
                ) : (
                  <span className="text-xs font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-800 px-2.5 py-1 rounded-md">
                    {courseTitle}
                  </span>
                )}
                {post.category && (
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-md">
                    {post.category}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  زمان مطالعه: {readingMinutes.toLocaleString("fa-IR")} دقیقه
                </span>
                {typeof post.views === "number" && post.views > 0 && (
                  <span className="flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" />
                    {post.views.toLocaleString("fa-IR")}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(post.createdAt || "").toLocaleDateString("fa-IR")}
                </span>
              </div>
            </div>

            <div className="p-6 sm:p-10 space-y-7 max-w-[74ch] mx-auto">
              {safeCoverImage && (
                <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 max-h-[380px] bg-slate-100 dark:bg-slate-800">
                  <img
                    src={safeCoverImage}
                    alt={post.title}
                    className="w-full h-full max-h-[380px] object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}

              <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 dark:text-white leading-snug tracking-tight">
                {post.title}
              </h1>

              {post.summary && (
                <div className="p-4 bg-teal-50/60 dark:bg-teal-950/30 border-r-4 border-teal-600 rounded-l-xl text-sm text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
                  {post.summary}
                </div>
              )}

              {Array.isArray(post.tags) && post.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <Tag className="w-3.5 h-3.5 text-teal-600" />
                  {post.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold rounded-md border border-slate-200 dark:border-slate-700"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Author Card */}
              <div className="flex items-start gap-3.5 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800">
                <img
                  src={authorPic}
                  alt={authorName}
                  className="w-12 h-12 rounded-full object-cover border border-teal-500/40 shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="space-y-1">
                  <h4 className="font-black text-sm text-slate-800 dark:text-slate-100">{authorName}</h4>
                  <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">{authorSpecialty}</p>
                  {authorBio && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{authorBio}</p>
                  )}
                </div>
              </div>

              {/* Content Blocks */}
              <div className="space-y-6 text-slate-700 dark:text-slate-200 text-sm sm:text-base leading-relaxed">
                {post.content &&
                  post.content.map((block, index) => {
                    switch (block.type) {
                      case "heading": {
                        const hVal =
                          block.value && typeof block.value === "object"
                            ? block.value
                            : { text: block.value || "", level: "h2" };
                        const anchorId = `heading-${block.id || index}`;
                        if (hVal.level === "h3") {
                          return (
                            <h3
                              id={anchorId}
                              key={block.id || index}
                              className="scroll-mt-24 text-lg font-black text-slate-800 dark:text-slate-100 pt-3 border-r-3 border-emerald-500 pr-3"
                            >
                              {hVal.text}
                            </h3>
                          );
                        }
                        return (
                          <h2
                            id={anchorId}
                            key={block.id || index}
                            className="scroll-mt-24 text-xl font-black text-slate-900 dark:text-white pt-4 border-r-4 border-teal-600 pr-3"
                          >
                            {hVal.text}
                          </h2>
                        );
                      }

                      case "text": {
                        const tText =
                          typeof block.value === "object" ? block.value?.text || "" : block.value || "";
                        return (
                          <p
                            key={block.id || index}
                            className="whitespace-pre-line text-slate-700 dark:text-slate-300 leading-loose"
                          >
                            {tText}
                          </p>
                        );
                      }

                      case "quote": {
                        const qVal =
                          block.value && typeof block.value === "object"
                            ? block.value
                            : { text: block.value || "", author: "دنتالفای" };
                        return (
                          <blockquote
                            key={block.id || index}
                            className="p-5 bg-teal-50/50 dark:bg-teal-950/30 border-r-4 border-teal-600 rounded-l-xl my-4 text-teal-900 dark:text-teal-200 space-y-2"
                          >
                            <div className="flex gap-3">
                              <Quote className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                              <p className="text-sm leading-relaxed font-medium">{qVal.text}</p>
                            </div>
                            {qVal.author && (
                              <footer className="text-xs font-bold text-teal-700/80 dark:text-teal-400 mr-8">
                                — {qVal.author}
                              </footer>
                            )}
                          </blockquote>
                        );
                      }

                      case "code": {
                        const cVal =
                          block.value && typeof block.value === "object"
                            ? block.value
                            : { code: String(block.value || ""), language: "clinical-protocol" };
                        return (
                          <div
                            key={block.id || index}
                            className="my-5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 overflow-hidden"
                            dir="ltr"
                          >
                            <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 flex items-center gap-2 text-[11px] font-mono text-slate-400">
                              <Code2 className="w-3.5 h-3.5 text-teal-400" />
                              <span>{cVal.language || "code"}</span>
                            </div>
                            <pre className="p-4 text-xs font-mono overflow-x-auto leading-relaxed">
                              <code>{cVal.code || ""}</code>
                            </pre>
                          </div>
                        );
                      }

                      case "list": {
                        const lVal =
                          block.value && typeof block.value === "object" && !Array.isArray(block.value)
                            ? block.value
                            : { items: Array.isArray(block.value) ? block.value : [""], listType: "bullet" };
                        return (
                          <div key={block.id || index} className="my-4 pr-2">
                            {lVal.listType === "ordered" ? (
                              <ol className="space-y-2 list-decimal text-slate-700 dark:text-slate-300 pr-5 text-sm">
                                {lVal.items.map((item: string, idx: number) => (
                                  <li key={idx} className="leading-relaxed">
                                    {item}
                                  </li>
                                ))}
                              </ol>
                            ) : (
                              <ul className="space-y-2">
                                {lVal.items.map((item: string, idx: number) => (
                                  <li
                                    key={idx}
                                    className="flex items-start gap-2.5 text-slate-700 dark:text-slate-300 text-sm"
                                  >
                                    <span className="w-1.5 h-1.5 rounded-sm bg-teal-600 mt-2.5 shrink-0" />
                                    <span className="leading-relaxed">{item}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        );
                      }

                      case "image": {
                        const iVal =
                          block.value && typeof block.value === "object"
                            ? block.value
                            : { url: block.value || "", caption: "" };
                        const safeImg = sanitizeClientUrl(iVal.url, { allowDataImage: true });
                        if (!safeImg) return null;
                        return (
                          <figure key={block.id || index} className="my-6 space-y-2 text-center">
                            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[420px] bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                              <img
                                src={safeImg}
                                alt={iVal.caption || "تصویر بالینی"}
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                            {iVal.caption && (
                              <figcaption className="text-xs text-slate-500">{iVal.caption}</figcaption>
                            )}
                          </figure>
                        );
                      }

                      case "video": {
                        const vVal =
                          block.value && typeof block.value === "object"
                            ? block.value
                            : { url: block.value || "", caption: "" };
                        const embedUrl = toSafeVideoEmbedUrl(vVal.url);
                        const safeMediaUrl = sanitizeClientUrl(vVal.url);
                        const isVideoFile = Boolean(safeMediaUrl && /\.(mp4|webm|ogg)(\?.*)?$/i.test(safeMediaUrl));
                        if (!embedUrl && !safeMediaUrl) return null;
                        return (
                          <div key={block.id || index} className="my-6 space-y-2">
                            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-950 aspect-video flex items-center justify-center">
                              {embedUrl ? (
                                <iframe
                                  src={embedUrl}
                                  className="w-full h-full"
                                  allowFullScreen
                                  sandbox="allow-scripts allow-same-origin allow-presentation"
                                  referrerPolicy="no-referrer"
                                  title="ویدیو آموزشی"
                                />
                              ) : isVideoFile ? (
                                <video src={safeMediaUrl} controls className="w-full h-full" />
                              ) : (
                                <a
                                  href={safeMediaUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-4 py-2.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold flex items-center gap-2"
                                >
                                  <ExternalLink className="w-4 h-4" /> مشاهده ویدیو در منبع اصلی
                                </a>
                              )}
                            </div>
                            {vVal.caption && (
                              <span className="text-xs text-slate-500 text-center block">{vVal.caption}</span>
                            )}
                          </div>
                        );
                      }

                      case "pdf": {
                        const pVal =
                          block.value && typeof block.value === "object"
                            ? block.value
                            : { url: block.value || "", name: "سند پی‌دی‌اف راهنمای بالینی" };
                        const safePdfUrl = sanitizeClientUrl(pVal.url, { allowDataPdf: true });
                        if (!safePdfUrl) return null;
                        return (
                          <div
                            key={block.id || index}
                            className="my-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                                <FileText className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <h5 className="font-bold text-xs text-slate-800 dark:text-slate-100 truncate">
                                  {pVal.name || "سند پی‌دی‌اف مرجع"}
                                </h5>
                                <p className="text-[11px] text-slate-400">پیوست علمی مقاله</p>
                              </div>
                            </div>
                            <a
                              href={safePdfUrl}
                              download={`${pVal.name || "dentalfy"}.pdf`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3.5 py-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shrink-0"
                            >
                              <Download className="w-4 h-4" /> دانلود
                            </a>
                          </div>
                        );
                      }

                      case "divider":
                        return (
                          <hr
                            key={block.id || index}
                            className="my-6 border-t border-dashed border-slate-200 dark:border-slate-800"
                          />
                        );

                      case "html": {
                        const hCode =
                          typeof block.value === "object"
                            ? block.value?.code || block.value?.text || ""
                            : block.value || "";
                        return <ClinicalHtmlRenderer key={block.id || index} htmlCode={hCode} />;
                      }

                      case "quiz":
                        return <InteractivePostQuiz key={block.id || index} quizVal={block.value} />;

                      default:
                        return null;
                    }
                  })}
              </div>

              {/* Scientific References */}
              {Array.isArray(post.references) && post.references.length > 0 && (
                <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-teal-600" />
                    منابع و رفرنس‌های علمی (References)
                  </h3>
                  <ol className="space-y-2 list-decimal pr-5 text-xs text-slate-600 dark:text-slate-300">
                    {post.references.map((ref, idx) => {
                      const safeRefUrl = sanitizeClientUrl(ref.url);
                      return (
                        <li key={idx} className="leading-relaxed">
                          <span className="font-semibold">{ref.title}</span>
                          {ref.authors && <span className="text-slate-500 mr-1.5">({ref.authors})</span>}
                          {(ref.source || ref.year) && (
                            <span className="text-slate-400 mr-1.5">
                              — {[ref.source, ref.year].filter(Boolean).join(" • ")}
                            </span>
                          )}
                          {ref.doi && (
                            <span className="font-mono text-[11px] text-teal-600 dark:text-teal-400 mr-2" dir="ltr">
                              DOI: {ref.doi}
                            </span>
                          )}
                          {safeRefUrl && (
                            <a
                              href={safeRefUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-teal-600 dark:text-teal-400 hover:underline mr-2 font-bold"
                            >
                              مشاهده منبع <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}
            </div>
          </article>

          {/* Related Articles */}
          {relatedPosts.length > 0 && onSelectPost && (
            <section className="space-y-4">
              <h3 className="text-base font-black text-slate-900 dark:text-white">مقالات مرتبط این حوزه</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {relatedPosts.map((rel) => (
                  <button
                    key={rel._id}
                    type="button"
                    onClick={() => onSelectPost(rel)}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 rounded-xl p-4 text-right transition-colors flex flex-col justify-between gap-3 cursor-pointer group"
                  >
                    <div className="space-y-2">
                      <span className="text-[11px] font-bold text-teal-600 dark:text-teal-400">
                        {typeof rel.course === "object" ? rel.course?.title : rel.category || "مقاله علمی"}
                      </span>
                      <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100 group-hover:text-teal-600 line-clamp-2 leading-snug">
                        {rel.title}
                      </h4>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <span className="tabular-nums">{new Date(rel.createdAt || "").toLocaleDateString("fa-IR")}</span>
                      <ArrowLeft className="w-3.5 h-3.5 text-teal-600" />
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Comments Section */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 space-y-6">
            <h3 className="font-black text-slate-900 dark:text-white text-base flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-teal-600" />
              پرسش‌ها و دیدگاه‌های بالینی ({comments.length.toLocaleString("fa-IR")})
            </h3>

            <form onSubmit={handleCommentSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500">نام و نام خانوادگی</label>
                  <input
                    type="text"
                    value={commentName}
                    onChange={(e) => setCommentName(e.target.value)}
                    placeholder="مثال: دکتر سارا احمدی"
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:outline-none focus:border-teal-500"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500">آدرس ایمیل</label>
                  <input
                    type="email"
                    value={commentEmail}
                    onChange={(e) => setCommentEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-left focus:outline-none focus:border-teal-500 font-mono"
                    dir="ltr"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500">متن پرسش یا دیدگاه</label>
                <textarea
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="سوال یا دیدگاه علمی خود درباره این مقاله را بنویسید..."
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:outline-none focus:border-teal-500 h-24 resize-none"
                  required
                />
              </div>

              {submitMsg && (
                <p className="p-3 bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300 rounded-lg text-xs font-semibold text-center">
                  {submitMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {isSubmitting ? "در حال ارسال..." : "ثبت پرسش علمی"}
              </button>
            </form>

            <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              {comments.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-4 font-semibold">
                  تاکنون پرسشی برای این مقاله ثبت نشده است.
                </p>
              ) : (
                comments.map((comment) => (
                  <div
                    key={comment._id}
                    className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200/70 dark:border-slate-800 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300 flex items-center justify-center font-black text-xs">
                          {comment.name?.[0] || "؟"}
                        </div>
                        <div>
                          <h5 className="font-bold text-xs text-slate-800 dark:text-slate-100">{comment.name}</h5>
                          <span className="text-[10px] text-slate-400 tabular-nums">
                            {new Date(comment.createdAt).toLocaleDateString("fa-IR")}
                          </span>
                        </div>
                      </div>
                      {comment.role !== "public" && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200/60 dark:border-teal-800">
                          {comment.role === "admin"
                            ? "مدیر علمی"
                            : comment.role === "editor"
                            ? "ویراستار علمی"
                            : comment.role === "student"
                            ? "دانشجو"
                            : "نویسنده"}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 pr-10 leading-relaxed whitespace-pre-line">
                      {comment.text}
                    </p>

                    {comment.reply && (
                      <div className="mt-2 mr-6 p-3 bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/60 dark:border-teal-900 rounded-lg space-y-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-teal-800 dark:text-teal-300">
                          <CornerDownLeft className="w-3.5 h-3.5" />
                          <span>پاسخ {comment.repliedBy || "تیم علمی آکادمی"}:</span>
                        </div>
                        <p className="text-xs text-slate-700 dark:text-slate-200 pr-5 leading-relaxed">{comment.reply}</p>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
