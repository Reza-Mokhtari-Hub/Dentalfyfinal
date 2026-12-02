import type { Request } from "express";
import { escapeHtml, sanitizeUrl } from "./security";

const DEFAULT_CANONICAL_ORIGIN = "https://dentalfy.ir";

export function getPublicBaseUrl(req?: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  if (req && process.env.NODE_ENV !== "production") {
    const host = req.get("host");
    if (host && (host.includes("localhost") || host.includes("127.0.0.1"))) {
      const proto = req.protocol || "http";
      return `${proto}://${host}`;
    }
  }
  return DEFAULT_CANONICAL_ORIGIN;
}

// Persian & Arabic to Latin transliteration map for clean URL slugs
const FA_CHAR_MAP: Record<string, string> = {
  ا: "a", آ: "a", أ: "a", إ: "e", ب: "b", پ: "p", ت: "t", ث: "s", ج: "j", چ: "ch",
  ح: "h", خ: "kh", د: "d", ذ: "z", ر: "r", ز: "z", ژ: "zh", س: "s", ش: "sh",
  ص: "s", ض: "z", ط: "t", ظ: "z", ع: "a", غ: "gh", ف: "f", ق: "gh", ک: "k", ك: "k",
  گ: "g", ل: "l", م: "m", ن: "n", و: "v", ه: "h", ی: "y", ي: "y", ة: "h", ء: "",
  "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4", "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9",
  "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
};

export function normalizeTitleForDedupe(title: string): string {
  return title
    .toLowerCase()
    .replace(/[\u200c\u200f]/g, " ")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()؟،؛«»"'\[\]]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function slugifyTitle(input: string, fallbackPrefix = "article"): string {
  const normalized = normalizeTitleForDedupe(input);
  let latinized = "";
  for (const ch of normalized) {
    if (FA_CHAR_MAP[ch] !== undefined) {
      latinized += FA_CHAR_MAP[ch];
    } else {
      latinized += ch;
    }
  }
  const slug = latinized
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72)
    .replace(/-+$/, "");
  if (slug.length >= 3) return slug;
  const hashSuffix = Math.abs(
    Array.from(normalized).reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) | 0, 0)
  )
    .toString(36)
    .slice(0, 6);
  return `${fallbackPrefix}-${hashSuffix || "post"}`;
}

export function computeTokenSimilarity(a: string, b: string): number {
  const tokA = new Set(normalizeTitleForDedupe(a).split(" ").filter((t) => t.length > 1));
  const tokB = new Set(normalizeTitleForDedupe(b).split(" ").filter((t) => t.length > 1));
  if (tokA.size === 0 || tokB.size === 0) return 0;
  let intersection = 0;
  for (const t of tokA) {
    if (tokB.has(t)) intersection++;
  }
  const union = tokA.size + tokB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export interface SeoHeadInput {
  title: string;
  description: string;
  canonicalUrl: string;
  imageUrl?: string;
  type?: "website" | "article";
  keywords?: string[];
  jsonLd?: Record<string, unknown>;
}

export function injectSeoIntoHtml(htmlTemplate: string, meta: SeoHeadInput): string {
  const cleanTitle = escapeHtml(meta.title);
  const cleanDesc = escapeHtml(meta.description);
  const cleanCanonical = escapeHtml(sanitizeUrl(meta.canonicalUrl) || DEFAULT_CANONICAL_ORIGIN);
  const cleanImage = escapeHtml(
    sanitizeUrl(meta.imageUrl || `${DEFAULT_CANONICAL_ORIGIN}/logo.png`) || `${DEFAULT_CANONICAL_ORIGIN}/logo.png`
  );
  const ogType = meta.type || "website";

  let out = htmlTemplate;
  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${cleanTitle}</title>`);
  out = out.replace(
    /<meta\s+name=["']description["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="description" content="${cleanDesc}" />`
  );
  out = out.replace(
    /<meta\s+property=["']og:type["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:type" content="${ogType}" />`
  );
  out = out.replace(
    /<meta\s+property=["']og:url["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:url" content="${cleanCanonical}" />`
  );
  out = out.replace(
    /<meta\s+property=["']og:title["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:title" content="${cleanTitle}" />`
  );
  out = out.replace(
    /<meta\s+property=["']og:description["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:description" content="${cleanDesc}" />`
  );
  out = out.replace(
    /<meta\s+property=["']og:image["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:image" content="${cleanImage}" />`
  );
  if (/<link\s+rel=["']canonical["']/i.test(out)) {
    out = out.replace(
      /<link\s+rel=["']canonical["']\s+href=["'][^"']*["']\s*\/?>/i,
      `<link rel="canonical" href="${cleanCanonical}" />`
    );
  } else {
    out = out.replace("</head>", `  <link rel="canonical" href="${cleanCanonical}" />\n</head>`);
  }

  if (meta.keywords && meta.keywords.length > 0) {
    const kwTag = `<meta name="keywords" content="${escapeHtml(meta.keywords.join(", "))}" />`;
    out = out.replace("</head>", `  ${kwTag}\n</head>`);
  }

  if (meta.jsonLd) {
    const safeJson = JSON.stringify(meta.jsonLd).replace(/</g, "\\u003c");
    out = out.replace(
      "</head>",
      `  <script type="application/ld+json">${safeJson}</script>\n</head>`
    );
  }

  return out;
}
