import type { Request, Response, NextFunction } from "express";
import nodemailer from "nodemailer";
import { AuditLog, Post, SiteSettings, Course, User } from "../db/models";
import {
  getClientIp,
  parseCookies,
  sanitizeUrl,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "./security";
import { normalizeTitleForDedupe, slugifyTitle } from "./seo";

export interface AuthUser {
  id: string;
  _id: string;
  name: string;
  email: string;
  role: "admin" | "editor" | "author" | "student";
  permissions: string[];
  tokenVersion: number;
  profilePicture: string;
  bio?: string;
  specialty?: string;
  enrolledCourses?: string[];
  lastLoginAt?: Date | string | null;
  createdAt?: Date | string;
  resetPasswordRequested: boolean;
  isSuspended?: boolean;
  isBot?: boolean;
}

export interface MemoryDBStore {
  users: any[];
  courses: any[];
  posts: any[];
  siteSettings: {
    siteName: string;
    heroText: string;
    contactEmail: string;
    adminEmail: string;
    contactPhone: string;
    address: string;
    footerText: string;
    colorTheme: {
      primary: string;
      secondary: string;
      clinicalBlue: string;
    };
    adminRecoveryCodeHash: string;
    stats: {
      coursesCount: number;
      postsCount: number;
      authorsCount: number;
    };
  };
  accountRequests: any[];
  libraryDocs: any[];
  mediaAssets: any[];
  comments: any[];
  faqs: any[];
  reviews: any[];
  qnas: any[];
  quizzes: any[];
  quizAttempts: any[];
  apiTokens: any[];
  categories: any[];
  auditLogs: any[];
  notifications: any[];
}

export interface ServerContext {
  isDBConnected: () => boolean;
  isMongoConfigured: boolean;
  useCloudinary: boolean;
  memoryDB: MemoryDBStore;
  updateSystemStats: () => Promise<void>;
  writeAuditLog: (req: Request, action: string, target: string, details?: string) => Promise<void>;
  getPublicSettings: () => Promise<any>;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUser | null;
    }
  }
}

export const CANDIDATE_GEMINI_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-pro",
  "gemini-2.0-flash",
];

export async function generateWithFallbackModel(ai: any, generateParams: any) {
  let lastErr: any = null;
  for (const modelCandidate of CANDIDATE_GEMINI_MODELS) {
    try {
      const result = await ai.models.generateContent({
        ...generateParams,
        model: modelCandidate,
      });
      if (result) return result;
    } catch (err: any) {
      lastErr = err;
    }
  }
  throw lastErr || new Error("هیچ‌کدام از مدل‌های هوش مصنوعی پاسخگو نبودند.");
}

export function sanitizeUser(u: any): AuthUser {
  const id = String(u._id || u.id || "");
  return {
    id,
    _id: id,
    name: u.name || "",
    email: u.email || "",
    role: u.role || "student",
    permissions: Array.isArray(u.permissions) ? u.permissions : [],
    tokenVersion: Number(u.tokenVersion || 0),
    profilePicture: u.profilePicture || "",
    bio: u.bio || "",
    specialty: u.specialty || "",
    enrolledCourses: Array.isArray(u.enrolledCourses) ? u.enrolledCourses.map(String) : [],
    lastLoginAt: u.lastLoginAt || null,
    createdAt: u.createdAt || undefined,
    resetPasswordRequested: Boolean(u.resetPasswordRequested),
    isSuspended: Boolean(u.isSuspended),
    isBot: Boolean(u.isBot),
  };
}

export function hasPermission(user: AuthUser | null | undefined, perm: string): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (!Array.isArray(user.permissions)) return false;
  return user.permissions.includes("all") || user.permissions.includes(perm);
}

export function createAuthMiddlewares(ctx: ServerContext) {
  const attachAuthUser = async (req: Request, _res: Response, next: NextFunction) => {
    try {
      req.authUser = null;
      let token = "";
      const authHeader = req.headers.authorization;
      if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
        const raw = authHeader.slice(7).trim();
        // Automation tokens (`dfy_live_...`) are validated separately on /api/automation/posts
        if (!raw.startsWith("dfy_live_")) {
          token = raw;
        }
      }
      if (!token) {
        const cookies = parseCookies(req.headers.cookie);
        token = cookies[SESSION_COOKIE_NAME] || "";
      }
      if (!token) return next();

      const payload = verifySessionToken(token);
      if (!payload) return next();

      let userRecord: any = null;
      if (ctx.isDBConnected()) {
        userRecord = await User.findById(payload.sub).lean().catch(() => null);
      } else {
        userRecord = ctx.memoryDB.users.find(
          (u) => String(u._id || u.id) === payload.sub
        );
      }

      if (!userRecord || userRecord.isSuspended) return next();
      const currentVer = Number(userRecord.tokenVersion || 0);
      if (currentVer !== payload.ver) return next();

      req.authUser = sanitizeUser(userRecord);
    } catch {
      req.authUser = null;
    }
    return next();
  };

  const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    if (!req.authUser) {
      return res.status(401).json({ success: false, error: "احراز هویت الزامی است" });
    }
    return next();
  };

  const requireRole = (...roles: AuthUser["role"][]) => {
    return (req: Request, res: Response, next: NextFunction) => {
      if (!req.authUser) {
        return res.status(401).json({ success: false, error: "احراز هویت الزامی است" });
      }
      if (!roles.includes(req.authUser.role)) {
        return res.status(403).json({ success: false, error: "شما مجوز دسترسی به این بخش را ندارید" });
      }
      return next();
    };
  };

  const requirePermission = (...perms: string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
      if (!req.authUser) {
        return res.status(401).json({ success: false, error: "احراز هویت الزامی است" });
      }
      if (req.authUser.role === "admin") return next();
      const allowed = perms.some((p) => hasPermission(req.authUser, p));
      if (!allowed) {
        return res.status(403).json({ success: false, error: "سطح دسترسی شما برای این عملیات کافی نیست" });
      }
      return next();
    };
  };

  return { attachAuthUser, requireAuth, requireRole, requirePermission };
}

export function normalizePersianText(str: string): string {
  if (!str) return "";
  return str
    .toLowerCase()
    .replace(/[ً-ٟ]/g, "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ة/g, "ه")
    .replace(/[\u200B-\u200D\uFEFF]/g, " ")
    .trim();
}

export function extractBlockText(block: any): string {
  if (!block || !block.value) return "";
  const v = block.value;
  if (typeof v === "string") return v;
  if (typeof v === "object") {
    const parts: string[] = [];
    if (v.text) parts.push(String(v.text));
    if (v.caption) parts.push(String(v.caption));
    if (v.author) parts.push(String(v.author));
    if (v.title) parts.push(String(v.title));
    if (v.description) parts.push(String(v.description));
    if (v.question) parts.push(String(v.question));
    if (Array.isArray(v.items)) {
      parts.push(v.items.map((i: any) => (typeof i === "string" ? i : JSON.stringify(i))).join(" "));
    }
    return parts.join(" ");
  }
  return String(v);
}

export function extractPostFullText(post: any): string {
  const parts: string[] = [];
  if (post.title) parts.push(post.title);
  if (post.summary) parts.push(post.summary);
  if (post.seoTitle) parts.push(post.seoTitle);
  if (post.seoDescription) parts.push(post.seoDescription);
  if (Array.isArray(post.tags)) parts.push(post.tags.join(" "));
  if (Array.isArray(post.seoKeywords)) parts.push(post.seoKeywords.join(" "));
  if (Array.isArray(post.content)) {
    for (const block of post.content) {
      parts.push(extractBlockText(block));
    }
  }
  return parts.join(" ");
}

export function sanitizePostContent(content: unknown): any[] {
  if (!Array.isArray(content)) return [];
  const allowedTypes = new Set([
    "text", "heading", "image", "video", "pdf", "quote", "list", "divider", "html", "quiz", "code",
  ]);
  const cleaned: any[] = [];
  for (let i = 0; i < content.length; i++) {
    const block = content[i];
    if (!block || typeof block !== "object") continue;
    const bType = typeof block.type === "string" && allowedTypes.has(block.type) ? block.type : "text";
    const id = typeof block.id === "string" && block.id.trim() ? block.id.trim() : `b-${Date.now()}-${i}`;
    let value = block.value;

    if (bType === "image") {
      if (typeof value === "string") {
        value = sanitizeUrl(value, { allowDataImage: true });
      } else if (value && typeof value === "object") {
        value = {
          ...value,
          url: sanitizeUrl(value.url, { allowDataImage: true }),
          caption: typeof value.caption === "string" ? value.caption : "",
        };
      }
    } else if (bType === "pdf") {
      if (typeof value === "string") {
        value = sanitizeUrl(value, { allowDataPdf: true });
      } else if (value && typeof value === "object") {
        value = {
          ...value,
          url: sanitizeUrl(value.url, { allowDataPdf: true }),
          title: typeof value.title === "string" ? value.title : "",
        };
      }
    } else if (bType === "video") {
      if (typeof value === "string") {
        value = sanitizeUrl(value);
      } else if (value && typeof value === "object") {
        value = { ...value, url: sanitizeUrl(value.url) };
      }
    }
    cleaned.push({ id, type: bType, value });
  }
  return cleaned;
}

export function sanitizePostReferences(refs: unknown): any[] {
  if (!Array.isArray(refs)) return [];
  return refs
    .map((r) => {
      if (typeof r === "string") {
        const trimmed = r.trim();
        return trimmed ? { title: trimmed, url: "", authors: "", year: "", source: "" } : null;
      }
      if (r && typeof r === "object" && typeof (r as any).title === "string" && (r as any).title.trim()) {
        const obj = r as any;
        return {
          title: obj.title.trim().slice(0, 300),
          url: sanitizeUrl(obj.url || ""),
          authors: typeof obj.authors === "string" ? obj.authors.trim().slice(0, 200) : "",
          year: typeof obj.year === "string" ? obj.year.trim().slice(0, 20) : "",
          source: typeof obj.source === "string" ? obj.source.trim().slice(0, 200) : "",
          doi: typeof obj.doi === "string" ? obj.doi.trim().slice(0, 120) : "",
        };
      }
      return null;
    })
    .filter(Boolean);
}

export async function ensureUniquePostSlug(
  ctx: ServerContext,
  desiredSlugOrTitle: string,
  excludePostId?: string
): Promise<string> {
  const base = slugifyTitle(desiredSlugOrTitle);
  let candidate = base;
  let counter = 1;

  while (true) {
    let conflict = false;
    if (ctx.isDBConnected()) {
      const existing = await Post.findOne({ slug: candidate }).select("_id").lean();
      if (existing && String(existing._id) !== String(excludePostId || "")) {
        conflict = true;
      }
    } else {
      const existing = ctx.memoryDB.posts.find(
        (p) => p.slug === candidate && String(p._id) !== String(excludePostId || "")
      );
      if (existing) conflict = true;
    }
    if (!conflict) return candidate;
    counter += 1;
    candidate = `${base}-${counter}`;
  }
}

export async function sendEmailIfConfigured(options: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ sent: boolean; error?: string }> {
  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_PASS;
  if (!gmailUser || !gmailPass) {
    return { sent: false };
  }
  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: gmailUser, pass: gmailPass },
    });
    await transporter.sendMail({
      from: `"آکادمی دنتالفای" <${gmailUser}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
    });
    return { sent: true };
  } catch (err: any) {
    console.error("Email send failure:", err?.message || err);
    return { sent: false, error: err?.message || "Email failed" };
  }
}

export async function recordAuditLog(
  ctx: ServerContext,
  req: Request,
  action: string,
  target: string,
  details = "",
  explicitActorName?: string
) {
  const actorName = explicitActorName || req.authUser?.name || "سامانه دنتالفای";
  const actorId = req.authUser?.id || "";
  const userEmail = req.authUser?.email || "";
  const ipAddress = getClientIp(req);

  try {
    if (ctx.isDBConnected()) {
      await AuditLog.create({
        actorId,
        actorName,
        userEmail,
        ipAddress,
        action,
        target,
        details,
      });
    } else {
      ctx.memoryDB.auditLogs.unshift({
        _id: "log-" + Date.now() + Math.random().toString(36).slice(2, 6),
        actorId,
        actorName,
        userEmail,
        ipAddress,
        action,
        target,
        details,
        createdAt: new Date(),
      });
      if (ctx.memoryDB.auditLogs.length > 500) {
        ctx.memoryDB.auditLogs.length = 500;
      }
    }
  } catch (err) {
    console.error("Audit log error:", err);
  }
}

export async function syncSystemStats(ctx: ServerContext) {
  if (ctx.isDBConnected()) {
    try {
      const coursesCount = await Course.countDocuments();
      const postsCount = await Post.countDocuments({ status: "published" });
      const authorsCount = await User.countDocuments({ role: { $in: ["author", "editor", "admin"] }, isSuspended: { $ne: true } });
      await SiteSettings.updateOne(
        {},
        {
          $set: {
            "stats.coursesCount": coursesCount,
            "stats.postsCount": postsCount,
            "stats.authorsCount": authorsCount,
          },
        }
      );
    } catch (err) {
      console.error("Error updating stats:", err);
    }
  } else {
    ctx.memoryDB.siteSettings.stats.coursesCount = ctx.memoryDB.courses.length;
    ctx.memoryDB.siteSettings.stats.postsCount = ctx.memoryDB.posts.filter((p) => p.status === "published").length;
    ctx.memoryDB.siteSettings.stats.authorsCount = ctx.memoryDB.users.filter(
      (u) => ["author", "editor", "admin"].includes(u.role) && !u.isSuspended
    ).length;
  }
}

export { normalizeTitleForDedupe };
