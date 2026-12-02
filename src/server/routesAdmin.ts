import type { Express, Request, Response } from "express";
import { AccountRequest, ApiToken, AuditLog, Comment, Course, Notification, Post, QuizAttempt, Review, SiteSettings, User } from "../db/models";
import {
  assertString,
  createRateLimiter,
  escapeRegex,
  generateApiToken,
  hashPassword,
  hashToken,
  sanitizeUrl,
} from "./security";
import {
  createAuthMiddlewares,
  ensureUniquePostSlug,
  normalizePersianText,
  normalizeTitleForDedupe,
  recordAuditLog,
  sanitizePostContent,
  sanitizePostReferences,
  sanitizeUser,
  type ServerContext,
} from "./context";
import { computeTokenSimilarity } from "./seo";

const PERSIAN_MONTHS = [
  "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
  "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند",
];

export function registerAdminRoutes(app: Express, ctx: ServerContext) {
  const { requireAuth, requireRole, requirePermission } = createAuthMiddlewares(ctx);
  const chatLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 30, keyPrefix: "chat" });
  const automationLimiter = createRateLimiter({ windowMs: 60 * 60 * 1000, max: 60, keyPrefix: "autopost" });

  // --- USERS MANAGEMENT (STRICT RBAC) ---
  app.get("/api/users", requireAuth, requirePermission("users:manage"), async (req: Request, res: Response) => {
    const { search, role, status } = req.query;
    let users: any[] = [];

    if (ctx.isDBConnected()) {
      const query: any = {};
      if (typeof role === "string" && ["admin", "editor", "author", "student"].includes(role)) {
        query.role = role;
      }
      if (status === "suspended") query.isSuspended = true;
      else if (status === "active") query.isSuspended = false;

      if (typeof search === "string" && search.trim()) {
        const safeRegex = escapeRegex(search.trim().slice(0, 100));
        query.$or = [
          { name: { $regex: safeRegex, $options: "i" } },
          { email: { $regex: safeRegex, $options: "i" } },
        ];
      }
      users = await User.find(query).sort({ createdAt: -1 }).lean();
    } else {
      users = ctx.memoryDB.users;
      if (typeof role === "string" && role !== "all") users = users.filter((u) => u.role === role);
      if (status === "suspended") users = users.filter((u) => u.isSuspended);
      else if (status === "active") users = users.filter((u) => !u.isSuspended);
      if (typeof search === "string" && search.trim()) {
        const s = normalizePersianText(search.trim());
        users = users.filter((u) => normalizePersianText(u.name).includes(s) || normalizePersianText(u.email).includes(s));
      }
    }

    return res.json(users.map(sanitizeUser));
  });

  async function countActiveAdmins(): Promise<number> {
    if (ctx.isDBConnected()) {
      return User.countDocuments({ role: "admin", isSuspended: { $ne: true } });
    }
    return ctx.memoryDB.users.filter((u) => u.role === "admin" && !u.isSuspended).length;
  }

  app.get("/api/users/:id/activity", requireAuth, requirePermission("users:manage"), async (req: Request, res: Response) => {
    const { id } = req.params;
    try {
      let user: any = null;
      let posts: any[] = [];
      let attempts: any[] = [];
      let auditLogs: any[] = [];

      if (ctx.isDBConnected()) {
        user = await User.findById(id).lean().catch(() => null);
        if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
        const [uPosts, uAttempts, uLogs] = await Promise.all([
          Post.find({ author: id }).select("title status views createdAt updatedAt").sort({ createdAt: -1 }).limit(15).lean(),
          QuizAttempt.find({ userId: id }).sort({ createdAt: -1 }).limit(15).lean(),
          AuditLog.find({ $or: [{ actorId: id }, { userEmail: user.email }] }).sort({ createdAt: -1 }).limit(20).lean(),
        ]);
        posts = uPosts;
        attempts = uAttempts;
        auditLogs = uLogs;
      } else {
        user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === id) || null;
        if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
        posts = ctx.memoryDB.posts
          .filter((p) => String(p.author?._id || p.author?.id || p.author) === id)
          .slice(0, 15)
          .map((p) => ({ _id: p._id, title: p.title, status: p.status, views: p.views || 0, createdAt: p.createdAt }));
        attempts = ctx.memoryDB.quizAttempts.filter((a) => a.userId === id).slice(0, 15);
        auditLogs = ctx.memoryDB.auditLogs
          .filter((l) => l.actorId === id || l.userEmail === user.email)
          .slice(0, 20);
      }

      return res.json({
        user: sanitizeUser(user),
        postsCount: posts.length,
        posts,
        quizAttemptsCount: attempts.length,
        recentAttempts: attempts,
        enrolledCourses: Array.isArray(user.enrolledCourses) ? user.enrolledCourses : [],
        auditLogs,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || "خطا در دریافت فعالیت کاربر" });
    }
  });

  app.put("/api/users/:id/role", requireAuth, requirePermission("users:manage"), async (req: Request, res: Response) => {
    const { id } = req.params;
    const role = assertString(req.body?.role, 30);
    const permissions = Array.isArray(req.body?.permissions)
      ? req.body.permissions.map((p: any) => assertString(p, 50)).filter(Boolean)
      : undefined;

    if (!["admin", "editor", "author", "student"].includes(role)) {
      return res.status(400).json({ success: false, error: "نقش نامعتبر است" });
    }
    if (req.authUser!.role !== "admin" && (role === "admin" || permissions?.includes("all"))) {
      return res.status(403).json({ success: false, error: "فقط مدیر ارشد مجاز به اعطای نقش مدیر است" });
    }

    if (ctx.isDBConnected()) {
      const user = await User.findById(id);
      if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
      if (user.role === "admin" && role !== "admin") {
        const admins = await countActiveAdmins();
        if (admins <= 1) {
          return res.status(400).json({ success: false, error: "امکان تغییر نقش آخرین مدیر فعال سیستم وجود ندارد" });
        }
      }
      user.role = role as any;
      if (permissions) user.permissions = permissions;
      user.tokenVersion = Number(user.tokenVersion || 0) + 1;
      await user.save();
      await recordAuditLog(ctx, req, "تغییر سطح دسترسی و نقش کاربر", `${user.name} (${role})`);
    } else {
      const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === id);
      if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
      if (user.role === "admin" && role !== "admin") {
        const admins = await countActiveAdmins();
        if (admins <= 1) {
          return res.status(400).json({ success: false, error: "امکان تغییر نقش آخرین مدیر فعال سیستم وجود ندارد" });
        }
      }
      user.role = role;
      if (permissions) user.permissions = permissions;
      user.tokenVersion = Number(user.tokenVersion || 0) + 1;
      await recordAuditLog(ctx, req, "تغییر سطح دسترسی و نقش کاربر", `${user.name} (${role})`);
    }

    await ctx.updateSystemStats();
    return res.json({ success: true, message: "سطح دسترسی کاربر با موفقیت بروزرسانی شد" });
  });

  app.post("/api/users/action", requireAuth, requirePermission("users:manage"), async (req: Request, res: Response) => {
    try {
      const userId = assertString(req.body?.userId, 100);
      const action = assertString(req.body?.action, 40);
      const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword.trim() : "";
      const newRole = assertString(req.body?.newRole, 30);
      const permissions = Array.isArray(req.body?.permissions)
        ? req.body.permissions.map((p: any) => assertString(p, 50)).filter(Boolean)
        : undefined;

      if (!userId || !action) {
        return res.status(400).json({ success: false, error: "اطلاعات ارسالی ناقص است" });
      }

      if (action === "changeRole" && !["admin", "editor", "author", "student"].includes(newRole)) {
        return res.status(400).json({ success: false, error: "نقش انتخاب‌شده نامعتبر است" });
      }
      if (
        req.authUser!.role !== "admin" &&
        ((action === "changeRole" && newRole === "admin") || permissions?.includes("all"))
      ) {
        return res.status(403).json({ success: false, error: "فقط مدیر ارشد مجاز به ارتقای سطح به مدیر کل است" });
      }
      if (action === "changePassword" && newPassword.length < 6) {
        return res.status(400).json({ success: false, error: "رمز عبور جدید باید حداقل ۶ کاراکتر باشد" });
      }

      if (ctx.isDBConnected()) {
        const user = await User.findById(userId).catch(() => null);
        if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
        if (user.role === "admin" && req.authUser!.role !== "admin") {
          return res.status(403).json({ success: false, error: "امکان تغییر حساب مدیر ارشد وجود ندارد" });
        }

        if (action === "suspend") {
          if (String(user._id) === req.authUser!.id) {
            return res.status(400).json({ success: false, error: "نمی‌توانید حساب خود را تعلیق کنید" });
          }
          if (user.role === "admin" && (await countActiveAdmins()) <= 1) {
            return res.status(400).json({ success: false, error: "امکان تعلیق آخرین مدیر فعال سیستم وجود ندارد" });
          }
          user.isSuspended = true;
          user.tokenVersion = Number(user.tokenVersion || 0) + 1;
          await user.save();
          await recordAuditLog(ctx, req, "تعلیق حساب کاربری", user.name);
        } else if (action === "unsuspend") {
          user.isSuspended = false;
          await user.save();
          await recordAuditLog(ctx, req, "فعال‌سازی مجدد حساب کاربری", user.name);
        } else if (action === "changeRole") {
          if (user.role === "admin" && newRole !== "admin" && (await countActiveAdmins()) <= 1) {
            return res.status(400).json({ success: false, error: "امکان تغییر نقش آخرین مدیر فعال سیستم وجود ندارد" });
          }
          user.role = newRole as any;
          if (permissions) user.permissions = permissions;
          user.tokenVersion = Number(user.tokenVersion || 0) + 1;
          await user.save();
          await recordAuditLog(ctx, req, "تغییر سطح دسترسی کاربر", `${user.name} (${newRole})`);
        } else if (action === "updatePermissions" && permissions) {
          user.permissions = permissions;
          user.tokenVersion = Number(user.tokenVersion || 0) + 1;
          await user.save();
          await recordAuditLog(ctx, req, "بروزرسانی دسترسی‌های کاربر", user.name);
        } else if (action === "changePassword") {
          user.password = hashPassword(newPassword);
          user.temporaryPassword = "";
          user.tokenVersion = Number(user.tokenVersion || 0) + 1;
          await user.save();
          await recordAuditLog(ctx, req, "بازنشانی کلمه عبور کاربر", user.name);
        } else if (action === "delete") {
          if (String(user._id) === req.authUser!.id || user.role === "admin") {
            return res.status(400).json({ success: false, error: "امکان حذف حساب مدیر یا حساب فعلی وجود ندارد" });
          }
          const uname = user.name;
          await User.deleteOne({ _id: user._id });
          await recordAuditLog(ctx, req, "حذف حساب کاربری", uname);
        } else {
          return res.status(400).json({ success: false, error: "عملیات نامعتبر است" });
        }
      } else {
        const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === userId);
        if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
        if (user.role === "admin" && req.authUser!.role !== "admin") {
          return res.status(403).json({ success: false, error: "امکان تغییر حساب مدیر ارشد وجود ندارد" });
        }

        if (action === "suspend") {
          if (String(user._id || user.id) === req.authUser!.id) {
            return res.status(400).json({ success: false, error: "نمی‌توانید حساب خود را تعلیق کنید" });
          }
          if (user.role === "admin" && (await countActiveAdmins()) <= 1) {
            return res.status(400).json({ success: false, error: "امکان تعلیق آخرین مدیر فعال سیستم وجود ندارد" });
          }
          user.isSuspended = true;
          user.tokenVersion = Number(user.tokenVersion || 0) + 1;
          await recordAuditLog(ctx, req, "تعلیق حساب کاربری", user.name);
        } else if (action === "unsuspend") {
          user.isSuspended = false;
          await recordAuditLog(ctx, req, "فعال‌سازی مجدد حساب کاربری", user.name);
        } else if (action === "changeRole") {
          if (user.role === "admin" && newRole !== "admin" && (await countActiveAdmins()) <= 1) {
            return res.status(400).json({ success: false, error: "امکان تغییر نقش آخرین مدیر فعال سیستم وجود ندارد" });
          }
          user.role = newRole;
          if (permissions) user.permissions = permissions;
          user.tokenVersion = Number(user.tokenVersion || 0) + 1;
          await recordAuditLog(ctx, req, "تغییر سطح دسترسی کاربر", `${user.name} (${newRole})`);
        } else if (action === "updatePermissions" && permissions) {
          user.permissions = permissions;
          user.tokenVersion = Number(user.tokenVersion || 0) + 1;
          await recordAuditLog(ctx, req, "بروزرسانی دسترسی‌های کاربر", user.name);
        } else if (action === "changePassword") {
          user.password = hashPassword(newPassword);
          user.temporaryPassword = "";
          user.tokenVersion = Number(user.tokenVersion || 0) + 1;
          await recordAuditLog(ctx, req, "بازنشانی کلمه عبور کاربر", user.name);
        } else if (action === "delete") {
          if (String(user._id || user.id) === req.authUser!.id || user.role === "admin") {
            return res.status(400).json({ success: false, error: "امکان حذف حساب مدیر یا حساب فعلی وجود ندارد" });
          }
          ctx.memoryDB.users = ctx.memoryDB.users.filter((u) => String(u._id || u.id) !== userId);
          await recordAuditLog(ctx, req, "حذف حساب کاربری", user.name);
        } else {
          return res.status(400).json({ success: false, error: "عملیات نامعتبر است" });
        }
      }

      await ctx.updateSystemStats();
      return res.json({ success: true, message: "عملیات با موفقیت انجام شد" });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message || "خطای سرور" });
    }
  });

  // --- SITE SETTINGS UPDATE (settings:manage; admin credentials only by admin) ---
  app.post("/api/settings/update", requireAuth, requirePermission("settings:manage"), async (req: Request, res: Response) => {
    const {
      siteName,
      heroText,
      contactEmail,
      adminEmail,
      contactPhone,
      address,
      footerText,
      primaryColor,
      secondaryColor,
      clinicalBlueColor,
      adminRecoveryCode,
      adminPassword,
    } = req.body || {};

    if ((adminRecoveryCode || adminPassword) && req.authUser!.role !== "admin") {
      return res.status(403).json({ success: false, error: "تغییر اطلاعات امنیتی مدیر فقط توسط مدیر ارشد مجاز است" });
    }
    if (adminPassword && (typeof adminPassword !== "string" || adminPassword.length < 8)) {
      return res.status(400).json({ success: false, error: "رمز عبور مدیر باید حداقل ۸ کاراکتر باشد" });
    }

    if (ctx.isDBConnected()) {
      const current = (await SiteSettings.findOne()) || new SiteSettings();
      if (siteName !== undefined) current.siteName = assertString(siteName, 120);
      if (heroText !== undefined) current.heroText = assertString(heroText, 300);
      if (contactEmail !== undefined) current.contactEmail = assertString(contactEmail, 254);
      if (adminEmail !== undefined) current.adminEmail = assertString(adminEmail, 254);
      if (contactPhone !== undefined) current.contactPhone = assertString(contactPhone, 40);
      if (address !== undefined) current.address = assertString(address, 300);
      if (footerText !== undefined) current.footerText = assertString(footerText, 800);
      if (typeof adminRecoveryCode === "string" && adminRecoveryCode.trim().length >= 8) {
        current.adminRecoveryCodeHash = hashToken(adminRecoveryCode.trim());
      }
      if (!current.colorTheme) current.colorTheme = { primary: "#14b8a6", secondary: "#0d9488", clinicalBlue: "#0284c7" };
      if (typeof primaryColor === "string") current.colorTheme.primary = assertString(primaryColor, 30);
      if (typeof secondaryColor === "string") current.colorTheme.secondary = assertString(secondaryColor, 30);
      if (typeof clinicalBlueColor === "string") current.colorTheme.clinicalBlue = assertString(clinicalBlueColor, 30);
      await current.save();

      if (adminPassword) {
        await User.updateOne(
          { role: "admin" },
          { $set: { password: hashPassword(adminPassword) }, $inc: { tokenVersion: 1 } }
        );
      }
    } else {
      const s = ctx.memoryDB.siteSettings;
      if (siteName !== undefined) s.siteName = assertString(siteName, 120);
      if (heroText !== undefined) s.heroText = assertString(heroText, 300);
      if (contactEmail !== undefined) s.contactEmail = assertString(contactEmail, 254);
      if (adminEmail !== undefined) s.adminEmail = assertString(adminEmail, 254);
      if (contactPhone !== undefined) s.contactPhone = assertString(contactPhone, 40);
      if (address !== undefined) s.address = assertString(address, 300);
      if (footerText !== undefined) s.footerText = assertString(footerText, 800);
      if (typeof adminRecoveryCode === "string" && adminRecoveryCode.trim().length >= 8) {
        s.adminRecoveryCodeHash = hashToken(adminRecoveryCode.trim());
      }
      if (typeof primaryColor === "string") s.colorTheme.primary = assertString(primaryColor, 30);
      if (typeof secondaryColor === "string") s.colorTheme.secondary = assertString(secondaryColor, 30);
      if (typeof clinicalBlueColor === "string") s.colorTheme.clinicalBlue = assertString(clinicalBlueColor, 30);

      if (adminPassword) {
        const adminUser = ctx.memoryDB.users.find((u) => u.role === "admin");
        if (adminUser) {
          adminUser.password = hashPassword(adminPassword);
          adminUser.tokenVersion = Number(adminUser.tokenVersion || 0) + 1;
        }
      }
    }

    await recordAuditLog(ctx, req, "بروزرسانی تنظیمات پلتفرم", "SiteSettings");
    return res.json({ success: true, message: "تنظیمات سایت با موفقیت بروزرسانی شد" });
  });

  app.get("/api/settings/email-status", requireRole("admin"), (_req: Request, res: Response) => {
    const gmailUser = (process.env.GMAIL_USER || "").trim();
    const gmailPass = (process.env.GMAIL_PASS || "").trim();
    const maskedEmail = gmailUser
      ? gmailUser.replace(/^(.{2})(.*)(@.*)$/, (_, a, b, c) => `${a}${"*".repeat(Math.min(5, b.length))}${c}`)
      : "";
    return res.json({
      emailConfigured: Boolean(gmailUser && gmailPass),
      gmailUserMasked: maskedEmail,
      cloudinaryConfigured: ctx.useCloudinary,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // --- SYSTEM NOTIFICATIONS (AUTHENTICATED) ---
  app.get("/api/notifications", requireAuth, async (req: Request, res: Response) => {
    const userId = req.authUser!.id;
    const role = req.authUser!.role;
    try {
      if (ctx.isDBConnected()) {
        const list = await Notification.find({
          $or: [{ userId }, { targetRole: role }, { userId: null, targetRole: null }],
        })
          .sort({ createdAt: -1 })
          .limit(50)
          .lean();
        return res.json(list);
      }
      const list = ctx.memoryDB.notifications.filter(
        (n) => (!n.userId && !n.targetRole) || n.userId === userId || n.targetRole === role
      );
      return res.json(list.slice(0, 50));
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post("/api/notifications/read", requireAuth, async (req: Request, res: Response) => {
    const notificationId = assertString(req.body?.notificationId, 100);
    if (!notificationId) return res.status(400).json({ success: false, error: "شناسه اعلان الزامی است" });

    if (ctx.isDBConnected()) {
      await Notification.findByIdAndUpdate(notificationId, { $set: { isRead: true } });
    } else {
      const n = ctx.memoryDB.notifications.find((x) => x._id === notificationId);
      if (n) n.isRead = true;
    }
    return res.json({ success: true });
  });

  app.post("/api/notifications/read-all", requireAuth, async (req: Request, res: Response) => {
    const userId = req.authUser!.id;
    const role = req.authUser!.role;
    if (ctx.isDBConnected()) {
      await Notification.updateMany(
        { $or: [{ userId }, { targetRole: role }, { userId: null, targetRole: null }] },
        { $set: { isRead: true } }
      );
    } else {
      ctx.memoryDB.notifications.forEach((n) => {
        if ((!n.userId && !n.targetRole) || n.userId === userId || n.targetRole === role) n.isRead = true;
      });
    }
    return res.json({ success: true });
  });

  app.post(
    "/api/notifications/broadcast",
    requireAuth,
    requirePermission("settings:manage", "users:manage"),
    async (req: Request, res: Response) => {
      const title = assertString(req.body?.title, 200);
      const content = assertString(req.body?.content, 1000);
      const targetRole = req.body?.targetRole ? assertString(req.body.targetRole, 30) : null;
      if (!title || !content) return res.status(400).json({ success: false, error: "عنوان و متن اعلان الزامی هستند" });

      if (ctx.isDBConnected()) {
        await Notification.create({ targetRole, title, content, isRead: false });
      } else {
        ctx.memoryDB.notifications.unshift({
          _id: "not-" + Date.now(),
          targetRole,
          title,
          content,
          isRead: false,
          createdAt: new Date(),
        });
      }
      await recordAuditLog(ctx, req, "ارسال اعلان همگانی", `${title} (${targetRole || "همه"})`);
      return res.json({ success: true, message: "اعلان همگانی با موفقیت ارسال شد" });
    }
  );

  // --- SYSTEM BACKUP EXPORT (ADMIN ONLY + SECRET SCRUBBING) ---
  app.get("/api/system/export", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const scrubUser = (u: any) => {
        const {
          password: _p,
          temporaryPassword: _tp,
          resetPasswordTokenHash: _rt,
          resetPasswordExpires: _re,
          ...safe
        } = u;
        return safe;
      };
      const scrubSettings = (s: any) => {
        if (!s) return s;
        const { adminRecoveryCodeHash: _h, adminRecoveryCode: _c, ...safe } = s;
        return safe;
      };

      let exportData: any = {};
      if (ctx.isDBConnected()) {
        const [users, courses, posts, settings, requests, libraryDocs, comments, faqs, categories, quizzes] =
          await Promise.all([
            User.find().lean(),
            Course.find().lean(),
            Post.find().lean(),
            SiteSettings.findOne().lean(),
            (await import("../db/models")).AccountRequest.find().select("-password").lean(),
            (await import("../db/models")).LibraryDoc.find().lean(),
            (await import("../db/models")).Comment.find().lean(),
            (await import("../db/models")).FAQ.find().lean(),
            (await import("../db/models")).Category.find().lean(),
            (await import("../db/models")).Quiz.find().lean(),
          ]);
        exportData = {
          users: users.map(scrubUser),
          courses,
          posts,
          settings: scrubSettings(settings),
          requests,
          libraryDocs,
          comments,
          faqs,
          categories,
          quizzes,
          exportedAt: new Date(),
        };
      } else {
        exportData = {
          users: ctx.memoryDB.users.map(scrubUser),
          courses: ctx.memoryDB.courses,
          posts: ctx.memoryDB.posts,
          settings: scrubSettings(ctx.memoryDB.siteSettings),
          requests: ctx.memoryDB.accountRequests.map(({ password: _p, ...r }) => r),
          libraryDocs: ctx.memoryDB.libraryDocs,
          comments: ctx.memoryDB.comments,
          faqs: ctx.memoryDB.faqs,
          categories: ctx.memoryDB.categories,
          quizzes: ctx.memoryDB.quizzes,
          exportedAt: new Date(),
        };
      }

      await recordAuditLog(ctx, req, "دریافت نسخه پشتیبان پایگاه داده", "system/export");
      res.setHeader("Content-Disposition", `attachment; filename=dentalfy_backup_${Date.now()}.json`);
      res.setHeader("Content-Type", "application/json");
      return res.send(JSON.stringify(exportData, null, 2));
    } catch {
      return res.status(500).json({ success: false, error: "خطا در خروجی‌گرفتن از پایگاه داده" });
    }
  });

  // --- SECURITY AUDIT LOGS (PROTECTED) ---
  app.get(
    "/api/audit-logs",
    requireAuth,
    requirePermission("settings:manage", "users:manage"),
    async (_req: Request, res: Response) => {
      const logs = ctx.isDBConnected()
        ? await AuditLog.find().sort({ createdAt: -1 }).limit(150).lean()
        : ctx.memoryDB.auditLogs.slice(0, 150);
      return res.json(logs);
    }
  );

  // --- REAL ANALYTICS AGGREGATIONS (AUTHENTICATED STAFF) ---
  app.get("/api/analytics", requireAuth, async (req: Request, res: Response) => {
    if (!["admin", "editor", "author"].includes(req.authUser!.role)) {
      return res.status(403).json({ success: false, error: "دسترسی غیرمجاز" });
    }
    try {
      let allPosts: any[] = [];
      let allUsers: any[] = [];
      let totalCourses = 0;
      let totalReviews = 0;
      let totalQuizAttempts = 0;
      let pendingComments = 0;
      let pendingReviews = 0;
      let pendingAccountRequests = 0;

      if (ctx.isDBConnected()) {
        const [pList, uList, cCount, rCount, qCount, pc, pr, par] = await Promise.all([
          Post.find().select("title status category views createdAt").lean(),
          User.find().select("role createdAt enrolledCourses").lean(),
          Course.countDocuments(),
          Review.countDocuments(),
          QuizAttempt.countDocuments(),
          Comment.countDocuments({ isApproved: false }),
          Review.countDocuments({ isApproved: false }),
          AccountRequest.countDocuments({ status: "pending" }),
        ]);
        allPosts = pList;
        allUsers = uList;
        totalCourses = cCount;
        totalReviews = rCount;
        totalQuizAttempts = qCount;
        pendingComments = pc;
        pendingReviews = pr;
        pendingAccountRequests = par;
      } else {
        allPosts = ctx.memoryDB.posts;
        allUsers = ctx.memoryDB.users;
        totalCourses = ctx.memoryDB.courses.length;
        totalReviews = ctx.memoryDB.reviews.length;
        totalQuizAttempts = ctx.memoryDB.quizAttempts.length;
        pendingComments = ctx.memoryDB.comments.filter((c) => !c.isApproved).length;
        pendingReviews = ctx.memoryDB.reviews.filter((r) => !r.isApproved).length;
        pendingAccountRequests = ctx.memoryDB.accountRequests.filter((r) => r.status === "pending").length;
      }

      const publishedPosts = allPosts
        .filter((p) => p.status === "published")
        .sort((a, b) => Number(b.views || 0) - Number(a.views || 0))
        .slice(0, 8);

      const viewsData = publishedPosts.map((p) => ({
        name: String(p.title || "").slice(0, 28),
        views: Number(p.views || 0),
      }));

      const postStatusCounts = {
        draft: 0,
        pending: 0,
        revision_required: 0,
        approved: 0,
        published: 0,
        rejected: 0,
      };
      const categoryMap = new Map<string, number>();
      for (const p of allPosts) {
        const st = p.status as keyof typeof postStatusCounts;
        if (st in postStatusCounts) postStatusCounts[st] += 1;
        if (p.category) {
          categoryMap.set(p.category, (categoryMap.get(p.category) || 0) + 1);
        }
      }
      const categoryDistribution = Array.from(categoryMap.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8);

      const studentUsers = allUsers.filter((u) => u.role === "student");
      const totalEnrollments = allUsers.reduce(
        (sum, u) => sum + (Array.isArray(u.enrolledCourses) ? u.enrolledCourses.length : 0),
        0
      );

      // Real 6-month rollup from createdAt timestamps
      const now = new Date();
      const monthlySignups: { month: string; count: number }[] = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const y = d.getFullYear();
        const m = d.getMonth();
        const count = studentUsers.filter((u) => {
          const ud = u.createdAt ? new Date(u.createdAt) : null;
          return ud && ud.getFullYear() === y && ud.getMonth() === m;
        }).length;
        monthlySignups.push({ month: PERSIAN_MONTHS[m % 12], count });
      }

      return res.json({
        viewsData,
        monthlySignups,
        postStatusCounts,
        categoryDistribution,
        counters: {
          totalStudents: studentUsers.length,
          totalUsers: allUsers.length,
          totalCourses,
          totalPosts: allPosts.length,
          publishedPosts: postStatusCounts.published,
          pendingPosts: postStatusCounts.pending,
          revisionPosts: postStatusCounts.revision_required,
          totalReviews,
          totalQuizAttempts,
          totalEnrollments,
          pendingComments,
          pendingReviews,
          pendingAccountRequests,
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // --- PHASE 10: AUTOMATION API TOKENS & AI ARTICLE INGESTION ---
  app.get("/api/automation/tokens", requireRole("admin"), async (_req: Request, res: Response) => {
    try {
      if (ctx.isDBConnected()) {
        const tokens = await ApiToken.find().populate({ path: "userId", model: User, select: "name email role" }).sort({ createdAt: -1 }).lean();
        return res.json(
          tokens.map((t: any) => ({
            _id: t._id,
            name: t.name,
            tokenPrefix: t.tokenPrefix,
            userId: t.userId?._id || t.userId,
            userName: t.userId?.name || "",
            userEmail: t.userId?.email || "",
            scopes: t.scopes || [],
            isRevoked: Boolean(t.isRevoked),
            lastUsedAt: t.lastUsedAt || null,
            expiresAt: t.expiresAt || null,
            createdBy: t.createdBy,
            createdAt: t.createdAt,
          }))
        );
      }
      return res.json(
        ctx.memoryDB.apiTokens.map((t) => {
          const u = ctx.memoryDB.users.find((x) => String(x._id || x.id) === String(t.userId));
          return {
            _id: t._id,
            name: t.name,
            tokenPrefix: t.tokenPrefix,
            userId: t.userId,
            userName: u?.name || "",
            userEmail: u?.email || "",
            scopes: t.scopes,
            isRevoked: Boolean(t.isRevoked),
            lastUsedAt: t.lastUsedAt || null,
            expiresAt: t.expiresAt || null,
            createdBy: t.createdBy,
            createdAt: t.createdAt,
          };
        })
      );
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post("/api/automation/tokens", requireRole("admin"), async (req: Request, res: Response) => {
    const name = assertString(req.body?.name, 120) || "AI Content Pipeline Bot";
    const expiresInDays = Number(req.body?.expiresInDays || 0);
    let targetUserId = assertString(req.body?.userId, 100);

    try {
      // Ensure there is a restricted author/bot account if no userId specified
      if (!targetUserId) {
        const botEmail = "ai-bot@dentalfy.ir";
        if (ctx.isDBConnected()) {
          let botUser = await User.findOne({ email: botEmail });
          if (!botUser) {
            botUser = await User.create({
              name: "دستیار تحریریه هوشمند دنتالفای",
              email: botEmail,
              password: hashPassword(generateApiToken().plain),
              role: "author",
              permissions: ["posts:create"],
              isBot: true,
              profilePicture: "",
            });
          }
          targetUserId = String(botUser._id);
        } else {
          let botUser = ctx.memoryDB.users.find((u) => u.email === botEmail);
          if (!botUser) {
            botUser = {
              _id: "mem-bot-1",
              name: "دستیار تحریریه هوشمند دنتالفای",
              email: botEmail,
              password: hashPassword(generateApiToken().plain),
              role: "author",
              permissions: ["posts:create"],
              tokenVersion: 0,
              isBot: true,
              isSuspended: false,
              profilePicture: "",
              bookmarks: [],
              readingHistory: [],
              progress: [],
              createdAt: new Date(),
            };
            ctx.memoryDB.users.push(botUser);
          }
          targetUserId = botUser._id;
        }
      } else {
        // Verify selected user exists & is active
        const targetUser = ctx.isDBConnected()
          ? await User.findById(targetUserId).lean().catch(() => null)
          : ctx.memoryDB.users.find((u) => String(u._id || u.id) === targetUserId);
        if (!targetUser) return res.status(404).json({ success: false, error: "حساب نویسنده لینک‌شده یافت نشد" });
      }

      const { plain, hash, prefix } = generateApiToken();
      const expiresAt = expiresInDays > 0 ? new Date(Date.now() + expiresInDays * 86400000) : null;
      const scopes = ["posts:create"];

      let created: any = null;
      if (ctx.isDBConnected()) {
        created = await ApiToken.create({
          name,
          tokenHash: hash,
          tokenPrefix: prefix,
          userId: targetUserId,
          scopes,
          isRevoked: false,
          expiresAt,
          createdBy: req.authUser!.email,
        });
      } else {
        created = {
          _id: "tok-" + Date.now(),
          name,
          tokenHash: hash,
          tokenPrefix: prefix,
          userId: targetUserId,
          scopes,
          isRevoked: false,
          lastUsedAt: null,
          expiresAt,
          createdBy: req.authUser!.email,
          createdAt: new Date(),
        };
        ctx.memoryDB.apiTokens.unshift(created);
      }

      await recordAuditLog(ctx, req, "ایجاد توکن اتوماسیون مقاله", `${name} (${prefix}...)`);
      return res.status(201).json({
        success: true,
        token: plain, // Shown ONCE upon creation
        tokenRecord: {
          _id: created._id,
          name: created.name,
          tokenPrefix: created.tokenPrefix,
          userId: created.userId,
          scopes: created.scopes,
          isRevoked: created.isRevoked,
          expiresAt: created.expiresAt,
          createdAt: created.createdAt,
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post("/api/automation/tokens/:id/rotate", requireRole("admin"), async (req: Request, res: Response) => {
    const { id } = req.params;
    const { plain, hash, prefix } = generateApiToken();

    if (ctx.isDBConnected()) {
      const tok = await ApiToken.findById(id);
      if (!tok) return res.status(404).json({ success: false, error: "توکن یافت نشد" });
      tok.tokenHash = hash;
      tok.tokenPrefix = prefix;
      tok.isRevoked = false;
      await tok.save();
    } else {
      const tok = ctx.memoryDB.apiTokens.find((t) => t._id === id);
      if (!tok) return res.status(404).json({ success: false, error: "توکن یافت نشد" });
      tok.tokenHash = hash;
      tok.tokenPrefix = prefix;
      tok.isRevoked = false;
    }

    await recordAuditLog(ctx, req, "چرخش کلید توکن اتوماسیون", `${id} (${prefix}...)`);
    return res.json({ success: true, token: plain, tokenPrefix: prefix });
  });

  app.delete("/api/automation/tokens/:id", requireRole("admin"), async (req: Request, res: Response) => {
    const { id } = req.params;
    if (ctx.isDBConnected()) {
      const tok = await ApiToken.findByIdAndUpdate(id, { $set: { isRevoked: true } }, { new: true });
      if (!tok) return res.status(404).json({ success: false, error: "توکن یافت نشد" });
    } else {
      const tok = ctx.memoryDB.apiTokens.find((t) => t._id === id);
      if (!tok) return res.status(404).json({ success: false, error: "توکن یافت نشد" });
      tok.isRevoked = true;
    }
    await recordAuditLog(ctx, req, "ابطال توکن اتوماسیون", id);
    return res.json({ success: true, message: "توکن با موفقیت باطل شد" });
  });

  // Phase 10 Ingestion Endpoint: POST /api/automation/posts
  app.post("/api/automation/posts", automationLimiter, async (req: Request, res: Response) => {
    try {
      const authHeader = req.headers.authorization;
      if (typeof authHeader !== "string" || !authHeader.startsWith("Bearer dfy_live_")) {
        return res.status(401).json({ success: false, error: "توکن اتوماسیون معتبر در هدر Authorization الزامی است" });
      }
      const rawToken = authHeader.slice(7).trim();
      const digest = hashToken(rawToken);

      let tokenDoc: any = null;
      let linkedUser: any = null;

      if (ctx.isDBConnected()) {
        tokenDoc = await ApiToken.findOne({ tokenHash: digest });
        if (tokenDoc) linkedUser = await User.findById(tokenDoc.userId).lean();
      } else {
        tokenDoc = ctx.memoryDB.apiTokens.find((t) => t.tokenHash === digest);
        if (tokenDoc) linkedUser = ctx.memoryDB.users.find((u) => String(u._id || u.id) === String(tokenDoc.userId));
      }

      if (!tokenDoc || tokenDoc.isRevoked) {
        return res.status(401).json({ success: false, error: "توکن اتوماسیون نامعتبر یا باطل شده است" });
      }
      if (tokenDoc.expiresAt && new Date(tokenDoc.expiresAt).getTime() < Date.now()) {
        return res.status(401).json({ success: false, error: "توکن اتوماسیون منقضی شده است" });
      }
      if (!Array.isArray(tokenDoc.scopes) || !tokenDoc.scopes.includes("posts:create")) {
        return res.status(403).json({ success: false, error: "توکن دارای دسترسی posts:create نیست" });
      }
      if (!linkedUser || linkedUser.isSuspended) {
        return res.status(403).json({ success: false, error: "حساب نویسنده مرتبط فعال نیست" });
      }

      // Enforce review queue: NEVER allow automated publishing directly!
      const requestedStatus = assertString(req.body?.status, 30) || "pending";
      if (!["pending", "draft"].includes(requestedStatus)) {
        return res.status(400).json({
          success: false,
          error: "ارسال خودکار فقط با وضعیت pending یا draft مجاز است (انتشار مستقیم نیاز به تایید انسانی دارد)",
        });
      }

      const title = assertString(req.body?.title, 300);
      if (!title || title.length < 6) {
        return res.status(400).json({ success: false, error: "عنوان معتبر مقاله الزامی است" });
      }

      const idempotencyKeyHeader = req.headers["idempotency-key"];
      const idempotencyKey =
        typeof idempotencyKeyHeader === "string" && idempotencyKeyHeader.trim()
          ? idempotencyKeyHeader.trim().slice(0, 120)
          : assertString(req.body?.idempotencyKey, 120) || undefined;

      // 1) Idempotency Replay Check
      if (idempotencyKey) {
        const existingIdem = ctx.isDBConnected()
          ? await Post.findOne({ idempotencyKey }).lean()
          : ctx.memoryDB.posts.find((p) => p.idempotencyKey === idempotencyKey);
        if (existingIdem) {
          return res.status(200).json({
            success: true,
            idempotentReplay: true,
            message: "مقاله با این Idempotency-Key قبلاً ثبت شده است",
            post: existingIdem,
          });
        }
      }

      // 2) Duplicate & Near-Duplicate Protection
      const normalizedTitle = normalizeTitleForDedupe(title);
      const requestedSlug = assertString(req.body?.slug, 120);
      const existingPosts = ctx.isDBConnected()
        ? await Post.find().select("_id title slug normalizedTitle").lean()
        : ctx.memoryDB.posts;

      for (const existing of existingPosts) {
        if (requestedSlug && existing.slug && existing.slug === requestedSlug.toLowerCase()) {
          return res.status(409).json({
            success: false,
            error: "مقاله تکراری: اسلاگ تکراری است",
            duplicatePostId: existing._id,
          });
        }
        if (existing.normalizedTitle && existing.normalizedTitle === normalizedTitle) {
          return res.status(409).json({
            success: false,
            error: "مقاله تکراری: عنوان مشابه دقیقاً در سامانه وجود دارد",
            duplicatePostId: existing._id,
          });
        }
        const similarity = computeTokenSimilarity(title, existing.title || "");
        if (similarity >= 0.78) {
          return res.status(409).json({
            success: false,
            error: `مقاله مشابه تشخیص داده شد (تشابه ${Math.round(similarity * 100)}٪ با "${existing.title}")`,
            duplicatePostId: existing._id,
          });
        }
      }

      const content = sanitizePostContent(req.body?.content);
      if (content.length === 0) {
        return res.status(400).json({ success: false, error: "آرایه بلوک‌های محتوا (content) نمی‌تواند خالی باشد" });
      }

      const references = sanitizePostReferences(req.body?.references);
      const slug = requestedSlug
        ? await ensureUniquePostSlug(ctx, requestedSlug)
        : await ensureUniquePostSlug(ctx, title);
      const summary = assertString(req.body?.summary, 1000);
      const category = assertString(req.body?.category, 150);
      const courseId = assertString(req.body?.courseId, 100) || null;
      const coverImage = sanitizeUrl(req.body?.coverImage || "", { allowDataImage: true });
      const tags = Array.isArray(req.body?.tags)
        ? req.body.tags.map((t: any) => assertString(t, 60)).filter(Boolean).slice(0, 15)
        : [];
      const seoTitle = assertString(req.body?.seoTitle, 200) || title;
      const seoDescription = assertString(req.body?.seoDescription, 400) || summary;
      const seoKeywords = Array.isArray(req.body?.seoKeywords)
        ? req.body.seoKeywords.map((k: any) => assertString(k, 60)).filter(Boolean).slice(0, 15)
        : tags;
      const automationSource = assertString(req.body?.automationSource, 100) || tokenDoc.name;

      let createdPost: any = null;
      const verifiedStatus = requestedStatus as "pending" | "draft";
      if (ctx.isDBConnected()) {
        createdPost = await Post.create({
          title,
          slug,
          normalizedTitle,
          content,
          author: linkedUser._id,
          course: courseId,
          category,
          status: verifiedStatus,
          tags,
          references,
          summary,
          coverImage,
          seoTitle,
          seoDescription,
          seoKeywords,
          isAiGenerated: true,
          automationSource,
          idempotencyKey,
          rejectionReason: "",
          views: 0,
        });
        tokenDoc.lastUsedAt = new Date();
        await tokenDoc.save();
        await Notification.create({
          targetRole: "admin",
          title: "مقاله جدید از خط اتوماسیون هوش مصنوعی",
          content: `مقاله "${title}" توسط ${automationSource} با وضعیت ${requestedStatus} ثبت شد و منتظر بررسی است.`,
        });
      } else {
        createdPost = {
          _id: "mem-auto-" + Date.now(),
          title,
          slug,
          normalizedTitle,
          content,
          author: String(linkedUser._id || linkedUser.id),
          course: courseId,
          category,
          status: requestedStatus,
          tags,
          references,
          summary,
          coverImage,
          seoTitle,
          seoDescription,
          seoKeywords,
          isAiGenerated: true,
          automationSource,
          idempotencyKey,
          rejectionReason: "",
          views: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        ctx.memoryDB.posts.unshift(createdPost);
        tokenDoc.lastUsedAt = new Date();
        ctx.memoryDB.notifications.unshift({
          _id: "not-" + Date.now(),
          targetRole: "admin",
          title: "مقاله جدید از خط اتوماسیون هوش مصنوعی",
          content: `مقاله "${title}" توسط ${automationSource} با وضعیت ${requestedStatus} ثبت شد.`,
          isRead: false,
          createdAt: new Date(),
        });
      }

      await ctx.updateSystemStats();
      await recordAuditLog(
        ctx,
        req,
        "ثبت خودکار مقاله (Automation API)",
        `${title} [${requestedStatus}]`,
        `Token: ${tokenDoc.tokenPrefix}`,
        linkedUser.name
      );

      return res.status(201).json({
        success: true,
        message: "مقاله هوشمند با موفقیت در صف بازبینی ثبت شد",
        post: createdPost,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || "خطای سرور در ثبت مقاله اتوماسیون" });
    }
  });

  // --- CHATBOT (RATE-LIMITED PUBLIC CLINICAL ASSISTANT) ---
  app.post("/api/chat", chatLimiter, async (req: Request, res: Response) => {
    const message = assertString(req.body?.message, 2000);
    if (!message) return res.status(400).json({ success: false, error: "پیام خالی است" });

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.json({
        reply:
          "سلام! من دستیار دندانپزشکی دنتالفای هستم. در حال حاضر کلید API جمینی تنظیم نشده است، اما می‌توانید از مقالات، دوره‌ها و کتابخانه کلینیکی سایت استفاده کنید.",
      });
    }

    try {
      const { GoogleGenAI } = await import("@google/genai");
      const { generateWithFallbackModel } = await import("./context");
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `شما یک دستیار آموزش تخصصی دندانپزشکی در پلتفرم دنتالفای (dentalfy) هستید. به زبان فارسی علمی و دقیق پاسخ دهید. سوال: ${message}`;
      const response = await generateWithFallbackModel(ai, { contents: prompt });
      return res.json({ reply: response.text || "پاسخی دریافت نشد" });
    } catch {
      return res.json({
        reply: "متأسفانه در برقراری ارتباط با مدل هوش مصنوعی مشکلی پیش آمد. لطفا چند لحظه دیگر امتحان کنید.",
      });
    }
  });
}
