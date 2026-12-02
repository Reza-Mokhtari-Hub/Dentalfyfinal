import crypto from "node:crypto";
import type { Express, Request, Response } from "express";
import { AccountRequest, AuditLog, Notification, SiteSettings, User } from "../db/models";
import {
  assertString,
  clearSessionCookie,
  createRateLimiter,
  escapeHtml,
  generateRandomPassword,
  hashPassword,
  hashToken,
  isPasswordHashed,
  isValidEmail,
  safeTimingEqual,
  sanitizeUrl,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from "./security";
import {
  createAuthMiddlewares,
  hasPermission,
  recordAuditLog,
  sanitizeUser,
  sendEmailIfConfigured,
  type ServerContext,
} from "./context";
import { getPublicBaseUrl } from "./seo";

interface OtpEntry {
  codeHash: string;
  expiresAt: number;
  attempts: number;
}

export function registerAuthRoutes(app: Express, ctx: ServerContext) {
  const { requireAuth, requirePermission } = createAuthMiddlewares(ctx);

  const loginLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 20, keyPrefix: "login" });
  const resetLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 10, keyPrefix: "reset" });
  const otpLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 15, keyPrefix: "otp" });
  const requestLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 10, keyPrefix: "reqsub" });

  const sentOtps = new Map<string, OtpEntry>();

  // Hydrate current verified session user
  app.get("/api/auth/me", (req: Request, res: Response) => {
    if (!req.authUser) {
      return res.status(401).json({ success: false, authenticated: false, user: null, error: "نشست کاربری معتبر نیست" });
    }
    return res.json({ success: true, authenticated: true, user: req.authUser });
  });

  // Login
  app.post("/api/auth/login", loginLimiter, async (req: Request, res: Response) => {
    try {
      const email = assertString(req.body?.email, 254).toLowerCase();
      const password = typeof req.body?.password === "string" ? req.body.password : "";
      if (!email || !password) {
        return res.status(400).json({ success: false, error: "ایمیل و رمز عبور الزامی هستند" });
      }

      let user: any = null;
      if (ctx.isDBConnected()) {
        user = await User.findOne({ email });
      } else {
        user = ctx.memoryDB.users.find((u) => u.email.toLowerCase() === email);
      }

      if (!user) {
        return res.status(401).json({ success: false, error: "ایمیل یا رمز عبور نادرست است" });
      }

      const mainValid = verifyPassword(password, user.password);
      const tempValid = Boolean(user.temporaryPassword && verifyPassword(password, user.temporaryPassword));
      if (!mainValid && !tempValid) {
        await recordAuditLog(ctx, req, "تلاش ناموفق ورود", email, "رمز عبور نامعتبر", email);
        return res.status(401).json({ success: false, error: "ایمیل یا رمز عبور نادرست است" });
      }

      if (user.isSuspended) {
        return res.status(403).json({ success: false, error: "حساب کاربری شما تعلیق شده است. لطفا با مدیریت تماس بگیرید" });
      }

      // Transparent legacy plaintext password upgrade to scrypt + lastLoginAt tracking
      user.lastLoginAt = new Date();
      if (mainValid && !isPasswordHashed(user.password)) {
        user.password = hashPassword(password);
      }
      if (tempValid) {
        // Promote verified temporary login into hashed main password and clear temp secret
        user.password = hashPassword(password);
        user.temporaryPassword = "";
        user.resetPasswordRequested = false;
      }
      if (ctx.isDBConnected() && typeof user.save === "function") {
        await user.save();
      }

      const safeUser = sanitizeUser(user);
      const token = signSessionToken(safeUser.id, safeUser.tokenVersion);
      setSessionCookie(req, res, token);

      await recordAuditLog(ctx, req, "ورود موفق به سامانه", safeUser.email, `نقش: ${safeUser.role}`, safeUser.name);

      return res.json({
        success: true,
        user: safeUser,
        token,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || "خطا در ورود به سیستم" });
    }
  });

  // Logout & revoke active session version
  app.post("/api/auth/logout", async (req: Request, res: Response) => {
    try {
      if (req.authUser) {
        if (ctx.isDBConnected()) {
          await User.updateOne({ _id: req.authUser.id }, { $inc: { tokenVersion: 1 } });
        } else {
          const u = ctx.memoryDB.users.find((x) => String(x._id || x.id) === req.authUser?.id);
          if (u) u.tokenVersion = Number(u.tokenVersion || 0) + 1;
        }
        await recordAuditLog(ctx, req, "خروج از حساب کاربری", req.authUser.email);
      }
    } catch {
      // Clear cookie even on store hiccup
    }
    clearSessionCookie(req, res);
    return res.json({ success: true, message: "خروج با موفقیت انجام شد" });
  });

  // Get specific user (self or user manager only)
  app.get("/api/auth/user/:id", requireAuth, async (req: Request, res: Response) => {
    const { id } = req.params;
    if (req.authUser!.id !== id && !hasPermission(req.authUser, "users:manage")) {
      return res.status(403).json({ success: false, error: "شما مجوز مشاهده اطلاعات این کاربر را ندارید" });
    }

    let user: any = null;
    if (ctx.isDBConnected()) {
      user = await User.findById(id).lean().catch(() => null);
    } else {
      user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === id);
    }
    if (!user) {
      return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
    }
    return res.json(sanitizeUser(user));
  });

  // Standard Forgot Password (cryptographic expiring token, never overwrites existing password!)
  app.post("/api/auth/forgot-password", resetLimiter, async (req: Request, res: Response) => {
    const email = assertString(req.body?.email, 254).toLowerCase();
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, error: "ایمیل معتبر الزامی است" });
    }

    const uniformMsg = "در صورت وجود حساب کاربری با این ایمیل، لینک بازیابی رمز عبور ارسال شد.";
    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenDigest = hashToken(rawToken);
    const expires = new Date(Date.now() + 15 * 60 * 1000);

    let userFound = false;
    let userName = "کاربر گرامی";

    if (ctx.isDBConnected()) {
      const user = await User.findOne({ email });
      if (user) {
        userFound = true;
        userName = user.name;
        user.resetPasswordTokenHash = tokenDigest;
        user.resetPasswordExpires = expires;
        await user.save();
      }
    } else {
      const user = ctx.memoryDB.users.find((u) => u.email.toLowerCase() === email);
      if (user) {
        userFound = true;
        userName = user.name;
        user.resetPasswordTokenHash = tokenDigest;
        user.resetPasswordExpires = expires;
      }
    }

    if (userFound) {
      const resetLink = `${getPublicBaseUrl(req)}/?resetToken=${rawToken}`;
      await sendEmailIfConfigured({
        to: email,
        subject: "بازیابی رمز عبور - آکادمی دنتالفای",
        html: `
          <div dir="rtl" style="font-family: Tahoma, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 14px;">
            <h2 style="color:#0f766e;">بازیابی رمز عبور دنتالفای</h2>
            <p>همکار گرامی ${escapeHtml(userName)}،</p>
            <p>برای تعیین رمز عبور جدید روی دکمه زیر کلیک کنید (اعتبار لینک ۱۵ دقیقه است):</p>
            <p style="text-align:center; margin: 24px 0;">
              <a href="${escapeHtml(resetLink)}" style="background:#0d9488;color:#fff;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:bold;">تغییر رمز عبور</a>
            </p>
            <p style="font-size:12px;color:#64748b;">اگر شما این درخواست را ثبت نکرده‌اید، این پیام را نادیده بگیرید.</p>
          </div>
        `,
      });
      await recordAuditLog(ctx, req, "درخواست توکن بازیابی رمز", email, "", email);
    }

    const exposeDevToken =
      userFound &&
      process.env.NODE_ENV !== "production" &&
      process.env.ALLOW_DEV_RESET_PREVIEW === "1";

    return res.json({
      success: true,
      message: uniformMsg,
      ...(exposeDevToken ? { devResetToken: rawToken } : {}),
    });
  });

  // Reset Password using expiring single-use token
  app.post("/api/auth/reset-password", resetLimiter, async (req: Request, res: Response) => {
    const token = assertString(req.body?.token, 200);
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    if (!token || newPassword.length < 8) {
      return res.status(400).json({ success: false, error: "توکن معتبر و رمز عبور حداقل ۸ کاراکتری الزامی است" });
    }

    const digest = hashToken(token);
    const now = Date.now();

    if (ctx.isDBConnected()) {
      const user = await User.findOne({
        resetPasswordTokenHash: digest,
        resetPasswordExpires: { $gt: new Date(now) },
      });
      if (!user) {
        return res.status(400).json({ success: false, error: "لینک بازیابی نامعتبر یا منقضی شده است" });
      }
      user.password = hashPassword(newPassword);
      user.temporaryPassword = "";
      user.resetPasswordTokenHash = "";
      user.resetPasswordExpires = null;
      user.resetPasswordRequested = false;
      user.tokenVersion = Number(user.tokenVersion || 0) + 1;
      await user.save();
      await recordAuditLog(ctx, req, "بازنشانی رمز با توکن ایمن", user.email, "", user.name);
    } else {
      const user = ctx.memoryDB.users.find(
        (u) =>
          u.resetPasswordTokenHash === digest &&
          u.resetPasswordExpires &&
          new Date(u.resetPasswordExpires).getTime() > now
      );
      if (!user) {
        return res.status(400).json({ success: false, error: "لینک بازیابی نامعتبر یا منقضی شده است" });
      }
      user.password = hashPassword(newPassword);
      user.temporaryPassword = "";
      user.resetPasswordTokenHash = "";
      user.resetPasswordExpires = null;
      user.resetPasswordRequested = false;
      user.tokenVersion = Number(user.tokenVersion || 0) + 1;
      await recordAuditLog(ctx, req, "بازنشانی رمز با توکن ایمن", user.email, "", user.name);
    }

    return res.json({ success: true, message: "رمز عبور با موفقیت تغییر یافت. اکنون می‌توانید وارد شوید." });
  });

  // Request admin-assisted password reset (Author flow — flags request cleanly WITHOUT overwriting current password!)
  app.post("/api/auth/reset-request", resetLimiter, async (req: Request, res: Response) => {
    const email = assertString(req.body?.email, 254).toLowerCase();
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, error: "ایمیل معتبر الزامی است" });
    }

    if (ctx.isDBConnected()) {
      const user = await User.findOne({ email });
      if (user) {
        user.resetPasswordRequested = true;
        await user.save();
        await Notification.create({
          targetRole: "admin",
          title: "درخواست بازیابی رمز عبور",
          content: `کاربر ${user.name} (${user.email}) درخواست صدور رمز عبور موقت ثبت کرده است.`,
        });
        await recordAuditLog(ctx, req, "ثبت درخواست بازیابی رمز توسط کاربر", user.email, "", user.name);
      }
    } else {
      const user = ctx.memoryDB.users.find((u) => u.email.toLowerCase() === email);
      if (user) {
        user.resetPasswordRequested = true;
        ctx.memoryDB.notifications.unshift({
          _id: "not-" + Date.now(),
          targetRole: "admin",
          title: "درخواست بازیابی رمز عبور",
          content: `کاربر ${user.name} (${user.email}) درخواست صدور رمز عبور موقت ثبت کرده است.`,
          isRead: false,
          createdAt: new Date(),
        });
        await recordAuditLog(ctx, req, "ثبت درخواست بازیابی رمز توسط کاربر", user.email, "", user.name);
      }
    }

    return res.json({
      success: true,
      message: "اگر حسابی با این ایمیل ثبت شده باشد، درخواست بازیابی در صف بررسی مدیر قرار گرفت.",
    });
  });

  // List users requesting password reset (Admin / users:manage)
  app.get(
    "/api/auth/reset-requests",
    requireAuth,
    requirePermission("users:manage"),
    async (_req: Request, res: Response) => {
      let list: any[] = [];
      if (ctx.isDBConnected()) {
        list = await User.find({ resetPasswordRequested: true }).lean();
      } else {
        list = ctx.memoryDB.users.filter((u) => u.resetPasswordRequested);
      }
      return res.json(list.map(sanitizeUser));
    }
  );

  // Approve password reset & provide CSPRNG temporary password (Admin / users:manage)
  app.post(
    "/api/auth/reset-approve",
    requireAuth,
    requirePermission("users:manage"),
    async (req: Request, res: Response) => {
      const userId = assertString(req.body?.userId, 100);
      const customTemp = typeof req.body?.tempPassword === "string" ? req.body.tempPassword.trim() : "";
      if (!userId) {
        return res.status(400).json({ success: false, error: "شناسه کاربر الزامی است" });
      }
      if (customTemp && customTemp.length < 6) {
        return res.status(400).json({ success: false, error: "رمز موقت باید حداقل ۶ کاراکتر باشد" });
      }

      const rawTemp = customTemp || generateRandomPassword(10);
      const hashedTemp = hashPassword(rawTemp);
      let userEmail = "";
      let userName = "";

      if (ctx.isDBConnected()) {
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
        user.temporaryPassword = hashedTemp;
        user.password = hashedTemp;
        user.resetPasswordRequested = false;
        user.tokenVersion = Number(user.tokenVersion || 0) + 1;
        await user.save();
        userEmail = user.email;
        userName = user.name;
      } else {
        const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === userId);
        if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
        user.temporaryPassword = hashedTemp;
        user.password = hashedTemp;
        user.resetPasswordRequested = false;
        user.tokenVersion = Number(user.tokenVersion || 0) + 1;
        userEmail = user.email;
        userName = user.name;
      }

      await sendEmailIfConfigured({
        to: userEmail,
        subject: "تایید بازیابی رمز عبور - آکادمی دنتالفای",
        html: `
          <div dir="rtl" style="font-family: Tahoma, sans-serif; text-align: center; padding: 20px;">
            <h2>درخواست بازیابی رمز عبور شما تایید شد</h2>
            <p>همکار گرامی ${escapeHtml(userName)}، شما می‌توانید با رمز عبور موقت زیر وارد پنل شوید:</p>
            <h3 style="background: #f1f5f9; padding: 10px 18px; display: inline-block; border-radius: 8px;">${escapeHtml(rawTemp)}</h3>
          </div>
        `,
      });

      await recordAuditLog(ctx, req, "تایید بازنشانی رمز عبور کاربر", userEmail);
      return res.json({
        success: true,
        message: "رمز عبور موقت صادر و با موفقیت ثبت شد",
        generatedTempPassword: rawTemp,
      });
    }
  );

  // Recover Admin Password via ENV/Configured Recovery Code (No hardcoded default!)
  app.post("/api/auth/recover-admin", resetLimiter, async (req: Request, res: Response) => {
    const recoveryCode = assertString(req.body?.recoveryCode, 200);
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    if (!recoveryCode || newPassword.length < 8) {
      return res.status(400).json({ success: false, error: "کد بازیابی و رمز عبور جدید حداقل ۸ کاراکتری الزامی هستند" });
    }

    const envRecoveryCode = process.env.ADMIN_RECOVERY_CODE?.trim() || "";
    let dbCodeHash = "";
    if (ctx.isDBConnected()) {
      const settings = await SiteSettings.findOne().lean();
      dbCodeHash = settings?.adminRecoveryCodeHash || "";
    } else {
      dbCodeHash = ctx.memoryDB.siteSettings.adminRecoveryCodeHash || "";
    }

    if (!envRecoveryCode && !dbCodeHash) {
      return res.status(503).json({
        success: false,
        error: "کد بازیابی اضطراری مدیر در تنظیمات محیطی سرور (ADMIN_RECOVERY_CODE) پیکربندی نشده است",
      });
    }

    const envMatches = Boolean(envRecoveryCode && safeTimingEqual(recoveryCode, envRecoveryCode));
    const hashMatches = Boolean(dbCodeHash && safeTimingEqual(hashToken(recoveryCode), dbCodeHash));
    if (!envMatches && !hashMatches) {
      await recordAuditLog(ctx, req, "تلاش ناموفق بازیابی اضطراری مدیر", "admin");
      return res.status(403).json({ success: false, error: "کد بازیابی وارد شده اشتباه است" });
    }

    const hashedPwd = hashPassword(newPassword);
    if (ctx.isDBConnected()) {
      const admin = await User.findOne({ role: "admin" });
      if (!admin) return res.status(404).json({ success: false, error: "حساب مدیر یافت نشد" });
      admin.password = hashedPwd;
      admin.temporaryPassword = "";
      admin.tokenVersion = Number(admin.tokenVersion || 0) + 1;
      await admin.save();
    } else {
      const admin = ctx.memoryDB.users.find((u) => u.role === "admin");
      if (!admin) return res.status(404).json({ success: false, error: "حساب مدیر یافت نشد" });
      admin.password = hashedPwd;
      admin.temporaryPassword = "";
      admin.tokenVersion = Number(admin.tokenVersion || 0) + 1;
    }

    await recordAuditLog(ctx, req, "بازیابی اضطراری رمز عبور مدیر", "admin");
    return res.json({ success: true, message: "رمز عبور مدیر با موفقیت تغییر کرد" });
  });

  // Update Authenticated User Profile & Password (Self-only unless admin)
  app.post("/api/profile/update", requireAuth, async (req: Request, res: Response) => {
    const requestedId = assertString(req.body?.userId, 100);
    const targetId =
      requestedId && req.authUser!.role === "admin" ? requestedId : req.authUser!.id;

    if (requestedId && requestedId !== req.authUser!.id && req.authUser!.role !== "admin") {
      return res.status(403).json({ success: false, error: "شما مجاز به ویرایش پروفایل سایر کاربران نیستید" });
    }

    const name = assertString(req.body?.name, 120);
    const email = assertString(req.body?.email, 254).toLowerCase();
    const oldPassword = typeof req.body?.oldPassword === "string" ? req.body.oldPassword : "";
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    const profilePicture =
      req.body?.profilePicture !== undefined
        ? sanitizeUrl(req.body.profilePicture, { allowDataImage: true })
        : undefined;
    const gender = req.body?.gender;
    const bio = req.body?.bio !== undefined ? assertString(req.body.bio, 1500) : undefined;
    const specialty = req.body?.specialty !== undefined ? assertString(req.body.specialty, 200) : undefined;

    if (email && !isValidEmail(email)) {
      return res.status(400).json({ success: false, error: "فرمت ایمیل نامعتبر است" });
    }
    if (newPassword && newPassword.length < 6) {
      return res.status(400).json({ success: false, error: "رمز عبور جدید باید حداقل ۶ کاراکتر باشد" });
    }

    try {
      let updatedUser: any = null;
      let passwordChanged = false;

      if (ctx.isDBConnected()) {
        const user = await User.findById(targetId);
        if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });

        if (email && email !== user.email) {
          const emailTaken = await User.findOne({ email, _id: { $ne: targetId } }).lean();
          if (emailTaken) return res.status(400).json({ success: false, error: "این ایمیل قبلاً ثبت شده است" });
          user.email = email;
        }

        if (newPassword) {
          const oldValid =
            verifyPassword(oldPassword, user.password) ||
            Boolean(user.temporaryPassword && verifyPassword(oldPassword, user.temporaryPassword));
          if (!oldValid) {
            return res.status(400).json({ success: false, error: "رمز عبور فعلی اشتباه است" });
          }
          user.password = hashPassword(newPassword);
          user.temporaryPassword = "";
          user.tokenVersion = Number(user.tokenVersion || 0) + 1;
          passwordChanged = true;
        }

        if (name) user.name = name;
        if (profilePicture !== undefined) user.profilePicture = profilePicture;
        if (gender && ["male", "female", "other", ""].includes(gender)) user.gender = gender;
        if (bio !== undefined) user.bio = bio;
        if (specialty !== undefined) user.specialty = specialty;
        await user.save();
        updatedUser = user;
      } else {
        const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === targetId);
        if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });

        if (email && email !== user.email) {
          const emailTaken = ctx.memoryDB.users.find(
            (u) => u.email.toLowerCase() === email && String(u._id || u.id) !== targetId
          );
          if (emailTaken) return res.status(400).json({ success: false, error: "این ایمیل قبلاً ثبت شده است" });
          user.email = email;
        }

        if (newPassword) {
          const oldValid =
            verifyPassword(oldPassword, user.password) ||
            Boolean(user.temporaryPassword && verifyPassword(oldPassword, user.temporaryPassword));
          if (!oldValid) {
            return res.status(400).json({ success: false, error: "رمز عبور فعلی اشتباه است" });
          }
          user.password = hashPassword(newPassword);
          user.temporaryPassword = "";
          user.tokenVersion = Number(user.tokenVersion || 0) + 1;
          passwordChanged = true;
        }

        if (name) user.name = name;
        if (profilePicture !== undefined) user.profilePicture = profilePicture;
        if (gender && ["male", "female", "other", ""].includes(gender)) user.gender = gender;
        if (bio !== undefined) user.bio = bio;
        if (specialty !== undefined) user.specialty = specialty;
        updatedUser = user;
      }

      const safe = sanitizeUser(updatedUser);
      if (passwordChanged && targetId === req.authUser!.id) {
        const newToken = signSessionToken(safe.id, safe.tokenVersion);
        setSessionCookie(req, res, newToken);
      }

      await recordAuditLog(ctx, req, "بروزرسانی پروفایل کاربری", safe.email);
      return res.json({ success: true, message: "پروفایل با موفقیت بروزرسانی شد", user: safe });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || "خطا در بروزرسانی پروفایل" });
    }
  });

  // Public Account Request submission
  app.post("/api/requests/submit", requestLimiter, async (req: Request, res: Response) => {
    const name = assertString(req.body?.name, 120);
    const email = assertString(req.body?.email, 254).toLowerCase();
    const bio = assertString(req.body?.bio, 1500);
    if (!name || !isValidEmail(email)) {
      return res.status(400).json({ success: false, error: "نام و ایمیل معتبر الزامی هستند" });
    }

    if (ctx.isDBConnected()) {
      const emailExists = await User.findOne({ email }).lean();
      if (emailExists) return res.status(400).json({ success: false, error: "این ایمیل قبلاً ثبت نام شده است" });
      await AccountRequest.create({ name, email, bio, status: "pending" });
    } else {
      const emailExists = ctx.memoryDB.users.find((u) => u.email.toLowerCase() === email);
      if (emailExists) return res.status(400).json({ success: false, error: "این ایمیل قبلاً ثبت نام شده است" });
      ctx.memoryDB.accountRequests.push({
        _id: "req-" + Date.now(),
        name,
        email,
        bio,
        status: "pending",
        createdAt: new Date(),
      });
    }

    return res.json({ success: true, message: "درخواست شما با موفقیت ثبت شد و در صف بررسی مدیر قرار گرفت" });
  });

  // List Account Requests (users:manage) — strip password hash
  app.get(
    "/api/requests/list",
    requireAuth,
    requirePermission("users:manage"),
    async (_req: Request, res: Response) => {
      let list: any[] = [];
      if (ctx.isDBConnected()) {
        list = await AccountRequest.find().select("-password").sort({ createdAt: -1 }).lean();
      } else {
        list = [...ctx.memoryDB.accountRequests].reverse().map(({ password: _p, ...rest }) => rest);
      }
      return res.json(list);
    }
  );

  // Approve / Reject Account Request (users:manage)
  app.post(
    "/api/requests/action",
    requireAuth,
    requirePermission("users:manage"),
    async (req: Request, res: Response) => {
      const requestId = assertString(req.body?.requestId, 100);
      const action = assertString(req.body?.action, 20);
      const adminMessage = assertString(req.body?.adminMessage, 1000);
      if (!requestId || !["approve", "reject"].includes(action)) {
        return res.status(400).json({ success: false, error: "شناسه درخواست و نوع عملیات معتبر الزامی هستند" });
      }

      let requestItem: any = null;
      if (ctx.isDBConnected()) {
        requestItem = await AccountRequest.findById(requestId);
      } else {
        requestItem = ctx.memoryDB.accountRequests.find((r) => r._id === requestId);
      }
      if (!requestItem) {
        return res.status(404).json({ success: false, error: "درخواست مورد نظر یافت نشد" });
      }

      if (action === "approve") {
        const storedOrGeneratedPwd =
          requestItem.password && isPasswordHashed(requestItem.password)
            ? requestItem.password
            : hashPassword(requestItem.password || generateRandomPassword(12));

        if (ctx.isDBConnected()) {
          const existing = await User.findOne({ email: requestItem.email.toLowerCase() });
          if (!existing) {
            await User.create({
              name: requestItem.name,
              email: requestItem.email,
              phoneNumber: requestItem.phoneNumber || "",
              gender: requestItem.gender || "",
              password: storedOrGeneratedPwd,
              role: "author",
              bio: requestItem.bio || "",
              profilePicture: "/images/author-default.jpg",
            });
          }
          requestItem.status = "approved";
          await requestItem.save();
          await Notification.create({
            userId: null,
            targetRole: "author",
            title: "تبریک! حساب کاربری شما تایید شد",
            content: `همکار گرامی ${requestItem.name}، درخواست شما برای عضویت در تیم علمی تایید شد.`,
            isRead: false,
          });
        } else {
          const existing = ctx.memoryDB.users.find((u) => u.email.toLowerCase() === requestItem.email.toLowerCase());
          if (!existing) {
            ctx.memoryDB.users.push({
              _id: "user-gen-" + Date.now(),
              name: requestItem.name,
              email: requestItem.email,
              phoneNumber: requestItem.phoneNumber || "",
              gender: requestItem.gender || "",
              password: storedOrGeneratedPwd,
              role: "author",
              permissions: [],
              tokenVersion: 0,
              bio: requestItem.bio || "",
              specialty: "",
              profilePicture: "/images/author-default.jpg",
              resetPasswordRequested: false,
              temporaryPassword: "",
              bookmarks: [],
              readingHistory: [],
              progress: [],
              createdAt: new Date(),
            });
          }
          requestItem.status = "approved";
        }
        await ctx.updateSystemStats();
      } else {
        requestItem.status = "rejected";
        if (ctx.isDBConnected() && typeof requestItem.save === "function") {
          await requestItem.save();
        }
      }

      if (adminMessage) {
        await sendEmailIfConfigured({
          to: requestItem.email,
          subject: action === "approve" ? "تایید حساب کاربری نویسنده - آکادمی دنتالفای" : "وضعیت درخواست عضویت - آکادمی دنتالفای",
          html: `
            <div dir="rtl" style="font-family: Tahoma, sans-serif; text-align: right; padding: 20px;">
              <h2>کاربر گرامی، ${escapeHtml(requestItem.name)}</h2>
              <p>وضعیت درخواست عضویت شما بررسی شد: <strong>${action === "approve" ? "تایید شده" : "رد شده"}</strong></p>
              <div style="background: #f8fafc; padding: 15px; border-right: 4px solid #0d9488; margin-top: 20px;">
                <p style="margin:0; font-weight: bold;">پیام مدیریت:</p>
                <p style="margin-top: 10px;">${escapeHtml(adminMessage)}</p>
              </div>
            </div>
          `,
        });
      }

      await recordAuditLog(ctx, req, action === "approve" ? "تایید درخواست نویسندگی" : "رد درخواست نویسندگی", requestItem.email);
      return res.json({
        success: true,
        message: action === "approve" ? "حساب کاربری نویسنده با موفقیت تایید شد." : "درخواست رد شد.",
      });
    }
  );

  // --- HARDENED OTP & REGISTRATION ---
  app.post("/api/auth/send-otp", otpLimiter, async (req: Request, res: Response) => {
    const email = assertString(req.body?.email, 254).toLowerCase();
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, error: "آدرس ایمیل معتبر الزامی است" });
    }

    const code = String(crypto.randomInt(100000, 999999));
    sentOtps.set(email, {
      codeHash: hashToken(code),
      expiresAt: Date.now() + 5 * 60 * 1000,
      attempts: 0,
    });

    const gmailUser = process.env.GMAIL_USER;
    const gmailPass = process.env.GMAIL_PASS;

    if (gmailUser && gmailPass) {
      const mailRes = await sendEmailIfConfigured({
        to: email,
        subject: "کد تأیید عضویت در آکادمی دنتالفای",
        html: `
          <div dir="rtl" style="font-family: Tahoma, sans-serif; max-width: 500px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 16px; padding: 28px; background: #fff;">
            <h1 style="color: #0d9488; font-size: 22px; text-align: center;">آکادمی دنتالفای</h1>
            <p style="font-size: 14px; color: #475569;">جهت تکمیل ثبت‌نام در آکادمی دنتالفای از کد تایید زیر استفاده نمایید (اعتبار ۵ دقیقه):</p>
            <div style="text-align: center; margin: 28px 0;">
              <span style="font-family: monospace; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #0d9488; padding: 12px 24px; background: #f0fdfa; border: 2px dashed #0d9488; border-radius: 12px;">${escapeHtml(code)}</span>
            </div>
          </div>
        `,
      });
      if (!mailRes.sent) {
        return res.status(500).json({ success: false, error: "خطا در ارسال ایمیل کد تایید" });
      }
      return res.json({ success: true, message: "کد تأیید با موفقیت به ایمیل شما ارسال شد" });
    }

    const exposeDevOtp = process.env.NODE_ENV !== "production";
    console.warn(`[OTP] Gmail not configured; OTP generated for ${email}`);
    return res.json({
      success: true,
      message: exposeDevOtp ? "کد تأیید در محیط آزمایشی صادر شد" : "درخواست کد تایید ثبت شد",
      ...(exposeDevOtp ? { code } : {}),
    });
  });

  function verifyOtpOrFail(email: string, otpCode: string): { ok: true } | { ok: false; status: number; error: string } {
    const entry = sentOtps.get(email);
    if (!entry) {
      return { ok: false, status: 400, error: "کد تایید برای این ایمیل ارسال نشده یا منقضی شده است" };
    }
    if (Date.now() > entry.expiresAt) {
      sentOtps.delete(email);
      return { ok: false, status: 400, error: "کد تایید منقضی شده است. لطفاً مجدداً درخواست کنید" };
    }
    entry.attempts += 1;
    if (entry.attempts > 5) {
      sentOtps.delete(email);
      return { ok: false, status: 429, error: "تعداد تلاش‌های نامعتبر بیش از حد مجاز بود. لطفاً کد جدید دریافت کنید" };
    }
    if (!safeTimingEqual(hashToken(otpCode.trim()), entry.codeHash)) {
      return { ok: false, status: 400, error: "کد تایید وارد شده اشتباه است" };
    }
    sentOtps.delete(email);
    return { ok: true };
  }

  app.post("/api/auth/register-student", otpLimiter, async (req: Request, res: Response) => {
    const name = assertString(req.body?.name, 120);
    const email = assertString(req.body?.email, 254).toLowerCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const phoneNumber = assertString(req.body?.phoneNumber, 30);
    const otpCode = assertString(req.body?.otpCode, 20);
    const gender = assertString(req.body?.gender, 20);

    if (!name || !isValidEmail(email) || password.length < 6 || !phoneNumber || !otpCode || !gender) {
      return res.status(400).json({ success: false, error: "تمامی فیلدها و رمز عبور حداقل ۶ کاراکتری الزامی هستند" });
    }

    const otpCheck = verifyOtpOrFail(email, otpCode);
    if ("status" in otpCheck) {
      return res.status(otpCheck.status).json({ success: false, error: otpCheck.error });
    }

    const safeGender = (["male", "female", "other"].includes(gender) ? gender : "") as
      | ""
      | "male"
      | "female"
      | "other";
    const pwdHash = hashPassword(password);
    try {
      let safeUser: any = null;
      if (ctx.isDBConnected()) {
        const existingEmail = await User.findOne({ email }).lean();
        if (existingEmail) return res.status(400).json({ success: false, error: "این ایمیل قبلاً ثبت‌نام شده است" });

        const newUser = await User.create({
          name,
          email,
          password: pwdHash,
          phoneNumber,
          gender: safeGender,
          role: "student",
          tokenVersion: 0,
          profilePicture: "/images/author-default.jpg",
          enrolledCourses: [],
          bookmarks: [],
          readingHistory: [],
          progress: [],
        });

        await Notification.create({
          targetRole: "admin",
          title: "عضویت دانشجوی جدید",
          content: `دانشجو جدید ${name} در آکادمی عضو شد.`,
        });
        safeUser = sanitizeUser(newUser);
      } else {
        const existingEmail = ctx.memoryDB.users.find((u) => u.email.toLowerCase() === email);
        if (existingEmail) return res.status(400).json({ success: false, error: "این ایمیل قبلاً ثبت‌نام شده است" });

        const newUserObj = {
          _id: "mem-student-" + Date.now(),
          name,
          email,
          password: pwdHash,
          phoneNumber,
          gender,
          role: "student" as const,
          permissions: [],
          tokenVersion: 0,
          profilePicture: "/images/author-default.jpg",
          enrolledCourses: [],
          bookmarks: [],
          readingHistory: [],
          progress: [],
          createdAt: new Date(),
        };
        ctx.memoryDB.users.push(newUserObj);
        safeUser = sanitizeUser(newUserObj);
      }

      const token = signSessionToken(safeUser.id, safeUser.tokenVersion);
      setSessionCookie(req, res, token);
      await recordAuditLog(ctx, req, "ثبت‌نام دانشجو", email, "", name);

      return res.json({ success: true, user: safeUser, token });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || "خطای سرور" });
    }
  });

  app.post("/api/auth/register-author", otpLimiter, async (req: Request, res: Response) => {
    const name = assertString(req.body?.name, 120);
    const email = assertString(req.body?.email, 254).toLowerCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const phoneNumber = assertString(req.body?.phoneNumber, 30);
    const gender = assertString(req.body?.gender, 20);
    const bio = assertString(req.body?.bio, 1500);
    const otpCode = assertString(req.body?.otpCode, 20);

    if (!name || !isValidEmail(email) || password.length < 6 || !phoneNumber || !otpCode || !gender) {
      return res.status(400).json({ success: false, error: "تمامی فیلدها و رمز عبور حداقل ۶ کاراکتری الزامی هستند" });
    }

    const otpCheck = verifyOtpOrFail(email, otpCode);
    if ("status" in otpCheck) {
      return res.status(otpCheck.status).json({ success: false, error: otpCheck.error });
    }

    const safeGender = (["male", "female", "other"].includes(gender) ? gender : "") as
      | ""
      | "male"
      | "female"
      | "other";
    const pwdHash = hashPassword(password);
    try {
      if (ctx.isDBConnected()) {
        const existingEmail = await User.findOne({ email }).lean();
        if (existingEmail) return res.status(400).json({ success: false, error: "این ایمیل قبلاً در سیستم ثبت شده است" });
        const existingReq = await AccountRequest.findOne({ email, status: "pending" }).lean();
        if (existingReq) return res.status(400).json({ success: false, error: "درخواست بررسی‌نشده‌ای با این ایمیل از قبل وجود دارد" });

        await AccountRequest.create({
          name,
          email,
          password: pwdHash,
          phoneNumber,
          gender: safeGender,
          bio,
          status: "pending",
        });

        await Notification.create({
          targetRole: "admin",
          title: "درخواست نویسنده جدید",
          content: `درخواست عضویت هیئت علمی از طرف ${name} ثبت شد.`,
        });
      } else {
        const existingEmail = ctx.memoryDB.users.find((u) => u.email.toLowerCase() === email);
        if (existingEmail) return res.status(400).json({ success: false, error: "این ایمیل قبلاً ثبت نام شده است" });
        const reqExists = ctx.memoryDB.accountRequests.find((r) => r.email.toLowerCase() === email && r.status === "pending");
        if (reqExists) return res.status(400).json({ success: false, error: "یک درخواست با این ایمیل وجود دارد" });

        ctx.memoryDB.accountRequests.push({
          _id: "req-" + Date.now(),
          name,
          email,
          bio,
          password: pwdHash,
          phoneNumber,
          gender,
          status: "pending",
          createdAt: new Date(),
        });
      }

      await recordAuditLog(ctx, req, "ثبت درخواست عضویت نویسنده", email, "", name);
      return res.json({ success: true, message: "درخواست شما با موفقیت ثبت شد و در انتظار تایید مدیریت است." });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || "خطای سرور در ثبت‌نام نویسنده" });
    }
  });

  // Explicit AuditLog helper keep import active cleanly
  void AuditLog;
}
