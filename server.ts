import fs from "node:fs";
import path from "node:path";
import express from "express";
import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";
import { connectToDatabase } from "./src/db/mongodb";
import {
  Category,
  Course,
  FAQ,
  LibraryDoc,
  MediaAsset,
  Post,
  Quiz,
  SiteSettings,
  User,
} from "./src/db/models";
import {
  containsMongoOperators,
  escapeHtml,
  hashPassword,
  hashToken,
  isPasswordHashed,
} from "./src/server/security";
import { getPublicBaseUrl, injectSeoIntoHtml, normalizeTitleForDedupe, slugifyTitle } from "./src/server/seo";
import {
  createDefaultPosts,
  createSeedMemoryUsers,
  defaultCategories,
  defaultCourses,
  defaultFAQs,
  defaultLibraryDocs,
  defaultMediaAssets,
  defaultQuizzes,
} from "./src/server/seedData";
import {
  createAuthMiddlewares,
  recordAuditLog,
  syncSystemStats,
  type MemoryDBStore,
  type ServerContext,
} from "./src/server/context";
import { registerAuthRoutes } from "./src/server/routesAuth";
import { registerContentRoutes } from "./src/server/routesContent";
import { registerEducationRoutes } from "./src/server/routesEducation";
import { registerAdminRoutes } from "./src/server/routesAdmin";

function isAllowedCorsOrigin(origin: string, reqHost?: string): boolean {
  try {
    const parsed = new URL(origin);
    const hostname = parsed.hostname.toLowerCase();
    if (
      hostname === "dentalfy.ir" ||
      hostname === "www.dentalfy.ir" ||
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname.endsWith(".vercel.app") ||
      hostname.endsWith(".run.app") ||
      hostname.endsWith(".aistudio.google.com") ||
      hostname.endsWith(".googleusercontent.com")
    ) {
      return true;
    }
    if (process.env.APP_URL) {
      const configuredHost = new URL(process.env.APP_URL).hostname.toLowerCase();
      if (hostname === configuredHost) return true;
    }
    if (reqHost && parsed.host.toLowerCase() === reqHost.toLowerCase()) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export async function startServer() {
  const app = express();
  app.disable("x-powered-by");

  const useCloudinary = Boolean(
    process.env.CLOUDINARY_URL ||
      (process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET)
  );

  if (useCloudinary) {
    if (process.env.CLOUDINARY_URL) {
      cloudinary.config();
    } else {
      cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
      });
    }
  }

  // CORS allowlist & security headers (preserving AI Studio iframe compatibility)
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (typeof origin === "string" && isAllowedCorsOrigin(origin, req.get("host"))) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, Idempotency-Key");
    }
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    res.setHeader("X-DNS-Prefetch-Control", "off");
    if (req.method === "OPTIONS") {
      return res.status(204).end();
    }
    return next();
  });

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  const isRealMongoUri = (uri: string | undefined): boolean => {
    const trimmed = (uri || "").trim();
    if (!trimmed) return false;
    // Ignore unconfigured template placeholders injected from example/default env configs
    const lower = trimmed.toLowerCase();
    if (
      lower.includes("username:password@cluster.mongodb.net") ||
      lower.includes("<username>") ||
      lower.includes("<password>") ||
      lower.includes("<cluster>") ||
      lower.includes("example.com")
    ) {
      return false;
    }
    return /^mongodb(\+srv)?:\/\/.+/i.test(trimmed);
  };

  const isMongoConfigured = isRealMongoUri(process.env.MONGODB_URI);
  let isDBConnected = false;

  mongoose.connection.on("connected", () => {
    isDBConnected = true;
  });
  mongoose.connection.on("disconnected", () => {
    isDBConnected = false;
  });
  mongoose.connection.on("error", () => {
    isDBConnected = false;
  });

  const memoryDB: MemoryDBStore = {
    users: [],
    courses: [],
    posts: [],
    siteSettings: {
      siteName: "dentalfy",
      heroText: "آکادمی آموزش تخصصی دندانپزشکی",
      contactEmail: "dentalfyweb@gmail.com",
      adminEmail: "dentalfyweb@gmail.com",
      contactPhone: "",
      address: "",
      footerText: "پلتفرمی تحت وب برای یکپارچه‌سازی فرآیندهای آموزشی رفرنس دندانپزشکی و دسترسی به محتوای بالینی بازنگری‌شده.",
      colorTheme: {
        primary: "#14b8a6",
        secondary: "#0d9488",
        clinicalBlue: "#0284c7",
      },
      adminRecoveryCodeHash: process.env.ADMIN_RECOVERY_CODE
        ? hashToken(process.env.ADMIN_RECOVERY_CODE.trim())
        : "",
      stats: { coursesCount: 0, postsCount: 0, authorsCount: 0 },
    },
    accountRequests: [],
    libraryDocs: [],
    mediaAssets: [],
    comments: [],
    faqs: [],
    reviews: [],
    qnas: [],
    quizzes: [],
    quizAttempts: [],
    apiTokens: [],
    categories: [],
    auditLogs: [],
    notifications: [],
  };

  if (isMongoConfigured) {
    try {
      await connectToDatabase();
      isDBConnected = mongoose.connection.readyState === 1;
      if (isDBConnected) {
        // Seed initial MongoDB data safely (passwords hashed with scrypt!)
        let adminUser = await User.findOne({ role: "admin" });
        if (!adminUser) {
          adminUser = await User.create({
            name: "مدیر سایت (RMO)",
            email: "dentalfyweb@gmail.com",
            password: hashPassword(process.env.INITIAL_ADMIN_PASSWORD || "rmo2026"),
            role: "admin",
            permissions: ["all"],
            tokenVersion: 0,
            profilePicture: "/images/author-default.jpg",
          });
        } else if (adminUser.password && !isPasswordHashed(adminUser.password)) {
          adminUser.password = hashPassword(adminUser.password);
          await adminUser.save();
        }

        const dbCourses = await Course.find();
        for (const dc of defaultCourses) {
          if (!dbCourses.some((c) => c.title === dc.title)) {
            const newCourse = await Course.create({
              title: dc.title,
              description: dc.description,
              syllabus: dc.syllabus,
              status: dc.status,
              visibility: dc.visibility,
              thumbnail: dc.thumbnail,
              instructorName: dc.instructorName,
              category: dc.category,
              objectives: dc.objectives,
            });
            dbCourses.push(newCourse);
          }
        }

        const restorative = dbCourses.find((c) => c.title.includes("ترمیمی"));
        const endodontic = dbCourses.find((c) => c.title.includes("اندودنتیکس"));
        if (restorative && !(await Quiz.findOne({ courseId: restorative._id }))) {
          await Quiz.create({
            courseId: restorative._id,
            title: defaultQuizzes[0].title,
            isAvailable: true,
            passingPercentage: defaultQuizzes[0].passingPercentage,
            questions: defaultQuizzes[0].questions,
          });
        }
        if (endodontic && !(await Quiz.findOne({ courseId: endodontic._id }))) {
          await Quiz.create({
            courseId: endodontic._id,
            title: defaultQuizzes[1].title,
            isAvailable: true,
            passingPercentage: defaultQuizzes[1].passingPercentage,
            questions: defaultQuizzes[1].questions,
          });
        }

        for (const d of defaultLibraryDocs) {
          if (!(await LibraryDoc.findOne({ title: d.title }))) {
            await LibraryDoc.create({ title: d.title, file: d.file, size: d.size });
          }
        }
        for (const m of defaultMediaAssets) {
          if (!(await MediaAsset.findOne({ url: m.url }))) {
            await MediaAsset.create({
              title: m.title,
              url: m.url,
              mimeType: m.mimeType,
              resourceType: m.resourceType,
              sizeLabel: m.sizeLabel,
              cloudinary: false,
              uploadedBy: m.uploadedBy,
            });
          }
        }
        for (const f of defaultFAQs) {
          if (!(await FAQ.findOne({ question: f.question }))) {
            await FAQ.create({ question: f.question, answer: f.answer });
          }
        }
        for (const cat of defaultCategories) {
          if (!(await Category.findOne({ slug: cat.slug }))) {
            await Category.create(cat);
          }
        }

        // Backfill missing slugs/normalizedTitle on legacy MongoDB posts
        const legacyPosts = await Post.find({ $or: [{ slug: { $exists: false } }, { slug: "" }, { slug: null }] });
        for (const lp of legacyPosts) {
          lp.slug = `${slugifyTitle(lp.title)}-${String(lp._id).slice(-4)}`;
          lp.normalizedTitle = lp.normalizedTitle || normalizeTitleForDedupe(lp.title);
          await lp.save().catch(() => {});
        }

        const settingsExist = await SiteSettings.findOne();
        if (!settingsExist) {
          await SiteSettings.create({
            siteName: "dentalfy",
            heroText: "آکادمی آموزش تخصصی دندانپزشکی",
            contactEmail: "dentalfyweb@gmail.com",
            adminEmail: "dentalfyweb@gmail.com",
            footerText: "پلتفرمی تحت وب برای یکپارچه‌سازی فرآیندهای آموزشی رفرنس دندانپزشکی و دسترسی به محتوای بالینی بازنگری‌شده.",
            adminRecoveryCodeHash: process.env.ADMIN_RECOVERY_CODE
              ? hashToken(process.env.ADMIN_RECOVERY_CODE.trim())
              : "",
            stats: { coursesCount: 0, postsCount: 0, authorsCount: 0 },
          });
        }
      }
    } catch (error) {
      // Production DB Fail-Loudly Policy: never fallback silently to memoryDB when MONGODB_URI is configured!
      console.error("❌ MongoDB connection failed when MONGODB_URI is configured:", error);
      isDBConnected = false;
    }
  } else {
    // Development / Sandbox mode without MONGODB_URI
    memoryDB.users.push(...createSeedMemoryUsers());
    memoryDB.courses.push(...defaultCourses.map((c) => ({ ...c })));
    memoryDB.posts.push(...createDefaultPosts());
    memoryDB.libraryDocs.push(...defaultLibraryDocs.map((d) => ({ ...d })));
    memoryDB.mediaAssets.push(...defaultMediaAssets.map((m) => ({ ...m })));
    memoryDB.faqs.push(...defaultFAQs.map((f) => ({ ...f })));
    memoryDB.quizzes.push(...defaultQuizzes.map((q) => ({ ...q })));
    memoryDB.categories.push(
      ...defaultCategories.map((cat, idx) => ({ _id: `mem-cat-${idx + 1}`, ...cat, createdAt: new Date() }))
    );
  }

  const ctx: ServerContext = {
    isDBConnected: () => (isMongoConfigured ? mongoose.connection.readyState === 1 && isDBConnected : false),
    isMongoConfigured,
    useCloudinary,
    memoryDB,
    updateSystemStats: () => syncSystemStats(ctx),
    writeAuditLog: (req, action, target, details) => recordAuditLog(ctx, req, action, target, details),
    getPublicSettings: async () => {
      if (ctx.isDBConnected()) {
        const s = (await SiteSettings.findOne().lean()) || memoryDB.siteSettings;
        const { adminRecoveryCodeHash: _h, adminRecoveryCode: _c, ...safe } = s as any;
        return safe;
      }
      const { adminRecoveryCodeHash: _h, ...safe } = memoryDB.siteSettings;
      return safe;
    },
  };

  // Health Check endpoint (always responds even when DB is degraded)
  app.get("/api/health", (_req, res) => {
    const dbReady = ctx.isDBConnected();
    if (isMongoConfigured && !dbReady) {
      return res.status(503).json({
        ok: false,
        mode: "mongodb",
        dbConnected: false,
        error: "Database unavailable",
      });
    }
    return res.json({
      ok: true,
      mode: isMongoConfigured ? "mongodb" : "memory_sandbox",
      dbConnected: dbReady || !isMongoConfigured,
      uptimeSeconds: Math.round(process.uptime()),
    });
  });

  // Fail-loudly middleware when MONGODB_URI is set but DB is offline
  app.use("/api", (req, res, next) => {
    if (req.path === "/health") return next();
    if (isMongoConfigured && !ctx.isDBConnected()) {
      return res.status(503).json({
        success: false,
        error: "پایگاه داده در دسترس نیست (Database connection offline)",
      });
    }
    return next();
  });

  // Block MongoDB operator injection ($gt, $ne, $where, dotted keys) on /api/*
  app.use("/api", (req, res, next) => {
    if (containsMongoOperators(req.body) || containsMongoOperators(req.query)) {
      return res.status(400).json({
        success: false,
        error: "پارامترهای نامعتبر در درخواست شناسایی شد",
      });
    }
    return next();
  });

  // Attach verified user session (cookie / Bearer token)
  const { attachAuthUser } = createAuthMiddlewares(ctx);
  app.use(attachAuthUser);

  // Public Bootstrap endpoint (scrubbed of all secrets)
  app.get("/api/init", async (_req, res) => {
    await ctx.updateSystemStats();
    const settings = await ctx.getPublicSettings();
    return res.json({
      dbStatus: ctx.isDBConnected() ? "connected_mongodb" : "in_memory_sandbox",
      settings,
    });
  });

  // Register modular API routes
  registerAuthRoutes(app, ctx);
  registerContentRoutes(app, ctx);
  registerEducationRoutes(app, ctx);
  registerAdminRoutes(app, ctx);

  // Static public assets
  app.use(express.static(path.join(process.cwd(), "public")));

  // SEO: robots.txt, sitemap.xml, rss.xml (Canonical https://dentalfy.ir)
  app.get("/robots.txt", (req, res) => {
    const baseUrl = getPublicBaseUrl(req);
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.send(
      `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /panel\n\nSitemap: ${baseUrl}/sitemap.xml\n`
    );
  });

  app.get("/sitemap.xml", async (req, res) => {
    const baseUrl = getPublicBaseUrl(req);
    const formatDate = (dateInput: any) => {
      try {
        return new Date(dateInput || Date.now()).toISOString().split("T")[0];
      } catch {
        return new Date().toISOString().split("T")[0];
      }
    };

    try {
      const posts = ctx.isDBConnected()
        ? await Post.find({ status: "published" }).select("_id slug updatedAt createdAt").lean()
        : memoryDB.posts.filter((p) => p.status === "published");
      const courses = ctx.isDBConnected()
        ? await Course.find().select("_id createdAt").lean()
        : memoryDB.courses;

      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
      xml += `  <url><loc>${escapeHtml(baseUrl)}/</loc><lastmod>${formatDate(new Date())}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>\n`;
      xml += `  <url><loc>${escapeHtml(baseUrl)}/courses</loc><lastmod>${formatDate(new Date())}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>\n`;
      xml += `  <url><loc>${escapeHtml(baseUrl)}/library</loc><lastmod>${formatDate(new Date())}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>\n`;

      for (const c of courses) {
        if (c?._id) {
          xml += `  <url><loc>${escapeHtml(baseUrl)}/courses/${escapeHtml(String(c._id))}</loc><lastmod>${formatDate(c.createdAt)}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>\n`;
        }
      }
      for (const p of posts) {
        if (p?._id) {
          const pathKey = p.slug || String(p._id);
          xml += `  <url><loc>${escapeHtml(baseUrl)}/blog/${escapeHtml(pathKey)}</loc><lastmod>${formatDate(p.updatedAt || p.createdAt)}</lastmod><changefreq>daily</changefreq><priority>0.7</priority></url>\n`;
        }
      }
      xml += `</urlset>`;
      return res.send(xml);
    } catch {
      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      return res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${escapeHtml(baseUrl)}/</loc></url></urlset>`);
    }
  });

  app.get("/rss.xml", async (req, res) => {
    const baseUrl = getPublicBaseUrl(req);
    const escapeXml = (unsafe: any) =>
      String(unsafe || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");

    try {
      const posts: any[] = ctx.isDBConnected()
        ? await Post.find({ status: "published" }).populate("author", "name").sort({ createdAt: -1 }).lean()
        : memoryDB.posts.filter((p) => p.status === "published");

      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      let xml = `<?xml version="1.0" encoding="UTF-8" ?>\n<rss version="2.0">\n<channel>\n`;
      xml += `  <title>آکادمی آموزش دندانپزشکی دنتالفای</title>\n  <link>${escapeXml(baseUrl)}</link>\n`;
      xml += `  <description>مرجع تخصصی مقالات بالینی، ترمیمی، اندودنتیکس و جراحی دندانپزشکی</description>\n`;

      for (const p of posts) {
        const pathKey = p.slug || String(p._id);
        const link = `${baseUrl}/blog/${pathKey}`;
        const authorName = typeof p.author === "object" && p.author?.name ? p.author.name : "آکادمی دنتالفای";
        xml += `  <item>\n    <title>${escapeXml(p.title)}</title>\n    <link>${escapeXml(link)}</link>\n    <guid>${escapeXml(link)}</guid>\n    <description>${escapeXml(p.summary || "")}</description>\n    <author>${escapeXml(authorName)}</author>\n    <pubDate>${new Date(p.createdAt || Date.now()).toUTCString()}</pubDate>\n  </item>\n`;
      }
      xml += `</channel>\n</rss>`;
      return res.send(xml);
    } catch {
      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      return res.send(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Dentalfy</title><link>${escapeXml(baseUrl)}</link></channel></rss>`);
    }
  });

  // Global Error Handling Middleware (NEVER swallows Mongoose errors into HTTP 200)
  app.use((err: any, _req: any, res: any, next: any) => {
    console.error("Unhandled Server Error:", err);
    if (res.headersSent) return next(err);
    if (
      err?.name === "MongooseError" ||
      err?.name === "MongoNetworkError" ||
      err?.message?.includes("buffering timed out")
    ) {
      return res.status(503).json({
        success: false,
        error: "Service temporarily unavailable (database offline)",
      });
    }
    return res.status(err?.status || 500).json({
      success: false,
      error: err?.message || "خطای سرور داخلی رخ داده است.",
    });
  });

  // Frontend Vite Dev Middleware OR Production Static + Dynamic SSR Meta Injection
  if (process.env.NODE_ENV !== "production" && process.env.DISABLE_VITE !== "1") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else if (process.env.DISABLE_VITE !== "1") {
    const distPath = path.join(process.cwd(), "dist");
    const indexHtmlPath = path.join(distPath, "index.html");
    app.use(express.static(distPath, { index: false }));

    app.get("*", async (req, res) => {
      if (!fs.existsSync(indexHtmlPath)) {
        return res.status(404).send("Frontend build not found");
      }
      let html = fs.readFileSync(indexHtmlPath, "utf8");
      const baseUrl = getPublicBaseUrl(req);
      const reqPath = req.path || "/";

      if (reqPath.startsWith("/blog/")) {
        const key = decodeURIComponent(reqPath.slice("/blog/".length)).replace(/\/+$/, "");
        let post: any = null;
        if (ctx.isDBConnected()) {
          const filter = mongoose.Types.ObjectId.isValid(key) ? { _id: key } : { slug: key.toLowerCase() };
          post = await Post.findOne({ ...filter, status: "published" }).populate("author", "name").lean().catch(() => null);
        } else {
          post = memoryDB.posts.find(
            (p) => p.status === "published" && (p._id === key || p.slug === key.toLowerCase())
          );
        }
        if (post) {
          const canonical = `${baseUrl}/blog/${post.slug || post._id}`;
          html = injectSeoIntoHtml(html, {
            title: `${post.seoTitle || post.title} | آکادمی دنتالفای`,
            description: post.seoDescription || post.summary || post.title,
            canonicalUrl: canonical,
            imageUrl: post.coverImage || `${baseUrl}/logo.png`,
            type: "article",
            keywords: post.seoKeywords?.length ? post.seoKeywords : post.tags,
            jsonLd: {
              "@context": "https://schema.org",
              "@type": "Article",
              headline: post.title,
              description: post.summary || post.seoDescription || "",
              image: post.coverImage || `${baseUrl}/logo.png`,
              mainEntityOfPage: canonical,
              datePublished: post.createdAt,
              dateModified: post.updatedAt || post.createdAt,
              publisher: { "@type": "Organization", name: "آکادمی دنتالفای", url: baseUrl },
            },
          });
        }
      } else if (reqPath.startsWith("/courses/")) {
        const cid = decodeURIComponent(reqPath.slice("/courses/".length)).replace(/\/+$/, "");
        const course = ctx.isDBConnected()
          ? await Course.findById(cid).lean().catch(() => null)
          : memoryDB.courses.find((c) => c._id === cid);
        if (course) {
          const canonical = `${baseUrl}/courses/${course._id}`;
          html = injectSeoIntoHtml(html, {
            title: `${course.title} | دوره‌های تخصصی دنتالفای`,
            description: course.description || course.title,
            canonicalUrl: canonical,
            type: "website",
            jsonLd: {
              "@context": "https://schema.org",
              "@type": "Course",
              name: course.title,
              description: course.description || "",
              provider: { "@type": "Organization", name: "آکادمی دنتالفای", url: baseUrl },
            },
          });
        }
      } else {
        html = injectSeoIntoHtml(html, {
          title: "آکادمی دنتالفای | Dentalfy Academy",
          description: "مرجع تخصصی آموزش دندانپزشکی، ترمیمی، اندودنتیکس، ادهزیو و جراحی در آکادمی دنتالفای",
          canonicalUrl: `${baseUrl}${reqPath === "/" ? "/" : reqPath}`,
          type: "website",
        });
      }

      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.send(html);
    });
  }

  const portFlagIdx = process.argv.indexOf("--port");
  const cliPort =
    portFlagIdx !== -1 && process.argv[portFlagIdx + 1]
      ? Number(process.argv[portFlagIdx + 1])
      : undefined;
  const PORT = Number(
    (Number.isFinite(cliPort) && cliPort ? cliPort : undefined) || process.env.PORT || 3000
  );
  if (!process.env.VERCEL && process.env.DISABLE_AUTO_LISTEN !== "1") {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`🌍 dentalfy platform server ready on http://0.0.0.0:${PORT}`);
    });
  }

  return app;
}

const appPromise = process.env.DISABLE_AUTO_LISTEN === "1" ? null : startServer();
export default async function handler(req: any, res: any) {
  const app = appPromise ? await appPromise : await startServer();
  app(req, res);
}
