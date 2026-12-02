import crypto from "node:crypto";
import type { Request, Response, NextFunction } from "express";

export const SESSION_COOKIE_NAME = "dentalfy_sid";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

// Ephemeral fallback secret per process when AUTH_SECRET is not configured in sandbox/dev
const PROCESS_FALLBACK_SECRET = crypto.randomBytes(32).toString("hex");
let warnedMissingSecret = false;

function getSessionSecret(): string {
  const configured = process.env.AUTH_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (!warnedMissingSecret) {
    warnedMissingSecret = true;
    console.warn("[Security] AUTH_SECRET is missing or <16 chars; using ephemeral process secret (sessions reset on restart).");
  }
  return PROCESS_FALLBACK_SECRET;
}

// --- PASSWORD HASHING (SCRYPT + CONSTANT-TIME LEGACY UPGRADE) ---
const SCRYPT_PREFIX = "scrypt$";

export function isPasswordHashed(stored: string | undefined | null): boolean {
  return typeof stored === "string" && stored.startsWith(SCRYPT_PREFIX);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${SCRYPT_PREFIX}${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string | undefined | null): boolean {
  if (!storedHash || typeof password !== "string") return false;
  if (storedHash.startsWith(SCRYPT_PREFIX)) {
    const parts = storedHash.slice(SCRYPT_PREFIX.length).split("$");
    if (parts.length !== 2) return false;
    const [salt, hashHex] = parts;
    if (!salt || !hashHex) return false;
    try {
      const derived = crypto.scryptSync(password, salt, 64);
      const storedBuf = Buffer.from(hashHex, "hex");
      if (derived.length !== storedBuf.length) return false;
      return crypto.timingSafeEqual(derived, storedBuf);
    } catch {
      return false;
    }
  }
  // Legacy plaintext fallback for transparent migration on login
  const a = Buffer.from(password, "utf8");
  const b = Buffer.from(storedHash, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function generateRandomPassword(length = 12): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$";
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

export function generateApiToken(): { plain: string; hash: string; prefix: string } {
  const secretPart = crypto.randomBytes(24).toString("base64url");
  const plain = `dfy_live_${secretPart}`;
  const hash = hashToken(plain);
  const prefix = plain.slice(0, 16);
  return { plain, hash, prefix };
}

export function safeTimingEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a || "", "utf8");
  const bufB = Buffer.from(b || "", "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// --- SIGNED SESSION TOKENS & HTTPONLY COOKIES ---
export interface SessionPayload {
  sub: string;
  ver: number;
  iat: number;
  exp: number;
}

export function signSessionToken(userId: string, tokenVersion: number): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    sub: String(userId),
    ver: Number.isFinite(tokenVersion) ? tokenVersion : 0,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encodedPayload)
    .digest("base64url");
  return `${encodedPayload}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encodedPayload, sig] = parts;
  if (!encodedPayload || !sig) return null;
  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encodedPayload)
    .digest("base64url");
  if (!safeTimingEqual(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed || typeof parsed.sub !== "string" || typeof parsed.exp !== "number") {
      return null;
    }
    const now = Math.floor(Date.now() / 1000);
    if (parsed.exp < now) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      cookies[key] = decodeURIComponent(val);
    } catch {
      cookies[key] = val;
    }
  }
  return cookies;
}

export function isHttpsRequest(req: Request): boolean {
  const proto = req.headers["x-forwarded-proto"];
  if (typeof proto === "string" && proto.split(",")[0].trim().toLowerCase() === "https") {
    return true;
  }
  return req.secure === true;
}

export function setSessionCookie(req: Request, res: Response, token: string): void {
  const https = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (https) {
    parts.push("SameSite=None", "Secure", "Partitioned");
  } else {
    parts.push("SameSite=Lax");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const https = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "Max-Age=0",
    "Expires=Thu, 01 Jan 1970 00:00:00 GMT",
  ];
  if (https) {
    parts.push("SameSite=None", "Secure", "Partitioned");
  } else {
    parts.push("SameSite=Lax");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}

// --- VALIDATION, SANITIZATION & NOSQL / XSS GUARDS ---
export function isPlainString(val: unknown, maxLen = 2000): val is string {
  return typeof val === "string" && val.length <= maxLen;
}

export function assertString(val: unknown, maxLen = 2000): string {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

export function isValidEmail(email: unknown): email is string {
  if (typeof email !== "string") return false;
  const trimmed = email.trim().toLowerCase();
  return trimmed.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function containsMongoOperators(value: unknown, depth = 0): boolean {
  if (depth > 8 || value === null || value === undefined) return false;
  if (typeof value !== "object") return false;
  if (Array.isArray(value)) {
    return value.some((item) => containsMongoOperators(item, depth + 1));
  }
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (k.startsWith("$") || k.includes(".")) {
      return true;
    }
    if (containsMongoOperators(v, depth + 1)) {
      return true;
    }
  }
  return false;
}

export function escapeHtml(str: unknown): string {
  if (typeof str !== "string") return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function sanitizeUrl(url: unknown, options: { allowDataImage?: boolean; allowDataPdf?: boolean } = {}): string {
  if (typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  // Disallow control characters
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return "";
  const lower = trimmed.toLowerCase();
  if (lower.startsWith("javascript:") || lower.startsWith("vbscript:") || lower.startsWith("data:text/html")) {
    return "";
  }
  if (options.allowDataImage && /^data:image\/(png|jpeg|jpg|gif|webp);base64,[a-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  if (options.allowDataPdf && /^data:application\/pdf;base64,[a-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  if (lower.startsWith("data:")) {
    return "";
  }
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return trimmed;
    }
  } catch {
    return "";
  }
  return "";
}

export function isAllowedVideoEmbedUrl(url: unknown): boolean {
  const clean = sanitizeUrl(url);
  if (!clean || clean.startsWith("/")) return false;
  try {
    const host = new URL(clean).hostname.toLowerCase();
    return (
      host === "youtube.com" ||
      host === "www.youtube.com" ||
      host === "youtube-nocookie.com" ||
      host === "www.youtube-nocookie.com" ||
      host === "youtu.be" ||
      host === "aparat.com" ||
      host === "www.aparat.com" ||
      host === "vimeo.com" ||
      host === "player.vimeo.com" ||
      host === "res.cloudinary.com"
    );
  } catch {
    return false;
  }
}

export interface ValidatedUpload {
  mimeType: string;
  extension: string;
  buffer: Buffer;
  resourceType: "image" | "video" | "raw";
}

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_OR_PDF_BYTES = 20 * 1024 * 1024; // 20 MB

export function validateBase64Upload(dataUri: unknown): { ok: true; data: ValidatedUpload } | { ok: false; error: string } {
  if (typeof dataUri !== "string") {
    return { ok: false, error: "فرمت فایل نامعتبر است" };
  }
  const match = /^data:([a-zA-Z0-9.+\-\/]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUri.trim());
  if (!match) {
    return { ok: false, error: "ساختار Base64 فایل نامعتبر است" };
  }
  const mimeType = match[1].toLowerCase();
  const base64Payload = match[2];

  const allowedMimeMap: Record<string, { ext: string; resourceType: "image" | "video" | "raw"; maxBytes: number }> = {
    "image/png": { ext: "png", resourceType: "image", maxBytes: MAX_IMAGE_BYTES },
    "image/jpeg": { ext: "jpg", resourceType: "image", maxBytes: MAX_IMAGE_BYTES },
    "image/jpg": { ext: "jpg", resourceType: "image", maxBytes: MAX_IMAGE_BYTES },
    "image/gif": { ext: "gif", resourceType: "image", maxBytes: MAX_IMAGE_BYTES },
    "image/webp": { ext: "webp", resourceType: "image", maxBytes: MAX_IMAGE_BYTES },
    "application/pdf": { ext: "pdf", resourceType: "raw", maxBytes: MAX_VIDEO_OR_PDF_BYTES },
    "video/mp4": { ext: "mp4", resourceType: "video", maxBytes: MAX_VIDEO_OR_PDF_BYTES },
    "video/webm": { ext: "webm", resourceType: "video", maxBytes: MAX_VIDEO_OR_PDF_BYTES },
  };

  const rule = allowedMimeMap[mimeType];
  if (!rule) {
    return { ok: false, error: "نوع فایل مجاز نیست (فقط PNG, JPG, GIF, WEBP, PDF, MP4, WEBM مجاز است)" };
  }

  const estimatedBytes = Math.floor((base64Payload.length * 3) / 4);
  if (estimatedBytes > rule.maxBytes) {
    return { ok: false, error: `حجم فایل بیش از حد مجاز (${Math.round(rule.maxBytes / (1024 * 1024))} مگابایت) است` };
  }

  const buffer = Buffer.from(base64Payload, "base64");
  if (buffer.length === 0 || buffer.length > rule.maxBytes) {
    return { ok: false, error: "اندازه واقعی فایل نامعتبر یا بیش از حد مجاز است" };
  }

  // Magic-byte signature checks
  const sigMatches = (): boolean => {
    if (mimeType === "image/png") {
      return buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
    }
    if (mimeType === "image/jpeg" || mimeType === "image/jpg") {
      return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    }
    if (mimeType === "image/gif") {
      const head = buffer.subarray(0, 6).toString("ascii");
      return head === "GIF87a" || head === "GIF89a";
    }
    if (mimeType === "image/webp") {
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
      );
    }
    if (mimeType === "application/pdf") {
      return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
    }
    if (mimeType === "video/mp4") {
      return buffer.length >= 8 && buffer.subarray(4, 8).toString("ascii") === "ftyp";
    }
    if (mimeType === "video/webm") {
      return buffer.length >= 4 && buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3;
    }
    return false;
  };

  if (!sigMatches()) {
    return { ok: false, error: "امضای باینری فایل با پسوند اعلام‌شده هم‌خوانی ندارد" };
  }

  return {
    ok: true,
    data: {
      mimeType,
      extension: rule.ext,
      buffer,
      resourceType: rule.resourceType,
    },
  };
}

// --- IN-MEMORY SLIDING WINDOW RATE LIMITER ---
export function createRateLimiter(options: { windowMs: number; max: number; keyPrefix: string }) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    // Opportunistic cleanup to keep memory bounded
    if (hits.size > 5000) {
      for (const [k, v] of hits.entries()) {
        if (v.resetAt <= now) hits.delete(k);
      }
    }
    const ip =
      (typeof req.headers["x-forwarded-for"] === "string"
        ? req.headers["x-forwarded-for"].split(",")[0].trim()
        : "") ||
      req.ip ||
      "unknown";
    const key = `${options.keyPrefix}:${ip}`;
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + options.windowMs });
      return next();
    }
    entry.count += 1;
    if (entry.count > options.max) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        success: false,
        error: "تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.",
      });
    }
    return next();
  };
}

export function getClientIp(req: Request): string {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) {
    return fwd.split(",")[0].trim();
  }
  return req.ip || "";
}
