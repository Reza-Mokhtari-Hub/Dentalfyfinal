var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/db/models.ts
var models_exports = {};
__export(models_exports, {
  AccountRequest: () => AccountRequest,
  ApiToken: () => ApiToken,
  AuditLog: () => AuditLog,
  Category: () => Category,
  Comment: () => Comment,
  Course: () => Course,
  FAQ: () => FAQ,
  LibraryDoc: () => LibraryDoc,
  MediaAsset: () => MediaAsset,
  Notification: () => Notification,
  Post: () => Post,
  Qna: () => Qna,
  Quiz: () => Quiz,
  QuizAttempt: () => QuizAttempt,
  Review: () => Review,
  SiteSettings: () => SiteSettings,
  User: () => User
});
var import_mongoose2, UserSchema, CourseChapterSchema, CourseSchema, BlockSchema, PostReferenceSchema, PostSchema, SiteSettingsSchema, AccountRequestSchema, LibraryDocSchema, MediaAssetSchema, CommentSchema, FAQSchema, ReviewSchema, QnaSchema, QuizQuestionSchema, QuizSchema, QuizAttemptSchema, ApiTokenSchema, CategorySchema, AuditLogSchema, NotificationSchema, User, Course, Post, SiteSettings, AccountRequest, LibraryDoc, MediaAsset, Comment, FAQ, Review, Qna, Quiz, QuizAttempt, ApiToken, Category, AuditLog, Notification;
var init_models = __esm({
  "src/db/models.ts"() {
    import_mongoose2 = __toESM(require("mongoose"), 1);
    UserSchema = new import_mongoose2.Schema({
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, unique: true, lowercase: true, trim: true },
      password: { type: String, required: true },
      role: { type: String, enum: ["admin", "editor", "author", "student"], default: "student" },
      permissions: { type: [String], default: [] },
      gender: { type: String, enum: ["male", "female", "other", ""], default: "" },
      profilePicture: { type: String, default: "" },
      bio: { type: String, default: "" },
      specialty: { type: String, default: "" },
      enrolledCourses: { type: [String], default: [] },
      lastLoginAt: { type: Date, default: null },
      resetPasswordRequested: { type: Boolean, default: false },
      temporaryPassword: { type: String, default: "" },
      resetPasswordTokenHash: { type: String, default: "" },
      resetPasswordExpires: { type: Date, default: null },
      tokenVersion: { type: Number, default: 0 },
      isBot: { type: Boolean, default: false },
      isSuspended: { type: Boolean, default: false },
      phoneNumber: { type: String, default: "" },
      bookmarks: { type: [String], default: [] },
      readingHistory: [{
        itemId: { type: String, required: true },
        itemType: { type: String, enum: ["post", "course"], required: true },
        title: { type: String, default: "" },
        visitedAt: { type: Date, default: Date.now }
      }],
      progress: [{
        courseId: { type: String, required: true },
        completedLessons: { type: [String], default: [] },
        percentage: { type: Number, default: 0 }
      }],
      createdAt: { type: Date, default: Date.now }
    });
    UserSchema.index({ role: 1, createdAt: -1 });
    UserSchema.index({ resetPasswordTokenHash: 1 }, { sparse: true });
    CourseChapterSchema = new import_mongoose2.Schema({
      id: { type: String, required: true },
      title: { type: String, required: true, trim: true },
      description: { type: String, default: "" },
      lessonPostIds: { type: [String], default: [] }
    }, { _id: false });
    CourseSchema = new import_mongoose2.Schema({
      title: { type: String, required: true, trim: true },
      description: { type: String, default: "" },
      syllabus: { type: [String], default: [] },
      status: { type: String, enum: ["draft", "published"], default: "published" },
      visibility: { type: String, enum: ["public", "students_only"], default: "public" },
      thumbnail: { type: String, default: "" },
      instructorName: { type: String, default: "" },
      instructorId: { type: String, default: "" },
      category: { type: String, default: "" },
      objectives: { type: [String], default: [] },
      chapters: { type: [CourseChapterSchema], default: [] },
      createdAt: { type: Date, default: Date.now }
    });
    BlockSchema = new import_mongoose2.Schema({
      id: { type: String, required: true },
      type: { type: String, required: true },
      value: { type: import_mongoose2.Schema.Types.Mixed, required: true }
    }, { _id: false });
    PostReferenceSchema = new import_mongoose2.Schema({
      title: { type: String, required: true, trim: true },
      url: { type: String, default: "" },
      authors: { type: String, default: "" },
      year: { type: String, default: "" },
      source: { type: String, default: "" },
      doi: { type: String, default: "" }
    }, { _id: false });
    PostSchema = new import_mongoose2.Schema({
      title: { type: String, required: true, trim: true },
      slug: { type: String, trim: true, lowercase: true },
      normalizedTitle: { type: String, trim: true, lowercase: true },
      content: { type: [BlockSchema], default: [] },
      author: { type: import_mongoose2.Schema.Types.ObjectId, ref: "User", required: true },
      course: { type: import_mongoose2.Schema.Types.ObjectId, ref: "Course", default: null },
      category: { type: String, default: "" },
      status: {
        type: String,
        enum: ["draft", "pending", "revision_required", "approved", "published", "rejected"],
        default: "pending"
      },
      tags: { type: [String], default: [] },
      references: { type: [PostReferenceSchema], default: [] },
      summary: { type: String, default: "" },
      coverImage: { type: String, default: "" },
      rejectionReason: { type: String, default: "" },
      revisionNote: { type: String, default: "" },
      reviewedBy: { type: String, default: "" },
      reviewedAt: { type: Date, default: null },
      publishedAt: { type: Date, default: null },
      seoTitle: { type: String, default: "" },
      seoDescription: { type: String, default: "" },
      seoKeywords: { type: [String], default: [] },
      views: { type: Number, default: 0 },
      isAiGenerated: { type: Boolean, default: false },
      automationSource: { type: String, default: "" },
      idempotencyKey: { type: String, default: void 0 },
      publishAt: { type: Date, default: null }
    }, {
      timestamps: true
    });
    PostSchema.index({ slug: 1 }, { unique: true, sparse: true });
    PostSchema.index({ status: 1, createdAt: -1 });
    PostSchema.index({ course: 1, status: 1 });
    PostSchema.index({ author: 1, status: 1, createdAt: -1 });
    PostSchema.index({ normalizedTitle: 1 });
    PostSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });
    SiteSettingsSchema = new import_mongoose2.Schema({
      siteName: { type: String, default: "dentalfy" },
      heroText: { type: String, default: "\u0622\u06A9\u0627\u062F\u0645\u06CC \u0622\u0645\u0648\u0632\u0634 \u062A\u062E\u0635\u0635\u06CC \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC" },
      contactEmail: { type: String, default: "dentalfyweb@gmail.com" },
      adminEmail: { type: String, default: "dentalfyweb@gmail.com" },
      contactPhone: { type: String, default: "" },
      address: { type: String, default: "" },
      footerText: { type: String, default: "\u067E\u0644\u062A\u0641\u0631\u0645\u06CC \u062A\u062D\u062A \u0648\u0628 \u0628\u0631\u0627\u06CC \u06CC\u06A9\u067E\u0627\u0631\u0686\u0647\u200C\u0633\u0627\u0632\u06CC \u0641\u0631\u0622\u06CC\u0646\u062F\u0647\u0627\u06CC \u0622\u0645\u0648\u0632\u0634\u06CC \u0631\u0641\u0631\u0646\u0633 \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC \u0648 \u062F\u0633\u062A\u0631\u0633\u06CC \u0628\u0647 \u0645\u062D\u062A\u0648\u0627\u06CC \u0628\u0627\u0644\u06CC\u0646\u06CC \u0628\u0627\u0632\u0646\u06AF\u0631\u06CC\u200C\u0634\u062F\u0647." },
      colorTheme: {
        primary: { type: String, default: "#14b8a6" },
        secondary: { type: String, default: "#0d9488" },
        clinicalBlue: { type: String, default: "#0284c7" }
      },
      adminRecoveryCodeHash: { type: String, default: "" },
      stats: {
        coursesCount: { type: Number, default: 0 },
        postsCount: { type: Number, default: 0 },
        authorsCount: { type: Number, default: 0 }
      }
    });
    AccountRequestSchema = new import_mongoose2.Schema({
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, lowercase: true, trim: true },
      bio: { type: String, default: "" },
      password: { type: String },
      phoneNumber: { type: String },
      gender: { type: String, default: "" },
      status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
      createdAt: { type: Date, default: Date.now }
    });
    AccountRequestSchema.index({ status: 1, createdAt: -1 });
    LibraryDocSchema = new import_mongoose2.Schema({
      title: { type: String, required: true, trim: true },
      file: { type: String, required: true },
      size: { type: String, required: true },
      fileType: { type: String, default: "application/pdf" },
      uploadedBy: { type: String, default: "" },
      createdAt: { type: Date, default: Date.now }
    });
    MediaAssetSchema = new import_mongoose2.Schema({
      title: { type: String, required: true, trim: true },
      url: { type: String, required: true },
      mimeType: { type: String, default: "image/jpeg" },
      resourceType: { type: String, enum: ["image", "raw"], default: "image" },
      sizeLabel: { type: String, default: "" },
      publicId: { type: String, default: "" },
      cloudinary: { type: Boolean, default: false },
      uploadedBy: { type: String, default: "" },
      uploadedById: { type: String, default: "" },
      createdAt: { type: Date, default: Date.now }
    });
    MediaAssetSchema.index({ createdAt: -1 });
    CommentSchema = new import_mongoose2.Schema({
      postId: { type: import_mongoose2.Schema.Types.ObjectId, ref: "Post", required: true },
      name: { type: String, required: true, trim: true },
      role: { type: String, enum: ["public", "author", "admin", "editor", "student"], default: "public" },
      email: { type: String, required: true, lowercase: true, trim: true },
      text: { type: String, required: true },
      reply: { type: String, default: "" },
      repliedBy: { type: String, default: "" },
      isApproved: { type: Boolean, default: false },
      createdAt: { type: Date, default: Date.now }
    });
    CommentSchema.index({ postId: 1, isApproved: 1, createdAt: -1 });
    FAQSchema = new import_mongoose2.Schema({
      question: { type: String, required: true },
      answer: { type: String, required: true },
      createdAt: { type: Date, default: Date.now }
    });
    ReviewSchema = new import_mongoose2.Schema({
      courseId: { type: import_mongoose2.Schema.Types.ObjectId, ref: "Course", required: true },
      studentName: { type: String, required: true },
      studentEmail: { type: String, required: true, lowercase: true, trim: true },
      rating: { type: Number, required: true, min: 1, max: 5 },
      comment: { type: String, default: "" },
      isApproved: { type: Boolean, default: false },
      createdAt: { type: Date, default: Date.now }
    });
    ReviewSchema.index({ courseId: 1, isApproved: 1, createdAt: -1 });
    QnaSchema = new import_mongoose2.Schema({
      courseId: { type: import_mongoose2.Schema.Types.ObjectId, ref: "Course", required: true },
      studentName: { type: String, required: true },
      studentEmail: { type: String, required: true, lowercase: true, trim: true },
      question: { type: String, required: true },
      answer: { type: String, default: "" },
      repliedBy: { type: String, default: "" },
      isApproved: { type: Boolean, default: false },
      createdAt: { type: Date, default: Date.now }
    });
    QnaSchema.index({ courseId: 1, isApproved: 1, createdAt: -1 });
    QuizQuestionSchema = new import_mongoose2.Schema({
      questionText: { type: String, required: true },
      options: { type: [String], required: true },
      correctAnswerIndex: { type: Number, required: true, min: 0, max: 3 },
      explanation: { type: String, default: "" }
    }, { _id: false });
    QuizSchema = new import_mongoose2.Schema({
      courseId: { type: import_mongoose2.Schema.Types.ObjectId, ref: "Course", required: true },
      title: { type: String, default: "" },
      isAvailable: { type: Boolean, default: true },
      questions: { type: [QuizQuestionSchema], default: [] },
      passingPercentage: { type: Number, default: 70 },
      createdAt: { type: Date, default: Date.now }
    });
    QuizSchema.index({ courseId: 1 });
    QuizAttemptSchema = new import_mongoose2.Schema({
      userId: { type: String, required: true },
      courseId: { type: import_mongoose2.Schema.Types.ObjectId, ref: "Course", required: true },
      quizId: { type: import_mongoose2.Schema.Types.ObjectId, ref: "Quiz", required: true },
      score: { type: Number, required: true },
      correctCount: { type: Number, required: true },
      totalQuestions: { type: Number, required: true },
      passed: { type: Boolean, required: true },
      answers: { type: [Number], default: [] },
      createdAt: { type: Date, default: Date.now }
    });
    QuizAttemptSchema.index({ userId: 1, courseId: 1, createdAt: -1 });
    ApiTokenSchema = new import_mongoose2.Schema({
      name: { type: String, required: true, trim: true },
      tokenHash: { type: String, required: true, unique: true },
      tokenPrefix: { type: String, required: true },
      userId: { type: import_mongoose2.Schema.Types.ObjectId, ref: "User", required: true },
      scopes: { type: [String], default: ["posts:create"] },
      isRevoked: { type: Boolean, default: false },
      lastUsedAt: { type: Date, default: null },
      expiresAt: { type: Date, default: null },
      createdBy: { type: String, required: true },
      createdAt: { type: Date, default: Date.now }
    });
    ApiTokenSchema.index({ userId: 1, isRevoked: 1 });
    CategorySchema = new import_mongoose2.Schema({
      name: { type: String, required: true, trim: true },
      parent: { type: String, default: null },
      slug: { type: String, required: true, trim: true, lowercase: true },
      createdAt: { type: Date, default: Date.now }
    });
    CategorySchema.index({ slug: 1 });
    AuditLogSchema = new import_mongoose2.Schema({
      actorId: { type: String, default: "" },
      actorName: { type: String, required: true },
      userEmail: { type: String, default: "" },
      ipAddress: { type: String, default: "" },
      action: { type: String, required: true },
      target: { type: String, required: true },
      details: { type: String, default: "" },
      createdAt: { type: Date, default: Date.now }
    });
    AuditLogSchema.index({ createdAt: -1 });
    NotificationSchema = new import_mongoose2.Schema({
      userId: { type: String, default: null },
      targetRole: { type: String, default: null },
      title: { type: String, required: true },
      content: { type: String, required: true },
      isRead: { type: Boolean, default: false },
      createdAt: { type: Date, default: Date.now }
    });
    NotificationSchema.index({ userId: 1, targetRole: 1, createdAt: -1 });
    User = import_mongoose2.default.models.User || import_mongoose2.default.model("User", UserSchema);
    Course = import_mongoose2.default.models.Course || import_mongoose2.default.model("Course", CourseSchema);
    Post = import_mongoose2.default.models.Post || import_mongoose2.default.model("Post", PostSchema);
    SiteSettings = import_mongoose2.default.models.SiteSettings || import_mongoose2.default.model("SiteSettings", SiteSettingsSchema);
    AccountRequest = import_mongoose2.default.models.AccountRequest || import_mongoose2.default.model("AccountRequest", AccountRequestSchema);
    LibraryDoc = import_mongoose2.default.models.LibraryDoc || import_mongoose2.default.model("LibraryDoc", LibraryDocSchema);
    MediaAsset = import_mongoose2.default.models.MediaAsset || import_mongoose2.default.model("MediaAsset", MediaAssetSchema);
    Comment = import_mongoose2.default.models.Comment || import_mongoose2.default.model("Comment", CommentSchema);
    FAQ = import_mongoose2.default.models.FAQ || import_mongoose2.default.model("FAQ", FAQSchema);
    Review = import_mongoose2.default.models.Review || import_mongoose2.default.model("Review", ReviewSchema);
    Qna = import_mongoose2.default.models.Qna || import_mongoose2.default.model("Qna", QnaSchema);
    Quiz = import_mongoose2.default.models.Quiz || import_mongoose2.default.model("Quiz", QuizSchema);
    QuizAttempt = import_mongoose2.default.models.QuizAttempt || import_mongoose2.default.model("QuizAttempt", QuizAttemptSchema);
    ApiToken = import_mongoose2.default.models.ApiToken || import_mongoose2.default.model("ApiToken", ApiTokenSchema);
    Category = import_mongoose2.default.models.Category || import_mongoose2.default.model("Category", CategorySchema);
    AuditLog = import_mongoose2.default.models.AuditLog || import_mongoose2.default.model("AuditLog", AuditLogSchema);
    Notification = import_mongoose2.default.models.Notification || import_mongoose2.default.model("Notification", NotificationSchema);
  }
});

// src/server/security.ts
function getSessionSecret() {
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
function isPasswordHashed(stored) {
  return typeof stored === "string" && stored.startsWith(SCRYPT_PREFIX);
}
function hashPassword(password) {
  const salt = import_node_crypto.default.randomBytes(16).toString("hex");
  const derived = import_node_crypto.default.scryptSync(password, salt, 64).toString("hex");
  return `${SCRYPT_PREFIX}${salt}$${derived}`;
}
function verifyPassword(password, storedHash) {
  if (!storedHash || typeof password !== "string") return false;
  if (storedHash.startsWith(SCRYPT_PREFIX)) {
    const parts = storedHash.slice(SCRYPT_PREFIX.length).split("$");
    if (parts.length !== 2) return false;
    const [salt, hashHex] = parts;
    if (!salt || !hashHex) return false;
    try {
      const derived = import_node_crypto.default.scryptSync(password, salt, 64);
      const storedBuf = Buffer.from(hashHex, "hex");
      if (derived.length !== storedBuf.length) return false;
      return import_node_crypto.default.timingSafeEqual(derived, storedBuf);
    } catch {
      return false;
    }
  }
  const a = Buffer.from(password, "utf8");
  const b = Buffer.from(storedHash, "utf8");
  if (a.length !== b.length) return false;
  return import_node_crypto.default.timingSafeEqual(a, b);
}
function hashToken(token) {
  return import_node_crypto.default.createHash("sha256").update(token).digest("hex");
}
function generateRandomPassword(length = 12) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$";
  const bytes = import_node_crypto.default.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}
function generateApiToken() {
  const secretPart = import_node_crypto.default.randomBytes(24).toString("base64url");
  const plain = `dfy_live_${secretPart}`;
  const hash = hashToken(plain);
  const prefix = plain.slice(0, 16);
  return { plain, hash, prefix };
}
function safeTimingEqual(a, b) {
  const bufA = Buffer.from(a || "", "utf8");
  const bufB = Buffer.from(b || "", "utf8");
  if (bufA.length !== bufB.length) return false;
  return import_node_crypto.default.timingSafeEqual(bufA, bufB);
}
function signSessionToken(userId, tokenVersion) {
  const now = Math.floor(Date.now() / 1e3);
  const payload = {
    sub: String(userId),
    ver: Number.isFinite(tokenVersion) ? tokenVersion : 0,
    iat: now,
    exp: now + SESSION_TTL_SECONDS
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = import_node_crypto.default.createHmac("sha256", getSessionSecret()).update(encodedPayload).digest("base64url");
  return `${encodedPayload}.${sig}`;
}
function verifySessionToken(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encodedPayload, sig] = parts;
  if (!encodedPayload || !sig) return null;
  const expectedSig = import_node_crypto.default.createHmac("sha256", getSessionSecret()).update(encodedPayload).digest("base64url");
  if (!safeTimingEqual(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
    if (!parsed || typeof parsed.sub !== "string" || typeof parsed.exp !== "number") {
      return null;
    }
    const now = Math.floor(Date.now() / 1e3);
    if (parsed.exp < now) return null;
    return parsed;
  } catch {
    return null;
  }
}
function parseCookies(cookieHeader) {
  const cookies = {};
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
function isHttpsRequest(req) {
  const proto = req.headers["x-forwarded-proto"];
  if (typeof proto === "string" && proto.split(",")[0].trim().toLowerCase() === "https") {
    return true;
  }
  return req.secure === true;
}
function setSessionCookie(req, res, token) {
  const https = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    `Max-Age=${SESSION_TTL_SECONDS}`
  ];
  if (https) {
    parts.push("SameSite=None", "Secure", "Partitioned");
  } else {
    parts.push("SameSite=Lax");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}
function clearSessionCookie(req, res) {
  const https = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "Max-Age=0",
    "Expires=Thu, 01 Jan 1970 00:00:00 GMT"
  ];
  if (https) {
    parts.push("SameSite=None", "Secure", "Partitioned");
  } else {
    parts.push("SameSite=Lax");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}
function assertString(val, maxLen = 2e3) {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}
function isValidEmail(email) {
  if (typeof email !== "string") return false;
  const trimmed = email.trim().toLowerCase();
  return trimmed.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}
function escapeRegex(input) {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function containsMongoOperators(value, depth = 0) {
  if (depth > 8 || value === null || value === void 0) return false;
  if (typeof value !== "object") return false;
  if (Array.isArray(value)) {
    return value.some((item) => containsMongoOperators(item, depth + 1));
  }
  for (const [k, v] of Object.entries(value)) {
    if (k.startsWith("$") || k.includes(".")) {
      return true;
    }
    if (containsMongoOperators(v, depth + 1)) {
      return true;
    }
  }
  return false;
}
function escapeHtml(str) {
  if (typeof str !== "string") return "";
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function sanitizeUrl(url, options = {}) {
  if (typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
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
function validateBase64Upload(dataUri) {
  if (typeof dataUri !== "string") {
    return { ok: false, error: "\u0641\u0631\u0645\u062A \u0641\u0627\u06CC\u0644 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A" };
  }
  const match = /^data:([a-zA-Z0-9.+\-\/]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUri.trim());
  if (!match) {
    return { ok: false, error: "\u0633\u0627\u062E\u062A\u0627\u0631 Base64 \u0641\u0627\u06CC\u0644 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A" };
  }
  const mimeType = match[1].toLowerCase();
  const base64Payload = match[2];
  const allowedMimeMap = {
    "image/png": { ext: "png", resourceType: "image", maxBytes: MAX_IMAGE_BYTES },
    "image/jpeg": { ext: "jpg", resourceType: "image", maxBytes: MAX_IMAGE_BYTES },
    "image/jpg": { ext: "jpg", resourceType: "image", maxBytes: MAX_IMAGE_BYTES },
    "image/gif": { ext: "gif", resourceType: "image", maxBytes: MAX_IMAGE_BYTES },
    "image/webp": { ext: "webp", resourceType: "image", maxBytes: MAX_IMAGE_BYTES },
    "application/pdf": { ext: "pdf", resourceType: "raw", maxBytes: MAX_VIDEO_OR_PDF_BYTES },
    "video/mp4": { ext: "mp4", resourceType: "video", maxBytes: MAX_VIDEO_OR_PDF_BYTES },
    "video/webm": { ext: "webm", resourceType: "video", maxBytes: MAX_VIDEO_OR_PDF_BYTES }
  };
  const rule = allowedMimeMap[mimeType];
  if (!rule) {
    return { ok: false, error: "\u0646\u0648\u0639 \u0641\u0627\u06CC\u0644 \u0645\u062C\u0627\u0632 \u0646\u06CC\u0633\u062A (\u0641\u0642\u0637 PNG, JPG, GIF, WEBP, PDF, MP4, WEBM \u0645\u062C\u0627\u0632 \u0627\u0633\u062A)" };
  }
  const estimatedBytes = Math.floor(base64Payload.length * 3 / 4);
  if (estimatedBytes > rule.maxBytes) {
    return { ok: false, error: `\u062D\u062C\u0645 \u0641\u0627\u06CC\u0644 \u0628\u06CC\u0634 \u0627\u0632 \u062D\u062F \u0645\u062C\u0627\u0632 (${Math.round(rule.maxBytes / (1024 * 1024))} \u0645\u06AF\u0627\u0628\u0627\u06CC\u062A) \u0627\u0633\u062A` };
  }
  const buffer = Buffer.from(base64Payload, "base64");
  if (buffer.length === 0 || buffer.length > rule.maxBytes) {
    return { ok: false, error: "\u0627\u0646\u062F\u0627\u0632\u0647 \u0648\u0627\u0642\u0639\u06CC \u0641\u0627\u06CC\u0644 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u06CC\u0627 \u0628\u06CC\u0634 \u0627\u0632 \u062D\u062F \u0645\u062C\u0627\u0632 \u0627\u0633\u062A" };
  }
  const sigMatches = () => {
    if (mimeType === "image/png") {
      return buffer.length >= 8 && buffer[0] === 137 && buffer[1] === 80 && buffer[2] === 78 && buffer[3] === 71;
    }
    if (mimeType === "image/jpeg" || mimeType === "image/jpg") {
      return buffer.length >= 3 && buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255;
    }
    if (mimeType === "image/gif") {
      const head = buffer.subarray(0, 6).toString("ascii");
      return head === "GIF87a" || head === "GIF89a";
    }
    if (mimeType === "image/webp") {
      return buffer.length >= 12 && buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP";
    }
    if (mimeType === "application/pdf") {
      return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
    }
    if (mimeType === "video/mp4") {
      return buffer.length >= 8 && buffer.subarray(4, 8).toString("ascii") === "ftyp";
    }
    if (mimeType === "video/webm") {
      return buffer.length >= 4 && buffer[0] === 26 && buffer[1] === 69 && buffer[2] === 223 && buffer[3] === 163;
    }
    return false;
  };
  if (!sigMatches()) {
    return { ok: false, error: "\u0627\u0645\u0636\u0627\u06CC \u0628\u0627\u06CC\u0646\u0631\u06CC \u0641\u0627\u06CC\u0644 \u0628\u0627 \u067E\u0633\u0648\u0646\u062F \u0627\u0639\u0644\u0627\u0645\u200C\u0634\u062F\u0647 \u0647\u0645\u200C\u062E\u0648\u0627\u0646\u06CC \u0646\u062F\u0627\u0631\u062F" };
  }
  return {
    ok: true,
    data: {
      mimeType,
      extension: rule.ext,
      buffer,
      resourceType: rule.resourceType
    }
  };
}
function createRateLimiter(options) {
  const hits = /* @__PURE__ */ new Map();
  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 5e3) {
      for (const [k, v] of hits.entries()) {
        if (v.resetAt <= now) hits.delete(k);
      }
    }
    const ip = (typeof req.headers["x-forwarded-for"] === "string" ? req.headers["x-forwarded-for"].split(",")[0].trim() : "") || req.ip || "unknown";
    const key = `${options.keyPrefix}:${ip}`;
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + options.windowMs });
      return next();
    }
    entry.count += 1;
    if (entry.count > options.max) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1e3));
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        success: false,
        error: "\u062A\u0639\u062F\u0627\u062F \u062F\u0631\u062E\u0648\u0627\u0633\u062A\u200C\u0647\u0627 \u0628\u06CC\u0634 \u0627\u0632 \u062D\u062F \u0645\u062C\u0627\u0632 \u0627\u0633\u062A. \u0644\u0637\u0641\u0627\u064B \u06A9\u0645\u06CC \u0628\u0639\u062F \u062F\u0648\u0628\u0627\u0631\u0647 \u062A\u0644\u0627\u0634 \u06A9\u0646\u06CC\u062F."
      });
    }
    return next();
  };
}
function getClientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) {
    return fwd.split(",")[0].trim();
  }
  return req.ip || "";
}
var import_node_crypto, SESSION_COOKIE_NAME, SESSION_TTL_SECONDS, PROCESS_FALLBACK_SECRET, warnedMissingSecret, SCRYPT_PREFIX, MAX_IMAGE_BYTES, MAX_VIDEO_OR_PDF_BYTES;
var init_security = __esm({
  "src/server/security.ts"() {
    import_node_crypto = __toESM(require("node:crypto"), 1);
    SESSION_COOKIE_NAME = "dentalfy_sid";
    SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;
    PROCESS_FALLBACK_SECRET = import_node_crypto.default.randomBytes(32).toString("hex");
    warnedMissingSecret = false;
    SCRYPT_PREFIX = "scrypt$";
    MAX_IMAGE_BYTES = 10 * 1024 * 1024;
    MAX_VIDEO_OR_PDF_BYTES = 20 * 1024 * 1024;
  }
});

// src/server/seo.ts
function getPublicBaseUrl(req) {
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
function normalizeTitleForDedupe(title) {
  return title.toLowerCase().replace(/[\u200c\u200f]/g, " ").replace(/ي/g, "\u06CC").replace(/ك/g, "\u06A9").replace(/[.,\/#!$%\^&\*;:{}=\-_`~()؟،؛«»"'\[\]]/g, " ").replace(/\s+/g, " ").trim();
}
function slugifyTitle(input, fallbackPrefix = "article") {
  const normalized = normalizeTitleForDedupe(input);
  let latinized = "";
  for (const ch of normalized) {
    if (FA_CHAR_MAP[ch] !== void 0) {
      latinized += FA_CHAR_MAP[ch];
    } else {
      latinized += ch;
    }
  }
  const slug = latinized.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 72).replace(/-+$/, "");
  if (slug.length >= 3) return slug;
  const hashSuffix = Math.abs(
    Array.from(normalized).reduce((acc, c) => acc * 31 + c.charCodeAt(0) | 0, 0)
  ).toString(36).slice(0, 6);
  return `${fallbackPrefix}-${hashSuffix || "post"}`;
}
function computeTokenSimilarity(a, b) {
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
function injectSeoIntoHtml(htmlTemplate, meta) {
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
    out = out.replace("</head>", `  <link rel="canonical" href="${cleanCanonical}" />
</head>`);
  }
  if (meta.keywords && meta.keywords.length > 0) {
    const kwTag = `<meta name="keywords" content="${escapeHtml(meta.keywords.join(", "))}" />`;
    out = out.replace("</head>", `  ${kwTag}
</head>`);
  }
  if (meta.jsonLd) {
    const safeJson = JSON.stringify(meta.jsonLd).replace(/</g, "\\u003c");
    out = out.replace(
      "</head>",
      `  <script type="application/ld+json">${safeJson}</script>
</head>`
    );
  }
  return out;
}
var DEFAULT_CANONICAL_ORIGIN, FA_CHAR_MAP;
var init_seo = __esm({
  "src/server/seo.ts"() {
    init_security();
    DEFAULT_CANONICAL_ORIGIN = "https://dentalfy.ir";
    FA_CHAR_MAP = {
      \u0627: "a",
      \u0622: "a",
      \u0623: "a",
      \u0625: "e",
      \u0628: "b",
      \u067E: "p",
      \u062A: "t",
      \u062B: "s",
      \u062C: "j",
      \u0686: "ch",
      \u062D: "h",
      \u062E: "kh",
      \u062F: "d",
      \u0630: "z",
      \u0631: "r",
      \u0632: "z",
      \u0698: "zh",
      \u0633: "s",
      \u0634: "sh",
      \u0635: "s",
      \u0636: "z",
      \u0637: "t",
      \u0638: "z",
      \u0639: "a",
      \u063A: "gh",
      \u0641: "f",
      \u0642: "gh",
      \u06A9: "k",
      \u0643: "k",
      \u06AF: "g",
      \u0644: "l",
      \u0645: "m",
      \u0646: "n",
      \u0648: "v",
      \u0647: "h",
      \u06CC: "y",
      \u064A: "y",
      \u0629: "h",
      \u0621: "",
      "\u06F0": "0",
      "\u06F1": "1",
      "\u06F2": "2",
      "\u06F3": "3",
      "\u06F4": "4",
      "\u06F5": "5",
      "\u06F6": "6",
      "\u06F7": "7",
      "\u06F8": "8",
      "\u06F9": "9",
      "\u0660": "0",
      "\u0661": "1",
      "\u0662": "2",
      "\u0663": "3",
      "\u0664": "4",
      "\u0665": "5",
      "\u0666": "6",
      "\u0667": "7",
      "\u0668": "8",
      "\u0669": "9"
    };
  }
});

// src/server/context.ts
var context_exports = {};
__export(context_exports, {
  CANDIDATE_GEMINI_MODELS: () => CANDIDATE_GEMINI_MODELS,
  createAuthMiddlewares: () => createAuthMiddlewares,
  ensureUniquePostSlug: () => ensureUniquePostSlug,
  extractBlockText: () => extractBlockText,
  extractPostFullText: () => extractPostFullText,
  generateWithFallbackModel: () => generateWithFallbackModel,
  hasPermission: () => hasPermission,
  normalizePersianText: () => normalizePersianText,
  normalizeTitleForDedupe: () => normalizeTitleForDedupe,
  recordAuditLog: () => recordAuditLog,
  sanitizePostContent: () => sanitizePostContent,
  sanitizePostReferences: () => sanitizePostReferences,
  sanitizeUser: () => sanitizeUser,
  sendEmailIfConfigured: () => sendEmailIfConfigured,
  syncSystemStats: () => syncSystemStats
});
async function generateWithFallbackModel(ai, generateParams) {
  let lastErr = null;
  for (const modelCandidate of CANDIDATE_GEMINI_MODELS) {
    try {
      const result = await ai.models.generateContent({
        ...generateParams,
        model: modelCandidate
      });
      if (result) return result;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error("\u0647\u06CC\u0686\u200C\u06A9\u062F\u0627\u0645 \u0627\u0632 \u0645\u062F\u0644\u200C\u0647\u0627\u06CC \u0647\u0648\u0634 \u0645\u0635\u0646\u0648\u0639\u06CC \u067E\u0627\u0633\u062E\u06AF\u0648 \u0646\u0628\u0648\u062F\u0646\u062F.");
}
function sanitizeUser(u) {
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
    createdAt: u.createdAt || void 0,
    resetPasswordRequested: Boolean(u.resetPasswordRequested),
    isSuspended: Boolean(u.isSuspended),
    isBot: Boolean(u.isBot)
  };
}
function hasPermission(user, perm) {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (!Array.isArray(user.permissions)) return false;
  return user.permissions.includes("all") || user.permissions.includes(perm);
}
function createAuthMiddlewares(ctx) {
  const attachAuthUser = async (req, _res, next) => {
    try {
      req.authUser = null;
      let token = "";
      const authHeader = req.headers.authorization;
      if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
        const raw = authHeader.slice(7).trim();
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
      let userRecord = null;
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
  const requireAuth = (req, res, next) => {
    if (!req.authUser) {
      return res.status(401).json({ success: false, error: "\u0627\u062D\u0631\u0627\u0632 \u0647\u0648\u06CC\u062A \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
    }
    return next();
  };
  const requireRole = (...roles) => {
    return (req, res, next) => {
      if (!req.authUser) {
        return res.status(401).json({ success: false, error: "\u0627\u062D\u0631\u0627\u0632 \u0647\u0648\u06CC\u062A \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
      }
      if (!roles.includes(req.authUser.role)) {
        return res.status(403).json({ success: false, error: "\u0634\u0645\u0627 \u0645\u062C\u0648\u0632 \u062F\u0633\u062A\u0631\u0633\u06CC \u0628\u0647 \u0627\u06CC\u0646 \u0628\u062E\u0634 \u0631\u0627 \u0646\u062F\u0627\u0631\u06CC\u062F" });
      }
      return next();
    };
  };
  const requirePermission = (...perms) => {
    return (req, res, next) => {
      if (!req.authUser) {
        return res.status(401).json({ success: false, error: "\u0627\u062D\u0631\u0627\u0632 \u0647\u0648\u06CC\u062A \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
      }
      if (req.authUser.role === "admin") return next();
      const allowed = perms.some((p) => hasPermission(req.authUser, p));
      if (!allowed) {
        return res.status(403).json({ success: false, error: "\u0633\u0637\u062D \u062F\u0633\u062A\u0631\u0633\u06CC \u0634\u0645\u0627 \u0628\u0631\u0627\u06CC \u0627\u06CC\u0646 \u0639\u0645\u0644\u06CC\u0627\u062A \u06A9\u0627\u0641\u06CC \u0646\u06CC\u0633\u062A" });
      }
      return next();
    };
  };
  return { attachAuthUser, requireAuth, requireRole, requirePermission };
}
function normalizePersianText(str) {
  if (!str) return "";
  return str.toLowerCase().replace(/[ً-ٟ]/g, "").replace(/ي/g, "\u06CC").replace(/ك/g, "\u06A9").replace(/ة/g, "\u0647").replace(/[\u200B-\u200D\uFEFF]/g, " ").trim();
}
function extractBlockText(block) {
  if (!block || !block.value) return "";
  const v = block.value;
  if (typeof v === "string") return v;
  if (typeof v === "object") {
    const parts = [];
    if (v.text) parts.push(String(v.text));
    if (v.caption) parts.push(String(v.caption));
    if (v.author) parts.push(String(v.author));
    if (v.title) parts.push(String(v.title));
    if (v.description) parts.push(String(v.description));
    if (v.question) parts.push(String(v.question));
    if (Array.isArray(v.items)) {
      parts.push(v.items.map((i) => typeof i === "string" ? i : JSON.stringify(i)).join(" "));
    }
    return parts.join(" ");
  }
  return String(v);
}
function extractPostFullText(post) {
  const parts = [];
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
function sanitizePostContent(content) {
  if (!Array.isArray(content)) return [];
  const allowedTypes = /* @__PURE__ */ new Set([
    "text",
    "heading",
    "image",
    "video",
    "pdf",
    "quote",
    "list",
    "divider",
    "html",
    "quiz",
    "code"
  ]);
  const cleaned = [];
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
          caption: typeof value.caption === "string" ? value.caption : ""
        };
      }
    } else if (bType === "pdf") {
      if (typeof value === "string") {
        value = sanitizeUrl(value, { allowDataPdf: true });
      } else if (value && typeof value === "object") {
        value = {
          ...value,
          url: sanitizeUrl(value.url, { allowDataPdf: true }),
          title: typeof value.title === "string" ? value.title : ""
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
function sanitizePostReferences(refs) {
  if (!Array.isArray(refs)) return [];
  return refs.map((r) => {
    if (typeof r === "string") {
      const trimmed = r.trim();
      return trimmed ? { title: trimmed, url: "", authors: "", year: "", source: "" } : null;
    }
    if (r && typeof r === "object" && typeof r.title === "string" && r.title.trim()) {
      const obj = r;
      return {
        title: obj.title.trim().slice(0, 300),
        url: sanitizeUrl(obj.url || ""),
        authors: typeof obj.authors === "string" ? obj.authors.trim().slice(0, 200) : "",
        year: typeof obj.year === "string" ? obj.year.trim().slice(0, 20) : "",
        source: typeof obj.source === "string" ? obj.source.trim().slice(0, 200) : "",
        doi: typeof obj.doi === "string" ? obj.doi.trim().slice(0, 120) : ""
      };
    }
    return null;
  }).filter(Boolean);
}
async function ensureUniquePostSlug(ctx, desiredSlugOrTitle, excludePostId) {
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
async function sendEmailIfConfigured(options) {
  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_PASS;
  if (!gmailUser || !gmailPass) {
    return { sent: false };
  }
  try {
    const transporter = import_nodemailer.default.createTransport({
      service: "gmail",
      auth: { user: gmailUser, pass: gmailPass }
    });
    await transporter.sendMail({
      from: `"\u0622\u06A9\u0627\u062F\u0645\u06CC \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC" <${gmailUser}>`,
      to: options.to,
      subject: options.subject,
      html: options.html
    });
    return { sent: true };
  } catch (err) {
    console.error("Email send failure:", err?.message || err);
    return { sent: false, error: err?.message || "Email failed" };
  }
}
async function recordAuditLog(ctx, req, action, target, details = "", explicitActorName) {
  const actorName = explicitActorName || req.authUser?.name || "\u0633\u0627\u0645\u0627\u0646\u0647 \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC";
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
        details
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
        createdAt: /* @__PURE__ */ new Date()
      });
      if (ctx.memoryDB.auditLogs.length > 500) {
        ctx.memoryDB.auditLogs.length = 500;
      }
    }
  } catch (err) {
    console.error("Audit log error:", err);
  }
}
async function syncSystemStats(ctx) {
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
            "stats.authorsCount": authorsCount
          }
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
var import_nodemailer, CANDIDATE_GEMINI_MODELS;
var init_context = __esm({
  "src/server/context.ts"() {
    import_nodemailer = __toESM(require("nodemailer"), 1);
    init_models();
    init_security();
    init_seo();
    CANDIDATE_GEMINI_MODELS = [
      "gemini-2.5-flash",
      "gemini-2.5-pro",
      "gemini-2.0-flash"
    ];
  }
});

// server.ts
var server_exports = {};
__export(server_exports, {
  default: () => handler,
  startServer: () => startServer
});
module.exports = __toCommonJS(server_exports);
var import_node_fs = __toESM(require("node:fs"), 1);
var import_node_path = __toESM(require("node:path"), 1);
var import_express = __toESM(require("express"), 1);
var import_mongoose4 = __toESM(require("mongoose"), 1);
var import_cloudinary2 = require("cloudinary");

// src/db/mongodb.ts
var import_mongoose = __toESM(require("mongoose"), 1);
var cached = global.mongoose || { conn: null, promise: null };
if (!global.mongoose) {
  global.mongoose = cached;
}
async function connectToDatabase() {
  const MONGODB_URI = process.env.MONGODB_URI || "";
  if (!MONGODB_URI) {
    console.warn("\u26A0\uFE0F MONGODB_URI is not defined in environment variables. Database connections will fail.");
    throw new Error("MONGODB_URI missing");
  }
  if (cached.conn) {
    return cached.conn;
  }
  if (!cached.promise) {
    import_mongoose.default.set("bufferCommands", false);
    const opts = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 5e3
    };
    cached.promise = import_mongoose.default.connect(MONGODB_URI, opts).then((mongooseInstance) => {
      console.log("\u{1F50C} Connected to MongoDB successfully (Pooled Connection).");
      return mongooseInstance;
    });
  }
  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }
  return cached.conn;
}

// server.ts
init_models();
init_security();
init_seo();

// src/server/seedData.ts
init_security();
init_seo();
var defaultCategories = [
  { name: "\u062A\u0631\u0645\u06CC\u0645\u06CC \u0648 \u0632\u06CC\u0628\u0627\u06CC\u06CC", parent: null, slug: "restorative-cosmetic" },
  { name: "\u06A9\u0627\u0645\u067E\u0648\u0632\u06CC\u062A \u0648\u0646\u06CC\u0631 \u0648 \u0644\u0627\u06CC\u0647\u200C\u06AF\u0630\u0627\u0631\u06CC", parent: "\u062A\u0631\u0645\u06CC\u0645\u06CC \u0648 \u0632\u06CC\u0628\u0627\u06CC\u06CC", slug: "composite-veneers" },
  { name: "\u0644\u0645\u06CC\u0646\u062A\u200C\u0647\u0627\u06CC \u0633\u0631\u0627\u0645\u06CC\u06A9\u06CC", parent: "\u062A\u0631\u0645\u06CC\u0645\u06CC \u0648 \u0632\u06CC\u0628\u0627\u06CC\u06CC", slug: "ceramic-veneers" },
  { name: "\u0628\u0644\u06CC\u0686\u06CC\u0646\u06AF \u0648 \u0633\u0641\u06CC\u062F \u06A9\u0631\u062F\u0646 \u062F\u0646\u062F\u0627\u0646", parent: "\u062A\u0631\u0645\u06CC\u0645\u06CC \u0648 \u0632\u06CC\u0628\u0627\u06CC\u06CC", slug: "tooth-bleaching" },
  { name: "\u0627\u0646\u062F\u0648\u062F\u0646\u062A\u06CC\u06A9\u0633 (\u062F\u0631\u0645\u0627\u0646 \u0631\u06CC\u0634\u0647)", parent: null, slug: "endodontics" },
  { name: "\u0641\u0627\u06CC\u0644\u06CC\u0646\u06AF \u0631\u0648\u062A\u0627\u0631\u06CC \u0648 \u0622\u0645\u0627\u062F\u0647\u200C\u0633\u0627\u0632\u06CC \u06A9\u0627\u0646\u0627\u0644", parent: "\u0627\u0646\u062F\u0648\u062F\u0646\u062A\u06CC\u06A9\u0633 (\u062F\u0631\u0645\u0627\u0646 \u0631\u06CC\u0634\u0647)", slug: "rotary-filing" },
  { name: "\u0627\u067E\u06A9\u0633 \u0644\u0648\u06A9\u06CC\u062A\u0648\u0631 \u0648 \u062A\u0639\u06CC\u06CC\u0646 \u0637\u0648\u0644 \u06A9\u0627\u0631\u06A9\u0631\u062F", parent: "\u0627\u0646\u062F\u0648\u062F\u0646\u062A\u06CC\u06A9\u0633 (\u062F\u0631\u0645\u0627\u0646 \u0631\u06CC\u0634\u0647)", slug: "working-length" },
  { name: "\u0627\u0648\u0628\u062A\u0648\u0631\u0627\u0633\u06CC\u0648\u0646 \u0648 \u067E\u0631\u06A9\u0631\u062F\u0646 \u06F3 \u0628\u0639\u062F\u06CC \u06A9\u0627\u0646\u0627\u0644", parent: "\u0627\u0646\u062F\u0648\u062F\u0646\u062A\u06CC\u06A9\u0633 (\u062F\u0631\u0645\u0627\u0646 \u0631\u06CC\u0634\u0647)", slug: "obturation" },
  { name: "\u062F\u0631\u0645\u0627\u0646 \u0645\u062C\u062F\u062F \u0627\u0646\u062F\u0648 (Re-Endo)", parent: "\u0627\u0646\u062F\u0648\u062F\u0646\u062A\u06CC\u06A9\u0633 (\u062F\u0631\u0645\u0627\u0646 \u0631\u06CC\u0634\u0647)", slug: "re-endo" },
  { name: "\u067E\u0631\u0648\u062A\u0632\u0647\u0627\u06CC \u062F\u0646\u062F\u0627\u0646\u06CC", parent: null, slug: "prosthodontics" },
  { name: "\u067E\u0631\u0648\u062A\u0632 \u062B\u0627\u0628\u062A \u0648 \u0631\u0648\u06A9\u0634 \u0633\u0631\u0627\u0645\u06CC\u06A9\u06CC", parent: "\u067E\u0631\u0648\u062A\u0632\u0647\u0627\u06CC \u062F\u0646\u062F\u0627\u0646\u06CC", slug: "fixed-prosthodontics" },
  { name: "\u067E\u0631\u0648\u062A\u0632 \u0645\u062A\u062D\u0631\u06A9 \u0648 \u067E\u0627\u0631\u0633\u06CC\u0644", parent: "\u067E\u0631\u0648\u062A\u0632\u0647\u0627\u06CC \u062F\u0646\u062F\u0627\u0646\u06CC", slug: "removable-prosthodontics" },
  { name: "\u067E\u0631\u0648\u062A\u0632\u0647\u0627\u06CC \u0645\u062A\u06A9\u06CC \u0628\u0631 \u0627\u06CC\u0645\u067E\u0644\u0646\u062A", parent: "\u067E\u0631\u0648\u062A\u0632\u0647\u0627\u06CC \u062F\u0646\u062F\u0627\u0646\u06CC", slug: "implant-prosthetics" },
  { name: "\u062C\u0631\u0627\u062D\u06CC \u0641\u06A9 \u0648 \u0635\u0648\u0631\u062A", parent: null, slug: "maxillofacial-surgery" },
  { name: "\u0627\u06CC\u0645\u067E\u0644\u0646\u062A\u0648\u0644\u0648\u0698\u06CC \u0648 \u06A9\u0627\u0634\u062A \u062F\u0646\u062F\u0627\u0646", parent: "\u062C\u0631\u0627\u062D\u06CC \u0641\u06A9 \u0648 \u0635\u0648\u0631\u062A", slug: "implantology" },
  { name: "\u062C\u0631\u0627\u062D\u06CC \u062F\u0646\u062F\u0627\u0646\u200C\u0647\u0627\u06CC \u0646\u0647\u0641\u062A\u0647 (\u0639\u0642\u0644)", parent: "\u062C\u0631\u0627\u062D\u06CC \u0641\u06A9 \u0648 \u0635\u0648\u0631\u062A", slug: "impacted-teeth-surgery" },
  { name: "\u067E\u06CC\u0648\u0646\u062F \u0627\u0633\u062A\u062E\u0648\u0627\u0646 \u0648 \u0633\u06CC\u0646\u0648\u0633 \u0644\u06CC\u0641\u062A", parent: "\u062C\u0631\u0627\u062D\u06CC \u0641\u06A9 \u0648 \u0635\u0648\u0631\u062A", slug: "bone-grafting" },
  { name: "\u067E\u0631\u06CC\u0648\u062F\u0646\u062A\u06CC\u06A9\u0633 (\u0628\u06CC\u0645\u0627\u0631\u06CC\u200C\u0647\u0627\u06CC \u0644\u062B\u0647)", parent: null, slug: "periodontics" },
  { name: "\u062C\u0631\u0645\u200C\u06AF\u06CC\u0631\u06CC \u0648 \u0627\u0633\u06A9\u06CC\u0644\u06CC\u0646\u06AF \u062A\u062E\u0635\u0635\u06CC", parent: "\u067E\u0631\u06CC\u0648\u062F\u0646\u062A\u06CC\u06A9\u0633 (\u0628\u06CC\u0645\u0627\u0631\u06CC\u200C\u0647\u0627\u06CC \u0644\u062B\u0647)", slug: "scaling-root-planing" },
  { name: "\u062C\u0631\u0627\u062D\u06CC \u0644\u062B\u0647 \u0648 \u0627\u0641\u0632\u0627\u06CC\u0634\u06CC \u0637\u0648\u0644 \u062A\u0627\u062C", parent: "\u067E\u0631\u06CC\u0648\u062F\u0646\u062A\u06CC\u06A9\u0633 (\u0628\u06CC\u0645\u0627\u0631\u06CC\u200C\u0647\u0627\u06CC \u0644\u062B\u0647)", slug: "crown-lengthening" },
  { name: "\u0627\u0631\u062A\u0648\u062F\u0646\u0633\u06CC", parent: null, slug: "orthodontics" },
  { name: "\u0627\u0631\u062A\u0648\u062F\u0646\u0633\u06CC \u062B\u0627\u0628\u062A \u0648 \u0633\u06CC\u0645\u200C\u06A9\u0634\u06CC", parent: "\u0627\u0631\u062A\u0648\u062F\u0646\u0633\u06CC", slug: "fixed-orthodontics" },
  { name: "\u0627\u0631\u062A\u0648\u062F\u0646\u0633\u06CC \u0634\u0641\u0627\u0641 \u0648 \u0627\u0644\u0627\u06CC\u0646\u0631\u0647\u0627", parent: "\u0627\u0631\u062A\u0648\u062F\u0646\u0633\u06CC", slug: "clear-aligners" },
  { name: "\u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC \u06A9\u0648\u062F\u06A9\u0627\u0646 (\u067E\u062F\u0648)", parent: null, slug: "pediatric-dentistry" },
  { name: "\u0641\u06CC\u0634\u0648\u0631 \u0633\u06CC\u0644\u0627\u0646\u062A \u0648 \u0641\u0644\u0648\u0631\u0627\u06CC\u062F\u062A\u0631\u0627\u067E\u06CC", parent: "\u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC \u06A9\u0648\u062F\u06A9\u0627\u0646 (\u067E\u062F\u0648)", slug: "fissure-sealant" },
  { name: "\u067E\u0627\u0644\u067E\u0648\u062A\u0648\u0645\u06CC \u0648 \u0631\u0648\u06A9\u0634\u200C\u0647\u0627\u06CC SSC", parent: "\u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC \u06A9\u0648\u062F\u06A9\u0627\u0646 (\u067E\u062F\u0648)", slug: "pulpotomy-ssc" },
  { name: "\u0628\u06CC\u0645\u0627\u0631\u06CC\u200C\u0647\u0627\u06CC \u062F\u0647\u0627\u0646 \u0648 \u067E\u0627\u062A\u0648\u0644\u0648\u0698\u06CC", parent: null, slug: "oral-medicine" },
  { name: "\u0636\u0627\u06CC\u0639\u0627\u062A \u062F\u0647\u0627\u0646\u06CC \u0648 \u0628\u06CC\u0648\u067E\u0633\u06CC", parent: "\u0628\u06CC\u0645\u0627\u0631\u06CC\u200C\u0647\u0627\u06CC \u062F\u0647\u0627\u0646 \u0648 \u067E\u0627\u062A\u0648\u0644\u0648\u0698\u06CC", slug: "oral-lesions" },
  { name: "\u0631\u0627\u062F\u06CC\u0648\u0644\u0648\u0698\u06CC \u062F\u0647\u0627\u0646 \u0648 \u0641\u06A9 (CBCT)", parent: null, slug: "oral-radiology" }
];
var defaultQuizzes = [
  {
    _id: "quiz-1",
    courseId: "mem-course-1",
    title: "\u0627\u0631\u0632\u06CC\u0627\u0628\u06CC \u0627\u0635\u0648\u0644 \u062A\u0631\u0627\u0634 \u0644\u0645\u06CC\u0646\u062A \u0648 \u0627\u062F\u0647\u0632\u06CC\u0648",
    isAvailable: true,
    passingPercentage: 70,
    questions: [
      {
        questionText: "\u0639\u0645\u0642 \u062A\u0631\u0627\u0634 \u0627\u0633\u062A\u0627\u0646\u062F\u0627\u0631\u062F \u0628\u0631\u0627\u06CC \u0644\u0645\u06CC\u0646\u062A\u200C\u0647\u0627\u06CC \u0633\u0631\u0627\u0645\u06CC\u06A9\u06CC \u0645\u062D\u0627\u0641\u0638\u0647\u200C\u06A9\u0627\u0631\u0627\u0646\u0647 \u0686\u0642\u062F\u0631 \u0627\u0633\u062A\u061F",
        options: ["\u06F0.\u06F3 \u062A\u0627 \u06F0.\u06F5 \u0645\u06CC\u0644\u06CC\u200C\u0645\u062A\u0631", "\u06F1.\u06F0 \u062A\u0627 \u06F1.\u06F5 \u0645\u06CC\u0644\u06CC\u200C\u0645\u062A\u0631", "\u06F2.\u06F0 \u0645\u06CC\u0644\u06CC\u200C\u0645\u062A\u0631", "\u0628\u062F\u0648\u0646 \u0646\u06CC\u0627\u0632 \u0628\u0647 \u062A\u0631\u0627\u0634"],
        correctAnswerIndex: 0,
        explanation: "\u062A\u0631\u0627\u0634 \u0645\u062D\u0627\u0641\u0638\u0647\u200C\u06A9\u0627\u0631\u0627\u0646\u0647 \u06F0.\u06F3 \u062A\u0627 \u06F0.\u06F5 \u0645\u06CC\u0644\u06CC\u200C\u0645\u062A\u0631\u06CC \u062F\u0631 \u0646\u0627\u062D\u06CC\u0647 \u0633\u0631\u0648\u06CC\u06A9\u0627\u0644 \u0648 \u0645\u06CC\u0627\u0646\u06CC \u0627\u062C\u0627\u0632\u0647 \u0645\u06CC\u200C\u062F\u0647\u062F \u0628\u0627\u0646\u062F\u06CC\u0646\u06AF \u0639\u0645\u062F\u062A\u0627\u064B \u0631\u0648\u06CC \u0645\u06CC\u0646\u0627\u06CC \u0633\u0627\u0644\u0645 \u0627\u0646\u062C\u0627\u0645 \u0634\u0648\u062F."
      },
      {
        questionText: "\u0647\u062F\u0641 \u0627\u0635\u0644\u06CC \u0627\u0632 \u0628\u0647 \u06A9\u0627\u0631 \u0628\u0631\u062F\u0646 \u0646\u062E \u0632\u06CC\u0631 \u0644\u062B\u0647\u200C\u0627\u06CC \u0686\u06CC\u0633\u062A\u061F",
        options: ["\u06A9\u0627\u0647\u0634 \u062E\u0648\u0646\u0631\u06CC\u0632\u06CC \u0644\u062B\u0647", "\u0639\u0642\u0628 \u0632\u062F\u0646 \u0644\u062B\u0647 \u0628\u0631\u0627\u06CC \u062B\u0628\u062A \u062F\u0642\u06CC\u0642 \u062E\u0637 \u062A\u0631\u0627\u0634 \u0644\u0628\u0647\u200C\u0627\u06CC", "\u0632\u06CC\u0628\u0627\u0633\u0627\u0632\u06CC \u062F\u0646\u062F\u0627\u0646", "\u0634\u0633\u062A\u0634\u0648\u06CC \u0634\u06CC\u0627\u0631 \u0644\u062B\u0647\u200C\u0627\u06CC"],
        correctAnswerIndex: 1,
        explanation: "\u06A9\u0646\u0627\u0631 \u0632\u062F\u0646 \u0645\u0644\u0627\u06CC\u0645 \u0644\u062B\u0647 \u0622\u0632\u0627\u062F \u0628\u0627 \u0646\u062E \u0632\u06CC\u0631\u0644\u062B\u0647\u200C\u0627\u06CC \u0628\u0627\u0639\u062B \u062B\u0628\u062A \u0648\u0627\u0636\u062D \u0645\u0627\u0631\u062C\u06CC\u0646 \u062A\u0631\u0627\u0634 \u062F\u0631 \u0642\u0627\u0644\u0628\u200C\u06AF\u06CC\u0631\u06CC \u06CC\u0627 \u0627\u0633\u06A9\u0646 \u062F\u06CC\u062C\u06CC\u062A\u0627\u0644 \u0645\u06CC\u200C\u0634\u0648\u062F."
      }
    ],
    createdAt: /* @__PURE__ */ new Date()
  },
  {
    _id: "quiz-2",
    courseId: "mem-course-2",
    title: "\u0627\u0631\u0632\u06CC\u0627\u0628\u06CC \u0641\u0627\u06CC\u0644\u06CC\u0646\u06AF \u0631\u0648\u062A\u0627\u0631\u06CC \u0648 \u0634\u0633\u062A\u0634\u0648\u06CC \u06A9\u0627\u0646\u0627\u0644",
    isAvailable: true,
    passingPercentage: 70,
    questions: [
      {
        questionText: "\u06A9\u062F\u0627\u0645 \u06CC\u06A9 \u0627\u0632 \u0645\u0648\u0627\u0631\u062F \u0632\u06CC\u0631 \u062E\u0637\u0631 \u0634\u06A9\u0633\u062A\u06AF\u06CC \u0641\u0627\u06CC\u0644 \u0631\u0648\u062A\u0627\u0631\u06CC \u062F\u0631 \u06A9\u0627\u0646\u0627\u0644\u200C\u0647\u0627\u06CC \u0628\u0627 \u0627\u0646\u062D\u0646\u0627\u06CC \u0634\u062F\u06CC\u062F \u0631\u0627 \u0627\u0641\u0632\u0627\u06CC\u0634 \u0645\u06CC\u200C\u062F\u0647\u062F\u061F",
        options: ["\u06A9\u0627\u0631\u0628\u0631\u062F \u0644\u0648\u0628\u0631\u06CC\u06A9\u0627\u0646\u062A \u06CC\u0627 \u0698\u0644 EDTA", "\u0627\u0639\u0645\u0627\u0644 \u062A\u0648\u0631\u06A9 \u0628\u0627\u0644\u0627 \u0648 \u0639\u062F\u0645 \u06A9\u0646\u062A\u0631\u0644 \u0633\u0631\u0639\u062A \u0641\u0627\u06CC\u0644 \u0631\u0648\u062A\u0627\u0631\u06CC", "\u06A9\u0627\u0631\u0628\u0631\u062F \u0645\u062A\u0646\u0627\u0648\u0628 \u0634\u0633\u062A\u0634\u0648\u06CC \u06A9\u0627\u0646\u0627\u0644", "\u062D\u0631\u06A9\u062A \u0645\u0644\u0627\u06CC\u0645 \u0628\u0627\u0644\u0627 \u0628\u0647 \u067E\u0627\u06CC\u06CC\u0646 \u0641\u0627\u06CC\u0644"],
        correctAnswerIndex: 1,
        explanation: "\u062A\u0648\u0631\u06A9 \u0628\u06CC\u0634 \u0627\u0632 \u062D\u062F \u0645\u062C\u0627\u0632 \u0648 \u0633\u0631\u0639\u062A \u06A9\u0646\u062A\u0631\u0644\u200C\u0646\u0634\u062F\u0647 \u0645\u0648\u062C\u0628 \u0627\u0641\u0632\u0627\u06CC\u0634 \u062A\u0646\u0634 \u067E\u06CC\u0686\u0634\u06CC \u0648 \u0634\u06A9\u0633\u062A \u0641\u0627\u06CC\u0644 \u062F\u0631 \u06A9\u0627\u0646\u0627\u0644\u200C\u0647\u0627\u06CC \u0645\u0646\u062D\u0646\u06CC \u0645\u06CC\u200C\u0634\u0648\u062F."
      },
      {
        questionText: "\u0645\u062D\u0644\u0648\u0644 \u0627\u0633\u062A\u0627\u0646\u062F\u0627\u0631\u062F \u0628\u0631\u0627\u06CC \u0634\u0633\u062A\u0634\u0648 \u0648 \u067E\u0627\u06A9\u0633\u0627\u0632\u06CC \u0628\u06CC\u0648\u0634\u06CC\u0645\u06CC\u0627\u06CC\u06CC \u06A9\u0627\u0646\u0627\u0644 \u0631\u06CC\u0634\u0647 \u0686\u06CC\u0633\u062A\u061F",
        options: ["\u0646\u0631\u0645\u0627\u0644 \u0633\u0627\u0644\u06CC\u0646", "\u0633\u062F\u06CC\u0645 \u0647\u06CC\u067E\u0648\u06A9\u0644\u0631\u06CC\u062A (NaOCl)", "\u0627\u0644\u06A9\u0644 \u06F9\u06F6 \u062F\u0631\u0635\u062F", "\u0622\u0628 \u0645\u0642\u0637\u0631"],
        correctAnswerIndex: 1,
        explanation: "\u0633\u062F\u06CC\u0645 \u0647\u06CC\u067E\u0648\u06A9\u0644\u0631\u06CC\u062A \u0628\u0627 \u062E\u0627\u0635\u06CC\u062A \u062D\u0644\u0627\u0644\u06CC\u062A \u0628\u0627\u0641\u062A \u0622\u0644\u06CC \u0648 \u0627\u062B\u0631 \u0636\u062F\u0628\u0627\u06A9\u062A\u0631\u06CC\u0627\u06CC\u06CC \u06AF\u0633\u062A\u0631\u062F\u0647\u060C \u0634\u0633\u062A\u0634\u0648\u062F\u0647\u0646\u062F\u0647 \u0627\u0635\u0644\u06CC \u062F\u0631\u0645\u0627\u0646 \u0631\u06CC\u0634\u0647 \u0627\u0633\u062A."
      }
    ],
    createdAt: /* @__PURE__ */ new Date()
  }
];
var defaultCourses = [
  {
    _id: "mem-course-1",
    title: "\u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC \u062A\u0631\u0645\u06CC\u0645\u06CC \u0648 \u0632\u06CC\u0628\u0627\u06CC\u06CC",
    description: "\u0622\u0645\u0648\u0632\u0634 \u0627\u0635\u0648\u0644 \u062A\u0631\u0627\u0634\u060C \u0627\u062F\u0647\u0632\u06CC\u0648\u060C \u0644\u0645\u06CC\u0646\u062A\u200C\u0647\u0627\u06CC \u0633\u0631\u0627\u0645\u06CC\u06A9\u06CC \u0648 \u06A9\u0627\u0645\u067E\u0648\u0632\u06CC\u062A \u0648\u0646\u06CC\u0631\u0647\u0627",
    status: "published",
    visibility: "public",
    thumbnail: "/images/course-restorative.jpg",
    instructorName: "\u062F\u06A9\u062A\u0631 \u0632\u0647\u0631\u0627 \u06A9\u0631\u06CC\u0645\u06CC",
    category: "\u062A\u0631\u0645\u06CC\u0645\u06CC \u0648 \u0632\u06CC\u0628\u0627\u06CC\u06CC",
    objectives: [
      "\u062A\u0633\u0644\u0637 \u0628\u0631 \u067E\u0631\u0648\u062A\u06A9\u0644 \u062A\u0631\u0627\u0634 \u0645\u062D\u0627\u0641\u0638\u0647\u200C\u06A9\u0627\u0631\u0627\u0646\u0647 \u062F\u0627\u062E\u0644 \u0645\u06CC\u0646\u0627",
      "\u0627\u0646\u062A\u062E\u0627\u0628 \u0635\u062D\u06CC\u062D \u0633\u06CC\u0633\u062A\u0645\u200C\u0647\u0627\u06CC \u0627\u062F\u0647\u0632\u06CC\u0648 \u0648 \u0633\u0645\u0646\u062A\u200C\u0647\u0627\u06CC \u0631\u0632\u06CC\u0646\u06CC",
      "\u0627\u062C\u0631\u0627\u06CC \u0644\u0627\u06CC\u0647\u200C\u06AF\u0630\u0627\u0631\u06CC \u0646\u0627\u062A\u0648\u0631\u0627\u0644\u06CC\u0633\u062A\u06CC\u06A9 \u06A9\u0627\u0645\u067E\u0648\u0632\u06CC\u062A \u0642\u062F\u0627\u0645\u06CC"
    ],
    chapters: [
      {
        id: "ch-1-1",
        title: "\u0641\u0635\u0644 \u0627\u0648\u0644: \u0627\u0635\u0648\u0644 \u0628\u0627\u0646\u062F\u06CC\u0646\u06AF \u0648 \u0622\u0645\u0627\u062F\u0647 \u0633\u0627\u0632\u06CC \u0644\u0645\u06CC\u0646\u062A",
        description: "\u0628\u0631\u0631\u0633\u06CC \u062A\u0631\u0627\u0634 \u0645\u06CC\u0646\u0627\u06CC\u06CC \u0648 \u067E\u0631\u0648\u062A\u06A9\u0644 \u0633\u0645\u0646\u062A\u06CC\u0634\u0646 \u0646\u0648\u0631\u06CC",
        lessonPostIds: ["mem-post-1"]
      },
      {
        id: "ch-1-2",
        title: "\u0641\u0635\u0644 \u062F\u0648\u0645: \u0644\u0627\u06CC\u0647\u200C\u06AF\u0630\u0627\u0631\u06CC \u0646\u0627\u062A\u0648\u0631\u0627\u0644\u06CC\u0633\u062A\u06CC\u06A9 \u06A9\u0627\u0645\u067E\u0648\u0632\u06CC\u062A",
        description: "\u0622\u0646\u0627\u062A\u0648\u0645\u06CC \u0645\u0627\u0645\u0644\u0648\u0646\u200C\u0647\u0627 \u0648 \u0627\u067E\u062A\u06CC\u06A9 \u0639\u0627\u062C \u0648 \u0645\u06CC\u0646\u0627",
        lessonPostIds: ["mem-post-4"]
      }
    ],
    syllabus: [
      "\u0645\u0641\u0627\u0647\u06CC\u0645 \u0686\u0633\u0628\u0646\u062F\u06AF\u06CC \u0648 \u0633\u06CC\u0633\u062A\u0645\u200C\u0647\u0627\u06CC \u0627\u062F\u0647\u0632\u06CC\u0648 \u0646\u0633\u0644 \u062C\u062F\u06CC\u062F",
      "\u0627\u0635\u0648\u0644 \u062A\u0631\u0627\u0634 \u0644\u0645\u06CC\u0646\u062A \u062F\u0646\u062F\u0627\u0646 \u0648 \u0622\u0646\u0627\u0644\u06CC\u0632 \u0644\u0628\u062E\u0646\u062F",
      "\u062A\u06A9\u0646\u06CC\u06A9\u200C\u0647\u0627\u06CC \u0644\u0627\u06CC\u0647\u200C\u06AF\u0630\u0627\u0631\u06CC \u0646\u0627\u062A\u0648\u0631\u0627\u0644\u06CC\u0633\u062A\u06CC\u06A9 \u06A9\u0627\u0645\u067E\u0648\u0632\u06CC\u062A",
      "\u067E\u0644\u06CC\u0645\u0631\u06CC\u0632\u0627\u0633\u06CC\u0648\u0646\u060C \u0644\u0627\u06CC\u062A \u06A9\u06CC\u0648\u0631 \u0648 \u0641\u06CC\u0646\u06CC\u0634\u06CC\u0646\u06AF/\u067E\u0648\u0644\u06CC\u0634\u06CC\u0646\u06AF"
    ],
    createdAt: /* @__PURE__ */ new Date()
  },
  {
    _id: "mem-course-2",
    title: "\u062F\u0631\u0645\u0627\u0646\u200C\u0647\u0627\u06CC \u0627\u0646\u062F\u0648\u062F\u0646\u062A\u06CC\u06A9\u0633 \u062A\u062E\u0635\u0635\u06CC",
    description: "\u0641\u0627\u06CC\u0644\u06CC\u0646\u06AF \u0631\u0648\u062A\u0627\u0631\u06CC\u060C \u067E\u0627\u06A9\u0633\u0627\u0632\u06CC \u06A9\u0627\u0646\u0627\u0644 \u0648 \u0645\u062A\u062F\u0647\u0627\u06CC \u0646\u0648\u06CC\u0646 \u0627\u0648\u0628\u062A\u0648\u0631\u0627\u0633\u06CC\u0648\u0646",
    status: "published",
    visibility: "public",
    thumbnail: "/images/course-endodontics.jpg",
    instructorName: "\u062F\u06A9\u062A\u0631 \u0627\u062D\u0633\u0627\u0646 \u0631\u0627\u062F",
    category: "\u0627\u0646\u062F\u0648\u062F\u0646\u062A\u06CC\u06A9\u0633 (\u062F\u0631\u0645\u0627\u0646 \u0631\u06CC\u0634\u0647)",
    objectives: [
      "\u0645\u062F\u06CC\u0631\u06CC\u062A \u0645\u0633\u06CC\u0631 \u062F\u0633\u062A\u0631\u0633\u06CC \u0645\u0633\u062A\u0642\u06CC\u0645 \u0648 \u06CC\u0627\u0641\u062A\u0646 \u06A9\u0627\u0646\u0627\u0644\u200C\u0647\u0627\u06CC \u0627\u0636\u0627\u0641\u06CC",
      "\u067E\u06CC\u0634\u06AF\u06CC\u0631\u06CC \u0627\u0632 \u0634\u06A9\u0633\u062A \u0641\u0627\u06CC\u0644 \u0631\u0648\u062A\u0627\u0631\u06CC \u062F\u0631 \u06A9\u0627\u0646\u0627\u0644\u200C\u0647\u0627\u06CC \u0645\u0646\u062D\u0646\u06CC",
      "\u0627\u062C\u0631\u0627\u06CC \u0635\u062D\u06CC\u062D \u0634\u0633\u062A\u0634\u0648 \u0648 \u0641\u0639\u0627\u0644\u200C\u0633\u0627\u0632\u06CC \u0647\u06CC\u062F\u0631\u0648\u062F\u06CC\u0646\u0627\u0645\u06CC\u06A9"
    ],
    chapters: [
      {
        id: "ch-2-1",
        title: "\u0641\u0635\u0644 \u0627\u0648\u0644: \u0628\u06CC\u0648\u0645\u06A9\u0627\u0646\u06CC\u06A9 \u0648 \u0641\u0627\u06CC\u0644\u06CC\u0646\u06AF \u0631\u0648\u062A\u0627\u0631\u06CC \u06A9\u0627\u0646\u0627\u0644 \u0645\u0646\u062D\u0646\u06CC",
        description: "\u06AF\u0644\u0627\u06CC\u062F \u067E\u062B \u0648 \u0634\u0633\u062A\u0634\u0648\u06CC \u0641\u0639\u0627\u0644 \u06A9\u0627\u0646\u0627\u0644",
        lessonPostIds: ["mem-post-2"]
      }
    ],
    syllabus: [
      "\u0645\u062A\u062F\u0647\u0627\u06CC \u062F\u0633\u062A\u0631\u0633\u06CC \u0628\u0647 \u0627\u062A\u0627\u0642 \u067E\u0627\u0644\u067E \u0648 \u067E\u06CC\u062F\u0627 \u06A9\u0631\u062F\u0646 \u06A9\u0627\u0646\u0627\u0644\u200C\u0647\u0627\u06CC \u0627\u0636\u0627\u0641\u06CC (MB2)",
      "\u06A9\u0627\u0631 \u0628\u0627 \u0633\u06CC\u0633\u062A\u0645\u200C\u0647\u0627\u06CC \u0641\u0627\u06CC\u0644 \u0631\u0648\u062A\u0627\u0631\u06CC \u0646\u06CC\u06A9\u0644 \u062A\u06CC\u062A\u0627\u0646\u06CC\u0648\u0645",
      "\u0634\u0633\u062A\u0634\u0648\u06CC \u06A9\u0627\u0646\u0627\u0644 \u0628\u0627 \u0647\u06CC\u067E\u0648\u06A9\u0644\u0631\u06CC\u062A \u0648 \u0641\u0639\u0627\u0644\u200C\u0633\u0627\u0632\u06CC \u0627\u0644\u062A\u0631\u0627\u0633\u0648\u0646\u06CC\u06A9",
      "\u0627\u0648\u0628\u062A\u0648\u0631\u0627\u0633\u06CC\u0648\u0646 \u06AF\u0631\u0645 \u0648 \u067E\u0631\u06A9\u0631\u062F\u0646 \u06F3 \u0628\u0639\u062F\u06CC \u06A9\u0627\u0646\u0627\u0644 \u0631\u06CC\u0634\u0647"
    ],
    createdAt: /* @__PURE__ */ new Date()
  },
  {
    _id: "mem-course-3",
    title: "\u0627\u0631\u062A\u0648\u062F\u0646\u0633\u06CC \u062B\u0627\u0628\u062A \u0648 \u0645\u062A\u062D\u0631\u06A9",
    description: "\u0628\u06CC\u0648\u0645\u06A9\u0627\u0646\u06CC\u06A9 \u062D\u0631\u06A9\u062A \u062F\u0646\u062F\u0627\u0646\u060C \u0622\u0646\u0627\u0644\u06CC\u0632 \u0633\u0641\u0627\u0644\u0648\u0645\u062A\u0631\u06CC \u0648 \u0627\u067E\u0644\u0627\u06CC\u0646\u0633\u200C\u0647\u0627\u06CC \u062F\u0646\u062F\u0627\u0646\u06CC",
    status: "published",
    visibility: "public",
    thumbnail: "/images/hero-academy.jpg",
    instructorName: "\u062A\u062D\u0631\u06CC\u0631\u06CC\u0647 \u0639\u0644\u0645\u06CC \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC",
    category: "\u0627\u0631\u062A\u0648\u062F\u0646\u0633\u06CC",
    objectives: [
      "\u062A\u0641\u0633\u06CC\u0631 \u0644\u0646\u062F\u0645\u0627\u0631\u06A9\u200C\u0647\u0627\u06CC \u0627\u0635\u0644\u06CC \u0633\u0641\u0627\u0644\u0648\u0645\u062A\u0631\u06CC \u0644\u062A\u0631\u0627\u0644",
      "\u062F\u0631\u06A9 \u0633\u06CC\u0633\u062A\u0645\u200C\u0647\u0627\u06CC \u0646\u06CC\u0631\u0648 \u0648 \u0645\u0645\u0627\u0646 \u062F\u0631 \u062D\u0631\u06A9\u062A \u062F\u0646\u062F\u0627\u0646\u06CC",
      "\u0622\u0634\u0646\u0627\u06CC\u06CC \u0628\u0627 \u06A9\u0627\u0631\u0628\u0631\u062F \u0628\u0627\u0644\u06CC\u0646\u06CC \u0627\u0644\u0627\u06CC\u0646\u0631\u0647\u0627\u06CC \u0634\u0641\u0627\u0641"
    ],
    chapters: [],
    syllabus: [
      "\u0622\u0646\u0627\u0644\u06CC\u0632 \u0631\u0627\u062F\u06CC\u0648\u06AF\u0631\u0627\u0641\u06CC \u0633\u0641\u0627\u0644\u0648\u0645\u062A\u0631\u06CC \u0648 \u062A\u0631\u06CC\u0633\u06CC\u0646\u06AF \u062F\u06CC\u062C\u06CC\u062A\u0627\u0644",
      "\u0628\u06CC\u0648\u0645\u06A9\u0627\u0646\u06CC\u06A9 \u0633\u06CC\u0633\u062A\u0645\u200C\u0647\u0627\u06CC \u0633\u06CC\u0645 \u0648 \u0628\u0631\u0627\u06A9\u062A \u0627\u0631\u062A\u0648\u062F\u0646\u0633\u06CC",
      "\u0627\u0644\u0627\u06CC\u0646\u0631\u0647\u0627\u06CC \u0634\u0641\u0627\u0641 \u0648 \u062F\u0631\u0645\u0627\u0646\u200C\u0647\u0627\u06CC \u06A9\u0645\u200C\u062A\u0647\u0627\u062C\u0645\u06CC",
      "\u062F\u0633\u062A\u06AF\u0627\u0647\u200C\u0647\u0627\u06CC \u0645\u062A\u062D\u0631\u06A9\u060C \u0641\u0648\u0646\u06A9\u0633\u06CC\u0648\u0646\u0627\u0644 \u0648 \u0646\u06AF\u0647\u200C\u062F\u0627\u0631\u0646\u062F\u0647\u200C\u0647\u0627 (Retainers)"
    ],
    createdAt: /* @__PURE__ */ new Date()
  },
  {
    _id: "mem-course-4",
    title: "\u067E\u0631\u0648\u062A\u0632\u0647\u0627\u06CC \u062B\u0627\u0628\u062A \u0648 \u0631\u0648\u06A9\u0634\u200C\u0647\u0627\u06CC \u0633\u0631\u0627\u0645\u06CC\u06A9\u06CC",
    description: "\u0627\u0635\u0648\u0644 \u062A\u0631\u0627\u0634 \u067E\u0627\u06CC\u0647 \u062F\u0646\u062F\u0627\u0646\u060C \u0642\u0627\u0644\u0628\u200C\u06AF\u06CC\u0631\u06CC \u062F\u06CC\u062C\u06CC\u062A\u0627\u0644 \u0648 \u0627\u062A\u0635\u0627\u0644 \u0633\u0645\u0646\u062A \u0631\u0632\u06CC\u0646\u06CC",
    status: "published",
    visibility: "public",
    thumbnail: "/images/course-restorative.jpg",
    instructorName: "\u062F\u06A9\u062A\u0631 \u0632\u0647\u0631\u0627 \u06A9\u0631\u06CC\u0645\u06CC",
    category: "\u067E\u0631\u0648\u062A\u0632\u0647\u0627\u06CC \u062F\u0646\u062F\u0627\u0646\u06CC",
    objectives: [
      "\u0637\u0631\u0627\u062D\u06CC \u062E\u0637 \u062A\u0631\u0627\u0634 \u0627\u0633\u062A\u0627\u0646\u062F\u0627\u0631\u062F \u0628\u0631\u0627\u06CC \u0631\u0648\u06A9\u0634\u200C\u0647\u0627\u06CC \u062A\u0645\u0627\u0645\u200C\u0633\u0631\u0627\u0645\u06CC\u06A9",
      "\u0627\u0646\u062A\u062E\u0627\u0628 \u0628\u06CC\u0646 \u0633\u0645\u0646\u062A\u200C\u0647\u0627\u06CC \u0631\u0632\u06CC\u0646\u06CC \u0648 \u0633\u0644\u0641\u200C\u0627\u062F\u0647\u0632\u06CC\u0648",
      "\u0642\u0627\u0644\u0628\u200C\u06AF\u06CC\u0631\u06CC \u062F\u0642\u06CC\u0642 \u0633\u0627\u0628\u200C\u062C\u06CC\u0646\u062C\u06CC\u0648\u0627\u0644"
    ],
    chapters: [],
    syllabus: [
      "\u0627\u0635\u0648\u0644 \u0647\u0646\u062F\u0633\u06CC \u062A\u0631\u0627\u0634 \u062F\u0646\u062F\u0627\u0646 \u0628\u0631\u0627\u06CC \u0631\u0648\u06A9\u0634\u200C\u0647\u0627\u06CC \u062A\u0645\u0627\u0645\u200C\u0633\u0631\u0627\u0645\u06CC\u06A9 (Zirconia & E.max)",
      "\u062A\u06A9\u0646\u06CC\u06A9\u200C\u0647\u0627\u06CC \u0646\u062E \u0632\u06CC\u0631\u0644\u062B\u0647\u200C\u0627\u06CC \u0648 \u0642\u0627\u0644\u0628\u200C\u06AF\u06CC\u0631\u06CC \u062F\u0642\u06CC\u0642",
      "\u067E\u0631\u0648\u062A\u0632\u0647\u0627\u06CC \u0645\u062A\u06A9\u06CC \u0628\u0631 \u0627\u06CC\u0645\u067E\u0644\u0646\u062A \u0648 \u0627\u0628\u0627\u062A\u0645\u0646\u062A\u200C\u0647\u0627\u06CC \u0627\u062E\u062A\u0635\u0627\u0635\u06CC",
      "\u067E\u0631\u0648\u062A\u0632\u0647\u0627\u06CC \u0645\u062A\u062D\u0631\u06A9 \u067E\u0627\u0631\u0633\u06CC\u0644 \u0648 \u0622\u062A\u0686\u0645\u0646\u062A\u200C\u0647\u0627\u06CC \u06A9\u0644\u06CC\u0646\u06CC\u06A9\u06CC"
    ],
    createdAt: /* @__PURE__ */ new Date()
  },
  {
    _id: "mem-course-5",
    title: "\u062C\u0631\u0627\u062D\u06CC \u0641\u06A9\u060C \u0635\u0648\u0631\u062A \u0648 \u0627\u06CC\u0645\u067E\u0644\u0646\u062A\u0648\u0644\u0648\u0698\u06CC",
    description: "\u0627\u0635\u0648\u0644 \u062C\u0631\u0627\u062D\u06CC \u0646\u0647\u0641\u062A\u0647\u060C \u0642\u0631\u0627\u0631\u062F\u0647\u06CC \u0627\u06CC\u0645\u067E\u0644\u0646\u062A \u0648 \u067E\u06CC\u0648\u0646\u062F \u0627\u0633\u062A\u062E\u0648\u0627\u0646 \u0633\u06CC\u0646\u0648\u0633",
    status: "published",
    visibility: "public",
    thumbnail: "/images/hero-academy.jpg",
    instructorName: "\u062F\u06A9\u062A\u0631 \u0633\u0627\u0631\u0627 \u0645\u0639\u062A\u0645\u062F\u06CC",
    category: "\u062C\u0631\u0627\u062D\u06CC \u0641\u06A9 \u0648 \u0635\u0648\u0631\u062A",
    objectives: [
      "\u0627\u0631\u0632\u06CC\u0627\u0628\u06CC \u062B\u0628\u0627\u062A \u0627\u0648\u0644\u06CC\u0647 \u0648 \u0634\u0631\u0627\u06CC\u0637 \u0627\u06CC\u0645\u067E\u0644\u0646\u062A \u0641\u0648\u0631\u06CC \u062F\u0631 \u0646\u0627\u062D\u06CC\u0647 \u0632\u06CC\u0628\u0627\u06CC\u06CC",
      "\u0645\u062F\u06CC\u0631\u06CC\u062A \u0628\u0627\u06A9\u0627\u0644 \u067E\u0644\u06CC\u062A \u0648 \u067E\u0631\u06A9\u0631\u062F\u0646 \u0641\u0627\u0635\u0644\u0647 \u067E\u0631\u0634",
      "\u0627\u0635\u0648\u0644 GBR \u0648 \u0633\u06CC\u0646\u0648\u0633 \u0644\u06CC\u0641\u062A \u06A9\u0644\u06CC\u0646\u06CC\u06A9\u06CC"
    ],
    chapters: [
      {
        id: "ch-5-1",
        title: "\u0641\u0635\u0644 \u0627\u0648\u0644: \u06A9\u0627\u0634\u062A \u0641\u0648\u0631\u06CC \u0627\u06CC\u0645\u067E\u0644\u0646\u062A \u062F\u0631 \u0646\u0627\u062D\u06CC\u0647 \u0642\u062F\u0627\u0645\u06CC",
        description: "\u0634\u0627\u062E\u0635\u200C\u0647\u0627\u06CC \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u06CC\u0633 \u0648 \u062B\u0628\u0627\u062A \u0627\u0648\u0644\u06CC\u0647",
        lessonPostIds: ["mem-post-3"]
      }
    ],
    syllabus: [
      "\u062A\u06A9\u0646\u06CC\u06A9\u200C\u0647\u0627\u06CC \u062C\u0631\u0627\u062D\u06CC \u062F\u0646\u062F\u0627\u0646\u200C\u0647\u0627\u06CC \u0639\u0642\u0644 \u0646\u0647\u0641\u062A\u0647 \u0648 \u0646\u06CC\u0645\u0647\u200C\u0646\u0647\u0641\u062A\u0647",
      "\u0627\u0631\u0632\u06CC\u0627\u0628\u06CC \u0627\u0633\u062A\u062E\u0648\u0627\u0646 \u0648 \u067E\u0631\u0648\u062A\u06A9\u0644\u200C\u0647\u0627\u06CC \u062C\u0631\u0627\u062D\u06CC \u06A9\u0627\u0634\u062A \u0627\u06CC\u0645\u067E\u0644\u0646\u062A",
      "\u062A\u06A9\u0646\u06CC\u06A9\u200C\u0647\u0627\u06CC \u067E\u06CC\u0648\u0646\u062F \u0627\u0633\u062A\u062E\u0648\u0627\u0646 (Bone Grafting) \u0648 GBR",
      "\u062C\u0631\u0627\u062D\u06CC \u0633\u06CC\u0646\u0648\u0633 \u0644\u06CC\u0641\u062A (\u0628\u0627\u0632 \u0648 \u0628\u0633\u062A\u0647) \u0648 \u0645\u062F\u06CC\u0631\u06CC\u062A \u0639\u0648\u0627\u0631\u0636"
    ],
    createdAt: /* @__PURE__ */ new Date()
  },
  {
    _id: "mem-course-6",
    title: "\u067E\u0631\u06CC\u0648\u062F\u0646\u062A\u06CC\u06A9\u0633 \u0648 \u062C\u0631\u0627\u062D\u06CC\u200C\u0647\u0627\u06CC \u0644\u062B\u0647",
    description: "\u0645\u062F\u06CC\u0631\u06CC\u062A \u067E\u0627\u06A9\u062A\u200C\u0647\u0627\u06CC \u067E\u0631\u06CC\u0648\u062F\u0646\u062A\u0627\u0644\u060C \u062C\u0631\u0627\u062D\u06CC \u0627\u0641\u0632\u0627\u06CC\u0634 \u0637\u0648\u0644 \u062A\u0627\u062C \u0648 \u0628\u0627\u0632\u0633\u0627\u0632\u06CC \u0628\u0627\u0641\u062A",
    status: "published",
    visibility: "public",
    thumbnail: "/images/course-endodontics.jpg",
    instructorName: "\u062F\u06A9\u062A\u0631 \u0633\u0627\u0631\u0627 \u0645\u0639\u062A\u0645\u062F\u06CC",
    category: "\u067E\u0631\u06CC\u0648\u062F\u0646\u062A\u06CC\u06A9\u0633 (\u0628\u06CC\u0645\u0627\u0631\u06CC\u200C\u0647\u0627\u06CC \u0644\u062B\u0647)",
    objectives: [
      "\u0637\u0631\u0627\u062D\u06CC \u0641\u0644\u067E \u0648 \u0631\u0639\u0627\u06CC\u062A \u0639\u0631\u0636 \u0628\u06CC\u0648\u0644\u0648\u0698\u06CC\u06A9 \u062F\u0631 \u0627\u0641\u0632\u0627\u06CC\u0634 \u0637\u0648\u0644 \u062A\u0627\u062C",
      "\u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u06CC\u0633 \u0645\u0646\u0627\u0633\u0628 \u06AF\u0631\u0627\u0641\u062A \u0628\u0627\u0641\u062A \u0647\u0645\u0628\u0646\u062F\u06CC",
      "\u06A9\u0646\u062A\u0631\u0644 \u0628\u06CC\u0645\u0627\u0631\u06CC\u200C\u0647\u0627\u06CC \u067E\u0631\u06CC\u200C\u0627\u06CC\u0645\u067E\u0644\u0646\u062A"
    ],
    chapters: [],
    syllabus: [
      "\u0627\u0633\u06A9\u06CC\u0644\u06CC\u0646\u06AF \u0648 \u0631\u0648\u062A \u067E\u0644\u0646\u06CC\u0646\u06AF \u0639\u0645\u06CC\u0642 \u062A\u062D\u062A \u0628\u06CC\u200C\u062D\u0633\u06CC (SRP)",
      "\u062C\u0631\u0627\u062D\u06CC \u0627\u0641\u0632\u0627\u06CC\u0634 \u0637\u0648\u0644 \u062A\u0627\u062C \u062C\u0647\u062A \u0628\u0627\u0632\u0633\u0627\u0632\u06CC \u062F\u0646\u062F\u0627\u0646 (Crown Lengthening)",
      "\u062C\u0631\u0627\u062D\u06CC\u200C\u0647\u0627\u06CC \u067E\u06CC\u0648\u0646\u062F \u0644\u062B\u0647 \u0622\u0632\u0627\u062F \u0648 \u06AF\u0631\u0627\u0641\u062A \u0628\u0627\u0641\u062A \u0647\u0645\u0628\u0646\u062F\u06CC (CTG)",
      "\u0645\u062F\u06CC\u0631\u06CC\u062A \u0628\u06CC\u0645\u0627\u0631\u06CC\u200C\u0647\u0627\u06CC \u067E\u0631\u06CC\u200C\u0627\u06CC\u0645\u067E\u0644\u0646\u062A\u0627\u06CC\u062A\u06CC\u0633 (Peri-implantitis)"
    ],
    createdAt: /* @__PURE__ */ new Date()
  },
  {
    _id: "mem-course-7",
    title: "\u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC \u06A9\u0648\u062F\u06A9\u0627\u0646 \u0648 \u067E\u06CC\u0634\u06AF\u06CC\u0631\u06CC",
    description: "\u062A\u06A9\u0646\u06CC\u06A9\u200C\u0647\u0627\u06CC \u06A9\u0646\u062A\u0631\u0644 \u0631\u0641\u062A\u0627\u0631\u060C \u067E\u0627\u0644\u067E\u0648\u062A\u0648\u0645\u06CC \u062F\u0646\u062F\u0627\u0646 \u0634\u06CC\u0631\u06CC \u0648 \u0631\u0648\u06A9\u0634\u200C\u0647\u0627\u06CC SSC",
    status: "published",
    visibility: "public",
    thumbnail: "/images/course-restorative.jpg",
    instructorName: "\u062A\u062D\u0631\u06CC\u0631\u06CC\u0647 \u0639\u0644\u0645\u06CC \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC",
    category: "\u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC \u06A9\u0648\u062F\u06A9\u0627\u0646 (\u067E\u062F\u0648)",
    objectives: [
      "\u0628\u06A9\u0627\u0631\u06AF\u06CC\u0631\u06CC \u0631\u0648\u0634\u200C\u0647\u0627\u06CC \u063A\u06CC\u0631\u0641\u0627\u0631\u0645\u0627\u06A9\u0648\u0644\u0648\u0698\u06CC\u06A9 \u06A9\u0646\u062A\u0631\u0644 \u0631\u0641\u062A\u0627\u0631 \u06A9\u0648\u062F\u06A9",
      "\u062A\u0634\u062E\u06CC\u0635 \u0627\u0646\u062F\u06CC\u06A9\u0627\u0633\u06CC\u0648\u0646 \u067E\u0627\u0644\u067E\u0648\u062A\u0648\u0645\u06CC \u062F\u0631 \u0645\u0642\u0627\u0628\u0644 \u067E\u0627\u0644\u067E\u06A9\u062A\u0648\u0645\u06CC",
      "\u062A\u0637\u0628\u06CC\u0642 \u0648 \u0633\u0645\u0627\u0646\u200C\u06A9\u0631\u062F\u0646 \u0631\u0648\u06A9\u0634 SSC"
    ],
    chapters: [],
    syllabus: [
      "\u0645\u062F\u06CC\u0631\u06CC\u062A \u0631\u0641\u062A\u0627\u0631 \u06A9\u0648\u062F\u06A9 \u0648 \u06A9\u0646\u062A\u0631\u0644 \u062A\u0631\u0633 \u062F\u0631 \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC",
      "\u0641\u06CC\u0634\u0648\u0631 \u0633\u06CC\u0644\u0627\u0646\u062A\u060C \u0641\u0644\u0648\u0631\u0627\u06CC\u062F\u062A\u0631\u0627\u067E\u06CC \u0648 \u067E\u06CC\u0634\u06AF\u06CC\u0631\u06CC \u0627\u0632 \u067E\u0648\u0633\u06CC\u062F\u06AF\u06CC",
      "\u062F\u0631\u0645\u0627\u0646\u200C\u0647\u0627\u06CC \u0632\u0646\u062F\u0647 \u067E\u0627\u0644\u067E (\u067E\u0627\u0644\u067E\u0648\u062A\u0648\u0645\u06CC \u0648 \u067E\u0627\u0644\u067E\u06A9\u062A\u0648\u0645\u06CC \u062F\u0646\u062F\u0627\u0646 \u0634\u06CC\u0631\u06CC)",
      "\u0628\u0627\u0632\u0633\u0627\u0632\u06CC \u062F\u0646\u062F\u0627\u0646\u200C\u0647\u0627\u06CC \u0634\u06CC\u0631\u06CC \u0628\u0627 \u0631\u0648\u06A9\u0634 \u0627\u0633\u062A\u06CC\u0644 \u0632\u0646\u06AF\u200C\u0646\u0632\u0646 (SSC)"
    ],
    createdAt: /* @__PURE__ */ new Date()
  },
  {
    _id: "mem-course-8",
    title: "\u0628\u06CC\u0645\u0627\u0631\u06CC\u200C\u0647\u0627 \u0648 \u0631\u0627\u062F\u06CC\u0648\u0644\u0648\u0698\u06CC \u062F\u0647\u0627\u0646 \u0648 \u0641\u06A9",
    description: "\u062A\u0634\u062E\u06CC\u0635 \u0636\u0627\u06CC\u0639\u0627\u062A \u062F\u0647\u0627\u0646\u06CC\u060C \u062A\u0641\u0633\u06CC\u0631 \u0631\u0627\u062F\u06CC\u0648\u06AF\u0631\u0627\u0641\u06CC CBCT \u0648 \u0628\u06CC\u0648\u067E\u0633\u06CC \u06A9\u0644\u06CC\u0646\u06CC\u06A9\u06CC",
    status: "published",
    visibility: "public",
    thumbnail: "/images/course-endodontics.jpg",
    instructorName: "\u062F\u06A9\u062A\u0631 \u0627\u062D\u0633\u0627\u0646 \u0631\u0627\u062F",
    category: "\u0628\u06CC\u0645\u0627\u0631\u06CC\u200C\u0647\u0627\u06CC \u062F\u0647\u0627\u0646 \u0648 \u067E\u0627\u062A\u0648\u0644\u0648\u0698\u06CC",
    objectives: [
      "\u062A\u0634\u062E\u06CC\u0635 \u0627\u0641\u062A\u0631\u0627\u0642\u06CC \u0636\u0627\u06CC\u0639\u0627\u062A \u0633\u0641\u06CC\u062F \u0648 \u0642\u0631\u0645\u0632 \u0645\u062E\u0627\u0637 \u062F\u0647\u0627\u0646",
      "\u062A\u062D\u0644\u06CC\u0644 \u0645\u0642\u0627\u0637\u0639 \u0633\u0647\u200C\u0628\u0639\u062F\u06CC CBCT \u067E\u06CC\u0634 \u0627\u0632 \u062C\u0631\u0627\u062D\u06CC",
      "\u0627\u0635\u0648\u0644 \u0628\u06CC\u0648\u067E\u0633\u06CC \u0627\u0646\u0633\u06CC\u0698\u0646\u0627\u0644 \u0648 \u0627\u06A9\u0633\u06CC\u0698\u0646\u0627\u0644"
    ],
    chapters: [],
    syllabus: [
      "\u0634\u0646\u0627\u0633\u0627\u06CC\u06CC \u0636\u0627\u06CC\u0639\u0627\u062A \u0633\u0641\u06CC\u062F \u0648 \u0642\u0631\u0645\u0632 \u062F\u0647\u0627\u0646\u06CC \u0648 \u0632\u062E\u0645\u200C\u0647\u0627\u06CC \u0639\u0648\u062F\u06A9\u0646\u0646\u062F\u0647",
      "\u062A\u06A9\u0646\u06CC\u06A9\u200C\u0647\u0627\u06CC \u0628\u06CC\u0648\u067E\u0633\u06CC \u06A9\u0644\u06CC\u0646\u06CC\u06A9\u06CC \u0648 \u0646\u0645\u0648\u0646\u0647\u200C\u0628\u0631\u062F\u0627\u0631\u06CC \u0628\u0627\u0641\u062A\u06CC",
      "\u062A\u0641\u0633\u06CC\u0631 \u0633\u06CC\u200C\u062A\u06CC \u0627\u0633\u06A9\u0646 \u0645\u062E\u0631\u0648\u0637\u06CC (CBCT) \u062F\u0631 \u0627\u06CC\u0645\u067E\u0644\u0646\u062A \u0648 \u062C\u0631\u0627\u062D\u06CC",
      "\u0645\u062F\u06CC\u0631\u06CC\u062A \u062F\u0631\u062F\u0647\u0627\u06CC \u0645\u0632\u0645\u0646 \u0641\u06A9 \u0648 \u0635\u0648\u0631\u062A \u0648 \u0627\u062E\u062A\u0644\u0627\u0644\u0627\u062A \u0645\u0641\u0635\u0644 \u06AF\u06CC\u062C\u06AF\u0627\u0647\u06CC-\u0641\u06A9\u06CC (TMD)"
    ],
    createdAt: /* @__PURE__ */ new Date()
  }
];
var SAMPLE_PDF_DATA = "data:application/pdf;base64,JVBERi0xLjQKJbXtrv8KMSAwIG9iagogIDw8IC9UeXBlIC9DYXRhbG9nIC9QYWdlcyAyIDAgUiA+PiBlbmRvYmoKMiAwIG9iagogIDw8IC9UeXBlIC9QYWdlcyAvS2lkcyBbIDMgMCBSIF0gL0NvdW50IDEgPj4gZW5kb2JqCjMgMCBvYmoKICA8PCAvVHlwZSAvUGFnZSAvUGFyZW50IDIgMCBSIC9NZWRpYUJveCBbIDAgMCA1OTUgODQyIF0gPj4gZW5kb2JqCnhyZWYKMCA0CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAxNSAwMDAwMCBuIAowMDAwMDAwMDcwIDAwMDAwIG4gCjAwMDAwMDAxMjUgMDAwMDAgbiAKdHJhaWxlcgogIDw8IC9TaXplIDQgL1Jvb3QgMSAwIFIgPj4Kc3RhcnR4cmVmCjE3OQolJUVPRgo=";
var defaultLibraryDocs = [
  { _id: "mem-doc-1", title: "\u062F\u0633\u062A\u0648\u0631\u0627\u0644\u0639\u0645\u0644 \u06A9\u0646\u062A\u0631\u0644 \u0639\u0641\u0648\u0646\u062A \u062F\u0631 \u0645\u0637\u0628 \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC", file: SAMPLE_PDF_DATA, size: "1.4 MB", createdAt: /* @__PURE__ */ new Date() },
  { _id: "mem-doc-2", title: "\u0686\u06A9\u200C\u0644\u06CC\u0633\u062A \u0622\u0645\u0627\u062F\u0647\u200C\u0633\u0627\u0632\u06CC \u0627\u062A\u0627\u0642 \u062C\u0631\u0627\u062D\u06CC \u0627\u06CC\u0645\u067E\u0644\u0646\u062A", file: SAMPLE_PDF_DATA, size: "850 KB", createdAt: /* @__PURE__ */ new Date() },
  { _id: "mem-doc-3", title: "\u0641\u0631\u0645 \u0631\u0636\u0627\u06CC\u062A\u200C\u0646\u0627\u0645\u0647 \u0622\u06AF\u0627\u0647\u0627\u0646\u0647 \u062F\u0631\u0645\u0627\u0646 \u0631\u06CC\u0634\u0647 (\u0627\u0646\u062F\u0648)", file: SAMPLE_PDF_DATA, size: "620 KB", createdAt: /* @__PURE__ */ new Date() },
  { _id: "mem-doc-4", title: "\u0631\u0627\u0647\u0646\u0645\u0627\u06CC \u062A\u062C\u0648\u06CC\u0632 \u062F\u0627\u0631\u0648\u0647\u0627 \u062F\u0631 \u0641\u0648\u0631\u06CC\u062A\u200C\u0647\u0627\u06CC \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC", file: SAMPLE_PDF_DATA, size: "2.1 MB", createdAt: /* @__PURE__ */ new Date() }
];
var defaultFAQs = [
  {
    _id: "mem-faq-1",
    question: "\u0686\u06AF\u0648\u0646\u0647 \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u0645 \u0628\u0647 \u0639\u0646\u0648\u0627\u0646 \u0646\u0648\u06CC\u0633\u0646\u062F\u0647 \u062F\u0631 \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC \u0641\u0639\u0627\u0644\u06CC\u062A \u06A9\u0646\u0645\u061F",
    answer: "\u06A9\u0627\u0641\u06CC\u0633\u062A \u0627\u0632 \u0628\u062E\u0634 \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0647\u0645\u06A9\u0627\u0631\u06CC \u0641\u0631\u0645 \xAB\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0627\u06A9\u0627\u0646\u062A \u0646\u0648\u06CC\u0633\u0646\u062F\u06AF\u06CC\xBB \u0631\u0627 \u062A\u06A9\u0645\u06CC\u0644 \u06A9\u0646\u06CC\u062F. \u062A\u062E\u0635\u0635 \u0648 \u0627\u06CC\u0645\u06CC\u0644 \u0634\u0645\u0627 \u062A\u0648\u0633\u0637 \u0645\u062F\u06CC\u0631 \u0639\u0644\u0645\u06CC \u0628\u0631\u0631\u0633\u06CC \u0634\u062F\u0647 \u0648 \u067E\u0633 \u0627\u0632 \u062A\u0623\u06CC\u06CC\u062F \u062D\u0633\u0627\u0628 \u0646\u0648\u06CC\u0633\u0646\u062F\u06AF\u06CC \u0641\u0639\u0627\u0644 \u0645\u06CC\u200C\u0634\u0648\u062F.",
    createdAt: /* @__PURE__ */ new Date()
  },
  {
    _id: "mem-faq-2",
    question: "\u0686\u0647 \u0641\u0631\u0645\u062A\u200C\u0647\u0627\u06CC\u06CC \u062F\u0631 \u0648\u06CC\u0631\u0627\u06CC\u0634\u06AF\u0631 \u067E\u0633\u062A\u200C\u0647\u0627 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646\u06CC \u0645\u06CC\u200C\u0634\u0648\u062F\u061F",
    answer: "\u0648\u06CC\u0631\u0627\u06CC\u0634\u06AF\u0631 \u0627\u062E\u062A\u0635\u0627\u0635\u06CC \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC \u0627\u0632 \u0645\u062A\u0646\u200C\u0647\u0627\u06CC \u062A\u062E\u0635\u0635\u06CC\u060C \u0639\u0646\u0648\u0627\u0646\u200C\u0647\u0627\u060C \u062A\u0635\u0627\u0648\u06CC\u0631 \u06A9\u0644\u0648\u062F\u06CC\u0646\u0631\u06CC\u060C \u0648\u06CC\u062F\u06CC\u0648\u0647\u0627\u06CC \u0622\u0645\u0648\u0632\u0634\u06CC\u060C \u0641\u0627\u06CC\u0644\u200C\u0647\u0627\u06CC PDF \u0645\u0631\u062C\u0639\u060C \u0646\u0642\u0644\u200C\u0642\u0648\u0644\u200C\u0647\u0627\u060C \u062C\u062F\u0627\u0648\u0644 \u0628\u0627\u0644\u06CC\u0646\u06CC \u0648 \u06A9\u0648\u06CC\u06CC\u0632\u0647\u0627\u06CC \u062A\u0639\u0627\u0645\u0644\u06CC \u067E\u0634\u062A\u06CC\u0628\u0627\u0646\u06CC \u0645\u06CC\u200C\u06A9\u0646\u062F.",
    createdAt: /* @__PURE__ */ new Date()
  },
  {
    _id: "mem-faq-3",
    question: "\u0622\u06CC\u0627 \u0645\u0637\u0627\u0644\u0628 \u0645\u0646\u062A\u0634\u0631 \u0634\u062F\u0647 \u0645\u0648\u0631\u062F \u062A\u0623\u06CC\u06CC\u062F \u0645\u0631\u0627\u062C\u0639 \u0639\u0644\u0645\u06CC \u0647\u0633\u062A\u0646\u062F\u061F",
    answer: "\u0628\u0644\u0647\u060C \u062A\u0645\u0627\u0645 \u0645\u0642\u0627\u0644\u0627\u062A \u0627\u0631\u0633\u0627\u0644 \u0634\u062F\u0647 \u0627\u0628\u062A\u062F\u0627 \u062F\u0631 \u0635\u0641 \u0627\u0646\u062A\u0638\u0627\u0631 \u0628\u0631\u0631\u0633\u06CC \u0642\u0631\u0627\u0631 \u0645\u06CC\u200C\u06AF\u06CC\u0631\u0646\u062F \u0648 \u067E\u0633 \u0627\u0632 \u062F\u0627\u0648\u0631\u06CC \u0639\u0644\u0645\u06CC \u062A\u0648\u0633\u0637 \u0648\u06CC\u0631\u0627\u0633\u062A\u0627\u0631\u0627\u0646 \u0648 \u0645\u062F\u06CC\u0631 \u0639\u0644\u0645\u06CC \u0645\u0646\u062A\u0634\u0631 \u0645\u06CC\u200C\u0634\u0648\u0646\u062F.",
    createdAt: /* @__PURE__ */ new Date()
  }
];
function createDefaultPosts() {
  const basePosts = [
    {
      _id: "mem-post-1",
      title: "\u0631\u0627\u0647\u0646\u0645\u0627\u06CC \u06AF\u0627\u0645\u200C\u0628\u0647\u200C\u06AF\u0627\u0645 \u062A\u0631\u0627\u0634 \u0644\u0645\u06CC\u0646\u062A \u0633\u0631\u0627\u0645\u06CC\u06A9\u06CC \u0648 \u0627\u0635\u0648\u0644 \u0627\u0646\u062A\u062E\u0627\u0628 \u0633\u0645\u0646\u062A \u0631\u0632\u06CC\u0646\u06CC",
      summary: "\u0645\u0631\u0648\u0631 \u062C\u0627\u0645\u0639 \u0627\u0635\u0648\u0644 \u0628\u06CC\u0648\u0645\u06A9\u0627\u0646\u06CC\u06A9 \u062A\u0631\u0627\u0634 \u0645\u062D\u0627\u0641\u0638\u0647\u200C\u06A9\u0627\u0631\u0627\u0646\u0647 \u0645\u06CC\u0646\u0627\u06CC\u06CC\u060C \u0622\u0646\u0627\u0644\u06CC\u0632 \u0644\u0628\u062E\u0646\u062F \u0648 \u067E\u0631\u0648\u062A\u06A9\u0644 \u0686\u0633\u0628\u0627\u0646\u062F\u0646 \u0628\u0627 \u0633\u0645\u0646\u062A\u200C\u0647\u0627\u06CC \u0646\u0648\u0631\u06CC \u062F\u0631 \u0644\u0627\u0645\u06CC\u0646\u06CC\u062A\u200C\u0647\u0627\u06CC \u0641\u0644\u062F\u0633\u067E\u0627\u062A\u06CC\u06A9 \u0648 \u0644\u06CC\u062A\u06CC\u0648\u0645 \u062F\u06CC\u200C\u0633\u06CC\u0644\u06CC\u06A9\u0627\u062A.",
      author: "mem-author-1",
      course: "mem-course-1",
      category: "\u0644\u0645\u06CC\u0646\u062A\u200C\u0647\u0627\u06CC \u0633\u0631\u0627\u0645\u06CC\u06A9\u06CC",
      status: "published",
      tags: ["\u062A\u0631\u0645\u06CC\u0645\u06CC", "\u0644\u0645\u06CC\u0646\u062A \u0633\u0631\u0627\u0645\u06CC\u06A9\u06CC", "\u0633\u0645\u0646\u062A \u0631\u0632\u06CC\u0646\u06CC", "\u0632\u06CC\u0628\u0627\u06CC\u06CC"],
      references: [
        { title: "Porcelain Laminate Veneers: Clinical Guidelines", authors: "Magne P, Belser U", year: "2022", source: "Quintessence Publishing" }
      ],
      coverImage: "/images/course-restorative.jpg",
      views: 142,
      content: [
        { id: "b-1", type: "heading", value: { text: "\u0645\u0642\u062F\u0645\u0647 \u0628\u0627\u0644\u06CC\u0646\u06CC \u0648 \u0627\u0631\u0632\u06CC\u0627\u0628\u06CC \u0645\u06CC\u0646\u0627\u06CC \u062F\u0646\u062F\u0627\u0646", level: "h2" } },
        { id: "b-2", type: "text", value: "\u062F\u0631 \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC \u062A\u0631\u0645\u06CC\u0645\u06CC \u0646\u0648\u06CC\u0646\u060C \u062D\u0641\u0638 \u062D\u062F\u0627\u06A9\u062B\u0631\u06CC \u0645\u06CC\u0646\u0627\u06CC \u062F\u0646\u062F\u0627\u0646 (Enamel Preservation) \u067E\u0627\u06CC\u0647 \u0648 \u0627\u0633\u0627\u0633 \u0645\u0648\u0641\u0642\u06CC\u062A \u0628\u0644\u0646\u062F\u0645\u062F\u062A \u0644\u0645\u06CC\u0646\u062A\u200C\u0647\u0627\u06CC \u0633\u0631\u0627\u0645\u06CC\u06A9\u06CC \u0627\u0633\u062A. \u067E\u06CC\u0648\u0646\u062F \u0631\u0632\u06CC\u0646 \u0628\u0647 \u0645\u06CC\u0646\u0627\u06CC \u0627\u0686 \u0634\u062F\u0647 \u0628\u0627 \u0627\u0633\u06CC\u062F \u0641\u0633\u0641\u0648\u0631\u06CC\u06A9 \u06F3\u06F7\u066A\u060C \u0642\u0648\u06CC\u200C\u062A\u0631\u06CC\u0646 \u0648 \u067E\u0627\u06CC\u062F\u0627\u0631\u062A\u0631\u06CC\u0646 \u0627\u062A\u0635\u0627\u0644 \u0647\u06CC\u062F\u0631\u0648\u0644\u06CC\u062A\u06CC\u06A9 \u0631\u0627 \u0627\u06CC\u062C\u0627\u062F \u0645\u06CC\u200C\u06A9\u0646\u062F." },
        { id: "b-3", type: "quote", value: { text: "\u0642\u0627\u0639\u062F\u0647 \u0632\u0631\u06CC\u0646 \u062F\u0631 \u0622\u0645\u0627\u062F\u0647\u200C\u0633\u0627\u0632\u06CC \u0644\u0645\u06CC\u0646\u062A: \u062A\u0631\u0627\u0634 \u0645\u062D\u0627\u0641\u0638\u0647\u200C\u06A9\u0627\u0631\u0627\u0646\u0647 \u062F\u0627\u062E\u0644 \u0645\u06CC\u0646\u0627 \u062F\u0648\u0627\u0645 \u0628\u0627\u0646\u062F\u06CC\u0646\u06AF \u0631\u0627 \u062A\u0627 \u06F9\u06F5\u066A \u062F\u0631 \u067E\u06CC\u06AF\u06CC\u0631\u06CC\u200C\u0647\u0627\u06CC \u062F\u0647\u200C\u0633\u0627\u0644\u0647 \u062A\u0636\u0645\u06CC\u0646 \u0645\u06CC\u200C\u06A9\u0646\u062F.", author: "\u062F\u06A9\u062A\u0631 \u0632\u0647\u0631\u0627 \u06A9\u0631\u06CC\u0645\u06CC - \u0645\u062A\u062E\u0635\u0635 \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC \u062A\u0631\u0645\u06CC\u0645\u06CC" } },
        {
          id: "b-5",
          type: "list",
          value: {
            listType: "ordered",
            items: [
              "\u0637\u0631\u0627\u062D\u06CC \u0634\u06CC\u0627\u0631\u0647\u0627\u06CC \u0647\u062F\u0627\u06CC\u062A \u0639\u0645\u0642 (Depth Grooves) \u0628\u0627 \u0641\u0631\u0632\u0647\u0627\u06CC \u0633\u0647\u200C\u067E\u0644\u0647\u200C\u0627\u06CC \u06A9\u0627\u0644\u06CC\u0628\u0631\u0647",
              "\u06CC\u06A9\u062F\u0633\u062A\u200C\u0633\u0627\u0632\u06CC \u0633\u0637\u062D \u0644\u0628\u06CC\u0627\u0644 \u0648 \u0627\u062A\u0635\u0627\u0644 \u0634\u06CC\u0627\u0631\u0647\u0627 \u0628\u0627 \u0641\u0631\u0632 \u0645\u062E\u0631\u0648\u0637\u06CC \u0633\u0631\u06AF\u0631\u062F",
              "\u0622\u0645\u0627\u062F\u0647\u200C\u0633\u0627\u0632\u06CC \u0644\u0628\u0647 \u0627\u0646\u0633\u06CC\u0632\u0627\u0644 \u0628\u0627 \u06A9\u0627\u0647\u0634 \u06F1 \u0627\u0644\u06CC \u06F1.\u06F5 \u0645\u06CC\u0644\u06CC\u200C\u0645\u062A\u0631 \u0628\u0647 \u0635\u0648\u0631\u062A Butt-joint",
              "\u067E\u06A9 \u06A9\u0631\u062F\u0646 \u0646\u062E \u0632\u06CC\u0631 \u0644\u062B\u0647\u200C\u0627\u06CC \u0633\u0627\u06CC\u0632 \u06F0\u06F0\u06F0 \u0628\u0631\u0627\u06CC \u062B\u0628\u062A \u062F\u0642\u06CC\u0642 \u062E\u0637 \u062A\u0631\u0627\u0634",
              "\u067E\u0648\u0644\u06CC\u0634 \u0644\u0628\u0647\u200C\u0647\u0627\u06CC \u062A\u0631\u0627\u0634 \u0648 \u0627\u062E\u0630 \u0642\u0627\u0644\u0628 \u0633\u06CC\u0644\u06CC\u06A9\u0648\u0646\u06CC \u0627\u0641\u0632\u0627\u06CC\u0634\u06CC (A-Silicone)"
            ]
          }
        },
        {
          id: "b-6",
          type: "html",
          value: {
            code: `<div class="overflow-x-auto my-4"><table class="w-full text-right border border-teal-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm"><thead class="bg-teal-800 text-white font-bold text-xs md:text-sm"><tr><th class="p-3">\u0646\u0648\u0639 \u0633\u0645\u0646\u062A</th><th class="p-3">\u0645\u06A9\u0627\u0646\u06CC\u0633\u0645 \u0633\u062E\u062A\u200C\u0634\u062F\u0646</th><th class="p-3">\u0645\u0648\u0627\u0631\u062F \u06A9\u0627\u0631\u0628\u0631\u062F \u062A\u0648\u0635\u06CC\u0647\u200C\u0634\u062F\u0647</th><th class="p-3">\u062B\u0628\u0627\u062A \u0631\u0646\u06AF \u062F\u0631\u0627\u0632\u0645\u062F\u062A</th></tr></thead><tbody class="text-xs divide-y divide-slate-200 dark:divide-slate-700 dark:text-slate-200"><tr class="bg-white dark:bg-slate-800"><td class="p-3 font-bold text-teal-700 dark:text-teal-400">Light-Cure Resin Cement</td><td class="p-3">\u0635\u0631\u0641\u0627\u064B \u0641\u0639\u0627\u0644\u200C\u0633\u0627\u0632\u06CC \u0646\u0648\u0631\u06CC</td><td class="p-3">\u0644\u0645\u06CC\u0646\u062A\u200C\u0647\u0627\u06CC \u0634\u0641\u0627\u0641 \u0628\u0627 \u0636\u062E\u0627\u0645\u062A \u0632\u06CC\u0631 \u06F0.\u06F8 \u0645\u06CC\u0644\u06CC\u200C\u0645\u062A\u0631</td><td class="p-3 text-emerald-600 font-bold">\u0628\u0633\u06CC\u0627\u0631 \u0639\u0627\u0644\u06CC</td></tr><tr class="bg-slate-50 dark:bg-slate-900"><td class="p-3 font-bold text-teal-700 dark:text-teal-400">Dual-Cure Resin Cement</td><td class="p-3">\u0646\u0648\u0631\u06CC \u0648 \u0634\u06CC\u0645\u06CC\u0627\u06CC\u06CC \u062A\u0648\u0623\u0645</td><td class="p-3">\u0631\u0633\u062A\u0648\u0631\u06CC\u0634\u0646\u200C\u0647\u0627\u06CC \u0636\u062E\u06CC\u0645\u200C\u062A\u0631 \u0628\u0627\u0644\u0627\u06CC \u06F1 \u0645\u06CC\u0644\u06CC\u200C\u0645\u062A\u0631</td><td class="p-3 text-amber-600">\u062E\u0648\u0628</td></tr></tbody></table></div>`
          }
        },
        {
          id: "b-7",
          type: "quiz",
          value: {
            question: "\u062F\u0631 \u0686\u0633\u0628\u0627\u0646\u062F\u0646 \u0648\u0646\u06CC\u0631\u0647\u0627\u06CC \u0633\u0631\u0627\u0645\u06CC\u06A9\u06CC \u0628\u0633\u06CC\u0627\u0631 \u0646\u0627\u0632\u06A9 \u0648 \u0634\u0641\u0627\u0641 \u0641\u0644\u062F\u0633\u067E\u0627\u062A\u06CC\u06A9\u060C \u06A9\u062F\u0627\u0645 \u0633\u0645\u0646\u062A \u0631\u0632\u06CC\u0646\u06CC \u0627\u0631\u062C\u062D\u06CC\u062A \u06A9\u0627\u0645\u0644 \u062F\u0627\u0631\u062F\u061F",
            options: ["\u0633\u0645\u0646\u062A \u0631\u0632\u06CC\u0646\u06CC \u0646\u0648\u0631\u06CC \u062E\u0627\u0644\u0635 (Light-Cure Resin Cement)", "\u0633\u0645\u0646\u062A \u0632\u06CC\u0646\u06A9 \u0641\u0633\u0641\u0627\u062A \u0645\u0639\u0645\u0648\u0644\u06CC", "\u0633\u0645\u0646\u062A \u062F\u0648\u0627\u0644 \u06A9\u06CC\u0648\u0631 \u0634\u06CC\u0645\u06CC\u0627\u06CC\u06CC-\u0646\u0648\u0631\u06CC", "\u0633\u0645\u0646\u062A \u06AF\u0644\u0627\u0633 \u0622\u06CC\u0646\u0648\u0645\u0631 \u0633\u0644\u0641 \u06A9\u06CC\u0648\u0631"],
            correctAnswer: 0,
            explanation: "\u0633\u0645\u0646\u062A\u200C\u0647\u0627\u06CC \u0635\u0631\u0641\u0627\u064B \u0646\u0648\u0631\u06CC \u0628\u0647 \u062F\u0644\u06CC\u0644 \u0646\u062F\u0627\u0634\u062A\u0646 \u0622\u063A\u0627\u0632\u06AF\u0631\u0647\u0627\u06CC \u0622\u0645\u06CC\u0646 \u062A\u0631\u0634\u06CC\u0648 \u06A9\u0647 \u0628\u0627 \u06AF\u0630\u0634\u062A \u0632\u0645\u0627\u0646 \u0632\u0631\u062F \u0645\u06CC\u200C\u0634\u0648\u0646\u062F\u060C \u0628\u0647\u062A\u0631\u06CC\u0646 \u067E\u0627\u06CC\u062F\u0627\u0631\u06CC \u0646\u0648\u0631\u06CC \u0631\u0627 \u0641\u0631\u0627\u0647\u0645 \u0645\u06CC\u200C\u06A9\u0646\u0646\u062F."
          }
        }
      ],
      createdAt: new Date(Date.now() - 36e5 * 24 * 3),
      updatedAt: new Date(Date.now() - 36e5 * 24 * 3)
    },
    {
      _id: "mem-post-2",
      title: "\u067E\u0631\u0648\u062A\u06A9\u0644 \u0646\u0648\u06CC\u0646 \u067E\u0627\u06A9\u0633\u0627\u0632\u06CC \u0648 \u0622\u0645\u0627\u062F\u0647\u200C\u0633\u0627\u0632\u06CC \u06A9\u0627\u0646\u0627\u0644\u200C\u0647\u0627\u06CC \u0645\u0646\u062D\u0646\u06CC \u0628\u0627 \u0641\u0627\u06CC\u0644\u200C\u0647\u0627\u06CC \u0631\u0648\u062A\u0627\u0631\u06CC \u0646\u06CC\u06A9\u0644-\u062A\u06CC\u062A\u0627\u0646\u06CC\u0648\u0645",
      summary: "\u0628\u0631\u0631\u0633\u06CC \u0627\u0633\u062A\u0631\u0627\u062A\u0698\u06CC\u200C\u0647\u0627\u06CC \u067E\u06CC\u0634\u06AF\u06CC\u0631\u06CC \u0627\u0632 \u0634\u06A9\u0633\u062A \u0641\u0627\u06CC\u0644 \u062F\u0631 \u06A9\u0627\u0646\u0627\u0644\u200C\u0647\u0627\u06CC \u0628\u0627 \u0627\u0646\u062D\u0646\u0627\u06CC \u0634\u062F\u06CC\u062F \u0648 \u0645\u062A\u062F\u0647\u0627\u06CC \u0641\u0639\u0627\u0644\u200C\u0633\u0627\u0632\u06CC \u0647\u06CC\u062F\u0631\u0648\u062F\u06CC\u0646\u0627\u0645\u06CC\u06A9 \u0634\u0633\u062A\u0634\u0648 \u0628\u0627 \u0633\u062F\u06CC\u0645 \u0647\u06CC\u067E\u0648\u06A9\u0644\u0631\u06CC\u062A \u06F5.\u06F2\u06F5\u066A.",
      author: "mem-author-2",
      course: "mem-course-2",
      category: "\u0641\u0627\u06CC\u0644\u06CC\u0646\u06AF \u0631\u0648\u062A\u0627\u0631\u06CC \u0648 \u0622\u0645\u0627\u062F\u0647\u200C\u0633\u0627\u0632\u06CC \u06A9\u0627\u0646\u0627\u0644",
      status: "published",
      tags: ["\u0627\u0646\u062F\u0648\u062F\u0646\u062A\u06CC\u06A9\u0633", "\u0641\u0627\u06CC\u0644 \u0631\u0648\u062A\u0627\u0631\u06CC", "\u062F\u0631\u0645\u0627\u0646 \u0631\u06CC\u0634\u0647", "\u067E\u0627\u06A9\u0633\u0627\u0632\u06CC \u06A9\u0627\u0646\u0627\u0644"],
      references: [
        { title: "Pathways of the Pulp (12th Edition)", authors: "Berman LH, Hargreaves KM", year: "2021", source: "Elsevier" }
      ],
      coverImage: "/images/course-endodontics.jpg",
      views: 98,
      content: [
        { id: "b-201", type: "heading", value: { text: "\u0686\u0627\u0644\u0634\u200C\u0647\u0627\u06CC \u0628\u06CC\u0648\u0645\u06A9\u0627\u0646\u06CC\u06A9\u0627\u0644 \u062F\u0631 \u06A9\u0627\u0646\u0627\u0644\u200C\u0647\u0627\u06CC \u062E\u0645\u06CC\u062F\u0647 \u0631\u06CC\u0634\u0647", level: "h2" } },
        { id: "b-202", type: "text", value: "\u0634\u06A9\u0633\u062A\u06AF\u06CC \u0641\u0627\u06CC\u0644 \u0631\u0648\u062A\u0627\u0631\u06CC \u0639\u0645\u062F\u062A\u0627\u064B \u0628\u0647 \u062F\u0648 \u062F\u0644\u06CC\u0644 \u062A\u0646\u0634 \u067E\u06CC\u0686\u0634\u06CC (Torsional Stress) \u0648 \u062E\u0633\u062A\u06AF\u06CC \u062A\u0646\u0627\u0648\u0628\u06CC \u062F\u0648\u0631\u0647\u200C\u0627\u06CC (Cyclic Fatigue) \u0631\u062E \u0645\u06CC\u200C\u062F\u0647\u062F." },
        { id: "b-203", type: "quote", value: { text: "\u0647\u06CC\u0686\u200C\u06AF\u0627\u0647 \u0641\u0627\u06CC\u0644 \u0631\u0648\u062A\u0627\u0631\u06CC \u0631\u0627 \u062F\u0631 \u06A9\u0627\u0646\u0627\u0644 \u062E\u0634\u06A9 \u0646\u0686\u0631\u062E\u0627\u0646\u06CC\u062F\u061B \u062D\u0636\u0648\u0631 \u0645\u062F\u0627\u0648\u0645 \u0698\u0644 \u0631\u0648\u0627\u0646\u200C\u0633\u0627\u0632 EDTA \u0648 \u0645\u062D\u0644\u0648\u0644 NaOCl \u062A\u0646\u0634 \u0627\u0635\u0637\u06A9\u0627\u06A9\u06CC \u0631\u0627 \u0628\u0647 \u0634\u06A9\u0644 \u0686\u0634\u0645\u06AF\u06CC\u0631\u06CC \u06A9\u0627\u0647\u0634 \u0645\u06CC\u200C\u062F\u0647\u062F.", author: "\u062F\u06A9\u062A\u0631 \u0627\u062D\u0633\u0627\u0646 \u0631\u0627\u062F - \u0645\u062A\u062E\u0635\u0635 \u0627\u0646\u062F\u0648\u062F\u0646\u062A\u06CC\u06A9\u0633" } },
        {
          id: "b-205",
          type: "list",
          value: {
            listType: "ordered",
            items: [
              "\u0627\u06CC\u062C\u0627\u062F \u0645\u0633\u06CC\u0631 \u0645\u0633\u062A\u0642\u06CC\u0645 \u062F\u0633\u062A\u0631\u0633\u06CC \u06A9\u0631\u0648\u0646\u0627\u0644 (Straight-line Access)",
              "\u062A\u0639\u06CC\u06CC\u0646 \u0637\u0648\u0644 \u06A9\u0627\u0631\u06A9\u0631\u062F \u0642\u0637\u0639\u06CC \u0628\u0627 \u0627\u067E\u06A9\u0633\u200C\u0644\u0648\u06A9\u06CC\u062A\u0648\u0631 \u062F\u06CC\u062C\u06CC\u062A\u0627\u0644",
              "\u0627\u06CC\u062C\u0627\u062F \u06AF\u0644\u0627\u06CC\u062F \u067E\u062B \u0645\u0637\u0645\u0626\u0646 \u062A\u0627 \u0641\u0627\u06CC\u0644 \u062F\u0633\u062A\u06CC \u0634\u0645\u0627\u0631\u0647 \u06F1\u06F5",
              "\u06A9\u0627\u0631\u0628\u0631\u062F \u062D\u0631\u06A9\u062A \u0645\u0644\u0627\u06CC\u0645 \u0628\u0627\u0644\u0627-\u067E\u0627\u06CC\u06CC\u0646 (Pecking Motion) \u0628\u062F\u0648\u0646 \u0641\u0634\u0627\u0631 \u062F\u0633\u062A",
              "\u0634\u0633\u062A\u0634\u0648\u06CC \u0641\u0631\u0627\u0648\u0627\u0646 \u0628\u06CC\u0646 \u0647\u0631 \u062A\u0639\u0648\u06CC\u0636 \u0641\u0627\u06CC\u0644"
            ]
          }
        }
      ],
      createdAt: new Date(Date.now() - 36e5 * 24 * 2),
      updatedAt: new Date(Date.now() - 36e5 * 24 * 2)
    },
    {
      _id: "mem-post-3",
      title: "\u0627\u0635\u0648\u0644 \u0628\u06CC\u0648\u0645\u06A9\u0627\u0646\u06CC\u06A9\u06CC \u0642\u0631\u0627\u0631\u062F\u0647\u06CC \u0627\u06CC\u0645\u067E\u0644\u0646\u062A \u0641\u0648\u0631\u06CC (Immediate Implant) \u062F\u0631 \u0633\u0627\u06A9\u062A \u062F\u0646\u062F\u0627\u0646\u200C\u0647\u0627\u06CC \u0642\u062F\u0627\u0645\u06CC",
      summary: "\u0634\u0627\u062E\u0635\u200C\u0647\u0627\u06CC \u06A9\u0644\u06CC\u062F\u06CC \u062F\u0631 \u0627\u0646\u062A\u062E\u0627\u0628 \u0628\u06CC\u0645\u0627\u0631\u060C \u062D\u0641\u0638 \u0628\u0627\u06A9\u0627\u0644 \u067E\u0644\u06CC\u062A\u060C \u0645\u062F\u06CC\u0631\u06CC\u062A \u0641\u0627\u0635\u0644\u0647 \u067E\u0631\u0634 (Jumping Distance) \u0648 \u062A\u06A9\u0646\u06CC\u06A9\u200C\u0647\u0627\u06CC \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0641\u0648\u0631\u06CC \u0628\u0627 \u0631\u0648\u06A9\u0634 \u0645\u0648\u0642\u062A.",
      author: "mem-author-3",
      course: "mem-course-5",
      category: "\u0627\u06CC\u0645\u067E\u0644\u0646\u062A\u0648\u0644\u0648\u0698\u06CC \u0648 \u06A9\u0627\u0634\u062A \u062F\u0646\u062F\u0627\u0646",
      status: "published",
      tags: ["\u062C\u0631\u0627\u062D\u06CC", "\u0627\u06CC\u0645\u067E\u0644\u0646\u062A\u0648\u0644\u0648\u0698\u06CC", "\u067E\u06CC\u0648\u0646\u062F \u0627\u0633\u062A\u062E\u0648\u0627\u0646", "\u0633\u0627\u06A9\u062A \u062F\u0646\u062F\u0627\u0646\u06CC"],
      references: [
        { title: "Immediate Implant Placement in the Esthetic Zone", authors: "Buser D, Chen ST", year: "2020", source: "ITI Treatment Guide" }
      ],
      coverImage: "/images/hero-academy.jpg",
      views: 115,
      content: [
        { id: "b-301", type: "heading", value: { text: "\u0645\u0639\u06CC\u0627\u0631\u0647\u0627\u06CC \u0627\u0631\u0632\u06CC\u0627\u0628\u06CC \u0627\u0633\u062A\u062E\u0648\u0627\u0646 \u0648 \u062B\u0628\u0627\u062A \u0627\u0648\u0644\u06CC\u0647", level: "h2" } },
        { id: "b-302", type: "text", value: "\u0634\u0631\u0637 \u0627\u0648\u0644\u06CC\u0647 \u06A9\u0627\u0634\u062A \u0641\u0648\u0631\u06CC \u0641\u06CC\u06A9\u0633\u0686\u0631\u060C \u062F\u0633\u062A\u06CC\u0627\u0628\u06CC \u0628\u0647 \u062B\u0628\u0627\u062A \u0627\u0648\u0644\u06CC\u0647 \u0645\u062D\u06A9\u0645 (Primary Stability \u0628\u0627\u0644\u0627\u06CC \u06F3\u06F5 \u0646\u06CC\u0648\u062A\u0646\u200C\u0633\u0627\u0646\u062A\u06CC\u200C\u0645\u062A\u0631) \u0628\u0627 \u062F\u0631\u06AF\u06CC\u0631 \u06A9\u0631\u062F\u0646 \u0627\u0633\u062A\u062E\u0648\u0627\u0646 \u0622\u067E\u06CC\u06A9\u0627\u0644 \u0627\u0633\u062A." },
        { id: "b-303", type: "quote", value: { text: "\u0627\u06CC\u0645\u067E\u0644\u0646\u062A \u0628\u0627\u06CC\u062F \u0645\u062A\u0645\u0627\u06CC\u0644 \u0628\u0647 \u062F\u06CC\u0648\u0627\u0631\u0647 \u067E\u0627\u0644\u0627\u062A\u0627\u0644 \u0642\u0631\u0627\u0631 \u062F\u0627\u062F\u0647 \u0634\u0648\u062F \u062A\u0627 \u062D\u062F\u0627\u0642\u0644 \u06F2 \u0645\u06CC\u0644\u06CC\u200C\u0645\u062A\u0631 \u0641\u0627\u0635\u0644\u0647 \u0628\u0627 \u0628\u0627\u06A9\u0627\u0644 \u067E\u0644\u06CC\u062A \u062D\u0641\u0638 \u06AF\u0631\u062F\u062F.", author: "\u062F\u06A9\u062A\u0631 \u0633\u0627\u0631\u0627 \u0645\u0639\u062A\u0645\u062F\u06CC - \u062C\u0631\u0627\u062D \u0641\u06A9 \u0648 \u0635\u0648\u0631\u062A" } }
      ],
      createdAt: new Date(Date.now() - 36e5 * 24 * 1),
      updatedAt: new Date(Date.now() - 36e5 * 24 * 1)
    },
    {
      _id: "mem-post-4",
      title: "\u062A\u06A9\u0646\u06CC\u06A9\u200C\u0647\u0627\u06CC \u0644\u0627\u06CC\u0647\u200C\u06AF\u0630\u0627\u0631\u06CC \u0646\u0627\u062A\u0648\u0631\u0627\u0644\u06CC\u0633\u062A\u06CC\u06A9 \u062F\u0631 \u06A9\u0627\u0645\u067E\u0648\u0632\u06CC\u062A\u200C\u0647\u0627\u06CC \u0642\u062F\u0627\u0645\u06CC \u0648 \u0622\u0646\u0627\u062A\u0648\u0645\u06CC \u0645\u0627\u0645\u0644\u0648\u0646\u200C\u0647\u0627",
      summary: "\u0647\u0646\u0631 \u0634\u0628\u06CC\u0647\u200C\u0633\u0627\u0632\u06CC \u0644\u0627\u06CC\u0647\u200C\u0647\u0627\u06CC \u0645\u06CC\u0646\u0627\u060C \u0639\u0627\u062C \u0648 \u0627\u0641\u06A9\u062A\u200C\u0647\u0627\u06CC \u062A\u0631\u0646\u0633\u0644\u0648\u0633\u0646\u0633\u06CC \u0627\u0646\u0633\u06CC\u0632\u0627\u0644 \u0628\u0627 \u0627\u0633\u062A\u0641\u0627\u062F\u0647 \u0627\u0632 \u06A9\u0627\u0645\u067E\u0648\u0632\u06CC\u062A\u200C\u0647\u0627\u06CC \u0646\u0627\u0646\u0648\u0647\u06CC\u0628\u0631\u06CC\u062F \u062F\u0631 \u062A\u0631\u0645\u06CC\u0645 \u0634\u06A9\u0633\u062A\u06AF\u06CC\u200C\u0647\u0627\u06CC \u06A9\u0644\u0627\u0633 \u06F4.",
      author: "mem-author-1",
      course: "mem-course-1",
      category: "\u06A9\u0627\u0645\u067E\u0648\u0632\u06CC\u062A \u0648\u0646\u06CC\u0631 \u0648 \u0644\u0627\u06CC\u0647\u200C\u06AF\u0630\u0627\u0631\u06CC",
      status: "published",
      tags: ["\u06A9\u0627\u0645\u067E\u0648\u0632\u06CC\u062A", "\u0627\u0633\u062A\u0631\u0627\u062A\u06CC\u0641\u06CC\u06A9\u06CC\u0634\u0646", "\u0622\u0646\u0627\u062A\u0648\u0645\u06CC \u062F\u0646\u062F\u0627\u0646", "\u0648\u0646\u06CC\u0631"],
      references: [],
      coverImage: "/images/course-restorative.jpg",
      views: 84,
      content: [
        { id: "b-401", type: "heading", value: { text: "\u0622\u0646\u0627\u062A\u0648\u0645\u06CC \u0627\u067E\u062A\u06CC\u06A9\u0627\u0644 \u062F\u0646\u062F\u0627\u0646 \u0637\u0628\u06CC\u0639\u06CC: \u0639\u0627\u062C \u062F\u0631 \u0628\u0631\u0627\u0628\u0631 \u0645\u06CC\u0646\u0627", level: "h2" } },
        { id: "b-402", type: "text", value: "\u0639\u0627\u062C \u062F\u0646\u062F\u0627\u0646 \u0645\u0633\u0626\u0648\u0644 \u0631\u0646\u06AF \u067E\u0627\u06CC\u0647 \u0648 \u06A9\u062F\u0631 \u0628\u0648\u062F\u0646 \u0627\u0633\u062A \u0648 \u0645\u06CC\u0646\u0627 \u0631\u0648\u0634\u0646\u0627\u06CC\u06CC \u0648 \u062A\u0631\u0646\u0633\u0644\u0648\u0633\u0646\u0633\u06CC \u062A\u0631\u0645\u06CC\u0645 \u0631\u0627 \u062A\u0646\u0638\u06CC\u0645 \u0645\u06CC\u200C\u06A9\u0646\u062F." },
        {
          id: "b-403",
          type: "list",
          value: {
            listType: "bullet",
            items: [
              "\u0627\u06CC\u062C\u0627\u062F \u0634\u0644\u0641 \u067E\u0627\u0644\u0627\u062A\u0627\u0644 \u0628\u0647 \u0636\u062E\u0627\u0645\u062A \u06A9\u0645\u062A\u0631 \u0627\u0632 \u06F0.\u06F5 \u0645\u06CC\u0644\u06CC\u200C\u0645\u062A\u0631",
              "\u0628\u0627\u0632\u0633\u0627\u0632\u06CC \u0647\u0633\u062A\u0647 \u0639\u0627\u062C\u06CC \u0648 \u0641\u0631\u0645\u200C\u062F\u0647\u06CC \u0633\u0647 \u0644\u0648\u0628 \u0645\u0627\u0645\u0644\u0648\u0646\u06CC",
              "\u0627\u0639\u0645\u0627\u0644 \u0627\u0641\u06A9\u062A\u200C\u0647\u0627\u06CC \u0627\u0648\u067E\u0627\u0644 \u062F\u0631 \u0641\u0636\u0627\u0647\u0627\u06CC \u0628\u06CC\u0646 \u0645\u0627\u0645\u0644\u0648\u0646\u200C\u0647\u0627",
              "\u067E\u0648\u0634\u0634 \u0646\u0647\u0627\u06CC\u06CC \u0628\u0627 \u06A9\u0627\u0645\u067E\u0648\u0632\u06CC\u062A \u0627\u0646\u0627\u0645\u0644\u06CC \u0648 \u067E\u0631\u062F\u0627\u062E\u062A \u0646\u0647\u0627\u06CC\u06CC"
            ]
          }
        }
      ],
      createdAt: new Date(Date.now() - 36e5 * 12),
      updatedAt: new Date(Date.now() - 36e5 * 12)
    }
  ];
  return basePosts.map((p) => ({
    ...p,
    slug: slugifyTitle(p.title),
    normalizedTitle: normalizeTitleForDedupe(p.title),
    rejectionReason: "",
    isAiGenerated: false,
    automationSource: ""
  }));
}
var defaultMediaAssets = [
  {
    _id: "media-1",
    title: "\u06A9\u0644\u06CC\u0646\u06CC\u06A9 \u0645\u062F\u0631\u0646 \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC \u062F\u06CC\u062C\u06CC\u062A\u0627\u0644",
    url: "/images/hero-academy.jpg",
    mimeType: "image/jpeg",
    resourceType: "image",
    sizeLabel: "Local Asset",
    publicId: "",
    cloudinary: false,
    uploadedBy: "\u0633\u0627\u0645\u0627\u0646\u0647 \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC",
    createdAt: /* @__PURE__ */ new Date()
  },
  {
    _id: "media-2",
    title: "\u062A\u0631\u0627\u0634 \u0644\u0645\u06CC\u0646\u062A \u0648 \u062A\u0631\u0645\u06CC\u0645 \u0632\u06CC\u0628\u0627\u06CC\u06CC",
    url: "/images/course-restorative.jpg",
    mimeType: "image/jpeg",
    resourceType: "image",
    sizeLabel: "Local Asset",
    publicId: "",
    cloudinary: false,
    uploadedBy: "\u0633\u0627\u0645\u0627\u0646\u0647 \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC",
    createdAt: /* @__PURE__ */ new Date()
  },
  {
    _id: "media-3",
    title: "\u0645\u06CC\u06A9\u0631\u0648\u0633\u06A9\u0648\u067E \u0627\u0646\u062F\u0648\u062F\u0646\u062A\u06CC\u06A9\u0633 \u0648 \u0641\u0627\u06CC\u0644 \u0631\u0648\u062A\u0627\u0631\u06CC",
    url: "/images/course-endodontics.jpg",
    mimeType: "image/jpeg",
    resourceType: "image",
    sizeLabel: "Local Asset",
    publicId: "",
    cloudinary: false,
    uploadedBy: "\u0633\u0627\u0645\u0627\u0646\u0647 \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC",
    createdAt: /* @__PURE__ */ new Date()
  },
  {
    _id: "media-4",
    title: "\u062A\u0635\u0648\u06CC\u0631 \u067E\u06CC\u0634\u200C\u0641\u0631\u0636 \u067E\u0631\u0648\u0641\u0627\u06CC\u0644 \u06A9\u0644\u06CC\u0646\u06CC\u06A9\u06CC",
    url: "/images/author-default.jpg",
    mimeType: "image/jpeg",
    resourceType: "image",
    sizeLabel: "Local Asset",
    publicId: "",
    cloudinary: false,
    uploadedBy: "\u0633\u0627\u0645\u0627\u0646\u0647 \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC",
    createdAt: /* @__PURE__ */ new Date()
  }
];
function createSeedMemoryUsers() {
  return [
    {
      _id: "mem-admin-1",
      name: "\u0645\u062F\u06CC\u0631 \u0633\u0627\u06CC\u062A (RMO)",
      email: "dentalfyweb@gmail.com",
      password: hashPassword("rmo2026"),
      role: "admin",
      permissions: ["all"],
      tokenVersion: 0,
      isBot: false,
      isSuspended: false,
      profilePicture: "/images/author-default.jpg",
      specialty: "\u0645\u062F\u06CC\u0631\u06CC\u062A \u0639\u0644\u0645\u06CC \u0648 \u0622\u06A9\u0627\u062F\u0645\u06CC\u06A9",
      bio: "\u0645\u0633\u0626\u0648\u0644 \u0646\u0638\u0627\u0631\u062A \u062A\u062D\u0631\u06CC\u0631\u06CC\u0647\u060C \u062A\u0636\u0645\u06CC\u0646 \u06A9\u06CC\u0641\u06CC\u062A \u0645\u062D\u062A\u0648\u0627\u06CC \u0639\u0644\u0645\u06CC \u0648 \u0645\u062F\u06CC\u0631\u06CC\u062A \u062F\u0648\u0631\u0647\u200C\u0647\u0627\u06CC \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC.",
      enrolledCourses: [],
      resetPasswordRequested: false,
      bookmarks: [],
      readingHistory: [],
      progress: [],
      createdAt: /* @__PURE__ */ new Date()
    },
    {
      _id: "mem-author-1",
      name: "\u062F\u06A9\u062A\u0631 \u0632\u0647\u0631\u0627 \u06A9\u0631\u06CC\u0645\u06CC",
      email: "karimi@dentalfy.local",
      password: hashPassword("author2026"),
      role: "author",
      permissions: [],
      tokenVersion: 0,
      isBot: false,
      isSuspended: false,
      profilePicture: "/images/author-default.jpg",
      specialty: "\u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC \u062A\u0631\u0645\u06CC\u0645\u06CC \u0648 \u0632\u06CC\u0628\u0627\u06CC\u06CC",
      bio: "\u067E\u0698\u0648\u0647\u0634\u06AF\u0631 \u0648 \u0646\u0648\u06CC\u0633\u0646\u062F\u0647 \u0645\u0642\u0627\u0644\u0627\u062A \u062A\u062E\u0635\u0635\u06CC \u062F\u0631 \u062D\u0648\u0632\u0647 \u0627\u062F\u0647\u0632\u06CC\u0648\u060C \u0644\u0645\u06CC\u0646\u062A\u200C\u0647\u0627\u06CC \u0633\u0631\u0627\u0645\u06CC\u06A9\u06CC \u0648 \u062A\u0631\u0645\u06CC\u0645\u200C\u0647\u0627\u06CC \u0645\u062D\u0627\u0641\u0638\u0647\u200C\u06A9\u0627\u0631\u0627\u0646\u0647.",
      enrolledCourses: [],
      resetPasswordRequested: false,
      bookmarks: [],
      readingHistory: [],
      progress: [],
      createdAt: /* @__PURE__ */ new Date()
    },
    {
      _id: "mem-author-2",
      name: "\u062F\u06A9\u062A\u0631 \u0627\u062D\u0633\u0627\u0646 \u0631\u0627\u062F",
      email: "rad@dentalfy.local",
      password: hashPassword("author2026"),
      role: "author",
      permissions: [],
      tokenVersion: 0,
      isBot: false,
      isSuspended: false,
      profilePicture: "/images/author-default.jpg",
      specialty: "\u0627\u0646\u062F\u0648\u062F\u0646\u062A\u06CC\u06A9\u0633 \u0648 \u062F\u0631\u0645\u0627\u0646 \u0631\u06CC\u0634\u0647",
      bio: "\u0646\u0648\u06CC\u0633\u0646\u062F\u0647 \u0645\u0637\u0627\u0644\u0628 \u0622\u0645\u0648\u0632\u0634\u06CC \u062F\u0631 \u0632\u0645\u06CC\u0646\u0647 \u0641\u0627\u06CC\u0644\u06CC\u0646\u06AF \u0631\u0648\u062A\u0627\u0631\u06CC\u060C \u062A\u0639\u06CC\u06CC\u0646 \u0637\u0648\u0644 \u06A9\u0627\u0631\u06A9\u0631\u062F \u0648 \u067E\u0631\u0648\u062A\u06A9\u0644\u200C\u0647\u0627\u06CC \u067E\u0627\u06A9\u0633\u0627\u0632\u06CC \u06A9\u0627\u0646\u0627\u0644.",
      enrolledCourses: [],
      resetPasswordRequested: false,
      bookmarks: [],
      readingHistory: [],
      progress: [],
      createdAt: /* @__PURE__ */ new Date()
    },
    {
      _id: "mem-author-3",
      name: "\u062F\u06A9\u062A\u0631 \u0633\u0627\u0631\u0627 \u0645\u0639\u062A\u0645\u062F\u06CC",
      email: "motamedi@dentalfy.local",
      password: hashPassword("author2026"),
      role: "author",
      permissions: [],
      tokenVersion: 0,
      isBot: false,
      isSuspended: false,
      profilePicture: "/images/author-default.jpg",
      specialty: "\u062C\u0631\u0627\u062D\u06CC \u0641\u06A9 \u0648 \u0627\u06CC\u0645\u067E\u0644\u0646\u062A\u0648\u0644\u0648\u0698\u06CC",
      bio: "\u0646\u0648\u06CC\u0633\u0646\u062F\u0647 \u067E\u0631\u0648\u062A\u06A9\u0644\u200C\u0647\u0627\u06CC \u0628\u0627\u0644\u06CC\u0646\u06CC \u062F\u0631 \u062D\u0648\u0632\u0647 \u0627\u06CC\u0645\u067E\u0644\u0646\u062A \u0641\u0648\u0631\u06CC\u060C \u0628\u0627\u0632\u0633\u0627\u0632\u06CC \u0627\u0633\u062A\u062E\u0648\u0627\u0646 \u0648 \u062C\u0631\u0627\u062D\u06CC \u0628\u0627\u0641\u062A \u0646\u0631\u0645.",
      enrolledCourses: [],
      resetPasswordRequested: false,
      bookmarks: [],
      readingHistory: [],
      progress: [],
      createdAt: /* @__PURE__ */ new Date()
    }
  ];
}

// server.ts
init_context();

// src/server/routesAuth.ts
var import_node_crypto2 = __toESM(require("node:crypto"), 1);
init_models();
init_security();
init_context();
init_seo();
function registerAuthRoutes(app, ctx) {
  const { requireAuth, requirePermission } = createAuthMiddlewares(ctx);
  const loginLimiter = createRateLimiter({ windowMs: 15 * 60 * 1e3, max: 20, keyPrefix: "login" });
  const resetLimiter = createRateLimiter({ windowMs: 15 * 60 * 1e3, max: 10, keyPrefix: "reset" });
  const otpLimiter = createRateLimiter({ windowMs: 15 * 60 * 1e3, max: 15, keyPrefix: "otp" });
  const requestLimiter = createRateLimiter({ windowMs: 15 * 60 * 1e3, max: 10, keyPrefix: "reqsub" });
  const sentOtps = /* @__PURE__ */ new Map();
  app.get("/api/auth/me", (req, res) => {
    if (!req.authUser) {
      return res.status(401).json({ success: false, authenticated: false, user: null, error: "\u0646\u0634\u0633\u062A \u06A9\u0627\u0631\u0628\u0631\u06CC \u0645\u0639\u062A\u0628\u0631 \u0646\u06CC\u0633\u062A" });
    }
    return res.json({ success: true, authenticated: true, user: req.authUser });
  });
  app.post("/api/auth/login", loginLimiter, async (req, res) => {
    try {
      const email = assertString(req.body?.email, 254).toLowerCase();
      const password = typeof req.body?.password === "string" ? req.body.password : "";
      if (!email || !password) {
        return res.status(400).json({ success: false, error: "\u0627\u06CC\u0645\u06CC\u0644 \u0648 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0627\u0644\u0632\u0627\u0645\u06CC \u0647\u0633\u062A\u0646\u062F" });
      }
      let user = null;
      if (ctx.isDBConnected()) {
        user = await User.findOne({ email });
      } else {
        user = ctx.memoryDB.users.find((u) => u.email.toLowerCase() === email);
      }
      if (!user) {
        return res.status(401).json({ success: false, error: "\u0627\u06CC\u0645\u06CC\u0644 \u06CC\u0627 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0646\u0627\u062F\u0631\u0633\u062A \u0627\u0633\u062A" });
      }
      const mainValid = verifyPassword(password, user.password);
      const tempValid = Boolean(user.temporaryPassword && verifyPassword(password, user.temporaryPassword));
      if (!mainValid && !tempValid) {
        await recordAuditLog(ctx, req, "\u062A\u0644\u0627\u0634 \u0646\u0627\u0645\u0648\u0641\u0642 \u0648\u0631\u0648\u062F", email, "\u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0646\u0627\u0645\u0639\u062A\u0628\u0631", email);
        return res.status(401).json({ success: false, error: "\u0627\u06CC\u0645\u06CC\u0644 \u06CC\u0627 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0646\u0627\u062F\u0631\u0633\u062A \u0627\u0633\u062A" });
      }
      if (user.isSuspended) {
        return res.status(403).json({ success: false, error: "\u062D\u0633\u0627\u0628 \u06A9\u0627\u0631\u0628\u0631\u06CC \u0634\u0645\u0627 \u062A\u0639\u0644\u06CC\u0642 \u0634\u062F\u0647 \u0627\u0633\u062A. \u0644\u0637\u0641\u0627 \u0628\u0627 \u0645\u062F\u06CC\u0631\u06CC\u062A \u062A\u0645\u0627\u0633 \u0628\u06AF\u06CC\u0631\u06CC\u062F" });
      }
      user.lastLoginAt = /* @__PURE__ */ new Date();
      if (mainValid && !isPasswordHashed(user.password)) {
        user.password = hashPassword(password);
      }
      if (tempValid) {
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
      await recordAuditLog(ctx, req, "\u0648\u0631\u0648\u062F \u0645\u0648\u0641\u0642 \u0628\u0647 \u0633\u0627\u0645\u0627\u0646\u0647", safeUser.email, `\u0646\u0642\u0634: ${safeUser.role}`, safeUser.name);
      return res.json({
        success: true,
        user: safeUser,
        token
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err?.message || "\u062E\u0637\u0627 \u062F\u0631 \u0648\u0631\u0648\u062F \u0628\u0647 \u0633\u06CC\u0633\u062A\u0645" });
    }
  });
  app.post("/api/auth/logout", async (req, res) => {
    try {
      if (req.authUser) {
        if (ctx.isDBConnected()) {
          await User.updateOne({ _id: req.authUser.id }, { $inc: { tokenVersion: 1 } });
        } else {
          const u = ctx.memoryDB.users.find((x) => String(x._id || x.id) === req.authUser?.id);
          if (u) u.tokenVersion = Number(u.tokenVersion || 0) + 1;
        }
        await recordAuditLog(ctx, req, "\u062E\u0631\u0648\u062C \u0627\u0632 \u062D\u0633\u0627\u0628 \u06A9\u0627\u0631\u0628\u0631\u06CC", req.authUser.email);
      }
    } catch {
    }
    clearSessionCookie(req, res);
    return res.json({ success: true, message: "\u062E\u0631\u0648\u062C \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0627\u0646\u062C\u0627\u0645 \u0634\u062F" });
  });
  app.get("/api/auth/user/:id", requireAuth, async (req, res) => {
    const { id } = req.params;
    if (req.authUser.id !== id && !hasPermission(req.authUser, "users:manage")) {
      return res.status(403).json({ success: false, error: "\u0634\u0645\u0627 \u0645\u062C\u0648\u0632 \u0645\u0634\u0627\u0647\u062F\u0647 \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0627\u06CC\u0646 \u06A9\u0627\u0631\u0628\u0631 \u0631\u0627 \u0646\u062F\u0627\u0631\u06CC\u062F" });
    }
    let user = null;
    if (ctx.isDBConnected()) {
      user = await User.findById(id).lean().catch(() => null);
    } else {
      user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === id);
    }
    if (!user) {
      return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
    }
    return res.json(sanitizeUser(user));
  });
  app.post("/api/auth/forgot-password", resetLimiter, async (req, res) => {
    const email = assertString(req.body?.email, 254).toLowerCase();
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, error: "\u0627\u06CC\u0645\u06CC\u0644 \u0645\u0639\u062A\u0628\u0631 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
    }
    const uniformMsg = "\u062F\u0631 \u0635\u0648\u0631\u062A \u0648\u062C\u0648\u062F \u062D\u0633\u0627\u0628 \u06A9\u0627\u0631\u0628\u0631\u06CC \u0628\u0627 \u0627\u06CC\u0646 \u0627\u06CC\u0645\u06CC\u0644\u060C \u0644\u06CC\u0646\u06A9 \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0627\u0631\u0633\u0627\u0644 \u0634\u062F.";
    const rawToken = import_node_crypto2.default.randomBytes(32).toString("hex");
    const tokenDigest = hashToken(rawToken);
    const expires = new Date(Date.now() + 15 * 60 * 1e3);
    let userFound = false;
    let userName = "\u06A9\u0627\u0631\u0628\u0631 \u06AF\u0631\u0627\u0645\u06CC";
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
        subject: "\u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 - \u0622\u06A9\u0627\u062F\u0645\u06CC \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC",
        html: `
          <div dir="rtl" style="font-family: Tahoma, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 14px;">
            <h2 style="color:#0f766e;">\u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC</h2>
            <p>\u0647\u0645\u06A9\u0627\u0631 \u06AF\u0631\u0627\u0645\u06CC ${escapeHtml(userName)}\u060C</p>
            <p>\u0628\u0631\u0627\u06CC \u062A\u0639\u06CC\u06CC\u0646 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u062C\u062F\u06CC\u062F \u0631\u0648\u06CC \u062F\u06A9\u0645\u0647 \u0632\u06CC\u0631 \u06A9\u0644\u06CC\u06A9 \u06A9\u0646\u06CC\u062F (\u0627\u0639\u062A\u0628\u0627\u0631 \u0644\u06CC\u0646\u06A9 \u06F1\u06F5 \u062F\u0642\u06CC\u0642\u0647 \u0627\u0633\u062A):</p>
            <p style="text-align:center; margin: 24px 0;">
              <a href="${escapeHtml(resetLink)}" style="background:#0d9488;color:#fff;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:bold;">\u062A\u063A\u06CC\u06CC\u0631 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631</a>
            </p>
            <p style="font-size:12px;color:#64748b;">\u0627\u06AF\u0631 \u0634\u0645\u0627 \u0627\u06CC\u0646 \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0631\u0627 \u062B\u0628\u062A \u0646\u06A9\u0631\u062F\u0647\u200C\u0627\u06CC\u062F\u060C \u0627\u06CC\u0646 \u067E\u06CC\u0627\u0645 \u0631\u0627 \u0646\u0627\u062F\u06CC\u062F\u0647 \u0628\u06AF\u06CC\u0631\u06CC\u062F.</p>
          </div>
        `
      });
      await recordAuditLog(ctx, req, "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u062A\u0648\u06A9\u0646 \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0631\u0645\u0632", email, "", email);
    }
    const exposeDevToken = userFound && process.env.NODE_ENV !== "production" && process.env.ALLOW_DEV_RESET_PREVIEW === "1";
    return res.json({
      success: true,
      message: uniformMsg,
      ...exposeDevToken ? { devResetToken: rawToken } : {}
    });
  });
  app.post("/api/auth/reset-password", resetLimiter, async (req, res) => {
    const token = assertString(req.body?.token, 200);
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    if (!token || newPassword.length < 8) {
      return res.status(400).json({ success: false, error: "\u062A\u0648\u06A9\u0646 \u0645\u0639\u062A\u0628\u0631 \u0648 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u062D\u062F\u0627\u0642\u0644 \u06F8 \u06A9\u0627\u0631\u0627\u06A9\u062A\u0631\u06CC \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
    }
    const digest = hashToken(token);
    const now = Date.now();
    if (ctx.isDBConnected()) {
      const user = await User.findOne({
        resetPasswordTokenHash: digest,
        resetPasswordExpires: { $gt: new Date(now) }
      });
      if (!user) {
        return res.status(400).json({ success: false, error: "\u0644\u06CC\u0646\u06A9 \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u06CC\u0627 \u0645\u0646\u0642\u0636\u06CC \u0634\u062F\u0647 \u0627\u0633\u062A" });
      }
      user.password = hashPassword(newPassword);
      user.temporaryPassword = "";
      user.resetPasswordTokenHash = "";
      user.resetPasswordExpires = null;
      user.resetPasswordRequested = false;
      user.tokenVersion = Number(user.tokenVersion || 0) + 1;
      await user.save();
      await recordAuditLog(ctx, req, "\u0628\u0627\u0632\u0646\u0634\u0627\u0646\u06CC \u0631\u0645\u0632 \u0628\u0627 \u062A\u0648\u06A9\u0646 \u0627\u06CC\u0645\u0646", user.email, "", user.name);
    } else {
      const user = ctx.memoryDB.users.find(
        (u) => u.resetPasswordTokenHash === digest && u.resetPasswordExpires && new Date(u.resetPasswordExpires).getTime() > now
      );
      if (!user) {
        return res.status(400).json({ success: false, error: "\u0644\u06CC\u0646\u06A9 \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u06CC\u0627 \u0645\u0646\u0642\u0636\u06CC \u0634\u062F\u0647 \u0627\u0633\u062A" });
      }
      user.password = hashPassword(newPassword);
      user.temporaryPassword = "";
      user.resetPasswordTokenHash = "";
      user.resetPasswordExpires = null;
      user.resetPasswordRequested = false;
      user.tokenVersion = Number(user.tokenVersion || 0) + 1;
      await recordAuditLog(ctx, req, "\u0628\u0627\u0632\u0646\u0634\u0627\u0646\u06CC \u0631\u0645\u0632 \u0628\u0627 \u062A\u0648\u06A9\u0646 \u0627\u06CC\u0645\u0646", user.email, "", user.name);
    }
    return res.json({ success: true, message: "\u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u062A\u063A\u06CC\u06CC\u0631 \u06CC\u0627\u0641\u062A. \u0627\u06A9\u0646\u0648\u0646 \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u06CC\u062F \u0648\u0627\u0631\u062F \u0634\u0648\u06CC\u062F." });
  });
  app.post("/api/auth/reset-request", resetLimiter, async (req, res) => {
    const email = assertString(req.body?.email, 254).toLowerCase();
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, error: "\u0627\u06CC\u0645\u06CC\u0644 \u0645\u0639\u062A\u0628\u0631 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
    }
    if (ctx.isDBConnected()) {
      const user = await User.findOne({ email });
      if (user) {
        user.resetPasswordRequested = true;
        await user.save();
        await Notification.create({
          targetRole: "admin",
          title: "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0631\u0645\u0632 \u0639\u0628\u0648\u0631",
          content: `\u06A9\u0627\u0631\u0628\u0631 ${user.name} (${user.email}) \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0635\u062F\u0648\u0631 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0645\u0648\u0642\u062A \u062B\u0628\u062A \u06A9\u0631\u062F\u0647 \u0627\u0633\u062A.`
        });
        await recordAuditLog(ctx, req, "\u062B\u0628\u062A \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0631\u0645\u0632 \u062A\u0648\u0633\u0637 \u06A9\u0627\u0631\u0628\u0631", user.email, "", user.name);
      }
    } else {
      const user = ctx.memoryDB.users.find((u) => u.email.toLowerCase() === email);
      if (user) {
        user.resetPasswordRequested = true;
        ctx.memoryDB.notifications.unshift({
          _id: "not-" + Date.now(),
          targetRole: "admin",
          title: "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0631\u0645\u0632 \u0639\u0628\u0648\u0631",
          content: `\u06A9\u0627\u0631\u0628\u0631 ${user.name} (${user.email}) \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0635\u062F\u0648\u0631 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0645\u0648\u0642\u062A \u062B\u0628\u062A \u06A9\u0631\u062F\u0647 \u0627\u0633\u062A.`,
          isRead: false,
          createdAt: /* @__PURE__ */ new Date()
        });
        await recordAuditLog(ctx, req, "\u062B\u0628\u062A \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0631\u0645\u0632 \u062A\u0648\u0633\u0637 \u06A9\u0627\u0631\u0628\u0631", user.email, "", user.name);
      }
    }
    return res.json({
      success: true,
      message: "\u0627\u06AF\u0631 \u062D\u0633\u0627\u0628\u06CC \u0628\u0627 \u0627\u06CC\u0646 \u0627\u06CC\u0645\u06CC\u0644 \u062B\u0628\u062A \u0634\u062F\u0647 \u0628\u0627\u0634\u062F\u060C \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u062F\u0631 \u0635\u0641 \u0628\u0631\u0631\u0633\u06CC \u0645\u062F\u06CC\u0631 \u0642\u0631\u0627\u0631 \u06AF\u0631\u0641\u062A."
    });
  });
  app.get(
    "/api/auth/reset-requests",
    requireAuth,
    requirePermission("users:manage"),
    async (_req, res) => {
      let list = [];
      if (ctx.isDBConnected()) {
        list = await User.find({ resetPasswordRequested: true }).lean();
      } else {
        list = ctx.memoryDB.users.filter((u) => u.resetPasswordRequested);
      }
      return res.json(list.map(sanitizeUser));
    }
  );
  app.post(
    "/api/auth/reset-approve",
    requireAuth,
    requirePermission("users:manage"),
    async (req, res) => {
      const userId = assertString(req.body?.userId, 100);
      const customTemp = typeof req.body?.tempPassword === "string" ? req.body.tempPassword.trim() : "";
      if (!userId) {
        return res.status(400).json({ success: false, error: "\u0634\u0646\u0627\u0633\u0647 \u06A9\u0627\u0631\u0628\u0631 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
      }
      if (customTemp && customTemp.length < 6) {
        return res.status(400).json({ success: false, error: "\u0631\u0645\u0632 \u0645\u0648\u0642\u062A \u0628\u0627\u06CC\u062F \u062D\u062F\u0627\u0642\u0644 \u06F6 \u06A9\u0627\u0631\u0627\u06A9\u062A\u0631 \u0628\u0627\u0634\u062F" });
      }
      const rawTemp = customTemp || generateRandomPassword(10);
      const hashedTemp = hashPassword(rawTemp);
      let userEmail = "";
      let userName = "";
      if (ctx.isDBConnected()) {
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        user.temporaryPassword = hashedTemp;
        user.password = hashedTemp;
        user.resetPasswordRequested = false;
        user.tokenVersion = Number(user.tokenVersion || 0) + 1;
        await user.save();
        userEmail = user.email;
        userName = user.name;
      } else {
        const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === userId);
        if (!user) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        user.temporaryPassword = hashedTemp;
        user.password = hashedTemp;
        user.resetPasswordRequested = false;
        user.tokenVersion = Number(user.tokenVersion || 0) + 1;
        userEmail = user.email;
        userName = user.name;
      }
      await sendEmailIfConfigured({
        to: userEmail,
        subject: "\u062A\u0627\u06CC\u06CC\u062F \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 - \u0622\u06A9\u0627\u062F\u0645\u06CC \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC",
        html: `
          <div dir="rtl" style="font-family: Tahoma, sans-serif; text-align: center; padding: 20px;">
            <h2>\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0634\u0645\u0627 \u062A\u0627\u06CC\u06CC\u062F \u0634\u062F</h2>
            <p>\u0647\u0645\u06A9\u0627\u0631 \u06AF\u0631\u0627\u0645\u06CC ${escapeHtml(userName)}\u060C \u0634\u0645\u0627 \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u06CC\u062F \u0628\u0627 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0645\u0648\u0642\u062A \u0632\u06CC\u0631 \u0648\u0627\u0631\u062F \u067E\u0646\u0644 \u0634\u0648\u06CC\u062F:</p>
            <h3 style="background: #f1f5f9; padding: 10px 18px; display: inline-block; border-radius: 8px;">${escapeHtml(rawTemp)}</h3>
          </div>
        `
      });
      await recordAuditLog(ctx, req, "\u062A\u0627\u06CC\u06CC\u062F \u0628\u0627\u0632\u0646\u0634\u0627\u0646\u06CC \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u06A9\u0627\u0631\u0628\u0631", userEmail);
      return res.json({
        success: true,
        message: "\u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0645\u0648\u0642\u062A \u0635\u0627\u062F\u0631 \u0648 \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u062B\u0628\u062A \u0634\u062F",
        generatedTempPassword: rawTemp
      });
    }
  );
  app.post("/api/auth/recover-admin", resetLimiter, async (req, res) => {
    const recoveryCode = assertString(req.body?.recoveryCode, 200);
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    if (!recoveryCode || newPassword.length < 8) {
      return res.status(400).json({ success: false, error: "\u06A9\u062F \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0648 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u062C\u062F\u06CC\u062F \u062D\u062F\u0627\u0642\u0644 \u06F8 \u06A9\u0627\u0631\u0627\u06A9\u062A\u0631\u06CC \u0627\u0644\u0632\u0627\u0645\u06CC \u0647\u0633\u062A\u0646\u062F" });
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
        error: "\u06A9\u062F \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0627\u0636\u0637\u0631\u0627\u0631\u06CC \u0645\u062F\u06CC\u0631 \u062F\u0631 \u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u0645\u062D\u06CC\u0637\u06CC \u0633\u0631\u0648\u0631 (ADMIN_RECOVERY_CODE) \u067E\u06CC\u06A9\u0631\u0628\u0646\u062F\u06CC \u0646\u0634\u062F\u0647 \u0627\u0633\u062A"
      });
    }
    const envMatches = Boolean(envRecoveryCode && safeTimingEqual(recoveryCode, envRecoveryCode));
    const hashMatches = Boolean(dbCodeHash && safeTimingEqual(hashToken(recoveryCode), dbCodeHash));
    if (!envMatches && !hashMatches) {
      await recordAuditLog(ctx, req, "\u062A\u0644\u0627\u0634 \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0627\u0636\u0637\u0631\u0627\u0631\u06CC \u0645\u062F\u06CC\u0631", "admin");
      return res.status(403).json({ success: false, error: "\u06A9\u062F \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0648\u0627\u0631\u062F \u0634\u062F\u0647 \u0627\u0634\u062A\u0628\u0627\u0647 \u0627\u0633\u062A" });
    }
    const hashedPwd = hashPassword(newPassword);
    if (ctx.isDBConnected()) {
      const admin = await User.findOne({ role: "admin" });
      if (!admin) return res.status(404).json({ success: false, error: "\u062D\u0633\u0627\u0628 \u0645\u062F\u06CC\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      admin.password = hashedPwd;
      admin.temporaryPassword = "";
      admin.tokenVersion = Number(admin.tokenVersion || 0) + 1;
      await admin.save();
    } else {
      const admin = ctx.memoryDB.users.find((u) => u.role === "admin");
      if (!admin) return res.status(404).json({ success: false, error: "\u062D\u0633\u0627\u0628 \u0645\u062F\u06CC\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      admin.password = hashedPwd;
      admin.temporaryPassword = "";
      admin.tokenVersion = Number(admin.tokenVersion || 0) + 1;
    }
    await recordAuditLog(ctx, req, "\u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0627\u0636\u0637\u0631\u0627\u0631\u06CC \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0645\u062F\u06CC\u0631", "admin");
    return res.json({ success: true, message: "\u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0645\u062F\u06CC\u0631 \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u062A\u063A\u06CC\u06CC\u0631 \u06A9\u0631\u062F" });
  });
  app.post("/api/profile/update", requireAuth, async (req, res) => {
    const requestedId = assertString(req.body?.userId, 100);
    const targetId = requestedId && req.authUser.role === "admin" ? requestedId : req.authUser.id;
    if (requestedId && requestedId !== req.authUser.id && req.authUser.role !== "admin") {
      return res.status(403).json({ success: false, error: "\u0634\u0645\u0627 \u0645\u062C\u0627\u0632 \u0628\u0647 \u0648\u06CC\u0631\u0627\u06CC\u0634 \u067E\u0631\u0648\u0641\u0627\u06CC\u0644 \u0633\u0627\u06CC\u0631 \u06A9\u0627\u0631\u0628\u0631\u0627\u0646 \u0646\u06CC\u0633\u062A\u06CC\u062F" });
    }
    const name = assertString(req.body?.name, 120);
    const email = assertString(req.body?.email, 254).toLowerCase();
    const oldPassword = typeof req.body?.oldPassword === "string" ? req.body.oldPassword : "";
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    const profilePicture = req.body?.profilePicture !== void 0 ? sanitizeUrl(req.body.profilePicture, { allowDataImage: true }) : void 0;
    const gender = req.body?.gender;
    const bio = req.body?.bio !== void 0 ? assertString(req.body.bio, 1500) : void 0;
    const specialty = req.body?.specialty !== void 0 ? assertString(req.body.specialty, 200) : void 0;
    if (email && !isValidEmail(email)) {
      return res.status(400).json({ success: false, error: "\u0641\u0631\u0645\u062A \u0627\u06CC\u0645\u06CC\u0644 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A" });
    }
    if (newPassword && newPassword.length < 6) {
      return res.status(400).json({ success: false, error: "\u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u062C\u062F\u06CC\u062F \u0628\u0627\u06CC\u062F \u062D\u062F\u0627\u0642\u0644 \u06F6 \u06A9\u0627\u0631\u0627\u06A9\u062A\u0631 \u0628\u0627\u0634\u062F" });
    }
    try {
      let updatedUser = null;
      let passwordChanged = false;
      if (ctx.isDBConnected()) {
        const user = await User.findById(targetId);
        if (!user) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        if (email && email !== user.email) {
          const emailTaken = await User.findOne({ email, _id: { $ne: targetId } }).lean();
          if (emailTaken) return res.status(400).json({ success: false, error: "\u0627\u06CC\u0646 \u0627\u06CC\u0645\u06CC\u0644 \u0642\u0628\u0644\u0627\u064B \u062B\u0628\u062A \u0634\u062F\u0647 \u0627\u0633\u062A" });
          user.email = email;
        }
        if (newPassword) {
          const oldValid = verifyPassword(oldPassword, user.password) || Boolean(user.temporaryPassword && verifyPassword(oldPassword, user.temporaryPassword));
          if (!oldValid) {
            return res.status(400).json({ success: false, error: "\u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0641\u0639\u0644\u06CC \u0627\u0634\u062A\u0628\u0627\u0647 \u0627\u0633\u062A" });
          }
          user.password = hashPassword(newPassword);
          user.temporaryPassword = "";
          user.tokenVersion = Number(user.tokenVersion || 0) + 1;
          passwordChanged = true;
        }
        if (name) user.name = name;
        if (profilePicture !== void 0) user.profilePicture = profilePicture;
        if (gender && ["male", "female", "other", ""].includes(gender)) user.gender = gender;
        if (bio !== void 0) user.bio = bio;
        if (specialty !== void 0) user.specialty = specialty;
        await user.save();
        updatedUser = user;
      } else {
        const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === targetId);
        if (!user) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        if (email && email !== user.email) {
          const emailTaken = ctx.memoryDB.users.find(
            (u) => u.email.toLowerCase() === email && String(u._id || u.id) !== targetId
          );
          if (emailTaken) return res.status(400).json({ success: false, error: "\u0627\u06CC\u0646 \u0627\u06CC\u0645\u06CC\u0644 \u0642\u0628\u0644\u0627\u064B \u062B\u0628\u062A \u0634\u062F\u0647 \u0627\u0633\u062A" });
          user.email = email;
        }
        if (newPassword) {
          const oldValid = verifyPassword(oldPassword, user.password) || Boolean(user.temporaryPassword && verifyPassword(oldPassword, user.temporaryPassword));
          if (!oldValid) {
            return res.status(400).json({ success: false, error: "\u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0641\u0639\u0644\u06CC \u0627\u0634\u062A\u0628\u0627\u0647 \u0627\u0633\u062A" });
          }
          user.password = hashPassword(newPassword);
          user.temporaryPassword = "";
          user.tokenVersion = Number(user.tokenVersion || 0) + 1;
          passwordChanged = true;
        }
        if (name) user.name = name;
        if (profilePicture !== void 0) user.profilePicture = profilePicture;
        if (gender && ["male", "female", "other", ""].includes(gender)) user.gender = gender;
        if (bio !== void 0) user.bio = bio;
        if (specialty !== void 0) user.specialty = specialty;
        updatedUser = user;
      }
      const safe = sanitizeUser(updatedUser);
      if (passwordChanged && targetId === req.authUser.id) {
        const newToken = signSessionToken(safe.id, safe.tokenVersion);
        setSessionCookie(req, res, newToken);
      }
      await recordAuditLog(ctx, req, "\u0628\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u067E\u0631\u0648\u0641\u0627\u06CC\u0644 \u06A9\u0627\u0631\u0628\u0631\u06CC", safe.email);
      return res.json({ success: true, message: "\u067E\u0631\u0648\u0641\u0627\u06CC\u0644 \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0628\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u0634\u062F", user: safe });
    } catch (err) {
      return res.status(500).json({ success: false, error: err?.message || "\u062E\u0637\u0627 \u062F\u0631 \u0628\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u067E\u0631\u0648\u0641\u0627\u06CC\u0644" });
    }
  });
  app.post("/api/requests/submit", requestLimiter, async (req, res) => {
    const name = assertString(req.body?.name, 120);
    const email = assertString(req.body?.email, 254).toLowerCase();
    const bio = assertString(req.body?.bio, 1500);
    if (!name || !isValidEmail(email)) {
      return res.status(400).json({ success: false, error: "\u0646\u0627\u0645 \u0648 \u0627\u06CC\u0645\u06CC\u0644 \u0645\u0639\u062A\u0628\u0631 \u0627\u0644\u0632\u0627\u0645\u06CC \u0647\u0633\u062A\u0646\u062F" });
    }
    if (ctx.isDBConnected()) {
      const emailExists = await User.findOne({ email }).lean();
      if (emailExists) return res.status(400).json({ success: false, error: "\u0627\u06CC\u0646 \u0627\u06CC\u0645\u06CC\u0644 \u0642\u0628\u0644\u0627\u064B \u062B\u0628\u062A \u0646\u0627\u0645 \u0634\u062F\u0647 \u0627\u0633\u062A" });
      await AccountRequest.create({ name, email, bio, status: "pending" });
    } else {
      const emailExists = ctx.memoryDB.users.find((u) => u.email.toLowerCase() === email);
      if (emailExists) return res.status(400).json({ success: false, error: "\u0627\u06CC\u0646 \u0627\u06CC\u0645\u06CC\u0644 \u0642\u0628\u0644\u0627\u064B \u062B\u0628\u062A \u0646\u0627\u0645 \u0634\u062F\u0647 \u0627\u0633\u062A" });
      ctx.memoryDB.accountRequests.push({
        _id: "req-" + Date.now(),
        name,
        email,
        bio,
        status: "pending",
        createdAt: /* @__PURE__ */ new Date()
      });
    }
    return res.json({ success: true, message: "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0634\u0645\u0627 \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u062B\u0628\u062A \u0634\u062F \u0648 \u062F\u0631 \u0635\u0641 \u0628\u0631\u0631\u0633\u06CC \u0645\u062F\u06CC\u0631 \u0642\u0631\u0627\u0631 \u06AF\u0631\u0641\u062A" });
  });
  app.get(
    "/api/requests/list",
    requireAuth,
    requirePermission("users:manage"),
    async (_req, res) => {
      let list = [];
      if (ctx.isDBConnected()) {
        list = await AccountRequest.find().select("-password").sort({ createdAt: -1 }).lean();
      } else {
        list = [...ctx.memoryDB.accountRequests].reverse().map(({ password: _p, ...rest }) => rest);
      }
      return res.json(list);
    }
  );
  app.post(
    "/api/requests/action",
    requireAuth,
    requirePermission("users:manage"),
    async (req, res) => {
      const requestId = assertString(req.body?.requestId, 100);
      const action = assertString(req.body?.action, 20);
      const adminMessage = assertString(req.body?.adminMessage, 1e3);
      if (!requestId || !["approve", "reject"].includes(action)) {
        return res.status(400).json({ success: false, error: "\u0634\u0646\u0627\u0633\u0647 \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0648 \u0646\u0648\u0639 \u0639\u0645\u0644\u06CC\u0627\u062A \u0645\u0639\u062A\u0628\u0631 \u0627\u0644\u0632\u0627\u0645\u06CC \u0647\u0633\u062A\u0646\u062F" });
      }
      let requestItem = null;
      if (ctx.isDBConnected()) {
        requestItem = await AccountRequest.findById(requestId);
      } else {
        requestItem = ctx.memoryDB.accountRequests.find((r) => r._id === requestId);
      }
      if (!requestItem) {
        return res.status(404).json({ success: false, error: "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0645\u0648\u0631\u062F \u0646\u0638\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      }
      if (action === "approve") {
        const storedOrGeneratedPwd = requestItem.password && isPasswordHashed(requestItem.password) ? requestItem.password : hashPassword(requestItem.password || generateRandomPassword(12));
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
              profilePicture: "/images/author-default.jpg"
            });
          }
          requestItem.status = "approved";
          await requestItem.save();
          await Notification.create({
            userId: null,
            targetRole: "author",
            title: "\u062A\u0628\u0631\u06CC\u06A9! \u062D\u0633\u0627\u0628 \u06A9\u0627\u0631\u0628\u0631\u06CC \u0634\u0645\u0627 \u062A\u0627\u06CC\u06CC\u062F \u0634\u062F",
            content: `\u0647\u0645\u06A9\u0627\u0631 \u06AF\u0631\u0627\u0645\u06CC ${requestItem.name}\u060C \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0634\u0645\u0627 \u0628\u0631\u0627\u06CC \u0639\u0636\u0648\u06CC\u062A \u062F\u0631 \u062A\u06CC\u0645 \u0639\u0644\u0645\u06CC \u062A\u0627\u06CC\u06CC\u062F \u0634\u062F.`,
            isRead: false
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
              createdAt: /* @__PURE__ */ new Date()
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
          subject: action === "approve" ? "\u062A\u0627\u06CC\u06CC\u062F \u062D\u0633\u0627\u0628 \u06A9\u0627\u0631\u0628\u0631\u06CC \u0646\u0648\u06CC\u0633\u0646\u062F\u0647 - \u0622\u06A9\u0627\u062F\u0645\u06CC \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC" : "\u0648\u0636\u0639\u06CC\u062A \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0639\u0636\u0648\u06CC\u062A - \u0622\u06A9\u0627\u062F\u0645\u06CC \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC",
          html: `
            <div dir="rtl" style="font-family: Tahoma, sans-serif; text-align: right; padding: 20px;">
              <h2>\u06A9\u0627\u0631\u0628\u0631 \u06AF\u0631\u0627\u0645\u06CC\u060C ${escapeHtml(requestItem.name)}</h2>
              <p>\u0648\u0636\u0639\u06CC\u062A \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0639\u0636\u0648\u06CC\u062A \u0634\u0645\u0627 \u0628\u0631\u0631\u0633\u06CC \u0634\u062F: <strong>${action === "approve" ? "\u062A\u0627\u06CC\u06CC\u062F \u0634\u062F\u0647" : "\u0631\u062F \u0634\u062F\u0647"}</strong></p>
              <div style="background: #f8fafc; padding: 15px; border-right: 4px solid #0d9488; margin-top: 20px;">
                <p style="margin:0; font-weight: bold;">\u067E\u06CC\u0627\u0645 \u0645\u062F\u06CC\u0631\u06CC\u062A:</p>
                <p style="margin-top: 10px;">${escapeHtml(adminMessage)}</p>
              </div>
            </div>
          `
        });
      }
      await recordAuditLog(ctx, req, action === "approve" ? "\u062A\u0627\u06CC\u06CC\u062F \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0646\u0648\u06CC\u0633\u0646\u062F\u06AF\u06CC" : "\u0631\u062F \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0646\u0648\u06CC\u0633\u0646\u062F\u06AF\u06CC", requestItem.email);
      return res.json({
        success: true,
        message: action === "approve" ? "\u062D\u0633\u0627\u0628 \u06A9\u0627\u0631\u0628\u0631\u06CC \u0646\u0648\u06CC\u0633\u0646\u062F\u0647 \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u062A\u0627\u06CC\u06CC\u062F \u0634\u062F." : "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0631\u062F \u0634\u062F."
      });
    }
  );
  app.post("/api/auth/send-otp", otpLimiter, async (req, res) => {
    const email = assertString(req.body?.email, 254).toLowerCase();
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, error: "\u0622\u062F\u0631\u0633 \u0627\u06CC\u0645\u06CC\u0644 \u0645\u0639\u062A\u0628\u0631 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
    }
    const code = String(import_node_crypto2.default.randomInt(1e5, 999999));
    sentOtps.set(email, {
      codeHash: hashToken(code),
      expiresAt: Date.now() + 5 * 60 * 1e3,
      attempts: 0
    });
    const gmailUser = process.env.GMAIL_USER;
    const gmailPass = process.env.GMAIL_PASS;
    if (gmailUser && gmailPass) {
      const mailRes = await sendEmailIfConfigured({
        to: email,
        subject: "\u06A9\u062F \u062A\u0623\u06CC\u06CC\u062F \u0639\u0636\u0648\u06CC\u062A \u062F\u0631 \u0622\u06A9\u0627\u062F\u0645\u06CC \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC",
        html: `
          <div dir="rtl" style="font-family: Tahoma, sans-serif; max-width: 500px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 16px; padding: 28px; background: #fff;">
            <h1 style="color: #0d9488; font-size: 22px; text-align: center;">\u0622\u06A9\u0627\u062F\u0645\u06CC \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC</h1>
            <p style="font-size: 14px; color: #475569;">\u062C\u0647\u062A \u062A\u06A9\u0645\u06CC\u0644 \u062B\u0628\u062A\u200C\u0646\u0627\u0645 \u062F\u0631 \u0622\u06A9\u0627\u062F\u0645\u06CC \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC \u0627\u0632 \u06A9\u062F \u062A\u0627\u06CC\u06CC\u062F \u0632\u06CC\u0631 \u0627\u0633\u062A\u0641\u0627\u062F\u0647 \u0646\u0645\u0627\u06CC\u06CC\u062F (\u0627\u0639\u062A\u0628\u0627\u0631 \u06F5 \u062F\u0642\u06CC\u0642\u0647):</p>
            <div style="text-align: center; margin: 28px 0;">
              <span style="font-family: monospace; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #0d9488; padding: 12px 24px; background: #f0fdfa; border: 2px dashed #0d9488; border-radius: 12px;">${escapeHtml(code)}</span>
            </div>
          </div>
        `
      });
      if (!mailRes.sent) {
        return res.status(500).json({ success: false, error: "\u062E\u0637\u0627 \u062F\u0631 \u0627\u0631\u0633\u0627\u0644 \u0627\u06CC\u0645\u06CC\u0644 \u06A9\u062F \u062A\u0627\u06CC\u06CC\u062F" });
      }
      return res.json({ success: true, message: "\u06A9\u062F \u062A\u0623\u06CC\u06CC\u062F \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0628\u0647 \u0627\u06CC\u0645\u06CC\u0644 \u0634\u0645\u0627 \u0627\u0631\u0633\u0627\u0644 \u0634\u062F" });
    }
    const exposeDevOtp = process.env.NODE_ENV !== "production";
    console.warn(`[OTP] Gmail not configured; OTP generated for ${email}`);
    return res.json({
      success: true,
      message: exposeDevOtp ? "\u06A9\u062F \u062A\u0623\u06CC\u06CC\u062F \u062F\u0631 \u0645\u062D\u06CC\u0637 \u0622\u0632\u0645\u0627\u06CC\u0634\u06CC \u0635\u0627\u062F\u0631 \u0634\u062F" : "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u06A9\u062F \u062A\u0627\u06CC\u06CC\u062F \u062B\u0628\u062A \u0634\u062F",
      ...exposeDevOtp ? { code } : {}
    });
  });
  function verifyOtpOrFail(email, otpCode) {
    const entry = sentOtps.get(email);
    if (!entry) {
      return { ok: false, status: 400, error: "\u06A9\u062F \u062A\u0627\u06CC\u06CC\u062F \u0628\u0631\u0627\u06CC \u0627\u06CC\u0646 \u0627\u06CC\u0645\u06CC\u0644 \u0627\u0631\u0633\u0627\u0644 \u0646\u0634\u062F\u0647 \u06CC\u0627 \u0645\u0646\u0642\u0636\u06CC \u0634\u062F\u0647 \u0627\u0633\u062A" };
    }
    if (Date.now() > entry.expiresAt) {
      sentOtps.delete(email);
      return { ok: false, status: 400, error: "\u06A9\u062F \u062A\u0627\u06CC\u06CC\u062F \u0645\u0646\u0642\u0636\u06CC \u0634\u062F\u0647 \u0627\u0633\u062A. \u0644\u0637\u0641\u0627\u064B \u0645\u062C\u062F\u062F\u0627\u064B \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u06A9\u0646\u06CC\u062F" };
    }
    entry.attempts += 1;
    if (entry.attempts > 5) {
      sentOtps.delete(email);
      return { ok: false, status: 429, error: "\u062A\u0639\u062F\u0627\u062F \u062A\u0644\u0627\u0634\u200C\u0647\u0627\u06CC \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0628\u06CC\u0634 \u0627\u0632 \u062D\u062F \u0645\u062C\u0627\u0632 \u0628\u0648\u062F. \u0644\u0637\u0641\u0627\u064B \u06A9\u062F \u062C\u062F\u06CC\u062F \u062F\u0631\u06CC\u0627\u0641\u062A \u06A9\u0646\u06CC\u062F" };
    }
    if (!safeTimingEqual(hashToken(otpCode.trim()), entry.codeHash)) {
      return { ok: false, status: 400, error: "\u06A9\u062F \u062A\u0627\u06CC\u06CC\u062F \u0648\u0627\u0631\u062F \u0634\u062F\u0647 \u0627\u0634\u062A\u0628\u0627\u0647 \u0627\u0633\u062A" };
    }
    sentOtps.delete(email);
    return { ok: true };
  }
  app.post("/api/auth/register-student", otpLimiter, async (req, res) => {
    const name = assertString(req.body?.name, 120);
    const email = assertString(req.body?.email, 254).toLowerCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const phoneNumber = assertString(req.body?.phoneNumber, 30);
    const otpCode = assertString(req.body?.otpCode, 20);
    const gender = assertString(req.body?.gender, 20);
    if (!name || !isValidEmail(email) || password.length < 6 || !phoneNumber || !otpCode || !gender) {
      return res.status(400).json({ success: false, error: "\u062A\u0645\u0627\u0645\u06CC \u0641\u06CC\u0644\u062F\u0647\u0627 \u0648 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u062D\u062F\u0627\u0642\u0644 \u06F6 \u06A9\u0627\u0631\u0627\u06A9\u062A\u0631\u06CC \u0627\u0644\u0632\u0627\u0645\u06CC \u0647\u0633\u062A\u0646\u062F" });
    }
    const otpCheck = verifyOtpOrFail(email, otpCode);
    if ("status" in otpCheck) {
      return res.status(otpCheck.status).json({ success: false, error: otpCheck.error });
    }
    const safeGender = ["male", "female", "other"].includes(gender) ? gender : "";
    const pwdHash = hashPassword(password);
    try {
      let safeUser = null;
      if (ctx.isDBConnected()) {
        const existingEmail = await User.findOne({ email }).lean();
        if (existingEmail) return res.status(400).json({ success: false, error: "\u0627\u06CC\u0646 \u0627\u06CC\u0645\u06CC\u0644 \u0642\u0628\u0644\u0627\u064B \u062B\u0628\u062A\u200C\u0646\u0627\u0645 \u0634\u062F\u0647 \u0627\u0633\u062A" });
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
          progress: []
        });
        await Notification.create({
          targetRole: "admin",
          title: "\u0639\u0636\u0648\u06CC\u062A \u062F\u0627\u0646\u0634\u062C\u0648\u06CC \u062C\u062F\u06CC\u062F",
          content: `\u062F\u0627\u0646\u0634\u062C\u0648 \u062C\u062F\u06CC\u062F ${name} \u062F\u0631 \u0622\u06A9\u0627\u062F\u0645\u06CC \u0639\u0636\u0648 \u0634\u062F.`
        });
        safeUser = sanitizeUser(newUser);
      } else {
        const existingEmail = ctx.memoryDB.users.find((u) => u.email.toLowerCase() === email);
        if (existingEmail) return res.status(400).json({ success: false, error: "\u0627\u06CC\u0646 \u0627\u06CC\u0645\u06CC\u0644 \u0642\u0628\u0644\u0627\u064B \u062B\u0628\u062A\u200C\u0646\u0627\u0645 \u0634\u062F\u0647 \u0627\u0633\u062A" });
        const newUserObj = {
          _id: "mem-student-" + Date.now(),
          name,
          email,
          password: pwdHash,
          phoneNumber,
          gender,
          role: "student",
          permissions: [],
          tokenVersion: 0,
          profilePicture: "/images/author-default.jpg",
          enrolledCourses: [],
          bookmarks: [],
          readingHistory: [],
          progress: [],
          createdAt: /* @__PURE__ */ new Date()
        };
        ctx.memoryDB.users.push(newUserObj);
        safeUser = sanitizeUser(newUserObj);
      }
      const token = signSessionToken(safeUser.id, safeUser.tokenVersion);
      setSessionCookie(req, res, token);
      await recordAuditLog(ctx, req, "\u062B\u0628\u062A\u200C\u0646\u0627\u0645 \u062F\u0627\u0646\u0634\u062C\u0648", email, "", name);
      return res.json({ success: true, user: safeUser, token });
    } catch (err) {
      return res.status(500).json({ success: false, error: err?.message || "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
    }
  });
  app.post("/api/auth/register-author", otpLimiter, async (req, res) => {
    const name = assertString(req.body?.name, 120);
    const email = assertString(req.body?.email, 254).toLowerCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const phoneNumber = assertString(req.body?.phoneNumber, 30);
    const gender = assertString(req.body?.gender, 20);
    const bio = assertString(req.body?.bio, 1500);
    const otpCode = assertString(req.body?.otpCode, 20);
    if (!name || !isValidEmail(email) || password.length < 6 || !phoneNumber || !otpCode || !gender) {
      return res.status(400).json({ success: false, error: "\u062A\u0645\u0627\u0645\u06CC \u0641\u06CC\u0644\u062F\u0647\u0627 \u0648 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u062D\u062F\u0627\u0642\u0644 \u06F6 \u06A9\u0627\u0631\u0627\u06A9\u062A\u0631\u06CC \u0627\u0644\u0632\u0627\u0645\u06CC \u0647\u0633\u062A\u0646\u062F" });
    }
    const otpCheck = verifyOtpOrFail(email, otpCode);
    if ("status" in otpCheck) {
      return res.status(otpCheck.status).json({ success: false, error: otpCheck.error });
    }
    const safeGender = ["male", "female", "other"].includes(gender) ? gender : "";
    const pwdHash = hashPassword(password);
    try {
      if (ctx.isDBConnected()) {
        const existingEmail = await User.findOne({ email }).lean();
        if (existingEmail) return res.status(400).json({ success: false, error: "\u0627\u06CC\u0646 \u0627\u06CC\u0645\u06CC\u0644 \u0642\u0628\u0644\u0627\u064B \u062F\u0631 \u0633\u06CC\u0633\u062A\u0645 \u062B\u0628\u062A \u0634\u062F\u0647 \u0627\u0633\u062A" });
        const existingReq = await AccountRequest.findOne({ email, status: "pending" }).lean();
        if (existingReq) return res.status(400).json({ success: false, error: "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0628\u0631\u0631\u0633\u06CC\u200C\u0646\u0634\u062F\u0647\u200C\u0627\u06CC \u0628\u0627 \u0627\u06CC\u0646 \u0627\u06CC\u0645\u06CC\u0644 \u0627\u0632 \u0642\u0628\u0644 \u0648\u062C\u0648\u062F \u062F\u0627\u0631\u062F" });
        await AccountRequest.create({
          name,
          email,
          password: pwdHash,
          phoneNumber,
          gender: safeGender,
          bio,
          status: "pending"
        });
        await Notification.create({
          targetRole: "admin",
          title: "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0646\u0648\u06CC\u0633\u0646\u062F\u0647 \u062C\u062F\u06CC\u062F",
          content: `\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0639\u0636\u0648\u06CC\u062A \u0647\u06CC\u0626\u062A \u0639\u0644\u0645\u06CC \u0627\u0632 \u0637\u0631\u0641 ${name} \u062B\u0628\u062A \u0634\u062F.`
        });
      } else {
        const existingEmail = ctx.memoryDB.users.find((u) => u.email.toLowerCase() === email);
        if (existingEmail) return res.status(400).json({ success: false, error: "\u0627\u06CC\u0646 \u0627\u06CC\u0645\u06CC\u0644 \u0642\u0628\u0644\u0627\u064B \u062B\u0628\u062A \u0646\u0627\u0645 \u0634\u062F\u0647 \u0627\u0633\u062A" });
        const reqExists = ctx.memoryDB.accountRequests.find((r) => r.email.toLowerCase() === email && r.status === "pending");
        if (reqExists) return res.status(400).json({ success: false, error: "\u06CC\u06A9 \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0628\u0627 \u0627\u06CC\u0646 \u0627\u06CC\u0645\u06CC\u0644 \u0648\u062C\u0648\u062F \u062F\u0627\u0631\u062F" });
        ctx.memoryDB.accountRequests.push({
          _id: "req-" + Date.now(),
          name,
          email,
          bio,
          password: pwdHash,
          phoneNumber,
          gender,
          status: "pending",
          createdAt: /* @__PURE__ */ new Date()
        });
      }
      await recordAuditLog(ctx, req, "\u062B\u0628\u062A \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0639\u0636\u0648\u06CC\u062A \u0646\u0648\u06CC\u0633\u0646\u062F\u0647", email, "", name);
      return res.json({ success: true, message: "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0634\u0645\u0627 \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u062B\u0628\u062A \u0634\u062F \u0648 \u062F\u0631 \u0627\u0646\u062A\u0638\u0627\u0631 \u062A\u0627\u06CC\u06CC\u062F \u0645\u062F\u06CC\u0631\u06CC\u062A \u0627\u0633\u062A." });
    } catch (err) {
      return res.status(500).json({ success: false, error: err?.message || "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631 \u062F\u0631 \u062B\u0628\u062A\u200C\u0646\u0627\u0645 \u0646\u0648\u06CC\u0633\u0646\u062F\u0647" });
    }
  });
  void AuditLog;
}

// src/server/routesContent.ts
var import_mongoose3 = __toESM(require("mongoose"), 1);
var import_cloudinary = require("cloudinary");
var import_genai = require("@google/genai");
init_models();
init_security();
init_context();
function registerContentRoutes(app, ctx) {
  const { requireAuth, requirePermission } = createAuthMiddlewares(ctx);
  const publicWriteLimiter = createRateLimiter({ windowMs: 15 * 60 * 1e3, max: 30, keyPrefix: "pubcmt" });
  const aiGenLimiter = createRateLimiter({ windowMs: 15 * 60 * 1e3, max: 15, keyPrefix: "aigen" });
  function sanitizeChapters(rawChapters) {
    if (!Array.isArray(rawChapters)) return [];
    return rawChapters.map((ch, idx) => ({
      id: assertString(ch?.id, 80) || `ch-${Date.now()}-${idx}`,
      title: assertString(ch?.title, 200),
      description: assertString(ch?.description, 500),
      lessonPostIds: Array.isArray(ch?.lessonPostIds) ? ch.lessonPostIds.map((pid) => assertString(pid, 100)).filter(Boolean) : []
    })).filter((ch) => Boolean(ch.title));
  }
  app.get("/api/courses", async (req, res) => {
    try {
      const caller = req.authUser;
      const isStaff = Boolean(
        caller && (["admin", "editor", "author"].includes(caller.role) || hasPermission(caller, "courses:manage"))
      );
      let courses = ctx.isDBConnected() ? await Course.find().sort({ createdAt: 1 }).lean() : ctx.memoryDB.courses;
      if (!isStaff) {
        courses = courses.filter((c) => c.status !== "draft");
      }
      if (ctx.isDBConnected()) {
        const [usersWithEnrollments, publishedPosts] = await Promise.all([
          User.find({ enrolledCourses: { $exists: true, $ne: [] } }).select("enrolledCourses").lean(),
          Post.find({ status: "published" }).select("course").lean()
        ]);
        courses = courses.map((c) => {
          const cid = String(c._id);
          const enrollmentCount = usersWithEnrollments.filter(
            (u) => Array.isArray(u.enrolledCourses) && u.enrolledCourses.includes(cid)
          ).length;
          const publishedPostsCount = publishedPosts.filter((p) => String(p.course || "") === cid).length;
          return {
            status: c.status || "published",
            visibility: c.visibility || "public",
            ...c,
            enrollmentCount,
            publishedPostsCount
          };
        });
      } else {
        courses = courses.map((c) => {
          const cid = String(c._id);
          const enrollmentCount = ctx.memoryDB.users.filter(
            (u) => Array.isArray(u.enrolledCourses) && u.enrolledCourses.includes(cid)
          ).length;
          const publishedPostsCount = ctx.memoryDB.posts.filter(
            (p) => p.status === "published" && String(p.course?._id || p.course || "") === cid
          ).length;
          return {
            status: c.status || "published",
            visibility: c.visibility || "public",
            ...c,
            enrollmentCount,
            publishedPostsCount
          };
        });
      }
      return res.json(courses);
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });
  app.get("/api/courses/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const caller = req.authUser;
      const isStaff = Boolean(
        caller && (["admin", "editor", "author"].includes(caller.role) || hasPermission(caller, "courses:manage"))
      );
      let course = null;
      if (ctx.isDBConnected()) {
        course = await Course.findById(id).lean().catch(() => null);
      } else {
        course = ctx.memoryDB.courses.find((c) => String(c._id) === id) || null;
      }
      if (!course || !isStaff && course.status === "draft") {
        return res.status(404).json({ success: false, error: "\u062F\u0648\u0631\u0647 \u0645\u0648\u0631\u062F \u0646\u0638\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      }
      let posts = [];
      let enrollmentCount = 0;
      let reviewsCount = 0;
      let qnaCount = 0;
      if (ctx.isDBConnected()) {
        const [coursePosts, enrolledUsers, rc, qc] = await Promise.all([
          Post.find({ course: id, status: "published" }).populate({ path: "author", model: User, select: "name profilePicture specialty" }).select("title slug summary coverImage category tags views createdAt author").sort({ createdAt: 1 }).lean(),
          User.countDocuments({ enrolledCourses: id }),
          Review.countDocuments({ courseId: id, isApproved: true }),
          Qna.countDocuments({ courseId: id, isApproved: true })
        ]);
        posts = coursePosts;
        enrollmentCount = enrolledUsers;
        reviewsCount = rc;
        qnaCount = qc;
      } else {
        posts = ctx.memoryDB.posts.filter((p) => p.status === "published" && String(p.course?._id || p.course || "") === id).map((p) => {
          const aid = typeof p.author === "object" ? p.author?._id || p.author?.id : p.author;
          const authorObj = ctx.memoryDB.users.find((u) => String(u._id || u.id) === String(aid));
          return {
            ...p,
            author: authorObj ? { _id: authorObj._id, name: authorObj.name, profilePicture: authorObj.profilePicture, specialty: authorObj.specialty || "" } : p.author
          };
        });
        enrollmentCount = ctx.memoryDB.users.filter(
          (u) => Array.isArray(u.enrolledCourses) && u.enrolledCourses.includes(id)
        ).length;
        reviewsCount = ctx.memoryDB.reviews.filter((r) => r.courseId === id && r.isApproved).length;
        qnaCount = ctx.memoryDB.qnas.filter((q) => q.courseId === id && q.isApproved).length;
      }
      const isEnrolled = Boolean(
        caller && Array.isArray(caller.enrolledCourses) && caller.enrolledCourses.includes(String(course._id))
      );
      return res.json({
        ...course,
        status: course.status || "published",
        visibility: course.visibility || "public",
        enrollmentCount,
        reviewsCount,
        qnaCount,
        isEnrolled,
        posts
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err?.message || "\u062E\u0637\u0627 \u062F\u0631 \u062F\u0631\u06CC\u0627\u0641\u062A \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u062F\u0648\u0631\u0647" });
    }
  });
  app.post("/api/courses/:id/enroll", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const action = req.body?.action === "unenroll" ? "unenroll" : "enroll";
      const course = ctx.isDBConnected() ? await Course.findById(id).lean().catch(() => null) : ctx.memoryDB.courses.find((c) => String(c._id) === id);
      if (!course || course.status === "draft") {
        return res.status(404).json({ success: false, error: "\u062F\u0648\u0631\u0647 \u0642\u0627\u0628\u0644 \u062B\u0628\u062A\u200C\u0646\u0627\u0645 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      }
      let enrolledCourses = [];
      let enrollmentCount = 0;
      if (ctx.isDBConnected()) {
        const user = await User.findById(req.authUser.id);
        if (!user) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        const current = Array.isArray(user.enrolledCourses) ? user.enrolledCourses.map(String) : [];
        if (action === "unenroll") {
          user.enrolledCourses = current.filter((cid) => cid !== id);
        } else if (!current.includes(id)) {
          user.enrolledCourses = [...current, id];
        }
        await user.save();
        enrolledCourses = user.enrolledCourses;
        enrollmentCount = await User.countDocuments({ enrolledCourses: id });
      } else {
        const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === req.authUser.id);
        if (!user) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        const current = Array.isArray(user.enrolledCourses) ? user.enrolledCourses.map(String) : [];
        if (action === "unenroll") {
          user.enrolledCourses = current.filter((cid) => cid !== id);
        } else if (!current.includes(id)) {
          user.enrolledCourses = [...current, id];
        }
        enrolledCourses = user.enrolledCourses;
        enrollmentCount = ctx.memoryDB.users.filter(
          (u) => Array.isArray(u.enrolledCourses) && u.enrolledCourses.includes(id)
        ).length;
      }
      const isEnrolled = enrolledCourses.includes(id);
      await recordAuditLog(ctx, req, isEnrolled ? "\u062B\u0628\u062A\u200C\u0646\u0627\u0645 \u062F\u0631 \u062F\u0648\u0631\u0647" : "\u0644\u063A\u0648 \u062B\u0628\u062A\u200C\u0646\u0627\u0645 \u062F\u0648\u0631\u0647", course.title || id);
      return res.json({
        success: true,
        isEnrolled,
        enrolledCourses,
        enrollmentCount,
        message: isEnrolled ? "\u062B\u0628\u062A\u200C\u0646\u0627\u0645 \u0634\u0645\u0627 \u062F\u0631 \u0627\u06CC\u0646 \u062F\u0648\u0631\u0647 \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0627\u0646\u062C\u0627\u0645 \u0634\u062F" : "\u062B\u0628\u062A\u200C\u0646\u0627\u0645 \u0634\u0645\u0627 \u0644\u063A\u0648 \u0634\u062F"
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err?.message || "\u062E\u0637\u0627 \u062F\u0631 \u062B\u0628\u062A\u200C\u0646\u0627\u0645 \u062F\u0648\u0631\u0647" });
    }
  });
  app.post(
    "/api/courses/create",
    requireAuth,
    requirePermission("courses:manage"),
    async (req, res) => {
      const title = assertString(req.body?.title, 200);
      const description = assertString(req.body?.description, 2e3);
      const syllabus = Array.isArray(req.body?.syllabus) ? req.body.syllabus.map((s) => assertString(s, 300)).filter(Boolean) : [];
      const status = req.body?.status === "draft" ? "draft" : "published";
      const visibility = req.body?.visibility === "students_only" ? "students_only" : "public";
      const thumbnail = sanitizeUrl(req.body?.thumbnail || "", { allowDataImage: true });
      const instructorName = assertString(req.body?.instructorName, 120);
      const instructorId = assertString(req.body?.instructorId, 100);
      const category = assertString(req.body?.category, 150);
      const objectives = Array.isArray(req.body?.objectives) ? req.body.objectives.map((o) => assertString(o, 300)).filter(Boolean) : [];
      const chapters = sanitizeChapters(req.body?.chapters);
      if (!title) {
        return res.status(400).json({ success: false, error: "\u0639\u0646\u0648\u0627\u0646 \u062F\u0631\u0633 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
      }
      let createdCourse = null;
      if (ctx.isDBConnected()) {
        createdCourse = await Course.create({
          title,
          description,
          syllabus,
          status,
          visibility,
          thumbnail,
          instructorName,
          instructorId,
          category,
          objectives,
          chapters
        });
      } else {
        createdCourse = {
          _id: "mem-course-" + Date.now(),
          title,
          description,
          syllabus,
          status,
          visibility,
          thumbnail,
          instructorName,
          instructorId,
          category,
          objectives,
          chapters,
          createdAt: /* @__PURE__ */ new Date()
        };
        ctx.memoryDB.courses.push(createdCourse);
      }
      await ctx.updateSystemStats();
      await recordAuditLog(ctx, req, "\u0627\u06CC\u062C\u0627\u062F \u062F\u0648\u0631\u0647 \u0622\u0645\u0648\u0632\u0634\u06CC", title);
      return res.json({ success: true, message: "\u062F\u0631\u0633 \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0627\u0636\u0627\u0641\u0647 \u0634\u062F", course: createdCourse });
    }
  );
  app.post(
    "/api/courses/update",
    requireAuth,
    requirePermission("courses:manage"),
    async (req, res) => {
      const courseId = assertString(req.body?.courseId, 100);
      const title = assertString(req.body?.title, 200);
      const description = assertString(req.body?.description, 2e3);
      const syllabus = Array.isArray(req.body?.syllabus) ? req.body.syllabus.map((s) => assertString(s, 300)).filter(Boolean) : [];
      const status = req.body?.status === "draft" ? "draft" : "published";
      const visibility = req.body?.visibility === "students_only" ? "students_only" : "public";
      const thumbnail = req.body?.thumbnail !== void 0 ? sanitizeUrl(req.body.thumbnail || "", { allowDataImage: true }) : void 0;
      const instructorName = req.body?.instructorName !== void 0 ? assertString(req.body.instructorName, 120) : void 0;
      const instructorId = req.body?.instructorId !== void 0 ? assertString(req.body.instructorId, 100) : void 0;
      const category = req.body?.category !== void 0 ? assertString(req.body.category, 150) : void 0;
      const objectives = Array.isArray(req.body?.objectives) ? req.body.objectives.map((o) => assertString(o, 300)).filter(Boolean) : void 0;
      const chapters = req.body?.chapters !== void 0 ? sanitizeChapters(req.body.chapters) : void 0;
      if (!courseId || !title) {
        return res.status(400).json({ success: false, error: "\u0627\u0637\u0644\u0627\u0639\u0627\u062A \u062F\u0648\u0631\u0647 \u0646\u0627\u0642\u0635 \u0627\u0633\u062A" });
      }
      if (ctx.isDBConnected()) {
        const updatePayload = { title, description, syllabus, status, visibility };
        if (thumbnail !== void 0) updatePayload.thumbnail = thumbnail;
        if (instructorName !== void 0) updatePayload.instructorName = instructorName;
        if (instructorId !== void 0) updatePayload.instructorId = instructorId;
        if (category !== void 0) updatePayload.category = category;
        if (objectives !== void 0) updatePayload.objectives = objectives;
        if (chapters !== void 0) updatePayload.chapters = chapters;
        const result = await Course.updateOne({ _id: courseId }, { $set: updatePayload });
        if (result.matchedCount === 0) {
          return res.status(404).json({ success: false, error: "\u062F\u0648\u0631\u0647 \u0645\u0648\u0631\u062F \u0646\u0638\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        }
      } else {
        const idx = ctx.memoryDB.courses.findIndex((c) => c._id === courseId);
        if (idx === -1) return res.status(404).json({ success: false, error: "\u062F\u0648\u0631\u0647 \u0645\u0648\u0631\u062F \u0646\u0638\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        ctx.memoryDB.courses[idx] = {
          ...ctx.memoryDB.courses[idx],
          title,
          description,
          syllabus,
          status,
          visibility,
          ...thumbnail !== void 0 ? { thumbnail } : {},
          ...instructorName !== void 0 ? { instructorName } : {},
          ...instructorId !== void 0 ? { instructorId } : {},
          ...category !== void 0 ? { category } : {},
          ...objectives !== void 0 ? { objectives } : {},
          ...chapters !== void 0 ? { chapters } : {}
        };
      }
      await recordAuditLog(ctx, req, "\u0648\u06CC\u0631\u0627\u06CC\u0634 \u062F\u0648\u0631\u0647 \u0622\u0645\u0648\u0632\u0634\u06CC", title);
      return res.json({ success: true, message: "\u062F\u0648\u0631\u0647 \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0628\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u0634\u062F" });
    }
  );
  app.delete(
    "/api/courses/:id",
    requireAuth,
    requirePermission("courses:manage"),
    async (req, res) => {
      const { id } = req.params;
      if (ctx.isDBConnected()) {
        const del = await Course.deleteOne({ _id: id });
        if (del.deletedCount === 0) {
          return res.status(404).json({ success: false, error: "\u062F\u0648\u0631\u0647 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        }
        await Post.updateMany({ course: id }, { $set: { course: null } });
      } else {
        const before = ctx.memoryDB.courses.length;
        ctx.memoryDB.courses = ctx.memoryDB.courses.filter((c) => c._id !== id);
        if (ctx.memoryDB.courses.length === before) {
          return res.status(404).json({ success: false, error: "\u062F\u0648\u0631\u0647 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        }
        ctx.memoryDB.posts = ctx.memoryDB.posts.map((p) => p.course === id ? { ...p, course: null } : p);
      }
      await ctx.updateSystemStats();
      await recordAuditLog(ctx, req, "\u062D\u0630\u0641 \u062F\u0648\u0631\u0647 \u0622\u0645\u0648\u0632\u0634\u06CC", id);
      return res.json({ success: true, message: "\u062F\u0648\u0631\u0647 \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u062D\u0630\u0641 \u0634\u062F" });
    }
  );
  app.get("/api/posts", async (req, res) => {
    try {
      const { authorId, author, courseId, search, q, status } = req.query;
      const querySearch = (typeof search === "string" ? search : typeof q === "string" ? q : "").trim();
      const requestedAuthorId = typeof authorId === "string" ? authorId : typeof author === "string" ? author : "";
      const requestedStatus = typeof status === "string" ? status : "";
      const caller = req.authUser;
      const canSeeAllStatuses = Boolean(
        caller && (caller.role === "admin" || hasPermission(caller, "posts:edit_all") || hasPermission(caller, "posts:publish"))
      );
      const isRequestingOwnPosts = Boolean(caller && requestedAuthorId && requestedAuthorId === caller.id);
      let posts = [];
      if (ctx.isDBConnected()) {
        const query = {};
        if (!canSeeAllStatuses && !isRequestingOwnPosts) {
          query.status = "published";
        } else if (requestedStatus && requestedStatus !== "all") {
          query.status = requestedStatus;
        }
        if (requestedAuthorId && requestedAuthorId !== "all") {
          query.author = requestedAuthorId;
        }
        if (courseId && typeof courseId === "string" && !["undefined", "null", "", "all"].includes(courseId)) {
          query.course = courseId;
        }
        posts = await Post.find(query).populate({ path: "author", model: User, select: "name email profilePicture role permissions bio specialty" }).populate({ path: "course", model: Course, select: "title description syllabus" }).sort({ createdAt: -1 }).lean();
      } else {
        posts = ctx.memoryDB.posts.map((post) => {
          const authorIdVal = typeof post.author === "object" ? post.author?._id || post.author?.id : post.author;
          const authorObj = ctx.memoryDB.users.find((u) => String(u._id || u.id) === String(authorIdVal));
          const courseObj = ctx.memoryDB.courses.find((c) => c._id === post.course);
          return {
            ...post,
            author: authorObj ? {
              name: authorObj.name,
              email: authorObj.email,
              profilePicture: authorObj.profilePicture,
              bio: authorObj.bio || "",
              specialty: authorObj.specialty || "",
              _id: authorObj._id || authorObj.id,
              id: authorObj._id || authorObj.id,
              role: authorObj.role,
              permissions: authorObj.permissions || []
            } : post.author,
            course: courseObj ? { title: courseObj.title, description: courseObj.description, syllabus: courseObj.syllabus, _id: courseObj._id } : null
          };
        });
        if (!canSeeAllStatuses && !isRequestingOwnPosts) {
          posts = posts.filter((p) => p.status === "published");
        } else if (requestedStatus && requestedStatus !== "all") {
          posts = posts.filter((p) => p.status === requestedStatus);
        }
        if (requestedAuthorId && requestedAuthorId !== "all") {
          posts = posts.filter((p) => String(p.author?._id || p.author?.id || p.author) === requestedAuthorId);
        }
        if (courseId && typeof courseId === "string" && courseId !== "all") {
          posts = posts.filter((p) => String(p.course?._id || p.course) === courseId);
        }
      }
      if (querySearch) {
        const normalizedQuery = normalizePersianText(querySearch);
        const queryTerms = normalizedQuery.split(/\s+/).filter(Boolean);
        posts = posts.filter((post) => {
          const fullText = normalizePersianText(extractPostFullText(post));
          return queryTerms.every((term) => fullText.includes(term));
        });
      }
      return res.json(posts);
    } catch (err) {
      return res.status(500).json({ success: false, error: "\u062E\u0637\u0627 \u062F\u0631 \u067E\u0631\u062F\u0627\u0632\u0634 \u0644\u06CC\u0633\u062A \u0645\u0642\u0627\u0644\u0627\u062A" });
    }
  });
  app.get("/api/posts/:idOrSlug", async (req, res) => {
    const { idOrSlug } = req.params;
    let post = null;
    if (ctx.isDBConnected()) {
      const isObjId = import_mongoose3.default.Types.ObjectId.isValid(idOrSlug);
      const filter = isObjId ? { $or: [{ _id: idOrSlug }, { slug: idOrSlug.toLowerCase() }] } : { slug: idOrSlug.toLowerCase() };
      post = await Post.findOne(filter).populate({ path: "author", model: User, select: "name email profilePicture role permissions bio specialty" }).populate({ path: "course", model: Course, select: "title description syllabus" }).lean();
    } else {
      const rawPost = ctx.memoryDB.posts.find(
        (p) => p._id === idOrSlug || p.slug && p.slug.toLowerCase() === idOrSlug.toLowerCase()
      );
      if (rawPost) {
        const authorIdVal = typeof rawPost.author === "object" ? rawPost.author?._id || rawPost.author?.id : rawPost.author;
        const authorObj = ctx.memoryDB.users.find((u) => String(u._id || u.id) === String(authorIdVal));
        const courseObj = ctx.memoryDB.courses.find((c) => c._id === rawPost.course);
        post = {
          ...rawPost,
          author: authorObj ? {
            name: authorObj.name,
            email: authorObj.email,
            profilePicture: authorObj.profilePicture,
            bio: authorObj.bio || "",
            specialty: authorObj.specialty || "",
            _id: authorObj._id
          } : rawPost.author,
          course: courseObj ? { title: courseObj.title, description: courseObj.description, syllabus: courseObj.syllabus, _id: courseObj._id } : null
        };
      }
    }
    if (!post) {
      return res.status(404).json({ success: false, error: "\u067E\u0633\u062A \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
    }
    const authorId = String(post.author?._id || post.author?.id || post.author || "");
    const caller = req.authUser;
    const canViewUnpublished = Boolean(
      caller && (caller.role === "admin" || hasPermission(caller, "posts:edit_all") || hasPermission(caller, "posts:publish") || authorId === caller.id)
    );
    if (post.status !== "published" && !canViewUnpublished) {
      return res.status(404).json({ success: false, error: "\u067E\u0633\u062A \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
    }
    if (post.status === "published") {
      if (ctx.isDBConnected()) {
        await Post.updateOne({ _id: post._id }, { $inc: { views: 1 } }).catch(() => {
        });
        post.views = Number(post.views || 0) + 1;
      } else {
        const target = ctx.memoryDB.posts.find((p) => p._id === post._id);
        if (target) {
          target.views = Number(target.views || 0) + 1;
          post.views = target.views;
        }
      }
    }
    return res.json(post);
  });
  app.post("/api/posts/create", requireAuth, async (req, res) => {
    try {
      const caller = req.authUser;
      if (!["admin", "editor", "author"].includes(caller.role) && !hasPermission(caller, "posts:create")) {
        return res.status(403).json({ success: false, error: "\u0634\u0645\u0627 \u0645\u062C\u0648\u0632 \u062B\u0628\u062A \u0645\u0642\u0627\u0644\u0647 \u0646\u062F\u0627\u0631\u06CC\u062F" });
      }
      const title = assertString(req.body?.title, 300);
      if (!title) {
        return res.status(400).json({ success: false, error: "\u0639\u0646\u0648\u0627\u0646 \u0645\u0642\u0627\u0644\u0647 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
      }
      const requestedStatus = assertString(req.body?.status, 30) || "pending";
      let finalStatus = "pending";
      if (requestedStatus === "draft") finalStatus = "draft";
      else if (requestedStatus === "published" && hasPermission(caller, "posts:publish")) finalStatus = "published";
      else finalStatus = "pending";
      const sanitizedContent = sanitizePostContent(req.body?.content);
      const references = sanitizePostReferences(req.body?.references);
      const courseId = assertString(req.body?.courseId, 100) || null;
      const category = assertString(req.body?.category, 150);
      const summary = assertString(req.body?.summary, 1e3);
      const coverImage = sanitizeUrl(req.body?.coverImage || "", { allowDataImage: true });
      const tags = Array.isArray(req.body?.tags) ? req.body.tags.map((t) => assertString(t, 60)).filter(Boolean).slice(0, 15) : [];
      const seoTitle = assertString(req.body?.seoTitle, 200);
      const seoDescription = assertString(req.body?.seoDescription, 400);
      const seoKeywords = Array.isArray(req.body?.seoKeywords) ? req.body.seoKeywords.map((k) => assertString(k, 60)).filter(Boolean).slice(0, 15) : [];
      const slug = await ensureUniquePostSlug(ctx, assertString(req.body?.slug, 120) || title);
      const normalizedTitle = normalizeTitleForDedupe(title);
      if (ctx.isDBConnected()) {
        const tenSecondsAgo = new Date(Date.now() - 1e4);
        const recentDup = await Post.findOne({
          normalizedTitle,
          author: caller.id,
          createdAt: { $gte: tenSecondsAgo }
        }).lean();
        if (recentDup) {
          return res.json({ success: true, message: "\u0627\u06CC\u0646 \u0645\u0642\u0627\u0644\u0647 \u0642\u0628\u0644\u0627\u064B \u062B\u0628\u062A \u0634\u062F\u0647 \u0627\u0633\u062A.", post: recentDup });
        }
        const newPost = await Post.create({
          title,
          slug,
          normalizedTitle,
          content: sanitizedContent,
          author: caller.id,
          course: courseId,
          category,
          status: finalStatus,
          tags,
          references,
          summary,
          coverImage,
          seoTitle,
          seoDescription,
          seoKeywords,
          rejectionReason: "",
          views: 0
        });
        await ctx.updateSystemStats();
        await recordAuditLog(ctx, req, "\u0627\u06CC\u062C\u0627\u062F \u0645\u0642\u0627\u0644\u0647 \u062C\u062F\u06CC\u062F", `${title} (${finalStatus})`);
        return res.json({
          success: true,
          message: finalStatus === "draft" ? "\u067E\u0633\u062A \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0628\u0647 \u0635\u0648\u0631\u062A \u067E\u06CC\u0634\u200C\u0646\u0648\u06CC\u0633 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F" : finalStatus === "published" ? "\u067E\u0633\u062A \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0645\u0646\u062A\u0634\u0631 \u0634\u062F" : "\u067E\u0633\u062A \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u062B\u0628\u062A \u0634\u062F \u0648 \u062F\u0631 \u0635\u0641 \u0628\u0631\u0631\u0633\u06CC \u0642\u0631\u0627\u0631 \u06AF\u0631\u0641\u062A",
          post: newPost
        });
      } else {
        const tenSecondsAgo = Date.now() - 1e4;
        const recentDup = ctx.memoryDB.posts.find(
          (p) => p.normalizedTitle === normalizedTitle && String(p.author?._id || p.author?.id || p.author) === caller.id && new Date(p.createdAt).getTime() >= tenSecondsAgo
        );
        if (recentDup) {
          return res.json({ success: true, message: "\u0627\u06CC\u0646 \u0645\u0642\u0627\u0644\u0647 \u0642\u0628\u0644\u0627\u064B \u062B\u0628\u062A \u0634\u062F\u0647 \u0627\u0633\u062A.", post: recentDup });
        }
        const newPost = {
          _id: "mem-post-" + Date.now(),
          title,
          slug,
          normalizedTitle,
          content: sanitizedContent,
          author: caller.id,
          course: courseId,
          category,
          status: finalStatus,
          tags,
          references,
          summary,
          coverImage,
          seoTitle,
          seoDescription,
          seoKeywords,
          rejectionReason: "",
          views: 0,
          isAiGenerated: false,
          automationSource: "",
          createdAt: /* @__PURE__ */ new Date(),
          updatedAt: /* @__PURE__ */ new Date()
        };
        ctx.memoryDB.posts.unshift(newPost);
        await ctx.updateSystemStats();
        await recordAuditLog(ctx, req, "\u0627\u06CC\u062C\u0627\u062F \u0645\u0642\u0627\u0644\u0647 \u062C\u062F\u06CC\u062F", `${title} (${finalStatus})`);
        return res.json({
          success: true,
          message: finalStatus === "draft" ? "\u067E\u0633\u062A \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0628\u0647 \u0635\u0648\u0631\u062A \u067E\u06CC\u0634\u200C\u0646\u0648\u06CC\u0633 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F" : finalStatus === "published" ? "\u067E\u0633\u062A \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0645\u0646\u062A\u0634\u0631 \u0634\u062F" : "\u067E\u0633\u062A \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u062B\u0628\u062A \u0634\u062F \u0648 \u062F\u0631 \u0635\u0641 \u0628\u0631\u0631\u0633\u06CC \u0642\u0631\u0627\u0631 \u06AF\u0631\u0641\u062A",
          post: newPost
        });
      }
    } catch (err) {
      return res.status(500).json({ success: false, error: "\u062E\u0637\u0627 \u062F\u0631 \u0630\u062E\u06CC\u0631\u0647 \u067E\u0633\u062A: " + (err?.message || "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631") });
    }
  });
  app.post("/api/posts/update", requireAuth, async (req, res) => {
    try {
      const caller = req.authUser;
      const postId = assertString(req.body?.postId, 100);
      const title = assertString(req.body?.title, 300);
      if (!postId || !title) {
        return res.status(400).json({ success: false, error: "\u0634\u0646\u0627\u0633\u0647 \u067E\u0633\u062A \u0648 \u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
      }
      const isAutosave = Boolean(req.body?.isAutosave);
      const expectedUpdatedAt = assertString(req.body?.expectedUpdatedAt, 80);
      const requestedStatus = assertString(req.body?.status, 30) || "pending";
      let finalStatus = "pending";
      if (requestedStatus === "draft") finalStatus = "draft";
      else if (requestedStatus === "revision_required" && isAutosave) finalStatus = "revision_required";
      else if (requestedStatus === "approved" && hasPermission(caller, "posts:publish")) finalStatus = "approved";
      else if (requestedStatus === "published" && hasPermission(caller, "posts:publish")) finalStatus = "published";
      else finalStatus = "pending";
      const sanitizedContent = sanitizePostContent(req.body?.content);
      const references = sanitizePostReferences(req.body?.references);
      const courseId = assertString(req.body?.courseId, 100) || null;
      const category = assertString(req.body?.category, 150);
      const summary = assertString(req.body?.summary, 1e3);
      const coverImage = sanitizeUrl(req.body?.coverImage || "", { allowDataImage: true });
      const tags = Array.isArray(req.body?.tags) ? req.body.tags.map((t) => assertString(t, 60)).filter(Boolean).slice(0, 15) : [];
      const seoTitle = assertString(req.body?.seoTitle, 200);
      const seoDescription = assertString(req.body?.seoDescription, 400);
      const seoKeywords = Array.isArray(req.body?.seoKeywords) ? req.body.seoKeywords.map((k) => assertString(k, 60)).filter(Boolean).slice(0, 15) : [];
      const requestedSlug = assertString(req.body?.slug, 120);
      let savedPost = null;
      if (ctx.isDBConnected()) {
        const post = await Post.findById(postId).catch(() => null);
        if (!post) return res.status(404).json({ success: false, error: "\u067E\u0633\u062A \u0645\u0648\u0631\u062F \u0646\u0638\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        const ownerId = String(post.author);
        if (ownerId !== caller.id && !hasPermission(caller, "posts:edit_all")) {
          return res.status(403).json({ success: false, error: "\u0634\u0645\u0627 \u0645\u062C\u0648\u0632 \u0648\u06CC\u0631\u0627\u06CC\u0634 \u0645\u0642\u0627\u0644\u0647 \u0633\u0627\u06CC\u0631 \u0646\u0648\u06CC\u0633\u0646\u062F\u06AF\u0627\u0646 \u0631\u0627 \u0646\u062F\u0627\u0631\u06CC\u062F" });
        }
        if (expectedUpdatedAt && post.updatedAt) {
          const expectedTs = new Date(expectedUpdatedAt).getTime();
          const currentTs = new Date(post.updatedAt).getTime();
          if (Number.isFinite(expectedTs) && Math.abs(currentTs - expectedTs) > 1500) {
            return res.status(409).json({
              success: false,
              conflict: true,
              error: "\u0627\u06CC\u0646 \u0645\u0642\u0627\u0644\u0647 \u0627\u062E\u06CC\u0631\u0627\u064B \u062F\u0631 \u062A\u0628 \u06CC\u0627 \u0646\u0634\u0633\u062A \u062F\u06CC\u06AF\u0631\u06CC \u062A\u063A\u06CC\u06CC\u0631 \u06CC\u0627\u0641\u062A\u0647 \u0627\u0633\u062A. \u0644\u0637\u0641\u0627\u064B \u067E\u06CC\u0634 \u0627\u0632 \u0630\u062E\u06CC\u0631\u0647\u060C \u0646\u0633\u062E\u0647 \u062C\u062F\u06CC\u062F \u0631\u0627 \u0628\u0631\u0631\u0633\u06CC \u06A9\u0646\u06CC\u062F.",
              serverUpdatedAt: post.updatedAt
            });
          }
        }
        post.title = title;
        post.normalizedTitle = normalizeTitleForDedupe(title);
        if (requestedSlug) {
          post.slug = await ensureUniquePostSlug(ctx, requestedSlug, String(post._id));
        } else if (!post.slug) {
          post.slug = await ensureUniquePostSlug(ctx, title, String(post._id));
        }
        post.content = sanitizedContent;
        post.course = courseId;
        post.category = category;
        post.status = finalStatus;
        post.tags = tags;
        post.references = references;
        post.summary = summary;
        post.coverImage = coverImage;
        post.seoTitle = seoTitle;
        post.seoDescription = seoDescription;
        post.seoKeywords = seoKeywords;
        if (!isAutosave && (finalStatus === "pending" || finalStatus === "published")) {
          post.rejectionReason = "";
          post.revisionNote = "";
        }
        if (finalStatus === "published" && !post.publishedAt) {
          post.publishedAt = /* @__PURE__ */ new Date();
        }
        await post.save();
        savedPost = typeof post.toObject === "function" ? post.toObject() : post;
      } else {
        const idx = ctx.memoryDB.posts.findIndex((p) => p._id === postId);
        if (idx === -1) return res.status(404).json({ success: false, error: "\u067E\u0633\u062A \u0645\u0648\u0631\u062F \u0646\u0638\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        const existing = ctx.memoryDB.posts[idx];
        const ownerId = String(existing.author?._id || existing.author?.id || existing.author || "");
        if (ownerId !== caller.id && !hasPermission(caller, "posts:edit_all")) {
          return res.status(403).json({ success: false, error: "\u0634\u0645\u0627 \u0645\u062C\u0648\u0632 \u0648\u06CC\u0631\u0627\u06CC\u0634 \u0645\u0642\u0627\u0644\u0647 \u0633\u0627\u06CC\u0631 \u0646\u0648\u06CC\u0633\u0646\u062F\u06AF\u0627\u0646 \u0631\u0627 \u0646\u062F\u0627\u0631\u06CC\u062F" });
        }
        if (expectedUpdatedAt && existing.updatedAt) {
          const expectedTs = new Date(expectedUpdatedAt).getTime();
          const currentTs = new Date(existing.updatedAt).getTime();
          if (Number.isFinite(expectedTs) && Math.abs(currentTs - expectedTs) > 1500) {
            return res.status(409).json({
              success: false,
              conflict: true,
              error: "\u0627\u06CC\u0646 \u0645\u0642\u0627\u0644\u0647 \u0627\u062E\u06CC\u0631\u0627\u064B \u062F\u0631 \u062A\u0628 \u06CC\u0627 \u0646\u0634\u0633\u062A \u062F\u06CC\u06AF\u0631\u06CC \u062A\u063A\u06CC\u06CC\u0631 \u06CC\u0627\u0641\u062A\u0647 \u0627\u0633\u062A. \u0644\u0637\u0641\u0627\u064B \u067E\u06CC\u0634 \u0627\u0632 \u0630\u062E\u06CC\u0631\u0647\u060C \u0646\u0633\u062E\u0647 \u062C\u062F\u06CC\u062F \u0631\u0627 \u0628\u0631\u0631\u0633\u06CC \u06A9\u0646\u06CC\u062F.",
              serverUpdatedAt: existing.updatedAt
            });
          }
        }
        const nextSlug = requestedSlug ? await ensureUniquePostSlug(ctx, requestedSlug, postId) : existing.slug || await ensureUniquePostSlug(ctx, title, postId);
        ctx.memoryDB.posts[idx] = {
          ...existing,
          title,
          normalizedTitle: normalizeTitleForDedupe(title),
          slug: nextSlug,
          content: sanitizedContent,
          course: courseId,
          category,
          status: finalStatus,
          tags,
          references,
          summary,
          coverImage,
          seoTitle,
          seoDescription,
          seoKeywords,
          rejectionReason: !isAutosave && (finalStatus === "pending" || finalStatus === "published") ? "" : existing.rejectionReason || "",
          revisionNote: !isAutosave && (finalStatus === "pending" || finalStatus === "published") ? "" : existing.revisionNote || "",
          publishedAt: finalStatus === "published" ? existing.publishedAt || /* @__PURE__ */ new Date() : existing.publishedAt || null,
          updatedAt: /* @__PURE__ */ new Date()
        };
        savedPost = ctx.memoryDB.posts[idx];
      }
      await ctx.updateSystemStats();
      if (!isAutosave) {
        await recordAuditLog(ctx, req, "\u0648\u06CC\u0631\u0627\u06CC\u0634 \u0645\u0642\u0627\u0644\u0647", title);
      }
      return res.json({
        success: true,
        post: savedPost,
        message: isAutosave ? "\u067E\u06CC\u0634\u200C\u0646\u0648\u06CC\u0633 \u0628\u0647 \u0635\u0648\u0631\u062A \u062E\u0648\u062F\u06A9\u0627\u0631 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F" : finalStatus === "draft" ? "\u067E\u0633\u062A \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0648\u06CC\u0631\u0627\u06CC\u0634 \u0648 \u0628\u0647 \u0635\u0648\u0631\u062A \u067E\u06CC\u0634\u200C\u0646\u0648\u06CC\u0633 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F" : finalStatus === "published" ? "\u067E\u0633\u062A \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0648\u06CC\u0631\u0627\u06CC\u0634 \u0648 \u0645\u0646\u062A\u0634\u0631 \u0634\u062F" : "\u067E\u0633\u062A \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0628\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u0634\u062F \u0648 \u062C\u0647\u062A \u062A\u0627\u06CC\u06CC\u062F \u0627\u0631\u0633\u0627\u0644 \u06AF\u0631\u062F\u06CC\u062F"
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: "\u062E\u0637\u0627 \u062F\u0631 \u0628\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u067E\u0633\u062A: " + (err?.message || "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631") });
    }
  });
  app.post(
    "/api/posts/action",
    requireAuth,
    requirePermission("posts:publish"),
    async (req, res) => {
      const postId = assertString(req.body?.postId, 100);
      const action = assertString(req.body?.action, 30);
      const reason = assertString(req.body?.reason, 1e3);
      const validActions = ["approve", "approve_only", "publish", "unpublish", "request_revision", "reject"];
      if (!postId || !validActions.includes(action)) {
        return res.status(400).json({ success: false, error: "\u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0627\u0631\u0633\u0627\u0644\u06CC \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A" });
      }
      const now = /* @__PURE__ */ new Date();
      let status = "published";
      let rejectionReason = "";
      let revisionNote = "";
      let auditVerb = "\u0627\u0646\u062A\u0634\u0627\u0631/\u062A\u0627\u06CC\u06CC\u062F \u0645\u0642\u0627\u0644\u0647";
      if (action === "approve" || action === "publish") {
        status = "published";
        auditVerb = "\u0627\u0646\u062A\u0634\u0627\u0631 \u0645\u0642\u0627\u0644\u0647";
      } else if (action === "approve_only") {
        status = "approved";
        auditVerb = "\u062A\u0627\u06CC\u06CC\u062F \u0639\u0644\u0645\u06CC \u0645\u0642\u0627\u0644\u0647 (\u0622\u0645\u0627\u062F\u0647 \u0627\u0646\u062A\u0634\u0627\u0631)";
      } else if (action === "unpublish") {
        status = "draft";
        auditVerb = "\u062E\u0631\u0648\u062C \u0645\u0642\u0627\u0644\u0647 \u0627\u0632 \u062D\u0627\u0644\u062A \u0627\u0646\u062A\u0634\u0627\u0631";
      } else if (action === "request_revision") {
        status = "revision_required";
        revisionNote = reason || "\u0646\u06CC\u0627\u0632 \u0628\u0647 \u0628\u0627\u0632\u0628\u06CC\u0646\u06CC \u0648 \u062A\u06A9\u0645\u06CC\u0644 \u0639\u0644\u0645\u06CC \u0628\u0631 \u0627\u0633\u0627\u0633 \u0646\u0638\u0631 \u062F\u0628\u06CC\u0631 \u062A\u062D\u0631\u06CC\u0631\u06CC\u0647";
        auditVerb = "\u0627\u0631\u0633\u0627\u0644 \u0645\u0642\u0627\u0644\u0647 \u062C\u0647\u062A \u0627\u0635\u0644\u0627\u062D \u0646\u0648\u06CC\u0633\u0646\u062F\u0647";
      } else if (action === "reject") {
        status = "rejected";
        rejectionReason = reason || "\u0631\u062F \u0634\u062F\u0647 \u062A\u0648\u0633\u0637 \u0645\u062F\u06CC\u0631 \u0639\u0644\u0645\u06CC";
        auditVerb = "\u0631\u062F \u0645\u0642\u0627\u0644\u0647";
      }
      let authorIdToNotify = "";
      let postTitle = postId;
      if (ctx.isDBConnected()) {
        const post = await Post.findById(postId);
        if (!post) {
          return res.status(404).json({ success: false, error: "\u0645\u0642\u0627\u0644\u0647 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        }
        post.status = status;
        post.rejectionReason = rejectionReason;
        post.revisionNote = revisionNote;
        post.reviewedBy = req.authUser.name;
        post.reviewedAt = now;
        if (status === "published") post.publishedAt = post.publishedAt || now;
        await post.save();
        authorIdToNotify = String(post.author || "");
        postTitle = post.title;
      } else {
        const idx = ctx.memoryDB.posts.findIndex((p) => p._id === postId);
        if (idx === -1) return res.status(404).json({ success: false, error: "\u0645\u0642\u0627\u0644\u0647 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        ctx.memoryDB.posts[idx].status = status;
        ctx.memoryDB.posts[idx].rejectionReason = rejectionReason;
        ctx.memoryDB.posts[idx].revisionNote = revisionNote;
        ctx.memoryDB.posts[idx].reviewedBy = req.authUser.name;
        ctx.memoryDB.posts[idx].reviewedAt = now;
        if (status === "published") {
          ctx.memoryDB.posts[idx].publishedAt = ctx.memoryDB.posts[idx].publishedAt || now;
        }
        ctx.memoryDB.posts[idx].updatedAt = now;
        authorIdToNotify = String(
          ctx.memoryDB.posts[idx].author?._id || ctx.memoryDB.posts[idx].author?.id || ctx.memoryDB.posts[idx].author || ""
        );
        postTitle = ctx.memoryDB.posts[idx].title;
      }
      if (authorIdToNotify && ["published", "revision_required", "rejected", "approved"].includes(status)) {
        const notifTitle = status === "published" ? "\u0645\u0642\u0627\u0644\u0647 \u0634\u0645\u0627 \u0645\u0646\u062A\u0634\u0631 \u0634\u062F" : status === "approved" ? "\u0645\u0642\u0627\u0644\u0647 \u0634\u0645\u0627 \u062A\u0627\u06CC\u06CC\u062F \u0639\u0644\u0645\u06CC \u0634\u062F" : status === "revision_required" ? "\u0646\u06CC\u0627\u0632 \u0628\u0647 \u0627\u0635\u0644\u0627\u062D \u0645\u0642\u0627\u0644\u0647" : "\u0645\u0642\u0627\u0644\u0647 \u0631\u062F \u0634\u062F";
        const notifContent = status === "revision_required" ? `\u0645\u0642\u0627\u0644\u0647 \xAB${postTitle}\xBB \u0646\u06CC\u0627\u0632\u0645\u0646\u062F \u0627\u0635\u0644\u0627\u062D \u0627\u0633\u062A: ${revisionNote}` : status === "rejected" ? `\u0645\u0642\u0627\u0644\u0647 \xAB${postTitle}\xBB \u062A\u0627\u06CC\u06CC\u062F \u0646\u0634\u062F: ${rejectionReason}` : `\u0645\u0642\u0627\u0644\u0647 \xAB${postTitle}\xBB \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0628\u0631\u0631\u0633\u06CC \u0648 \u0648\u0636\u0639\u06CC\u062A \u0622\u0646 \u0628\u0647 ${status === "published" ? "\u0645\u0646\u062A\u0634\u0631\u0634\u062F\u0647" : "\u062A\u0627\u06CC\u06CC\u062F\u0634\u062F\u0647"} \u062A\u063A\u06CC\u06CC\u0631 \u06CC\u0627\u0641\u062A.`;
        if (ctx.isDBConnected()) {
          await Notification.create({ userId: authorIdToNotify, title: notifTitle, content: notifContent, isRead: false });
        } else {
          ctx.memoryDB.notifications.unshift({
            _id: "not-" + Date.now() + Math.random().toString(36).slice(2, 5),
            userId: authorIdToNotify,
            title: notifTitle,
            content: notifContent,
            isRead: false,
            createdAt: now
          });
        }
      }
      await ctx.updateSystemStats();
      await recordAuditLog(ctx, req, auditVerb, postTitle, revisionNote || rejectionReason);
      return res.json({ success: true, status, message: "\u062A\u063A\u06CC\u06CC\u0631 \u0648\u0636\u0639\u06CC\u062A \u067E\u0633\u062A \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0627\u0639\u0645\u0627\u0644 \u0634\u062F" });
    }
  );
  app.delete("/api/posts/:id", requireAuth, async (req, res) => {
    const { id } = req.params;
    const caller = req.authUser;
    try {
      if (ctx.isDBConnected()) {
        const post = await Post.findById(id).lean().catch(() => null);
        if (!post) return res.status(404).json({ success: false, error: "\u0645\u0642\u0627\u0644\u0647 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        if (String(post.author) !== caller.id && !hasPermission(caller, "posts:delete")) {
          return res.status(403).json({ success: false, error: "\u0634\u0645\u0627 \u0645\u062C\u0648\u0632 \u062D\u0630\u0641 \u0627\u06CC\u0646 \u0645\u0642\u0627\u0644\u0647 \u0631\u0627 \u0646\u062F\u0627\u0631\u06CC\u062F" });
        }
        await Post.deleteOne({ _id: id });
      } else {
        const existing = ctx.memoryDB.posts.find((p) => p._id === id);
        if (!existing) return res.status(404).json({ success: false, error: "\u0645\u0642\u0627\u0644\u0647 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        const ownerId = String(existing.author?._id || existing.author?.id || existing.author || "");
        if (ownerId !== caller.id && !hasPermission(caller, "posts:delete")) {
          return res.status(403).json({ success: false, error: "\u0634\u0645\u0627 \u0645\u062C\u0648\u0632 \u062D\u0630\u0641 \u0627\u06CC\u0646 \u0645\u0642\u0627\u0644\u0647 \u0631\u0627 \u0646\u062F\u0627\u0631\u06CC\u062F" });
        }
        ctx.memoryDB.posts = ctx.memoryDB.posts.filter((p) => p._id !== id);
      }
      await ctx.updateSystemStats();
      await recordAuditLog(ctx, req, "\u062D\u0630\u0641 \u0645\u0642\u0627\u0644\u0647", id);
      return res.json({ success: true, message: "\u067E\u0633\u062A \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u062D\u0630\u0641 \u0634\u062F" });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });
  app.get("/api/authors", async (_req, res) => {
    try {
      let authorsList = [];
      if (ctx.isDBConnected()) {
        const authorUsers = await User.find({
          role: { $in: ["author", "editor", "admin"] },
          isSuspended: { $ne: true }
        }).select("_id name email profilePicture role permissions bio specialty").lean();
        for (const author of authorUsers) {
          const count = await Post.countDocuments({ author: author._id, status: "published" });
          authorsList.push({
            _id: author._id.toString(),
            id: author._id.toString(),
            name: author.name,
            email: author.email,
            role: author.role,
            permissions: author.permissions || [],
            profilePicture: author.profilePicture || "",
            bio: author.bio || "",
            specialty: author.specialty || "",
            postCount: count
          });
        }
      } else {
        const authorUsers = ctx.memoryDB.users.filter(
          (u) => ["author", "editor", "admin"].includes(u.role) && !u.isSuspended
        );
        authorsList = authorUsers.map((author) => {
          const id = String(author._id || author.id);
          const count = ctx.memoryDB.posts.filter(
            (p) => String(p.author?._id || p.author?.id || p.author) === id && p.status === "published"
          ).length;
          return {
            _id: id,
            id,
            name: author.name,
            email: author.email,
            role: author.role,
            permissions: author.permissions || [],
            profilePicture: author.profilePicture || "",
            bio: author.bio || "",
            specialty: author.specialty || "",
            postCount: count
          };
        });
      }
      return res.json(authorsList);
    } catch (err) {
      return res.status(500).json({ success: false, error: "\u062E\u0637\u0627 \u062F\u0631 \u062F\u0631\u06CC\u0627\u0641\u062A \u0644\u06CC\u0633\u062A \u0646\u0648\u06CC\u0633\u0646\u062F\u06AF\u0627\u0646 \u0648 \u0627\u0633\u0627\u062A\u06CC\u062F" });
    }
  });
  app.post("/api/media/upload", requireAuth, async (req, res) => {
    const file = req.body?.file;
    const title = assertString(req.body?.title, 180) || `\u0641\u0627\u06CC\u0644 ${(/* @__PURE__ */ new Date()).toLocaleDateString("fa-IR")}`;
    const validation = validateBase64Upload(file);
    if ("error" in validation) {
      return res.status(400).json({ success: false, error: validation.error });
    }
    const sizeBytes = Math.round(file.length * 3 / 4);
    const sizeLabel = sizeBytes > 1048576 ? `${(sizeBytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
    let finalUrl = file;
    let isCloudinary = false;
    let publicId = "";
    let warning;
    if (ctx.useCloudinary) {
      try {
        const uploadResponse = await import_cloudinary.v2.uploader.upload(file, {
          resource_type: validation.data.resourceType,
          folder: "dentalfy_platform"
        });
        finalUrl = uploadResponse.secure_url;
        publicId = uploadResponse.public_id || "";
        isCloudinary = true;
      } catch (error) {
        console.error("Cloudinary upload error:", error);
        warning = "\u0622\u067E\u0644\u0648\u062F \u0627\u0628\u0631\u06CC \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F. \u0641\u0627\u06CC\u0644 \u0628\u0647 \u0635\u0648\u0631\u062A \u0627\u0645\u0646 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F.";
      }
    }
    let asset = null;
    if (ctx.isDBConnected()) {
      asset = await MediaAsset.create({
        title,
        url: finalUrl,
        mimeType: validation.data.mimeType,
        resourceType: validation.data.resourceType,
        sizeLabel,
        publicId,
        cloudinary: isCloudinary,
        uploadedBy: req.authUser.name,
        uploadedById: req.authUser.id
      }).catch(() => null);
    } else {
      asset = {
        _id: "media-" + Date.now() + Math.random().toString(36).slice(2, 5),
        title,
        url: finalUrl,
        mimeType: validation.data.mimeType,
        resourceType: validation.data.resourceType,
        sizeLabel,
        publicId,
        cloudinary: isCloudinary,
        uploadedBy: req.authUser.name,
        uploadedById: req.authUser.id,
        createdAt: /* @__PURE__ */ new Date()
      };
      ctx.memoryDB.mediaAssets.unshift(asset);
    }
    return res.json({
      success: true,
      url: finalUrl,
      cloudinary: isCloudinary,
      fallback: !isCloudinary,
      warning,
      asset
    });
  });
  app.get("/api/media/list", requireAuth, async (req, res) => {
    const caller = req.authUser;
    if (!["admin", "editor", "author"].includes(caller.role) && !hasPermission(caller, "posts:create") && !hasPermission(caller, "courses:manage") && !hasPermission(caller, "settings:manage")) {
      return res.status(403).json({ success: false, error: "\u062F\u0633\u062A\u0631\u0633\u06CC \u0628\u0647 \u06A9\u062A\u0627\u0628\u062E\u0627\u0646\u0647 \u0631\u0633\u0627\u0646\u0647 \u0641\u0642\u0637 \u0628\u0631\u0627\u06CC \u0647\u0645\u06A9\u0627\u0631\u0627\u0646 \u0645\u062C\u0627\u0632 \u0627\u0633\u062A" });
    }
    const search = typeof req.query.search === "string" ? normalizePersianText(req.query.search.trim()) : "";
    const resourceType = typeof req.query.type === "string" ? req.query.type : "";
    let assets = ctx.isDBConnected() ? await MediaAsset.find().sort({ createdAt: -1 }).limit(120).lean() : ctx.memoryDB.mediaAssets;
    if (resourceType && ["image", "raw"].includes(resourceType)) {
      assets = assets.filter((a) => a.resourceType === resourceType);
    }
    if (search) {
      assets = assets.filter(
        (a) => normalizePersianText(a.title || "").includes(search) || normalizePersianText(a.uploadedBy || "").includes(search)
      );
    }
    return res.json(assets);
  });
  app.delete("/api/media/:id", requireAuth, async (req, res) => {
    const { id } = req.params;
    const caller = req.authUser;
    const isManager = caller.role === "admin" || hasPermission(caller, "settings:manage") || hasPermission(caller, "courses:manage");
    if (ctx.isDBConnected()) {
      const asset = await MediaAsset.findById(id).lean().catch(() => null);
      if (!asset) return res.status(404).json({ success: false, error: "\u0631\u0633\u0627\u0646\u0647 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      if (!isManager && String(asset.uploadedById || "") !== caller.id) {
        return res.status(403).json({ success: false, error: "\u0634\u0645\u0627 \u0645\u062C\u0648\u0632 \u062D\u0630\u0641 \u0627\u06CC\u0646 \u0641\u0627\u06CC\u0644 \u0631\u0627 \u0646\u062F\u0627\u0631\u06CC\u062F" });
      }
      if (asset.cloudinary && asset.publicId && ctx.useCloudinary) {
        await import_cloudinary.v2.uploader.destroy(asset.publicId, { resource_type: asset.resourceType }).catch(() => {
        });
      }
      await MediaAsset.deleteOne({ _id: id });
    } else {
      const asset = ctx.memoryDB.mediaAssets.find((a) => a._id === id);
      if (!asset) return res.status(404).json({ success: false, error: "\u0631\u0633\u0627\u0646\u0647 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      if (!isManager && String(asset.uploadedById || "") !== caller.id) {
        return res.status(403).json({ success: false, error: "\u0634\u0645\u0627 \u0645\u062C\u0648\u0632 \u062D\u0630\u0641 \u0627\u06CC\u0646 \u0641\u0627\u06CC\u0644 \u0631\u0627 \u0646\u062F\u0627\u0631\u06CC\u062F" });
      }
      ctx.memoryDB.mediaAssets = ctx.memoryDB.mediaAssets.filter((a) => a._id !== id);
    }
    await recordAuditLog(ctx, req, "\u062D\u0630\u0641 \u0641\u0627\u06CC\u0644 \u0627\u0632 \u06A9\u062A\u0627\u0628\u062E\u0627\u0646\u0647 \u0631\u0633\u0627\u0646\u0647", id);
    return res.json({ success: true });
  });
  app.post("/api/ai/generate-post", requireAuth, aiGenLimiter, async (req, res) => {
    const caller = req.authUser;
    if (!["admin", "editor", "author"].includes(caller.role)) {
      return res.status(403).json({ success: false, error: "\u062F\u0633\u062A\u0631\u0633\u06CC \u062A\u0648\u0644\u06CC\u062F \u0645\u0642\u0627\u0644\u0647 \u0628\u0627 \u0647\u0648\u0634 \u0645\u0635\u0646\u0648\u0639\u06CC \u0641\u0642\u0637 \u0628\u0631\u0627\u06CC \u0646\u0648\u06CC\u0633\u0646\u062F\u06AF\u0627\u0646 \u0648 \u0645\u062F\u06CC\u0631\u0627\u0646 \u0645\u062C\u0627\u0632 \u0627\u0633\u062A" });
    }
    const topic = assertString(req.body?.topic, 300);
    const audience = assertString(req.body?.audience, 40) || "specialists";
    const format = assertString(req.body?.format, 40) || "comprehensive_article";
    const depth = assertString(req.body?.depth, 40) || "ultra_deep";
    if (!topic) {
      return res.status(400).json({ success: false, error: "\u0645\u0648\u0636\u0648\u0639 \u0645\u0642\u0627\u0644\u0647 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
    }
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        success: false,
        error: "\u06A9\u0644\u06CC\u062F \u0627\u0631\u062A\u0628\u0627\u0637\u06CC \u0647\u0648\u0634 \u0645\u0635\u0646\u0648\u0639\u06CC (GEMINI_API_KEY) \u062F\u0631 \u0633\u0631\u0648\u0631 \u067E\u06CC\u06A9\u0631\u0628\u0646\u062F\u06CC \u0646\u0634\u062F\u0647 \u0627\u0633\u062A."
      });
    }
    try {
      const ai = new import_genai.GoogleGenAI({ apiKey });
      const audienceDescription = audience === "patients" ? "\u0645\u062E\u0627\u0637\u0628: \u0628\u06CC\u0645\u0627\u0631\u0627\u0646 \u0648 \u0639\u0645\u0648\u0645 \u0645\u0631\u062F\u0645 (\u0632\u0628\u0627\u0646 \u0633\u0627\u062F\u0647 \u0648 \u0631\u0648\u0627\u0646 \u0639\u0644\u0645\u06CC)" : "\u0645\u062E\u0627\u0637\u0628: \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u0627\u0646\u060C \u0631\u0632\u06CC\u062F\u0646\u062A\u200C\u0647\u0627 \u0648 \u062F\u0627\u0646\u0634\u062C\u0648\u06CC\u0627\u0646 \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC (\u0633\u0637\u062D \u062A\u062E\u0635\u0635\u06CC \u0628\u0627\u0644\u06CC\u0646\u06CC \u0628\u0627 \u0627\u0635\u0637\u0644\u0627\u062D\u0627\u062A \u0645\u0639\u062A\u0628\u0631)";
      const formatDescription = format === "case_report" ? "\u0641\u0631\u0645\u062A: \u06AF\u0632\u0627\u0631\u0634 \u06A9\u06CC\u0633 \u0628\u0627\u0644\u06CC\u0646\u06CC" : format === "step_by_step" ? "\u0641\u0631\u0645\u062A: \u0631\u0627\u0647\u0646\u0645\u0627\u06CC \u0639\u0645\u0644\u06CC \u06AF\u0627\u0645\u200C\u0628\u0647\u200C\u06AF\u0627\u0645" : format === "faq_guide" ? "\u0641\u0631\u0645\u062A: \u067E\u0627\u0633\u062E \u062A\u062E\u0635\u0635\u06CC \u0628\u0647 \u067E\u0631\u0633\u0634\u200C\u0647\u0627\u06CC \u0634\u0627\u06CC\u0639 \u0628\u0627\u0644\u06CC\u0646\u06CC" : "\u0641\u0631\u0645\u062A: \u0645\u0642\u0627\u0644\u0647 \u062C\u0627\u0645\u0639 \u0628\u0627\u0644\u06CC\u0646\u06CC \u0645\u0631\u062C\u0639 \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC";
      const depthRequirement = depth === "ultra_deep" ? "\u062D\u062F\u0627\u0642\u0644 \u06F1\u06F0 \u0628\u0644\u0648\u06A9 \u0645\u062D\u062A\u0648\u0627\u06CC\u06CC \u063A\u0646\u06CC" : "\u06F7 \u062A\u0627 \u06F1\u06F0 \u0628\u0644\u0648\u06A9 \u0645\u062D\u062A\u0648\u0627\u06CC\u06CC";
      const prompt = `\u0634\u0645\u0627 \u0639\u0636\u0648 \u0627\u0631\u0634\u062F \u0647\u06CC\u0626\u062A \u0639\u0644\u0645\u06CC \u0648 \u0646\u0648\u06CC\u0633\u0646\u062F\u0647 \u0645\u0642\u0627\u0644\u0627\u062A \u0645\u0631\u062C\u0639 \u0622\u06A9\u0627\u062F\u0645\u06CC "\u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC" \u0647\u0633\u062A\u06CC\u062F.
\u0645\u0648\u0636\u0648\u0639: "${topic}"
${audienceDescription}
${formatDescription}
${depthRequirement}
\u0644\u0637\u0641\u0627\u064B \u0645\u0642\u0627\u0644\u0647 \u0633\u0627\u062E\u062A\u0627\u0631\u06CC\u0627\u0641\u062A\u0647 \u0628\u0647 \u0632\u0628\u0627\u0646 \u0641\u0627\u0631\u0633\u06CC \u0634\u0627\u0645\u0644 title, summary, tags, references \u0648 blocks \u0628\u0627 \u0646\u0648\u0639\u200C\u0647\u0627\u06CC heading, text, quote, list, html, quiz \u062A\u0648\u0644\u06CC\u062F \u06A9\u0646\u06CC\u062F.`;
      const response = await generateWithFallbackModel(ai, {
        contents: prompt,
        config: {
          systemInstruction: "\u0634\u0645\u0627 \u0645\u0642\u0627\u0644\u0627\u062A \u062A\u062E\u0635\u0635\u06CC \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC \u0628\u0627 \u062F\u0642\u062A \u0639\u0644\u0645\u06CC \u0628\u0627\u0644\u0627 \u062A\u0648\u0644\u06CC\u062F \u0645\u06CC\u200C\u06A9\u0646\u06CC\u062F.",
          responseMimeType: "application/json",
          responseSchema: {
            type: import_genai.Type.OBJECT,
            properties: {
              title: { type: import_genai.Type.STRING },
              summary: { type: import_genai.Type.STRING },
              tags: { type: import_genai.Type.ARRAY, items: { type: import_genai.Type.STRING } },
              blocks: {
                type: import_genai.Type.ARRAY,
                items: {
                  type: import_genai.Type.OBJECT,
                  properties: {
                    type: { type: import_genai.Type.STRING },
                    textValue: { type: import_genai.Type.STRING },
                    headingLevel: { type: import_genai.Type.STRING },
                    quoteAuthor: { type: import_genai.Type.STRING },
                    listType: { type: import_genai.Type.STRING },
                    listItems: { type: import_genai.Type.ARRAY, items: { type: import_genai.Type.STRING } },
                    htmlCode: { type: import_genai.Type.STRING },
                    quizData: {
                      type: import_genai.Type.OBJECT,
                      properties: {
                        questionText: { type: import_genai.Type.STRING },
                        options: { type: import_genai.Type.ARRAY, items: { type: import_genai.Type.STRING } },
                        correctAnswerIndex: { type: import_genai.Type.INTEGER },
                        explanation: { type: import_genai.Type.STRING }
                      }
                    }
                  },
                  required: ["type"]
                }
              }
            },
            required: ["title", "summary", "tags", "blocks"]
          }
        }
      });
      if (!response.text) throw new Error("\u067E\u0627\u0633\u062E\u06CC \u0627\u0632 \u0647\u0648\u0634 \u0645\u0635\u0646\u0648\u0639\u06CC \u062F\u0631\u06CC\u0627\u0641\u062A \u0646\u0634\u062F.");
      const rawJson = JSON.parse(response.text.trim());
      const mappedBlocks = (rawJson.blocks || []).map((block, index) => {
        const id = `b-ai-${Date.now()}-${index}`;
        if (block.type === "heading") return { id, type: "heading", value: { text: block.textValue || "", level: block.headingLevel || "h2" } };
        if (block.type === "quote") return { id, type: "quote", value: { text: block.textValue || "", author: block.quoteAuthor || "\u0646\u06A9\u062A\u0647 \u0628\u0627\u0644\u06CC\u0646\u06CC" } };
        if (block.type === "list") return { id, type: "list", value: { items: block.listItems || [], listType: block.listType || "bullet" } };
        if (block.type === "html") return { id, type: "html", value: { code: block.htmlCode || block.textValue || "" } };
        if (block.type === "quiz") {
          return {
            id,
            type: "quiz",
            value: {
              question: block.quizData?.questionText || "\u0633\u0648\u0627\u0644 \u062E\u0648\u062F\u0622\u0632\u0645\u0627\u06CC\u06CC",
              options: block.quizData?.options || ["\u06AF\u0632\u06CC\u0646\u0647 \u06F1", "\u06AF\u0632\u06CC\u0646\u0647 \u06F2", "\u06AF\u0632\u06CC\u0646\u0647 \u06F3", "\u06AF\u0632\u06CC\u0646\u0647 \u06F4"],
              correctAnswer: block.quizData?.correctAnswerIndex ?? 0,
              explanation: block.quizData?.explanation || ""
            }
          };
        }
        return { id, type: "text", value: block.textValue || "" };
      });
      return res.json({
        success: true,
        title: rawJson.title || "",
        summary: rawJson.summary || "",
        tags: Array.isArray(rawJson.tags) ? rawJson.tags.join(", ") : "",
        blocks: mappedBlocks
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: `\u062E\u0637\u0627 \u062F\u0631 \u062A\u0648\u0644\u06CC\u062F \u0645\u062D\u062A\u0648\u0627: ${err?.message || "\u062E\u0637\u0627\u06CC \u0646\u0627\u0645\u0634\u062E\u0635"}` });
    }
  });
  app.get("/api/library", async (_req, res) => {
    try {
      const docs = ctx.isDBConnected() ? await LibraryDoc.find().sort({ createdAt: -1 }).lean() : ctx.memoryDB.libraryDocs;
      return res.json(docs);
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });
  app.post(
    "/api/library/create",
    requireAuth,
    requirePermission("courses:manage", "settings:manage"),
    async (req, res) => {
      const title = assertString(req.body?.title, 200);
      const file = req.body?.file;
      const size = assertString(req.body?.size, 40) || "1.0 MB";
      if (!title || typeof file !== "string" || !file.trim()) {
        return res.status(400).json({ success: false, error: "\u0639\u0646\u0648\u0627\u0646 \u0648 \u0641\u0627\u06CC\u0644 \u0645\u0639\u062A\u0628\u0631 \u0627\u0644\u0632\u0627\u0645\u06CC \u0647\u0633\u062A\u0646\u062F" });
      }
      if (file.startsWith("data:")) {
        const check = validateBase64Upload(file);
        if ("error" in check) return res.status(400).json({ success: false, error: check.error });
      } else if (!sanitizeUrl(file)) {
        return res.status(400).json({ success: false, error: "\u0622\u062F\u0631\u0633 \u0641\u0627\u06CC\u0644 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A" });
      }
      if (ctx.isDBConnected()) {
        const newDoc2 = await LibraryDoc.create({ title, file, size });
        return res.json({ success: true, doc: newDoc2 });
      }
      const newDoc = { _id: "mem-doc-" + Date.now(), title, file, size, createdAt: /* @__PURE__ */ new Date() };
      ctx.memoryDB.libraryDocs.unshift(newDoc);
      return res.json({ success: true, doc: newDoc });
    }
  );
  app.delete(
    "/api/library/:id",
    requireAuth,
    requirePermission("courses:manage", "settings:manage"),
    async (req, res) => {
      const { id } = req.params;
      if (ctx.isDBConnected()) {
        const del = await LibraryDoc.deleteOne({ _id: id });
        if (del.deletedCount === 0) return res.status(404).json({ success: false, error: "\u0641\u0627\u06CC\u0644 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      } else {
        const before = ctx.memoryDB.libraryDocs.length;
        ctx.memoryDB.libraryDocs = ctx.memoryDB.libraryDocs.filter((d) => d._id !== id);
        if (ctx.memoryDB.libraryDocs.length === before) return res.status(404).json({ success: false, error: "\u0641\u0627\u06CC\u0644 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      }
      return res.json({ success: true });
    }
  );
  app.get("/api/comments", requireAuth, requirePermission("comments:manage"), async (_req, res) => {
    const comments = ctx.isDBConnected() ? await Comment.find().sort({ createdAt: -1 }).lean() : ctx.memoryDB.comments;
    return res.json(comments);
  });
  app.get("/api/comments/pending", requireAuth, requirePermission("comments:manage"), async (_req, res) => {
    const comments = ctx.isDBConnected() ? await Comment.find({ isApproved: false }).sort({ createdAt: -1 }).lean() : ctx.memoryDB.comments.filter((c) => !c.isApproved);
    return res.json(comments);
  });
  app.post(
    "/api/comments/:commentId/approve",
    requireAuth,
    requirePermission("comments:manage"),
    async (req, res) => {
      const { commentId } = req.params;
      if (ctx.isDBConnected()) {
        const comment2 = await Comment.findByIdAndUpdate(commentId, { $set: { isApproved: true } }, { new: true });
        if (!comment2) return res.status(404).json({ success: false, error: "\u062F\u06CC\u062F\u06AF\u0627\u0647 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        return res.json({ success: true, comment: comment2 });
      }
      const comment = ctx.memoryDB.comments.find((c) => c._id === commentId);
      if (!comment) return res.status(404).json({ success: false, error: "\u062F\u06CC\u062F\u06AF\u0627\u0647 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      comment.isApproved = true;
      return res.json({ success: true, comment });
    }
  );
  app.get("/api/posts/:postId/comments", async (req, res) => {
    const { postId } = req.params;
    const comments = ctx.isDBConnected() ? await Comment.find({
      postId,
      $or: [{ isApproved: true }, { role: { $in: ["admin", "editor", "author"] } }]
    }).sort({ createdAt: -1 }).lean() : ctx.memoryDB.comments.filter(
      (c) => c.postId === postId && (c.isApproved || ["admin", "editor", "author"].includes(c.role))
    );
    return res.json(comments);
  });
  app.post("/api/posts/:postId/comments", publicWriteLimiter, async (req, res) => {
    const { postId } = req.params;
    const caller = req.authUser;
    const verifiedRole = caller ? caller.role : "public";
    const name = caller ? caller.name : assertString(req.body?.name || req.body?.authorName, 100) || "\u06A9\u0627\u0631\u0628\u0631 \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC";
    const rawEmail = caller ? caller.email : assertString(req.body?.email, 254).toLowerCase() || "guest@dentalfy.ir";
    const email = isValidEmail(rawEmail) ? rawEmail : "guest@dentalfy.ir";
    const text = assertString(req.body?.text || req.body?.content, 2e3);
    if (!text) return res.status(400).json({ success: false, error: "\u0645\u062A\u0646 \u0646\u0638\u0631 \u06CC\u0627 \u067E\u0631\u0633\u0634 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
    const autoApprove = verifiedRole === "admin" || verifiedRole === "editor" || verifiedRole === "author" || verifiedRole === "student";
    if (ctx.isDBConnected()) {
      const comment2 = await Comment.create({ postId, name, email, text, role: verifiedRole, isApproved: autoApprove });
      return res.json({ success: true, comment: comment2 });
    }
    const comment = {
      _id: "mem-cmt-" + Date.now(),
      postId,
      name,
      email,
      text,
      role: verifiedRole,
      isApproved: autoApprove,
      createdAt: /* @__PURE__ */ new Date()
    };
    ctx.memoryDB.comments.unshift(comment);
    return res.json({ success: true, comment });
  });
  app.post(
    "/api/comments/:commentId/reply",
    requireAuth,
    requirePermission("comments:manage"),
    async (req, res) => {
      const { commentId } = req.params;
      const reply = assertString(req.body?.reply, 2e3);
      const repliedBy = req.authUser.name;
      if (!reply) return res.status(400).json({ success: false, error: "\u0645\u062A\u0646 \u067E\u0627\u0633\u062E \u062E\u0627\u0644\u06CC \u0627\u0633\u062A" });
      if (ctx.isDBConnected()) {
        const comment2 = await Comment.findByIdAndUpdate(
          commentId,
          { $set: { reply, repliedBy, isApproved: true } },
          { new: true }
        );
        if (!comment2) return res.status(404).json({ success: false, error: "\u062F\u06CC\u062F\u06AF\u0627\u0647 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        return res.json({ success: true, comment: comment2 });
      }
      const comment = ctx.memoryDB.comments.find((c) => c._id === commentId);
      if (!comment) return res.status(404).json({ success: false, error: "\u062F\u06CC\u062F\u06AF\u0627\u0647 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      comment.reply = reply;
      comment.repliedBy = repliedBy;
      comment.isApproved = true;
      return res.json({ success: true, comment });
    }
  );
  app.delete("/api/comments/:id", requireAuth, requirePermission("comments:manage"), async (req, res) => {
    const { id } = req.params;
    if (ctx.isDBConnected()) {
      await Comment.deleteOne({ _id: id });
    } else {
      ctx.memoryDB.comments = ctx.memoryDB.comments.filter((c) => c._id !== id);
    }
    return res.json({ success: true });
  });
  app.get("/api/categories", async (_req, res) => {
    if (ctx.isDBConnected()) {
      let categories = await Category.find().sort({ createdAt: 1 }).lean();
      if (categories.length === 0) {
        for (const cat of defaultCategories) await Category.create(cat);
        categories = await Category.find().sort({ createdAt: 1 }).lean();
      }
      return res.json(categories);
    }
    return res.json(ctx.memoryDB.categories);
  });
  app.post(
    "/api/categories",
    requireAuth,
    requirePermission("courses:manage", "settings:manage"),
    async (req, res) => {
      const name = assertString(req.body?.name, 120);
      const slug = assertString(req.body?.slug, 120).toLowerCase();
      const parent = req.body?.parent ? assertString(req.body.parent, 120) : null;
      if (!name || !slug) return res.status(400).json({ success: false, error: "\u0646\u0627\u0645 \u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u0648 \u0627\u0633\u0644\u0627\u06AF \u0627\u0644\u0632\u0627\u0645\u06CC \u0647\u0633\u062A\u0646\u062F" });
      if (ctx.isDBConnected()) {
        const cat2 = await Category.create({ name, parent, slug });
        return res.json({ success: true, category: cat2 });
      }
      const cat = { _id: "cat-" + Date.now(), name, parent, slug, createdAt: /* @__PURE__ */ new Date() };
      ctx.memoryDB.categories.push(cat);
      return res.json({ success: true, category: cat });
    }
  );
  app.put(
    "/api/categories/:id",
    requireAuth,
    requirePermission("courses:manage", "settings:manage"),
    async (req, res) => {
      const { id } = req.params;
      const name = assertString(req.body?.name, 120);
      const slug = assertString(req.body?.slug, 120).toLowerCase();
      const parent = req.body?.parent ? assertString(req.body.parent, 120) : null;
      if (!name || !slug) return res.status(400).json({ success: false, error: "\u0646\u0627\u0645 \u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u0648 \u0627\u0633\u0644\u0627\u06AF \u0627\u0644\u0632\u0627\u0645\u06CC \u0647\u0633\u062A\u0646\u062F" });
      if (ctx.isDBConnected()) {
        const cat2 = await Category.findByIdAndUpdate(id, { $set: { name, parent, slug } }, { new: true });
        if (!cat2) return res.status(404).json({ success: false, error: "\u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        return res.json({ success: true, category: cat2 });
      }
      const cat = ctx.memoryDB.categories.find((c) => c._id === id);
      if (!cat) return res.status(404).json({ success: false, error: "\u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      cat.name = name;
      cat.parent = parent;
      cat.slug = slug;
      return res.json({ success: true, category: cat });
    }
  );
  app.post(
    "/api/categories/seed-defaults",
    requireAuth,
    requirePermission("courses:manage", "settings:manage"),
    async (_req, res) => {
      if (ctx.isDBConnected()) {
        for (const cat of defaultCategories) {
          const exists = await Category.findOne({ slug: cat.slug }).lean();
          if (!exists) await Category.create(cat);
        }
        return res.json({ success: true, categories: await Category.find().sort({ createdAt: 1 }).lean() });
      }
      for (const cat of defaultCategories) {
        if (!ctx.memoryDB.categories.some((c) => c.slug === cat.slug)) {
          ctx.memoryDB.categories.push({ _id: "cat-" + Date.now() + Math.random().toString(36).slice(2, 6), ...cat, createdAt: /* @__PURE__ */ new Date() });
        }
      }
      return res.json({ success: true, categories: ctx.memoryDB.categories });
    }
  );
  app.delete(
    "/api/categories/:id",
    requireAuth,
    requirePermission("courses:manage", "settings:manage"),
    async (req, res) => {
      const { id } = req.params;
      if (ctx.isDBConnected()) {
        const deleted = await Category.findByIdAndDelete(id);
        if (!deleted) return res.status(404).json({ success: false, error: "\u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        return res.json({ success: true });
      }
      const idx = ctx.memoryDB.categories.findIndex((c) => c._id === id);
      if (idx === -1) return res.status(404).json({ success: false, error: "\u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      ctx.memoryDB.categories.splice(idx, 1);
      return res.json({ success: true });
    }
  );
  app.get("/api/faqs", async (_req, res) => {
    const faqs = ctx.isDBConnected() ? await FAQ.find().sort({ createdAt: 1 }).lean() : ctx.memoryDB.faqs;
    return res.json(faqs);
  });
  app.post("/api/faqs/create", requireAuth, requirePermission("settings:manage"), async (req, res) => {
    const question = assertString(req.body?.question, 500);
    const answer = assertString(req.body?.answer, 2e3);
    if (!question || !answer) return res.status(400).json({ success: false, error: "\u0633\u0648\u0627\u0644 \u0648 \u062C\u0648\u0627\u0628 \u0627\u0644\u0632\u0627\u0645\u06CC \u0647\u0633\u062A\u0646\u062F" });
    if (ctx.isDBConnected()) {
      const faq2 = await FAQ.create({ question, answer });
      return res.json({ success: true, faq: faq2 });
    }
    const faq = { _id: "mem-faq-" + Date.now(), question, answer, createdAt: /* @__PURE__ */ new Date() };
    ctx.memoryDB.faqs.push(faq);
    return res.json({ success: true, faq });
  });
  app.delete("/api/faqs/:id", requireAuth, requirePermission("settings:manage"), async (req, res) => {
    const { id } = req.params;
    if (ctx.isDBConnected()) {
      await FAQ.deleteOne({ _id: id });
    } else {
      ctx.memoryDB.faqs = ctx.memoryDB.faqs.filter((f) => f._id !== id);
    }
    return res.json({ success: true });
  });
}

// src/server/routesEducation.ts
var import_genai2 = require("@google/genai");
init_models();
init_security();
init_context();
function registerEducationRoutes(app, ctx) {
  const { requireAuth, requirePermission } = createAuthMiddlewares(ctx);
  const studentPublicLimiter = createRateLimiter({ windowMs: 15 * 60 * 1e3, max: 30, keyPrefix: "edupub" });
  function canAccessUserId(req, targetUserId) {
    if (!req.authUser) return false;
    return req.authUser.id === targetUserId || req.authUser.role === "admin";
  }
  app.post("/api/student/bookmark", requireAuth, async (req, res) => {
    const postId = assertString(req.body?.postId, 100);
    const userId = assertString(req.body?.userId, 100) || req.authUser.id;
    if (!canAccessUserId(req, userId)) {
      return res.status(403).json({ success: false, error: "\u062F\u0633\u062A\u0631\u0633\u06CC \u063A\u06CC\u0631\u0645\u062C\u0627\u0632 \u0628\u0647 \u0646\u0634\u0627\u0646\u06A9\u200C\u0647\u0627\u06CC \u06A9\u0627\u0631\u0628\u0631 \u062F\u06CC\u06AF\u0631" });
    }
    if (!postId) return res.status(400).json({ success: false, error: "\u0634\u0646\u0627\u0633\u0647 \u067E\u0633\u062A \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
    try {
      if (ctx.isDBConnected()) {
        const user2 = await User.findById(userId);
        if (!user2) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        if (!Array.isArray(user2.bookmarks)) user2.bookmarks = [];
        const index2 = user2.bookmarks.indexOf(postId);
        if (index2 > -1) user2.bookmarks.splice(index2, 1);
        else user2.bookmarks.push(postId);
        await user2.save();
        return res.json({ success: true, bookmarks: user2.bookmarks });
      }
      const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === userId);
      if (!user) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      if (!Array.isArray(user.bookmarks)) user.bookmarks = [];
      const index = user.bookmarks.indexOf(postId);
      if (index > -1) user.bookmarks.splice(index, 1);
      else user.bookmarks.push(postId);
      return res.json({ success: true, bookmarks: user.bookmarks });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });
  app.get("/api/student/bookmarks/:userId", requireAuth, async (req, res) => {
    const { userId } = req.params;
    if (!canAccessUserId(req, userId)) {
      return res.status(403).json({ success: false, error: "\u062F\u0633\u062A\u0631\u0633\u06CC \u063A\u06CC\u0631\u0645\u062C\u0627\u0632" });
    }
    try {
      if (ctx.isDBConnected()) {
        const user2 = await User.findById(userId).lean();
        if (!user2) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        const userBookmarks2 = Array.isArray(user2.bookmarks) ? user2.bookmarks : [];
        const posts2 = await Post.find({ _id: { $in: userBookmarks2 }, status: "published" }).populate({ path: "author", model: User, select: "name email profilePicture" }).lean();
        return res.json(posts2);
      }
      const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === userId);
      if (!user) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      const userBookmarks = Array.isArray(user.bookmarks) ? user.bookmarks : [];
      const posts = ctx.memoryDB.posts.filter((p) => userBookmarks.includes(p._id) && p.status === "published");
      return res.json(posts);
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });
  app.post("/api/student/history", requireAuth, async (req, res) => {
    const userId = assertString(req.body?.userId, 100) || req.authUser.id;
    const itemId = assertString(req.body?.itemId, 100);
    const itemType = req.body?.itemType === "course" ? "course" : req.body?.itemType === "post" ? "post" : "";
    const title = assertString(req.body?.title, 200) || "\u0645\u062D\u062A\u0648\u0627";
    if (!canAccessUserId(req, userId)) {
      return res.status(403).json({ success: false, error: "\u062F\u0633\u062A\u0631\u0633\u06CC \u063A\u06CC\u0631\u0645\u062C\u0627\u0632" });
    }
    if (!itemId || !itemType) {
      return res.status(400).json({ success: false, error: "\u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0627\u0631\u0633\u0627\u0644\u06CC \u0646\u0627\u06A9\u0627\u0645\u0644 \u0627\u0633\u062A" });
    }
    try {
      if (ctx.isDBConnected()) {
        const user2 = await User.findById(userId);
        if (!user2) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        if (!Array.isArray(user2.readingHistory)) user2.readingHistory = [];
        user2.readingHistory = user2.readingHistory.filter((h) => h.itemId !== itemId);
        user2.readingHistory.unshift({ itemId, itemType, title, visitedAt: /* @__PURE__ */ new Date() });
        if (user2.readingHistory.length > 10) user2.readingHistory.pop();
        await user2.save();
        return res.json({ success: true, history: user2.readingHistory });
      }
      const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === userId);
      if (!user) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      if (!Array.isArray(user.readingHistory)) user.readingHistory = [];
      user.readingHistory = user.readingHistory.filter((h) => h.itemId !== itemId);
      user.readingHistory.unshift({ itemId, itemType, title, visitedAt: /* @__PURE__ */ new Date() });
      if (user.readingHistory.length > 10) user.readingHistory.pop();
      return res.json({ success: true, history: user.readingHistory });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });
  app.get("/api/student/history/:userId", requireAuth, async (req, res) => {
    const { userId } = req.params;
    if (!canAccessUserId(req, userId)) return res.status(403).json({ success: false, error: "\u062F\u0633\u062A\u0631\u0633\u06CC \u063A\u06CC\u0631\u0645\u062C\u0627\u0632" });
    if (ctx.isDBConnected()) {
      const user2 = await User.findById(userId).lean();
      if (!user2) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      return res.json(Array.isArray(user2.readingHistory) ? user2.readingHistory : []);
    }
    const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === userId);
    if (!user) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
    return res.json(Array.isArray(user.readingHistory) ? user.readingHistory : []);
  });
  app.delete("/api/student/history/:userId", requireAuth, async (req, res) => {
    const { userId } = req.params;
    if (!canAccessUserId(req, userId)) return res.status(403).json({ success: false, error: "\u062F\u0633\u062A\u0631\u0633\u06CC \u063A\u06CC\u0631\u0645\u062C\u0627\u0632" });
    if (ctx.isDBConnected()) {
      const user = await User.findById(userId);
      if (!user) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      user.readingHistory = [];
      await user.save();
    } else {
      const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === userId);
      if (!user) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      user.readingHistory = [];
    }
    return res.json({ success: true, history: [] });
  });
  app.delete("/api/student/history/:userId/:itemId", requireAuth, async (req, res) => {
    const { userId, itemId } = req.params;
    if (!canAccessUserId(req, userId)) return res.status(403).json({ success: false, error: "\u062F\u0633\u062A\u0631\u0633\u06CC \u063A\u06CC\u0631\u0645\u062C\u0627\u0632" });
    if (ctx.isDBConnected()) {
      const user2 = await User.findById(userId);
      if (!user2) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      user2.readingHistory = (user2.readingHistory || []).filter((h) => h.itemId !== itemId);
      await user2.save();
      return res.json({ success: true, history: user2.readingHistory });
    }
    const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === userId);
    if (!user) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
    user.readingHistory = (user.readingHistory || []).filter((h) => h.itemId !== itemId);
    return res.json({ success: true, history: user.readingHistory });
  });
  app.post("/api/student/progress", requireAuth, async (req, res) => {
    const userId = assertString(req.body?.userId, 100) || req.authUser.id;
    const courseId = assertString(req.body?.courseId, 100);
    const postId = assertString(req.body?.postId, 100);
    if (!canAccessUserId(req, userId)) return res.status(403).json({ success: false, error: "\u062F\u0633\u062A\u0631\u0633\u06CC \u063A\u06CC\u0631\u0645\u062C\u0627\u0632" });
    if (!courseId || !postId) return res.status(400).json({ success: false, error: "\u0634\u0646\u0627\u0633\u0647 \u062F\u0648\u0631\u0647 \u0648 \u062F\u0631\u0633 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
    try {
      let totalLessons = ctx.isDBConnected() ? await Post.countDocuments({ course: courseId, status: "published" }) : ctx.memoryDB.posts.filter((p) => String(p.course?._id || p.course) === courseId && p.status === "published").length;
      if (totalLessons === 0) totalLessons = 1;
      if (ctx.isDBConnected()) {
        const user2 = await User.findById(userId);
        if (!user2) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        if (!Array.isArray(user2.progress)) user2.progress = [];
        let progIndex2 = user2.progress.findIndex((p) => p.courseId === courseId);
        if (progIndex2 === -1) {
          user2.progress.push({ courseId, completedLessons: [postId], percentage: 0 });
          progIndex2 = user2.progress.length - 1;
        } else {
          const completed = user2.progress[progIndex2].completedLessons || [];
          const posIdx = completed.indexOf(postId);
          if (posIdx === -1) completed.push(postId);
          else completed.splice(posIdx, 1);
          user2.progress[progIndex2].completedLessons = completed;
        }
        const complCount2 = user2.progress[progIndex2].completedLessons.length;
        user2.progress[progIndex2].percentage = Math.min(100, Math.round(complCount2 / totalLessons * 100));
        await user2.save();
        return res.json({ success: true, progress: user2.progress[progIndex2] });
      }
      const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === userId);
      if (!user) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      if (!Array.isArray(user.progress)) user.progress = [];
      let progIndex = user.progress.findIndex((p) => p.courseId === courseId);
      if (progIndex === -1) {
        user.progress.push({ courseId, completedLessons: [postId], percentage: 0 });
        progIndex = user.progress.length - 1;
      } else {
        const completed = user.progress[progIndex].completedLessons || [];
        const posIdx = completed.indexOf(postId);
        if (posIdx === -1) completed.push(postId);
        else completed.splice(posIdx, 1);
        user.progress[progIndex].completedLessons = completed;
      }
      const complCount = user.progress[progIndex].completedLessons.length;
      user.progress[progIndex].percentage = Math.min(100, Math.round(complCount / totalLessons * 100));
      return res.json({ success: true, progress: user.progress[progIndex] });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });
  app.get("/api/student/progress/:userId/:courseId", requireAuth, async (req, res) => {
    const { userId, courseId } = req.params;
    if (!canAccessUserId(req, userId)) return res.status(403).json({ success: false, error: "\u062F\u0633\u062A\u0631\u0633\u06CC \u063A\u06CC\u0631\u0645\u062C\u0627\u0632" });
    if (ctx.isDBConnected()) {
      const user2 = await User.findById(userId).lean();
      if (!user2) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      const progress2 = (user2.progress || []).find((p) => p.courseId === courseId) || {
        courseId,
        completedLessons: [],
        percentage: 0
      };
      return res.json(progress2);
    }
    const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === userId);
    if (!user) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
    const progress = (user.progress || []).find((p) => p.courseId === courseId) || {
      courseId,
      completedLessons: [],
      percentage: 0
    };
    return res.json(progress);
  });
  app.post("/api/courses/:courseId/review", studentPublicLimiter, async (req, res) => {
    const { courseId } = req.params;
    const caller = req.authUser;
    const studentName = caller ? caller.name : assertString(req.body?.studentName, 120);
    const rawEmail = caller ? caller.email : assertString(req.body?.studentEmail, 254).toLowerCase() || "student@dentalfy.ir";
    const studentEmail = isValidEmail(rawEmail) ? rawEmail : "student@dentalfy.ir";
    const rating = Number(req.body?.rating);
    const comment = assertString(req.body?.comment, 1500);
    if (!studentName || !Number.isFinite(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, error: "\u0646\u0627\u0645 \u0648 \u0627\u0645\u062A\u06CC\u0627\u0632 \u0645\u0639\u062A\u0628\u0631 (\u06F1 \u062A\u0627 \u06F5) \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
    }
    const autoApprove = Boolean(caller);
    if (ctx.isDBConnected()) {
      const review2 = await Review.create({ courseId, studentName, studentEmail, rating, comment, isApproved: autoApprove });
      await Notification.create({
        targetRole: "admin",
        title: "\u0627\u0631\u0632\u06CC\u0627\u0628\u06CC \u0648 \u0646\u0638\u0631 \u062C\u062F\u06CC\u062F",
        content: `\u0627\u0631\u0632\u06CC\u0627\u0628\u06CC ${rating} \u0633\u062A\u0627\u0631\u0647 \u062A\u0648\u0633\u0637 ${studentName} \u062B\u0628\u062A \u0634\u062F.`
      });
      return res.json({ success: true, review: review2 });
    }
    const review = {
      _id: "rev-" + Date.now(),
      courseId,
      studentName,
      studentEmail,
      rating,
      comment,
      isApproved: autoApprove,
      createdAt: /* @__PURE__ */ new Date()
    };
    ctx.memoryDB.reviews.unshift(review);
    return res.json({ success: true, review });
  });
  app.get("/api/courses/:courseId/reviews", async (req, res) => {
    const { courseId } = req.params;
    const reviews = ctx.isDBConnected() ? await Review.find({ courseId, isApproved: true }).sort({ createdAt: -1 }).lean() : ctx.memoryDB.reviews.filter((r) => r.courseId === courseId && r.isApproved);
    return res.json(reviews);
  });
  app.get(
    "/api/reviews/all",
    requireAuth,
    requirePermission("comments:manage", "courses:manage"),
    async (_req, res) => {
      const reviews = ctx.isDBConnected() ? await Review.find().sort({ createdAt: -1 }).lean() : ctx.memoryDB.reviews;
      return res.json(reviews);
    }
  );
  app.post(
    "/api/reviews/:id/approve",
    requireAuth,
    requirePermission("comments:manage", "courses:manage"),
    async (req, res) => {
      const { id } = req.params;
      if (ctx.isDBConnected()) {
        const review2 = await Review.findByIdAndUpdate(id, { $set: { isApproved: true } }, { new: true });
        if (!review2) return res.status(404).json({ success: false, error: "\u0646\u0638\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        return res.json({ success: true, review: review2 });
      }
      const review = ctx.memoryDB.reviews.find((r) => r._id === id);
      if (!review) return res.status(404).json({ success: false, error: "\u0646\u0638\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      review.isApproved = true;
      return res.json({ success: true, review });
    }
  );
  app.delete(
    "/api/reviews/:id",
    requireAuth,
    requirePermission("comments:manage", "courses:manage"),
    async (req, res) => {
      const { id } = req.params;
      if (ctx.isDBConnected()) await Review.deleteOne({ _id: id });
      else ctx.memoryDB.reviews = ctx.memoryDB.reviews.filter((r) => r._id !== id);
      return res.json({ success: true });
    }
  );
  app.post("/api/courses/:courseId/qna", studentPublicLimiter, async (req, res) => {
    const { courseId } = req.params;
    const caller = req.authUser;
    const studentName = caller ? caller.name : assertString(req.body?.studentName, 120);
    const rawEmail = caller ? caller.email : assertString(req.body?.studentEmail, 254).toLowerCase() || "student@dentalfy.ir";
    const studentEmail = isValidEmail(rawEmail) ? rawEmail : "student@dentalfy.ir";
    const question = assertString(req.body?.question, 2e3);
    if (!studentName || !question) {
      return res.status(400).json({ success: false, error: "\u0646\u0627\u0645 \u0648 \u0645\u062A\u0646 \u067E\u0631\u0633\u0634 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
    }
    const autoApprove = Boolean(caller);
    if (ctx.isDBConnected()) {
      const qna2 = await Qna.create({ courseId, studentName, studentEmail, question, isApproved: autoApprove });
      await AuditLog.create({ actorName: studentName, action: "\u0637\u0631\u062D \u067E\u0631\u0633\u0634 \u062F\u0631 \u062F\u0648\u0631\u0647", target: question.slice(0, 40) });
      return res.json({ success: true, qna: qna2 });
    }
    const qna = {
      _id: "qna-" + Date.now(),
      courseId,
      studentName,
      studentEmail,
      question,
      answer: "",
      isApproved: autoApprove,
      createdAt: /* @__PURE__ */ new Date()
    };
    ctx.memoryDB.qnas.unshift(qna);
    return res.json({ success: true, qna });
  });
  app.get("/api/courses/:courseId/qna", async (req, res) => {
    const { courseId } = req.params;
    const qnas = ctx.isDBConnected() ? await Qna.find({ courseId, isApproved: true }).sort({ createdAt: -1 }).lean() : ctx.memoryDB.qnas.filter((q) => q.courseId === courseId && q.isApproved);
    return res.json(qnas);
  });
  app.get(
    "/api/qnas/all",
    requireAuth,
    requirePermission("comments:manage", "courses:manage"),
    async (_req, res) => {
      const qnas = ctx.isDBConnected() ? await Qna.find().sort({ createdAt: -1 }).lean() : ctx.memoryDB.qnas;
      return res.json(qnas);
    }
  );
  app.post(
    "/api/qnas/:id/answer",
    requireAuth,
    requirePermission("comments:manage", "courses:manage"),
    async (req, res) => {
      const { id } = req.params;
      const answer = assertString(req.body?.answer, 2e3);
      const repliedBy = req.authUser.name;
      if (!answer) return res.status(400).json({ success: false, error: "\u0645\u062A\u0646 \u067E\u0627\u0633\u062E \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
      if (ctx.isDBConnected()) {
        const qna2 = await Qna.findByIdAndUpdate(id, { $set: { answer, repliedBy, isApproved: true } }, { new: true });
        if (!qna2) return res.status(404).json({ success: false, error: "\u067E\u0631\u0633\u0634 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        return res.json({ success: true, qna: qna2 });
      }
      const qna = ctx.memoryDB.qnas.find((q) => q._id === id);
      if (!qna) return res.status(404).json({ success: false, error: "\u067E\u0631\u0633\u0634 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      qna.answer = answer;
      qna.repliedBy = repliedBy;
      qna.isApproved = true;
      return res.json({ success: true, qna });
    }
  );
  app.post(
    "/api/qnas/:id/approve",
    requireAuth,
    requirePermission("comments:manage", "courses:manage"),
    async (req, res) => {
      const { id } = req.params;
      if (ctx.isDBConnected()) {
        const qna2 = await Qna.findByIdAndUpdate(id, { $set: { isApproved: true } }, { new: true });
        if (!qna2) return res.status(404).json({ success: false, error: "\u067E\u0631\u0633\u0634 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        return res.json({ success: true, qna: qna2 });
      }
      const qna = ctx.memoryDB.qnas.find((q) => q._id === id);
      if (!qna) return res.status(404).json({ success: false, error: "\u067E\u0631\u0633\u0634 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      qna.isApproved = true;
      return res.json({ success: true, qna });
    }
  );
  app.delete(
    "/api/qnas/:id",
    requireAuth,
    requirePermission("comments:manage", "courses:manage"),
    async (req, res) => {
      const { id } = req.params;
      if (ctx.isDBConnected()) await Qna.deleteOne({ _id: id });
      else ctx.memoryDB.qnas = ctx.memoryDB.qnas.filter((q) => q._id !== id);
      return res.json({ success: true });
    }
  );
  app.get("/api/courses/:courseId/quiz", async (req, res) => {
    const { courseId } = req.params;
    const caller = req.authUser;
    const canSeeAnswers = Boolean(
      caller && (caller.role === "admin" || caller.role === "editor" || caller.role === "author" || hasPermission(caller, "courses:manage"))
    );
    const quiz = ctx.isDBConnected() ? await Quiz.findOne({ courseId }).lean() : ctx.memoryDB.quizzes.find((q) => q.courseId === courseId);
    if (!quiz) return res.json(null);
    if (!canSeeAnswers && quiz.isAvailable === false) {
      return res.json(null);
    }
    if (canSeeAnswers) {
      return res.json({ isAvailable: true, ...quiz });
    }
    const safeQuiz = {
      ...quiz,
      isAvailable: quiz.isAvailable !== false,
      questions: (quiz.questions || []).map((q) => ({
        questionText: q.questionText,
        options: q.options
      }))
    };
    return res.json(safeQuiz);
  });
  app.post("/api/courses/:courseId/quiz/submit", requireAuth, async (req, res) => {
    const { courseId } = req.params;
    const answers = req.body?.answers;
    if (!Array.isArray(answers)) {
      return res.status(400).json({ success: false, error: "\u0644\u06CC\u0633\u062A \u067E\u0627\u0633\u062E\u200C\u0647\u0627 \u0628\u0627\u06CC\u062F \u0622\u0631\u0627\u06CC\u0647 \u0628\u0627\u0634\u062F" });
    }
    const quiz = ctx.isDBConnected() ? await Quiz.findOne({ courseId }).lean() : ctx.memoryDB.quizzes.find((q) => q.courseId === courseId);
    if (!quiz || !Array.isArray(quiz.questions) || quiz.questions.length === 0) {
      return res.status(404).json({ success: false, error: "\u0622\u0632\u0645\u0648\u0646\u06CC \u0628\u0631\u0627\u06CC \u0627\u06CC\u0646 \u062F\u0648\u0631\u0647 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
    }
    if (quiz.isAvailable === false) {
      return res.status(403).json({ success: false, error: "\u0627\u06CC\u0646 \u0622\u0632\u0645\u0648\u0646 \u062F\u0631 \u062D\u0627\u0644 \u062D\u0627\u0636\u0631 \u063A\u06CC\u0631\u0641\u0639\u0627\u0644 \u0627\u0633\u062A" });
    }
    const totalQuestions = quiz.questions.length;
    const normalizedAnswers = quiz.questions.map((_, idx) => {
      const val = Number(answers[idx]);
      return Number.isInteger(val) && val >= 0 && val <= 3 ? val : -1;
    });
    const results = quiz.questions.map((q, idx) => normalizedAnswers[idx] === q.correctAnswerIndex);
    const explanations = quiz.questions.map((q) => q.explanation || "");
    const correctAnswers = quiz.questions.map((q) => Number(q.correctAnswerIndex));
    const correctCount = results.filter(Boolean).length;
    const score = Math.round(correctCount / totalQuestions * 100);
    const passing = Number(quiz.passingPercentage || 70);
    const passed = score >= passing;
    let attempt = null;
    if (ctx.isDBConnected()) {
      const created = await QuizAttempt.create({
        userId: req.authUser.id,
        courseId,
        quizId: quiz._id,
        score,
        correctCount,
        totalQuestions,
        passed,
        answers: normalizedAnswers
      });
      attempt = typeof created?.toObject === "function" ? created.toObject() : created;
    } else {
      attempt = {
        _id: "attempt-" + Date.now(),
        userId: req.authUser.id,
        courseId,
        quizId: quiz._id,
        score,
        correctCount,
        totalQuestions,
        passed,
        answers: normalizedAnswers,
        createdAt: /* @__PURE__ */ new Date()
      };
      ctx.memoryDB.quizAttempts.unshift(attempt);
    }
    await recordAuditLog(ctx, req, "\u062B\u0628\u062A \u0622\u0632\u0645\u0648\u0646 \u0622\u0646\u0644\u0627\u06CC\u0646 \u062F\u0648\u0631\u0647", `${courseId} (${score}%)`);
    return res.json({
      success: true,
      score,
      correctCount,
      totalQuestions,
      passed,
      passingPercentage: passing,
      results,
      explanations,
      correctAnswers,
      attempt: {
        ...attempt,
        results,
        explanations,
        correctAnswers,
        passingPercentage: passing
      }
    });
  });
  app.get("/api/courses/:courseId/quiz/attempts", requireAuth, async (req, res) => {
    const { courseId } = req.params;
    const userId = req.authUser.id;
    const attempts = ctx.isDBConnected() ? await QuizAttempt.find({ userId, courseId }).sort({ createdAt: -1 }).limit(10).lean() : ctx.memoryDB.quizAttempts.filter((a) => a.userId === userId && a.courseId === courseId).slice(0, 10);
    return res.json(attempts);
  });
  app.get(
    "/api/courses/:courseId/quiz/stats",
    requireAuth,
    requirePermission("courses:manage"),
    async (req, res) => {
      const { courseId } = req.params;
      const attempts = ctx.isDBConnected() ? await QuizAttempt.find({ courseId }).sort({ createdAt: -1 }).limit(100).lean() : ctx.memoryDB.quizAttempts.filter((a) => a.courseId === courseId).slice(0, 100);
      const totalAttempts = attempts.length;
      const passedCount = attempts.filter((a) => a.passed).length;
      const passRate = totalAttempts > 0 ? Math.round(passedCount / totalAttempts * 100) : 0;
      const averageScore = totalAttempts > 0 ? Math.round(attempts.reduce((sum, a) => sum + Number(a.score || 0), 0) / totalAttempts) : 0;
      let recentAttempts = attempts.slice(0, 20);
      if (ctx.isDBConnected()) {
        const userIds = Array.from(new Set(recentAttempts.map((a) => a.userId).filter(Boolean)));
        const users = userIds.length ? await User.find({ _id: { $in: userIds } }).select("_id name email").lean().catch(() => []) : [];
        recentAttempts = recentAttempts.map((a) => {
          const u = users.find((x) => String(x._id) === String(a.userId));
          return { ...a, studentName: u?.name || "\u062F\u0627\u0646\u0634\u062C\u0648", studentEmail: u?.email || "" };
        });
      } else {
        recentAttempts = recentAttempts.map((a) => {
          const u = ctx.memoryDB.users.find((x) => String(x._id || x.id) === String(a.userId));
          return { ...a, studentName: u?.name || "\u062F\u0627\u0646\u0634\u062C\u0648", studentEmail: u?.email || "" };
        });
      }
      return res.json({
        totalAttempts,
        passedCount,
        passRate,
        averageScore,
        recentAttempts
      });
    }
  );
  app.post(
    "/api/courses/:courseId/quiz/manual",
    requireAuth,
    requirePermission("courses:manage"),
    async (req, res) => {
      const { courseId } = req.params;
      const questions = req.body?.questions;
      const title = assertString(req.body?.title, 200);
      const isAvailable = req.body?.isAvailable !== false;
      const passingPercentage = Math.min(100, Math.max(1, Number(req.body?.passingPercentage || 70)));
      if (!Array.isArray(questions) || questions.length === 0) {
        return res.status(400).json({ success: false, error: "\u0644\u06CC\u0633\u062A \u0633\u0648\u0627\u0644\u0627\u062A \u0645\u0639\u062A\u0628\u0631 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
      }
      const sanitizedQuestions = questions.map((q) => ({
        questionText: assertString(q?.questionText, 600),
        options: Array.isArray(q?.options) ? q.options.slice(0, 4).map((o) => assertString(o, 300)) : [],
        correctAnswerIndex: Math.min(3, Math.max(0, Number(q?.correctAnswerIndex ?? 0))),
        explanation: assertString(q?.explanation, 1e3)
      })).filter((q) => q.questionText && q.options.length >= 2);
      if (sanitizedQuestions.length === 0) {
        return res.status(400).json({ success: false, error: "\u062D\u062F\u0627\u0642\u0644 \u06CC\u06A9 \u0633\u0648\u0627\u0644 \u0627\u0633\u062A\u0627\u0646\u062F\u0627\u0631\u062F \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F" });
      }
      if (ctx.isDBConnected()) {
        let quiz2 = await Quiz.findOne({ courseId });
        if (quiz2) {
          quiz2.title = title;
          quiz2.isAvailable = isAvailable;
          quiz2.questions = sanitizedQuestions;
          quiz2.passingPercentage = passingPercentage;
          await quiz2.save();
        } else {
          quiz2 = await Quiz.create({ courseId, title, isAvailable, questions: sanitizedQuestions, passingPercentage });
        }
        await recordAuditLog(ctx, req, "\u0630\u062E\u06CC\u0631\u0647 \u0622\u0632\u0645\u0648\u0646 \u062A\u0627\u0644\u06CC\u0641\u06CC", `\u062F\u0648\u0631\u0647 ${courseId}`);
        return res.json({ success: true, quiz: quiz2 });
      }
      let quiz = ctx.memoryDB.quizzes.find((q) => q.courseId === courseId);
      if (quiz) {
        quiz.title = title;
        quiz.isAvailable = isAvailable;
        quiz.questions = sanitizedQuestions;
        quiz.passingPercentage = passingPercentage;
      } else {
        quiz = {
          _id: "quiz-" + Date.now(),
          courseId,
          title,
          isAvailable,
          questions: sanitizedQuestions,
          passingPercentage,
          createdAt: /* @__PURE__ */ new Date()
        };
        ctx.memoryDB.quizzes.push(quiz);
      }
      await recordAuditLog(ctx, req, "\u0630\u062E\u06CC\u0631\u0647 \u0622\u0632\u0645\u0648\u0646 \u062A\u0627\u0644\u06CC\u0641\u06CC", `\u062F\u0648\u0631\u0647 ${courseId}`);
      return res.json({ success: true, quiz });
    }
  );
  app.post(
    ["/api/courses/:courseId/quiz/generate", "/api/courses/:courseId/quiz/generate-ai"],
    requireAuth,
    requirePermission("courses:manage"),
    async (req, res) => {
      const { courseId } = req.params;
      const apiKey = process.env.GEMINI_API_KEY;
      let cTitle = "";
      let cDesc = "";
      if (ctx.isDBConnected()) {
        const cObj = await Course.findById(courseId).lean().catch(() => null);
        cTitle = cObj?.title || "";
        cDesc = cObj?.description || "";
      } else {
        const cObj = ctx.memoryDB.courses.find((c) => c._id === courseId);
        cTitle = cObj?.title || "";
        cDesc = cObj?.description || "";
      }
      const fallbackQuestions = [
        {
          questionText: `\u06A9\u062F\u0627\u0645 \u0645\u0648\u0631\u062F \u0627\u0632 \u0686\u0627\u0644\u0634\u200C\u0647\u0627\u06CC \u0627\u0635\u0644\u06CC \u06A9\u0644\u06CC\u0646\u06CC\u06A9\u06CC \u062F\u0631 "${cTitle || "\u0627\u06CC\u0646 \u062F\u0648\u0631\u0647"}" \u0628\u0647 \u0634\u0645\u0627\u0631 \u0645\u06CC\u200C\u0631\u0648\u062F\u061F`,
          options: ["\u062D\u0641\u0638 \u062D\u06CC\u0627\u062A \u067E\u0627\u0644\u067E \u0648 \u06A9\u0646\u062A\u0631\u0644 \u0631\u0637\u0648\u0628\u062A \u062D\u06CC\u0646 \u0628\u0627\u0646\u062F\u06CC\u0646\u06AF", "\u0627\u0641\u0632\u0627\u06CC\u0634 \u0632\u0645\u0627\u0646 \u0644\u0627\u06CC\u062A \u06A9\u06CC\u0648\u0631 \u0628\u062F\u0648\u0646 \u062F\u0644\u06CC\u0644", "\u06A9\u0627\u0647\u0634 \u0634\u0633\u062A\u0634\u0648\u06CC \u062D\u0641\u0631\u0647", "\u0647\u06CC\u0686\u06A9\u062F\u0627\u0645"],
          correctAnswerIndex: 0
        },
        {
          questionText: `\u0628\u0647\u062A\u0631\u06CC\u0646 \u067E\u0631\u0648\u062A\u06A9\u0644 \u0639\u0644\u0645\u06CC \u062F\u0631 \u062F\u0648\u0631\u0647 "${cTitle || "\u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC"}" \u06A9\u062F\u0627\u0645 \u0627\u0633\u062A\u061F`,
          options: ["\u0627\u06CC\u0632\u0648\u0644\u0627\u0633\u06CC\u0648\u0646 \u06A9\u0627\u0645\u0644 \u0628\u0627 \u0631\u0627\u0628\u0631\u062F\u0645 \u0648 \u067E\u06CC\u0631\u0648\u06CC \u0627\u0632 \u067E\u0631\u0648\u062A\u06A9\u0644 \u0627\u062F\u0647\u0632\u06CC\u0648 \u0627\u0633\u062A\u0627\u0646\u062F\u0627\u0631\u062F", "\u0635\u0631\u0641\u200C\u0646\u0638\u0631 \u0627\u0632 \u0645\u0631\u062D\u0644\u0647 \u0627\u0686\u06CC\u0646\u06AF", "\u062D\u0630\u0641 \u067E\u0627\u0644\u06CC\u0634 \u0646\u0647\u0627\u06CC\u06CC", "\u0647\u0645\u0647 \u0645\u0648\u0627\u0631\u062F"],
          correctAnswerIndex: 0
        }
      ];
      if (!apiKey) {
        return res.json({
          success: true,
          quiz: { courseId, questions: fallbackQuestions, passingPercentage: 70, generatedBy: "Template" }
        });
      }
      try {
        const ai = new import_genai2.GoogleGenAI({ apiKey });
        const prompt = `\u0637\u0631\u0627\u062D\u06CC \u06F3 \u0633\u0648\u0627\u0644 \u0686\u0647\u0627\u0631\u06AF\u0632\u06CC\u0646\u0647\u200C\u0627\u06CC \u062A\u062E\u0635\u0635\u06CC \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC \u0628\u0631\u0627\u06CC \u062F\u0648\u0631\u0647 "${cTitle}" (${cDesc}) \u0628\u0647 \u0635\u0648\u0631\u062A JSON array \u062E\u0627\u0644\u0635 \u0628\u0627 \u06A9\u0644\u06CC\u062F\u0647\u0627\u06CC questionText, options (4 \u06AF\u0632\u06CC\u0646\u0647), correctAnswerIndex (0..3).`;
        const response = await generateWithFallbackModel(ai, { contents: prompt });
        const raw = (response.text || "").replace(/```json/g, "").replace(/```/g, "").trim();
        const questions = JSON.parse(raw);
        if (ctx.isDBConnected()) {
          let quiz2 = await Quiz.findOne({ courseId });
          if (quiz2) {
            quiz2.questions = questions;
            await quiz2.save();
          } else {
            quiz2 = await Quiz.create({ courseId, questions, passingPercentage: 70 });
          }
          return res.json({ success: true, quiz: quiz2 });
        }
        let quiz = ctx.memoryDB.quizzes.find((q) => q.courseId === courseId);
        if (quiz) quiz.questions = questions;
        else {
          quiz = { _id: "quiz-" + Date.now(), courseId, questions, passingPercentage: 70, createdAt: /* @__PURE__ */ new Date() };
          ctx.memoryDB.quizzes.push(quiz);
        }
        return res.json({ success: true, quiz });
      } catch {
        return res.json({
          success: true,
          quiz: { courseId, questions: fallbackQuestions, passingPercentage: 70, generatedBy: "Template" }
        });
      }
    }
  );
}

// src/server/routesAdmin.ts
init_models();
init_security();
init_context();
init_seo();
var PERSIAN_MONTHS = [
  "\u0641\u0631\u0648\u0631\u062F\u06CC\u0646",
  "\u0627\u0631\u062F\u06CC\u0628\u0647\u0634\u062A",
  "\u062E\u0631\u062F\u0627\u062F",
  "\u062A\u06CC\u0631",
  "\u0645\u0631\u062F\u0627\u062F",
  "\u0634\u0647\u0631\u06CC\u0648\u0631",
  "\u0645\u0647\u0631",
  "\u0622\u0628\u0627\u0646",
  "\u0622\u0630\u0631",
  "\u062F\u06CC",
  "\u0628\u0647\u0645\u0646",
  "\u0627\u0633\u0641\u0646\u062F"
];
function registerAdminRoutes(app, ctx) {
  const { requireAuth, requireRole, requirePermission } = createAuthMiddlewares(ctx);
  const chatLimiter = createRateLimiter({ windowMs: 15 * 60 * 1e3, max: 30, keyPrefix: "chat" });
  const automationLimiter = createRateLimiter({ windowMs: 60 * 60 * 1e3, max: 60, keyPrefix: "autopost" });
  app.get("/api/users", requireAuth, requirePermission("users:manage"), async (req, res) => {
    const { search, role, status } = req.query;
    let users = [];
    if (ctx.isDBConnected()) {
      const query = {};
      if (typeof role === "string" && ["admin", "editor", "author", "student"].includes(role)) {
        query.role = role;
      }
      if (status === "suspended") query.isSuspended = true;
      else if (status === "active") query.isSuspended = false;
      if (typeof search === "string" && search.trim()) {
        const safeRegex = escapeRegex(search.trim().slice(0, 100));
        query.$or = [
          { name: { $regex: safeRegex, $options: "i" } },
          { email: { $regex: safeRegex, $options: "i" } }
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
  async function countActiveAdmins() {
    if (ctx.isDBConnected()) {
      return User.countDocuments({ role: "admin", isSuspended: { $ne: true } });
    }
    return ctx.memoryDB.users.filter((u) => u.role === "admin" && !u.isSuspended).length;
  }
  app.get("/api/users/:id/activity", requireAuth, requirePermission("users:manage"), async (req, res) => {
    const { id } = req.params;
    try {
      let user = null;
      let posts = [];
      let attempts = [];
      let auditLogs = [];
      if (ctx.isDBConnected()) {
        user = await User.findById(id).lean().catch(() => null);
        if (!user) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        const [uPosts, uAttempts, uLogs] = await Promise.all([
          Post.find({ author: id }).select("title status views createdAt updatedAt").sort({ createdAt: -1 }).limit(15).lean(),
          QuizAttempt.find({ userId: id }).sort({ createdAt: -1 }).limit(15).lean(),
          AuditLog.find({ $or: [{ actorId: id }, { userEmail: user.email }] }).sort({ createdAt: -1 }).limit(20).lean()
        ]);
        posts = uPosts;
        attempts = uAttempts;
        auditLogs = uLogs;
      } else {
        user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === id) || null;
        if (!user) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        posts = ctx.memoryDB.posts.filter((p) => String(p.author?._id || p.author?.id || p.author) === id).slice(0, 15).map((p) => ({ _id: p._id, title: p.title, status: p.status, views: p.views || 0, createdAt: p.createdAt }));
        attempts = ctx.memoryDB.quizAttempts.filter((a) => a.userId === id).slice(0, 15);
        auditLogs = ctx.memoryDB.auditLogs.filter((l) => l.actorId === id || l.userEmail === user.email).slice(0, 20);
      }
      return res.json({
        user: sanitizeUser(user),
        postsCount: posts.length,
        posts,
        quizAttemptsCount: attempts.length,
        recentAttempts: attempts,
        enrolledCourses: Array.isArray(user.enrolledCourses) ? user.enrolledCourses : [],
        auditLogs
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err?.message || "\u062E\u0637\u0627 \u062F\u0631 \u062F\u0631\u06CC\u0627\u0641\u062A \u0641\u0639\u0627\u0644\u06CC\u062A \u06A9\u0627\u0631\u0628\u0631" });
    }
  });
  app.put("/api/users/:id/role", requireAuth, requirePermission("users:manage"), async (req, res) => {
    const { id } = req.params;
    const role = assertString(req.body?.role, 30);
    const permissions = Array.isArray(req.body?.permissions) ? req.body.permissions.map((p) => assertString(p, 50)).filter(Boolean) : void 0;
    if (!["admin", "editor", "author", "student"].includes(role)) {
      return res.status(400).json({ success: false, error: "\u0646\u0642\u0634 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A" });
    }
    if (req.authUser.role !== "admin" && (role === "admin" || permissions?.includes("all"))) {
      return res.status(403).json({ success: false, error: "\u0641\u0642\u0637 \u0645\u062F\u06CC\u0631 \u0627\u0631\u0634\u062F \u0645\u062C\u0627\u0632 \u0628\u0647 \u0627\u0639\u0637\u0627\u06CC \u0646\u0642\u0634 \u0645\u062F\u06CC\u0631 \u0627\u0633\u062A" });
    }
    if (ctx.isDBConnected()) {
      const user = await User.findById(id);
      if (!user) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      if (user.role === "admin" && role !== "admin") {
        const admins = await countActiveAdmins();
        if (admins <= 1) {
          return res.status(400).json({ success: false, error: "\u0627\u0645\u06A9\u0627\u0646 \u062A\u063A\u06CC\u06CC\u0631 \u0646\u0642\u0634 \u0622\u062E\u0631\u06CC\u0646 \u0645\u062F\u06CC\u0631 \u0641\u0639\u0627\u0644 \u0633\u06CC\u0633\u062A\u0645 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F" });
        }
      }
      user.role = role;
      if (permissions) user.permissions = permissions;
      user.tokenVersion = Number(user.tokenVersion || 0) + 1;
      await user.save();
      await recordAuditLog(ctx, req, "\u062A\u063A\u06CC\u06CC\u0631 \u0633\u0637\u062D \u062F\u0633\u062A\u0631\u0633\u06CC \u0648 \u0646\u0642\u0634 \u06A9\u0627\u0631\u0628\u0631", `${user.name} (${role})`);
    } else {
      const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === id);
      if (!user) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      if (user.role === "admin" && role !== "admin") {
        const admins = await countActiveAdmins();
        if (admins <= 1) {
          return res.status(400).json({ success: false, error: "\u0627\u0645\u06A9\u0627\u0646 \u062A\u063A\u06CC\u06CC\u0631 \u0646\u0642\u0634 \u0622\u062E\u0631\u06CC\u0646 \u0645\u062F\u06CC\u0631 \u0641\u0639\u0627\u0644 \u0633\u06CC\u0633\u062A\u0645 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F" });
        }
      }
      user.role = role;
      if (permissions) user.permissions = permissions;
      user.tokenVersion = Number(user.tokenVersion || 0) + 1;
      await recordAuditLog(ctx, req, "\u062A\u063A\u06CC\u06CC\u0631 \u0633\u0637\u062D \u062F\u0633\u062A\u0631\u0633\u06CC \u0648 \u0646\u0642\u0634 \u06A9\u0627\u0631\u0628\u0631", `${user.name} (${role})`);
    }
    await ctx.updateSystemStats();
    return res.json({ success: true, message: "\u0633\u0637\u062D \u062F\u0633\u062A\u0631\u0633\u06CC \u06A9\u0627\u0631\u0628\u0631 \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0628\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u0634\u062F" });
  });
  app.post("/api/users/action", requireAuth, requirePermission("users:manage"), async (req, res) => {
    try {
      const userId = assertString(req.body?.userId, 100);
      const action = assertString(req.body?.action, 40);
      const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword.trim() : "";
      const newRole = assertString(req.body?.newRole, 30);
      const permissions = Array.isArray(req.body?.permissions) ? req.body.permissions.map((p) => assertString(p, 50)).filter(Boolean) : void 0;
      if (!userId || !action) {
        return res.status(400).json({ success: false, error: "\u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0627\u0631\u0633\u0627\u0644\u06CC \u0646\u0627\u0642\u0635 \u0627\u0633\u062A" });
      }
      if (action === "changeRole" && !["admin", "editor", "author", "student"].includes(newRole)) {
        return res.status(400).json({ success: false, error: "\u0646\u0642\u0634 \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A" });
      }
      if (req.authUser.role !== "admin" && (action === "changeRole" && newRole === "admin" || permissions?.includes("all"))) {
        return res.status(403).json({ success: false, error: "\u0641\u0642\u0637 \u0645\u062F\u06CC\u0631 \u0627\u0631\u0634\u062F \u0645\u062C\u0627\u0632 \u0628\u0647 \u0627\u0631\u062A\u0642\u0627\u06CC \u0633\u0637\u062D \u0628\u0647 \u0645\u062F\u06CC\u0631 \u06A9\u0644 \u0627\u0633\u062A" });
      }
      if (action === "changePassword" && newPassword.length < 6) {
        return res.status(400).json({ success: false, error: "\u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u062C\u062F\u06CC\u062F \u0628\u0627\u06CC\u062F \u062D\u062F\u0627\u0642\u0644 \u06F6 \u06A9\u0627\u0631\u0627\u06A9\u062A\u0631 \u0628\u0627\u0634\u062F" });
      }
      if (ctx.isDBConnected()) {
        const user = await User.findById(userId).catch(() => null);
        if (!user) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        if (user.role === "admin" && req.authUser.role !== "admin") {
          return res.status(403).json({ success: false, error: "\u0627\u0645\u06A9\u0627\u0646 \u062A\u063A\u06CC\u06CC\u0631 \u062D\u0633\u0627\u0628 \u0645\u062F\u06CC\u0631 \u0627\u0631\u0634\u062F \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F" });
        }
        if (action === "suspend") {
          if (String(user._id) === req.authUser.id) {
            return res.status(400).json({ success: false, error: "\u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u06CC\u062F \u062D\u0633\u0627\u0628 \u062E\u0648\u062F \u0631\u0627 \u062A\u0639\u0644\u06CC\u0642 \u06A9\u0646\u06CC\u062F" });
          }
          if (user.role === "admin" && await countActiveAdmins() <= 1) {
            return res.status(400).json({ success: false, error: "\u0627\u0645\u06A9\u0627\u0646 \u062A\u0639\u0644\u06CC\u0642 \u0622\u062E\u0631\u06CC\u0646 \u0645\u062F\u06CC\u0631 \u0641\u0639\u0627\u0644 \u0633\u06CC\u0633\u062A\u0645 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F" });
          }
          user.isSuspended = true;
          user.tokenVersion = Number(user.tokenVersion || 0) + 1;
          await user.save();
          await recordAuditLog(ctx, req, "\u062A\u0639\u0644\u06CC\u0642 \u062D\u0633\u0627\u0628 \u06A9\u0627\u0631\u0628\u0631\u06CC", user.name);
        } else if (action === "unsuspend") {
          user.isSuspended = false;
          await user.save();
          await recordAuditLog(ctx, req, "\u0641\u0639\u0627\u0644\u200C\u0633\u0627\u0632\u06CC \u0645\u062C\u062F\u062F \u062D\u0633\u0627\u0628 \u06A9\u0627\u0631\u0628\u0631\u06CC", user.name);
        } else if (action === "changeRole") {
          if (user.role === "admin" && newRole !== "admin" && await countActiveAdmins() <= 1) {
            return res.status(400).json({ success: false, error: "\u0627\u0645\u06A9\u0627\u0646 \u062A\u063A\u06CC\u06CC\u0631 \u0646\u0642\u0634 \u0622\u062E\u0631\u06CC\u0646 \u0645\u062F\u06CC\u0631 \u0641\u0639\u0627\u0644 \u0633\u06CC\u0633\u062A\u0645 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F" });
          }
          user.role = newRole;
          if (permissions) user.permissions = permissions;
          user.tokenVersion = Number(user.tokenVersion || 0) + 1;
          await user.save();
          await recordAuditLog(ctx, req, "\u062A\u063A\u06CC\u06CC\u0631 \u0633\u0637\u062D \u062F\u0633\u062A\u0631\u0633\u06CC \u06A9\u0627\u0631\u0628\u0631", `${user.name} (${newRole})`);
        } else if (action === "updatePermissions" && permissions) {
          user.permissions = permissions;
          user.tokenVersion = Number(user.tokenVersion || 0) + 1;
          await user.save();
          await recordAuditLog(ctx, req, "\u0628\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u062F\u0633\u062A\u0631\u0633\u06CC\u200C\u0647\u0627\u06CC \u06A9\u0627\u0631\u0628\u0631", user.name);
        } else if (action === "changePassword") {
          user.password = hashPassword(newPassword);
          user.temporaryPassword = "";
          user.tokenVersion = Number(user.tokenVersion || 0) + 1;
          await user.save();
          await recordAuditLog(ctx, req, "\u0628\u0627\u0632\u0646\u0634\u0627\u0646\u06CC \u06A9\u0644\u0645\u0647 \u0639\u0628\u0648\u0631 \u06A9\u0627\u0631\u0628\u0631", user.name);
        } else if (action === "delete") {
          if (String(user._id) === req.authUser.id || user.role === "admin") {
            return res.status(400).json({ success: false, error: "\u0627\u0645\u06A9\u0627\u0646 \u062D\u0630\u0641 \u062D\u0633\u0627\u0628 \u0645\u062F\u06CC\u0631 \u06CC\u0627 \u062D\u0633\u0627\u0628 \u0641\u0639\u0644\u06CC \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F" });
          }
          const uname = user.name;
          await User.deleteOne({ _id: user._id });
          await recordAuditLog(ctx, req, "\u062D\u0630\u0641 \u062D\u0633\u0627\u0628 \u06A9\u0627\u0631\u0628\u0631\u06CC", uname);
        } else {
          return res.status(400).json({ success: false, error: "\u0639\u0645\u0644\u06CC\u0627\u062A \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A" });
        }
      } else {
        const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === userId);
        if (!user) return res.status(404).json({ success: false, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
        if (user.role === "admin" && req.authUser.role !== "admin") {
          return res.status(403).json({ success: false, error: "\u0627\u0645\u06A9\u0627\u0646 \u062A\u063A\u06CC\u06CC\u0631 \u062D\u0633\u0627\u0628 \u0645\u062F\u06CC\u0631 \u0627\u0631\u0634\u062F \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F" });
        }
        if (action === "suspend") {
          if (String(user._id || user.id) === req.authUser.id) {
            return res.status(400).json({ success: false, error: "\u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u06CC\u062F \u062D\u0633\u0627\u0628 \u062E\u0648\u062F \u0631\u0627 \u062A\u0639\u0644\u06CC\u0642 \u06A9\u0646\u06CC\u062F" });
          }
          if (user.role === "admin" && await countActiveAdmins() <= 1) {
            return res.status(400).json({ success: false, error: "\u0627\u0645\u06A9\u0627\u0646 \u062A\u0639\u0644\u06CC\u0642 \u0622\u062E\u0631\u06CC\u0646 \u0645\u062F\u06CC\u0631 \u0641\u0639\u0627\u0644 \u0633\u06CC\u0633\u062A\u0645 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F" });
          }
          user.isSuspended = true;
          user.tokenVersion = Number(user.tokenVersion || 0) + 1;
          await recordAuditLog(ctx, req, "\u062A\u0639\u0644\u06CC\u0642 \u062D\u0633\u0627\u0628 \u06A9\u0627\u0631\u0628\u0631\u06CC", user.name);
        } else if (action === "unsuspend") {
          user.isSuspended = false;
          await recordAuditLog(ctx, req, "\u0641\u0639\u0627\u0644\u200C\u0633\u0627\u0632\u06CC \u0645\u062C\u062F\u062F \u062D\u0633\u0627\u0628 \u06A9\u0627\u0631\u0628\u0631\u06CC", user.name);
        } else if (action === "changeRole") {
          if (user.role === "admin" && newRole !== "admin" && await countActiveAdmins() <= 1) {
            return res.status(400).json({ success: false, error: "\u0627\u0645\u06A9\u0627\u0646 \u062A\u063A\u06CC\u06CC\u0631 \u0646\u0642\u0634 \u0622\u062E\u0631\u06CC\u0646 \u0645\u062F\u06CC\u0631 \u0641\u0639\u0627\u0644 \u0633\u06CC\u0633\u062A\u0645 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F" });
          }
          user.role = newRole;
          if (permissions) user.permissions = permissions;
          user.tokenVersion = Number(user.tokenVersion || 0) + 1;
          await recordAuditLog(ctx, req, "\u062A\u063A\u06CC\u06CC\u0631 \u0633\u0637\u062D \u062F\u0633\u062A\u0631\u0633\u06CC \u06A9\u0627\u0631\u0628\u0631", `${user.name} (${newRole})`);
        } else if (action === "updatePermissions" && permissions) {
          user.permissions = permissions;
          user.tokenVersion = Number(user.tokenVersion || 0) + 1;
          await recordAuditLog(ctx, req, "\u0628\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u062F\u0633\u062A\u0631\u0633\u06CC\u200C\u0647\u0627\u06CC \u06A9\u0627\u0631\u0628\u0631", user.name);
        } else if (action === "changePassword") {
          user.password = hashPassword(newPassword);
          user.temporaryPassword = "";
          user.tokenVersion = Number(user.tokenVersion || 0) + 1;
          await recordAuditLog(ctx, req, "\u0628\u0627\u0632\u0646\u0634\u0627\u0646\u06CC \u06A9\u0644\u0645\u0647 \u0639\u0628\u0648\u0631 \u06A9\u0627\u0631\u0628\u0631", user.name);
        } else if (action === "delete") {
          if (String(user._id || user.id) === req.authUser.id || user.role === "admin") {
            return res.status(400).json({ success: false, error: "\u0627\u0645\u06A9\u0627\u0646 \u062D\u0630\u0641 \u062D\u0633\u0627\u0628 \u0645\u062F\u06CC\u0631 \u06CC\u0627 \u062D\u0633\u0627\u0628 \u0641\u0639\u0644\u06CC \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F" });
          }
          ctx.memoryDB.users = ctx.memoryDB.users.filter((u) => String(u._id || u.id) !== userId);
          await recordAuditLog(ctx, req, "\u062D\u0630\u0641 \u062D\u0633\u0627\u0628 \u06A9\u0627\u0631\u0628\u0631\u06CC", user.name);
        } else {
          return res.status(400).json({ success: false, error: "\u0639\u0645\u0644\u06CC\u0627\u062A \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A" });
        }
      }
      await ctx.updateSystemStats();
      return res.json({ success: true, message: "\u0639\u0645\u0644\u06CC\u0627\u062A \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0627\u0646\u062C\u0627\u0645 \u0634\u062F" });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message || "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
    }
  });
  app.post("/api/settings/update", requireAuth, requirePermission("settings:manage"), async (req, res) => {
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
      adminPassword
    } = req.body || {};
    if ((adminRecoveryCode || adminPassword) && req.authUser.role !== "admin") {
      return res.status(403).json({ success: false, error: "\u062A\u063A\u06CC\u06CC\u0631 \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0627\u0645\u0646\u06CC\u062A\u06CC \u0645\u062F\u06CC\u0631 \u0641\u0642\u0637 \u062A\u0648\u0633\u0637 \u0645\u062F\u06CC\u0631 \u0627\u0631\u0634\u062F \u0645\u062C\u0627\u0632 \u0627\u0633\u062A" });
    }
    if (adminPassword && (typeof adminPassword !== "string" || adminPassword.length < 8)) {
      return res.status(400).json({ success: false, error: "\u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0645\u062F\u06CC\u0631 \u0628\u0627\u06CC\u062F \u062D\u062F\u0627\u0642\u0644 \u06F8 \u06A9\u0627\u0631\u0627\u06A9\u062A\u0631 \u0628\u0627\u0634\u062F" });
    }
    if (ctx.isDBConnected()) {
      const current = await SiteSettings.findOne() || new SiteSettings();
      if (siteName !== void 0) current.siteName = assertString(siteName, 120);
      if (heroText !== void 0) current.heroText = assertString(heroText, 300);
      if (contactEmail !== void 0) current.contactEmail = assertString(contactEmail, 254);
      if (adminEmail !== void 0) current.adminEmail = assertString(adminEmail, 254);
      if (contactPhone !== void 0) current.contactPhone = assertString(contactPhone, 40);
      if (address !== void 0) current.address = assertString(address, 300);
      if (footerText !== void 0) current.footerText = assertString(footerText, 800);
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
      if (siteName !== void 0) s.siteName = assertString(siteName, 120);
      if (heroText !== void 0) s.heroText = assertString(heroText, 300);
      if (contactEmail !== void 0) s.contactEmail = assertString(contactEmail, 254);
      if (adminEmail !== void 0) s.adminEmail = assertString(adminEmail, 254);
      if (contactPhone !== void 0) s.contactPhone = assertString(contactPhone, 40);
      if (address !== void 0) s.address = assertString(address, 300);
      if (footerText !== void 0) s.footerText = assertString(footerText, 800);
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
    await recordAuditLog(ctx, req, "\u0628\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u067E\u0644\u062A\u0641\u0631\u0645", "SiteSettings");
    return res.json({ success: true, message: "\u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u0633\u0627\u06CC\u062A \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0628\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u0634\u062F" });
  });
  app.get("/api/settings/email-status", requireRole("admin"), (_req, res) => {
    const gmailUser = (process.env.GMAIL_USER || "").trim();
    const gmailPass = (process.env.GMAIL_PASS || "").trim();
    const maskedEmail = gmailUser ? gmailUser.replace(/^(.{2})(.*)(@.*)$/, (_, a, b, c) => `${a}${"*".repeat(Math.min(5, b.length))}${c}`) : "";
    return res.json({
      emailConfigured: Boolean(gmailUser && gmailPass),
      gmailUserMasked: maskedEmail,
      cloudinaryConfigured: ctx.useCloudinary,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY)
    });
  });
  app.get("/api/notifications", requireAuth, async (req, res) => {
    const userId = req.authUser.id;
    const role = req.authUser.role;
    try {
      if (ctx.isDBConnected()) {
        const list2 = await Notification.find({
          $or: [{ userId }, { targetRole: role }, { userId: null, targetRole: null }]
        }).sort({ createdAt: -1 }).limit(50).lean();
        return res.json(list2);
      }
      const list = ctx.memoryDB.notifications.filter(
        (n) => !n.userId && !n.targetRole || n.userId === userId || n.targetRole === role
      );
      return res.json(list.slice(0, 50));
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });
  app.post("/api/notifications/read", requireAuth, async (req, res) => {
    const notificationId = assertString(req.body?.notificationId, 100);
    if (!notificationId) return res.status(400).json({ success: false, error: "\u0634\u0646\u0627\u0633\u0647 \u0627\u0639\u0644\u0627\u0646 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
    if (ctx.isDBConnected()) {
      await Notification.findByIdAndUpdate(notificationId, { $set: { isRead: true } });
    } else {
      const n = ctx.memoryDB.notifications.find((x) => x._id === notificationId);
      if (n) n.isRead = true;
    }
    return res.json({ success: true });
  });
  app.post("/api/notifications/read-all", requireAuth, async (req, res) => {
    const userId = req.authUser.id;
    const role = req.authUser.role;
    if (ctx.isDBConnected()) {
      await Notification.updateMany(
        { $or: [{ userId }, { targetRole: role }, { userId: null, targetRole: null }] },
        { $set: { isRead: true } }
      );
    } else {
      ctx.memoryDB.notifications.forEach((n) => {
        if (!n.userId && !n.targetRole || n.userId === userId || n.targetRole === role) n.isRead = true;
      });
    }
    return res.json({ success: true });
  });
  app.post(
    "/api/notifications/broadcast",
    requireAuth,
    requirePermission("settings:manage", "users:manage"),
    async (req, res) => {
      const title = assertString(req.body?.title, 200);
      const content = assertString(req.body?.content, 1e3);
      const targetRole = req.body?.targetRole ? assertString(req.body.targetRole, 30) : null;
      if (!title || !content) return res.status(400).json({ success: false, error: "\u0639\u0646\u0648\u0627\u0646 \u0648 \u0645\u062A\u0646 \u0627\u0639\u0644\u0627\u0646 \u0627\u0644\u0632\u0627\u0645\u06CC \u0647\u0633\u062A\u0646\u062F" });
      if (ctx.isDBConnected()) {
        await Notification.create({ targetRole, title, content, isRead: false });
      } else {
        ctx.memoryDB.notifications.unshift({
          _id: "not-" + Date.now(),
          targetRole,
          title,
          content,
          isRead: false,
          createdAt: /* @__PURE__ */ new Date()
        });
      }
      await recordAuditLog(ctx, req, "\u0627\u0631\u0633\u0627\u0644 \u0627\u0639\u0644\u0627\u0646 \u0647\u0645\u06AF\u0627\u0646\u06CC", `${title} (${targetRole || "\u0647\u0645\u0647"})`);
      return res.json({ success: true, message: "\u0627\u0639\u0644\u0627\u0646 \u0647\u0645\u06AF\u0627\u0646\u06CC \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0627\u0631\u0633\u0627\u0644 \u0634\u062F" });
    }
  );
  app.get("/api/system/export", requireRole("admin"), async (req, res) => {
    try {
      const scrubUser = (u) => {
        const {
          password: _p,
          temporaryPassword: _tp,
          resetPasswordTokenHash: _rt,
          resetPasswordExpires: _re,
          ...safe
        } = u;
        return safe;
      };
      const scrubSettings = (s) => {
        if (!s) return s;
        const { adminRecoveryCodeHash: _h, adminRecoveryCode: _c, ...safe } = s;
        return safe;
      };
      let exportData = {};
      if (ctx.isDBConnected()) {
        const [users, courses, posts, settings, requests, libraryDocs, comments, faqs, categories, quizzes] = await Promise.all([
          User.find().lean(),
          Course.find().lean(),
          Post.find().lean(),
          SiteSettings.findOne().lean(),
          (await Promise.resolve().then(() => (init_models(), models_exports))).AccountRequest.find().select("-password").lean(),
          (await Promise.resolve().then(() => (init_models(), models_exports))).LibraryDoc.find().lean(),
          (await Promise.resolve().then(() => (init_models(), models_exports))).Comment.find().lean(),
          (await Promise.resolve().then(() => (init_models(), models_exports))).FAQ.find().lean(),
          (await Promise.resolve().then(() => (init_models(), models_exports))).Category.find().lean(),
          (await Promise.resolve().then(() => (init_models(), models_exports))).Quiz.find().lean()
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
          exportedAt: /* @__PURE__ */ new Date()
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
          exportedAt: /* @__PURE__ */ new Date()
        };
      }
      await recordAuditLog(ctx, req, "\u062F\u0631\u06CC\u0627\u0641\u062A \u0646\u0633\u062E\u0647 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646 \u067E\u0627\u06CC\u06AF\u0627\u0647 \u062F\u0627\u062F\u0647", "system/export");
      res.setHeader("Content-Disposition", `attachment; filename=dentalfy_backup_${Date.now()}.json`);
      res.setHeader("Content-Type", "application/json");
      return res.send(JSON.stringify(exportData, null, 2));
    } catch {
      return res.status(500).json({ success: false, error: "\u062E\u0637\u0627 \u062F\u0631 \u062E\u0631\u0648\u062C\u06CC\u200C\u06AF\u0631\u0641\u062A\u0646 \u0627\u0632 \u067E\u0627\u06CC\u06AF\u0627\u0647 \u062F\u0627\u062F\u0647" });
    }
  });
  app.get(
    "/api/audit-logs",
    requireAuth,
    requirePermission("settings:manage", "users:manage"),
    async (_req, res) => {
      const logs = ctx.isDBConnected() ? await AuditLog.find().sort({ createdAt: -1 }).limit(150).lean() : ctx.memoryDB.auditLogs.slice(0, 150);
      return res.json(logs);
    }
  );
  app.get("/api/analytics", requireAuth, async (req, res) => {
    if (!["admin", "editor", "author"].includes(req.authUser.role)) {
      return res.status(403).json({ success: false, error: "\u062F\u0633\u062A\u0631\u0633\u06CC \u063A\u06CC\u0631\u0645\u062C\u0627\u0632" });
    }
    try {
      let allPosts = [];
      let allUsers = [];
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
          AccountRequest.countDocuments({ status: "pending" })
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
      const publishedPosts = allPosts.filter((p) => p.status === "published").sort((a, b) => Number(b.views || 0) - Number(a.views || 0)).slice(0, 8);
      const viewsData = publishedPosts.map((p) => ({
        name: String(p.title || "").slice(0, 28),
        views: Number(p.views || 0)
      }));
      const postStatusCounts = {
        draft: 0,
        pending: 0,
        revision_required: 0,
        approved: 0,
        published: 0,
        rejected: 0
      };
      const categoryMap = /* @__PURE__ */ new Map();
      for (const p of allPosts) {
        const st = p.status;
        if (st in postStatusCounts) postStatusCounts[st] += 1;
        if (p.category) {
          categoryMap.set(p.category, (categoryMap.get(p.category) || 0) + 1);
        }
      }
      const categoryDistribution = Array.from(categoryMap.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 8);
      const studentUsers = allUsers.filter((u) => u.role === "student");
      const totalEnrollments = allUsers.reduce(
        (sum, u) => sum + (Array.isArray(u.enrolledCourses) ? u.enrolledCourses.length : 0),
        0
      );
      const now = /* @__PURE__ */ new Date();
      const monthlySignups = [];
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
          pendingAccountRequests
        }
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });
  app.get("/api/automation/tokens", requireRole("admin"), async (_req, res) => {
    try {
      if (ctx.isDBConnected()) {
        const tokens = await ApiToken.find().populate({ path: "userId", model: User, select: "name email role" }).sort({ createdAt: -1 }).lean();
        return res.json(
          tokens.map((t) => ({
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
            createdAt: t.createdAt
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
            createdAt: t.createdAt
          };
        })
      );
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });
  app.post("/api/automation/tokens", requireRole("admin"), async (req, res) => {
    const name = assertString(req.body?.name, 120) || "AI Content Pipeline Bot";
    const expiresInDays = Number(req.body?.expiresInDays || 0);
    let targetUserId = assertString(req.body?.userId, 100);
    try {
      if (!targetUserId) {
        const botEmail = "ai-bot@dentalfy.ir";
        if (ctx.isDBConnected()) {
          let botUser = await User.findOne({ email: botEmail });
          if (!botUser) {
            botUser = await User.create({
              name: "\u062F\u0633\u062A\u06CC\u0627\u0631 \u062A\u062D\u0631\u06CC\u0631\u06CC\u0647 \u0647\u0648\u0634\u0645\u0646\u062F \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC",
              email: botEmail,
              password: hashPassword(generateApiToken().plain),
              role: "author",
              permissions: ["posts:create"],
              isBot: true,
              profilePicture: ""
            });
          }
          targetUserId = String(botUser._id);
        } else {
          let botUser = ctx.memoryDB.users.find((u) => u.email === botEmail);
          if (!botUser) {
            botUser = {
              _id: "mem-bot-1",
              name: "\u062F\u0633\u062A\u06CC\u0627\u0631 \u062A\u062D\u0631\u06CC\u0631\u06CC\u0647 \u0647\u0648\u0634\u0645\u0646\u062F \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC",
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
              createdAt: /* @__PURE__ */ new Date()
            };
            ctx.memoryDB.users.push(botUser);
          }
          targetUserId = botUser._id;
        }
      } else {
        const targetUser = ctx.isDBConnected() ? await User.findById(targetUserId).lean().catch(() => null) : ctx.memoryDB.users.find((u) => String(u._id || u.id) === targetUserId);
        if (!targetUser) return res.status(404).json({ success: false, error: "\u062D\u0633\u0627\u0628 \u0646\u0648\u06CC\u0633\u0646\u062F\u0647 \u0644\u06CC\u0646\u06A9\u200C\u0634\u062F\u0647 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      }
      const { plain, hash, prefix } = generateApiToken();
      const expiresAt = expiresInDays > 0 ? new Date(Date.now() + expiresInDays * 864e5) : null;
      const scopes = ["posts:create"];
      let created = null;
      if (ctx.isDBConnected()) {
        created = await ApiToken.create({
          name,
          tokenHash: hash,
          tokenPrefix: prefix,
          userId: targetUserId,
          scopes,
          isRevoked: false,
          expiresAt,
          createdBy: req.authUser.email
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
          createdBy: req.authUser.email,
          createdAt: /* @__PURE__ */ new Date()
        };
        ctx.memoryDB.apiTokens.unshift(created);
      }
      await recordAuditLog(ctx, req, "\u0627\u06CC\u062C\u0627\u062F \u062A\u0648\u06A9\u0646 \u0627\u062A\u0648\u0645\u0627\u0633\u06CC\u0648\u0646 \u0645\u0642\u0627\u0644\u0647", `${name} (${prefix}...)`);
      return res.status(201).json({
        success: true,
        token: plain,
        // Shown ONCE upon creation
        tokenRecord: {
          _id: created._id,
          name: created.name,
          tokenPrefix: created.tokenPrefix,
          userId: created.userId,
          scopes: created.scopes,
          isRevoked: created.isRevoked,
          expiresAt: created.expiresAt,
          createdAt: created.createdAt
        }
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });
  app.post("/api/automation/tokens/:id/rotate", requireRole("admin"), async (req, res) => {
    const { id } = req.params;
    const { plain, hash, prefix } = generateApiToken();
    if (ctx.isDBConnected()) {
      const tok = await ApiToken.findById(id);
      if (!tok) return res.status(404).json({ success: false, error: "\u062A\u0648\u06A9\u0646 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      tok.tokenHash = hash;
      tok.tokenPrefix = prefix;
      tok.isRevoked = false;
      await tok.save();
    } else {
      const tok = ctx.memoryDB.apiTokens.find((t) => t._id === id);
      if (!tok) return res.status(404).json({ success: false, error: "\u062A\u0648\u06A9\u0646 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      tok.tokenHash = hash;
      tok.tokenPrefix = prefix;
      tok.isRevoked = false;
    }
    await recordAuditLog(ctx, req, "\u0686\u0631\u062E\u0634 \u06A9\u0644\u06CC\u062F \u062A\u0648\u06A9\u0646 \u0627\u062A\u0648\u0645\u0627\u0633\u06CC\u0648\u0646", `${id} (${prefix}...)`);
    return res.json({ success: true, token: plain, tokenPrefix: prefix });
  });
  app.delete("/api/automation/tokens/:id", requireRole("admin"), async (req, res) => {
    const { id } = req.params;
    if (ctx.isDBConnected()) {
      const tok = await ApiToken.findByIdAndUpdate(id, { $set: { isRevoked: true } }, { new: true });
      if (!tok) return res.status(404).json({ success: false, error: "\u062A\u0648\u06A9\u0646 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
    } else {
      const tok = ctx.memoryDB.apiTokens.find((t) => t._id === id);
      if (!tok) return res.status(404).json({ success: false, error: "\u062A\u0648\u06A9\u0646 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
      tok.isRevoked = true;
    }
    await recordAuditLog(ctx, req, "\u0627\u0628\u0637\u0627\u0644 \u062A\u0648\u06A9\u0646 \u0627\u062A\u0648\u0645\u0627\u0633\u06CC\u0648\u0646", id);
    return res.json({ success: true, message: "\u062A\u0648\u06A9\u0646 \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0628\u0627\u0637\u0644 \u0634\u062F" });
  });
  app.post("/api/automation/posts", automationLimiter, async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (typeof authHeader !== "string" || !authHeader.startsWith("Bearer dfy_live_")) {
        return res.status(401).json({ success: false, error: "\u062A\u0648\u06A9\u0646 \u0627\u062A\u0648\u0645\u0627\u0633\u06CC\u0648\u0646 \u0645\u0639\u062A\u0628\u0631 \u062F\u0631 \u0647\u062F\u0631 Authorization \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
      }
      const rawToken = authHeader.slice(7).trim();
      const digest = hashToken(rawToken);
      let tokenDoc = null;
      let linkedUser = null;
      if (ctx.isDBConnected()) {
        tokenDoc = await ApiToken.findOne({ tokenHash: digest });
        if (tokenDoc) linkedUser = await User.findById(tokenDoc.userId).lean();
      } else {
        tokenDoc = ctx.memoryDB.apiTokens.find((t) => t.tokenHash === digest);
        if (tokenDoc) linkedUser = ctx.memoryDB.users.find((u) => String(u._id || u.id) === String(tokenDoc.userId));
      }
      if (!tokenDoc || tokenDoc.isRevoked) {
        return res.status(401).json({ success: false, error: "\u062A\u0648\u06A9\u0646 \u0627\u062A\u0648\u0645\u0627\u0633\u06CC\u0648\u0646 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u06CC\u0627 \u0628\u0627\u0637\u0644 \u0634\u062F\u0647 \u0627\u0633\u062A" });
      }
      if (tokenDoc.expiresAt && new Date(tokenDoc.expiresAt).getTime() < Date.now()) {
        return res.status(401).json({ success: false, error: "\u062A\u0648\u06A9\u0646 \u0627\u062A\u0648\u0645\u0627\u0633\u06CC\u0648\u0646 \u0645\u0646\u0642\u0636\u06CC \u0634\u062F\u0647 \u0627\u0633\u062A" });
      }
      if (!Array.isArray(tokenDoc.scopes) || !tokenDoc.scopes.includes("posts:create")) {
        return res.status(403).json({ success: false, error: "\u062A\u0648\u06A9\u0646 \u062F\u0627\u0631\u0627\u06CC \u062F\u0633\u062A\u0631\u0633\u06CC posts:create \u0646\u06CC\u0633\u062A" });
      }
      if (!linkedUser || linkedUser.isSuspended) {
        return res.status(403).json({ success: false, error: "\u062D\u0633\u0627\u0628 \u0646\u0648\u06CC\u0633\u0646\u062F\u0647 \u0645\u0631\u062A\u0628\u0637 \u0641\u0639\u0627\u0644 \u0646\u06CC\u0633\u062A" });
      }
      const requestedStatus = assertString(req.body?.status, 30) || "pending";
      if (!["pending", "draft"].includes(requestedStatus)) {
        return res.status(400).json({
          success: false,
          error: "\u0627\u0631\u0633\u0627\u0644 \u062E\u0648\u062F\u06A9\u0627\u0631 \u0641\u0642\u0637 \u0628\u0627 \u0648\u0636\u0639\u06CC\u062A pending \u06CC\u0627 draft \u0645\u062C\u0627\u0632 \u0627\u0633\u062A (\u0627\u0646\u062A\u0634\u0627\u0631 \u0645\u0633\u062A\u0642\u06CC\u0645 \u0646\u06CC\u0627\u0632 \u0628\u0647 \u062A\u0627\u06CC\u06CC\u062F \u0627\u0646\u0633\u0627\u0646\u06CC \u062F\u0627\u0631\u062F)"
        });
      }
      const title = assertString(req.body?.title, 300);
      if (!title || title.length < 6) {
        return res.status(400).json({ success: false, error: "\u0639\u0646\u0648\u0627\u0646 \u0645\u0639\u062A\u0628\u0631 \u0645\u0642\u0627\u0644\u0647 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A" });
      }
      const idempotencyKeyHeader = req.headers["idempotency-key"];
      const idempotencyKey = typeof idempotencyKeyHeader === "string" && idempotencyKeyHeader.trim() ? idempotencyKeyHeader.trim().slice(0, 120) : assertString(req.body?.idempotencyKey, 120) || void 0;
      if (idempotencyKey) {
        const existingIdem = ctx.isDBConnected() ? await Post.findOne({ idempotencyKey }).lean() : ctx.memoryDB.posts.find((p) => p.idempotencyKey === idempotencyKey);
        if (existingIdem) {
          return res.status(200).json({
            success: true,
            idempotentReplay: true,
            message: "\u0645\u0642\u0627\u0644\u0647 \u0628\u0627 \u0627\u06CC\u0646 Idempotency-Key \u0642\u0628\u0644\u0627\u064B \u062B\u0628\u062A \u0634\u062F\u0647 \u0627\u0633\u062A",
            post: existingIdem
          });
        }
      }
      const normalizedTitle = normalizeTitleForDedupe(title);
      const requestedSlug = assertString(req.body?.slug, 120);
      const existingPosts = ctx.isDBConnected() ? await Post.find().select("_id title slug normalizedTitle").lean() : ctx.memoryDB.posts;
      for (const existing of existingPosts) {
        if (requestedSlug && existing.slug && existing.slug === requestedSlug.toLowerCase()) {
          return res.status(409).json({
            success: false,
            error: "\u0645\u0642\u0627\u0644\u0647 \u062A\u06A9\u0631\u0627\u0631\u06CC: \u0627\u0633\u0644\u0627\u06AF \u062A\u06A9\u0631\u0627\u0631\u06CC \u0627\u0633\u062A",
            duplicatePostId: existing._id
          });
        }
        if (existing.normalizedTitle && existing.normalizedTitle === normalizedTitle) {
          return res.status(409).json({
            success: false,
            error: "\u0645\u0642\u0627\u0644\u0647 \u062A\u06A9\u0631\u0627\u0631\u06CC: \u0639\u0646\u0648\u0627\u0646 \u0645\u0634\u0627\u0628\u0647 \u062F\u0642\u06CC\u0642\u0627\u064B \u062F\u0631 \u0633\u0627\u0645\u0627\u0646\u0647 \u0648\u062C\u0648\u062F \u062F\u0627\u0631\u062F",
            duplicatePostId: existing._id
          });
        }
        const similarity = computeTokenSimilarity(title, existing.title || "");
        if (similarity >= 0.78) {
          return res.status(409).json({
            success: false,
            error: `\u0645\u0642\u0627\u0644\u0647 \u0645\u0634\u0627\u0628\u0647 \u062A\u0634\u062E\u06CC\u0635 \u062F\u0627\u062F\u0647 \u0634\u062F (\u062A\u0634\u0627\u0628\u0647 ${Math.round(similarity * 100)}\u066A \u0628\u0627 "${existing.title}")`,
            duplicatePostId: existing._id
          });
        }
      }
      const content = sanitizePostContent(req.body?.content);
      if (content.length === 0) {
        return res.status(400).json({ success: false, error: "\u0622\u0631\u0627\u06CC\u0647 \u0628\u0644\u0648\u06A9\u200C\u0647\u0627\u06CC \u0645\u062D\u062A\u0648\u0627 (content) \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u062E\u0627\u0644\u06CC \u0628\u0627\u0634\u062F" });
      }
      const references = sanitizePostReferences(req.body?.references);
      const slug = requestedSlug ? await ensureUniquePostSlug(ctx, requestedSlug) : await ensureUniquePostSlug(ctx, title);
      const summary = assertString(req.body?.summary, 1e3);
      const category = assertString(req.body?.category, 150);
      const courseId = assertString(req.body?.courseId, 100) || null;
      const coverImage = sanitizeUrl(req.body?.coverImage || "", { allowDataImage: true });
      const tags = Array.isArray(req.body?.tags) ? req.body.tags.map((t) => assertString(t, 60)).filter(Boolean).slice(0, 15) : [];
      const seoTitle = assertString(req.body?.seoTitle, 200) || title;
      const seoDescription = assertString(req.body?.seoDescription, 400) || summary;
      const seoKeywords = Array.isArray(req.body?.seoKeywords) ? req.body.seoKeywords.map((k) => assertString(k, 60)).filter(Boolean).slice(0, 15) : tags;
      const automationSource = assertString(req.body?.automationSource, 100) || tokenDoc.name;
      let createdPost = null;
      const verifiedStatus = requestedStatus;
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
          views: 0
        });
        tokenDoc.lastUsedAt = /* @__PURE__ */ new Date();
        await tokenDoc.save();
        await Notification.create({
          targetRole: "admin",
          title: "\u0645\u0642\u0627\u0644\u0647 \u062C\u062F\u06CC\u062F \u0627\u0632 \u062E\u0637 \u0627\u062A\u0648\u0645\u0627\u0633\u06CC\u0648\u0646 \u0647\u0648\u0634 \u0645\u0635\u0646\u0648\u0639\u06CC",
          content: `\u0645\u0642\u0627\u0644\u0647 "${title}" \u062A\u0648\u0633\u0637 ${automationSource} \u0628\u0627 \u0648\u0636\u0639\u06CC\u062A ${requestedStatus} \u062B\u0628\u062A \u0634\u062F \u0648 \u0645\u0646\u062A\u0638\u0631 \u0628\u0631\u0631\u0633\u06CC \u0627\u0633\u062A.`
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
          createdAt: /* @__PURE__ */ new Date(),
          updatedAt: /* @__PURE__ */ new Date()
        };
        ctx.memoryDB.posts.unshift(createdPost);
        tokenDoc.lastUsedAt = /* @__PURE__ */ new Date();
        ctx.memoryDB.notifications.unshift({
          _id: "not-" + Date.now(),
          targetRole: "admin",
          title: "\u0645\u0642\u0627\u0644\u0647 \u062C\u062F\u06CC\u062F \u0627\u0632 \u062E\u0637 \u0627\u062A\u0648\u0645\u0627\u0633\u06CC\u0648\u0646 \u0647\u0648\u0634 \u0645\u0635\u0646\u0648\u0639\u06CC",
          content: `\u0645\u0642\u0627\u0644\u0647 "${title}" \u062A\u0648\u0633\u0637 ${automationSource} \u0628\u0627 \u0648\u0636\u0639\u06CC\u062A ${requestedStatus} \u062B\u0628\u062A \u0634\u062F.`,
          isRead: false,
          createdAt: /* @__PURE__ */ new Date()
        });
      }
      await ctx.updateSystemStats();
      await recordAuditLog(
        ctx,
        req,
        "\u062B\u0628\u062A \u062E\u0648\u062F\u06A9\u0627\u0631 \u0645\u0642\u0627\u0644\u0647 (Automation API)",
        `${title} [${requestedStatus}]`,
        `Token: ${tokenDoc.tokenPrefix}`,
        linkedUser.name
      );
      return res.status(201).json({
        success: true,
        message: "\u0645\u0642\u0627\u0644\u0647 \u0647\u0648\u0634\u0645\u0646\u062F \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u062F\u0631 \u0635\u0641 \u0628\u0627\u0632\u0628\u06CC\u0646\u06CC \u062B\u0628\u062A \u0634\u062F",
        post: createdPost
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err?.message || "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631 \u062F\u0631 \u062B\u0628\u062A \u0645\u0642\u0627\u0644\u0647 \u0627\u062A\u0648\u0645\u0627\u0633\u06CC\u0648\u0646" });
    }
  });
  app.post("/api/chat", chatLimiter, async (req, res) => {
    const message = assertString(req.body?.message, 2e3);
    if (!message) return res.status(400).json({ success: false, error: "\u067E\u06CC\u0627\u0645 \u062E\u0627\u0644\u06CC \u0627\u0633\u062A" });
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.json({
        reply: "\u0633\u0644\u0627\u0645! \u0645\u0646 \u062F\u0633\u062A\u06CC\u0627\u0631 \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC \u0647\u0633\u062A\u0645. \u062F\u0631 \u062D\u0627\u0644 \u062D\u0627\u0636\u0631 \u06A9\u0644\u06CC\u062F API \u062C\u0645\u06CC\u0646\u06CC \u062A\u0646\u0638\u06CC\u0645 \u0646\u0634\u062F\u0647 \u0627\u0633\u062A\u060C \u0627\u0645\u0627 \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u06CC\u062F \u0627\u0632 \u0645\u0642\u0627\u0644\u0627\u062A\u060C \u062F\u0648\u0631\u0647\u200C\u0647\u0627 \u0648 \u06A9\u062A\u0627\u0628\u062E\u0627\u0646\u0647 \u06A9\u0644\u06CC\u0646\u06CC\u06A9\u06CC \u0633\u0627\u06CC\u062A \u0627\u0633\u062A\u0641\u0627\u062F\u0647 \u06A9\u0646\u06CC\u062F."
      });
    }
    try {
      const { GoogleGenAI: GoogleGenAI3 } = await import("@google/genai");
      const { generateWithFallbackModel: generateWithFallbackModel2 } = await Promise.resolve().then(() => (init_context(), context_exports));
      const ai = new GoogleGenAI3({ apiKey });
      const prompt = `\u0634\u0645\u0627 \u06CC\u06A9 \u062F\u0633\u062A\u06CC\u0627\u0631 \u0622\u0645\u0648\u0632\u0634 \u062A\u062E\u0635\u0635\u06CC \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC \u062F\u0631 \u067E\u0644\u062A\u0641\u0631\u0645 \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC (dentalfy) \u0647\u0633\u062A\u06CC\u062F. \u0628\u0647 \u0632\u0628\u0627\u0646 \u0641\u0627\u0631\u0633\u06CC \u0639\u0644\u0645\u06CC \u0648 \u062F\u0642\u06CC\u0642 \u067E\u0627\u0633\u062E \u062F\u0647\u06CC\u062F. \u0633\u0648\u0627\u0644: ${message}`;
      const response = await generateWithFallbackModel2(ai, { contents: prompt });
      return res.json({ reply: response.text || "\u067E\u0627\u0633\u062E\u06CC \u062F\u0631\u06CC\u0627\u0641\u062A \u0646\u0634\u062F" });
    } catch {
      return res.json({
        reply: "\u0645\u062A\u0623\u0633\u0641\u0627\u0646\u0647 \u062F\u0631 \u0628\u0631\u0642\u0631\u0627\u0631\u06CC \u0627\u0631\u062A\u0628\u0627\u0637 \u0628\u0627 \u0645\u062F\u0644 \u0647\u0648\u0634 \u0645\u0635\u0646\u0648\u0639\u06CC \u0645\u0634\u06A9\u0644\u06CC \u067E\u06CC\u0634 \u0622\u0645\u062F. \u0644\u0637\u0641\u0627 \u0686\u0646\u062F \u0644\u062D\u0638\u0647 \u062F\u06CC\u06AF\u0631 \u0627\u0645\u062A\u062D\u0627\u0646 \u06A9\u0646\u06CC\u062F."
      });
    }
  });
}

// server.ts
function isAllowedCorsOrigin(origin, reqHost) {
  try {
    const parsed = new URL(origin);
    const hostname = parsed.hostname.toLowerCase();
    if (hostname === "dentalfy.ir" || hostname === "www.dentalfy.ir" || hostname === "localhost" || hostname === "127.0.0.1" || hostname.endsWith(".vercel.app") || hostname.endsWith(".run.app") || hostname.endsWith(".aistudio.google.com") || hostname.endsWith(".googleusercontent.com")) {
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
async function startServer() {
  const app = (0, import_express.default)();
  app.disable("x-powered-by");
  const useCloudinary = Boolean(
    process.env.CLOUDINARY_URL || process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET
  );
  if (useCloudinary) {
    if (process.env.CLOUDINARY_URL) {
      import_cloudinary2.v2.config();
    } else {
      import_cloudinary2.v2.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET
      });
    }
  }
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
  app.use(import_express.default.json({ limit: "50mb" }));
  app.use(import_express.default.urlencoded({ limit: "50mb", extended: true }));
  const isRealMongoUri = (uri) => {
    const trimmed = (uri || "").trim();
    if (!trimmed) return false;
    const lower = trimmed.toLowerCase();
    if (lower.includes("username:password@cluster.mongodb.net") || lower.includes("<username>") || lower.includes("<password>") || lower.includes("<cluster>") || lower.includes("example.com")) {
      return false;
    }
    return /^mongodb(\+srv)?:\/\/.+/i.test(trimmed);
  };
  const isMongoConfigured = isRealMongoUri(process.env.MONGODB_URI);
  let isDBConnected = false;
  import_mongoose4.default.connection.on("connected", () => {
    isDBConnected = true;
  });
  import_mongoose4.default.connection.on("disconnected", () => {
    isDBConnected = false;
  });
  import_mongoose4.default.connection.on("error", () => {
    isDBConnected = false;
  });
  const memoryDB = {
    users: [],
    courses: [],
    posts: [],
    siteSettings: {
      siteName: "dentalfy",
      heroText: "\u0622\u06A9\u0627\u062F\u0645\u06CC \u0622\u0645\u0648\u0632\u0634 \u062A\u062E\u0635\u0635\u06CC \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC",
      contactEmail: "dentalfyweb@gmail.com",
      adminEmail: "dentalfyweb@gmail.com",
      contactPhone: "",
      address: "",
      footerText: "\u067E\u0644\u062A\u0641\u0631\u0645\u06CC \u062A\u062D\u062A \u0648\u0628 \u0628\u0631\u0627\u06CC \u06CC\u06A9\u067E\u0627\u0631\u0686\u0647\u200C\u0633\u0627\u0632\u06CC \u0641\u0631\u0622\u06CC\u0646\u062F\u0647\u0627\u06CC \u0622\u0645\u0648\u0632\u0634\u06CC \u0631\u0641\u0631\u0646\u0633 \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC \u0648 \u062F\u0633\u062A\u0631\u0633\u06CC \u0628\u0647 \u0645\u062D\u062A\u0648\u0627\u06CC \u0628\u0627\u0644\u06CC\u0646\u06CC \u0628\u0627\u0632\u0646\u06AF\u0631\u06CC\u200C\u0634\u062F\u0647.",
      colorTheme: {
        primary: "#14b8a6",
        secondary: "#0d9488",
        clinicalBlue: "#0284c7"
      },
      adminRecoveryCodeHash: process.env.ADMIN_RECOVERY_CODE ? hashToken(process.env.ADMIN_RECOVERY_CODE.trim()) : "",
      stats: { coursesCount: 0, postsCount: 0, authorsCount: 0 }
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
    notifications: []
  };
  if (isMongoConfigured) {
    try {
      await connectToDatabase();
      isDBConnected = import_mongoose4.default.connection.readyState === 1;
      if (isDBConnected) {
        let adminUser = await User.findOne({ role: "admin" });
        if (!adminUser) {
          adminUser = await User.create({
            name: "\u0645\u062F\u06CC\u0631 \u0633\u0627\u06CC\u062A (RMO)",
            email: "dentalfyweb@gmail.com",
            password: hashPassword(process.env.INITIAL_ADMIN_PASSWORD || "rmo2026"),
            role: "admin",
            permissions: ["all"],
            tokenVersion: 0,
            profilePicture: "/images/author-default.jpg"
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
              objectives: dc.objectives
            });
            dbCourses.push(newCourse);
          }
        }
        const restorative = dbCourses.find((c) => c.title.includes("\u062A\u0631\u0645\u06CC\u0645\u06CC"));
        const endodontic = dbCourses.find((c) => c.title.includes("\u0627\u0646\u062F\u0648\u062F\u0646\u062A\u06CC\u06A9\u0633"));
        if (restorative && !await Quiz.findOne({ courseId: restorative._id })) {
          await Quiz.create({
            courseId: restorative._id,
            title: defaultQuizzes[0].title,
            isAvailable: true,
            passingPercentage: defaultQuizzes[0].passingPercentage,
            questions: defaultQuizzes[0].questions
          });
        }
        if (endodontic && !await Quiz.findOne({ courseId: endodontic._id })) {
          await Quiz.create({
            courseId: endodontic._id,
            title: defaultQuizzes[1].title,
            isAvailable: true,
            passingPercentage: defaultQuizzes[1].passingPercentage,
            questions: defaultQuizzes[1].questions
          });
        }
        for (const d of defaultLibraryDocs) {
          if (!await LibraryDoc.findOne({ title: d.title })) {
            await LibraryDoc.create({ title: d.title, file: d.file, size: d.size });
          }
        }
        for (const m of defaultMediaAssets) {
          if (!await MediaAsset.findOne({ url: m.url })) {
            await MediaAsset.create({
              title: m.title,
              url: m.url,
              mimeType: m.mimeType,
              resourceType: m.resourceType,
              sizeLabel: m.sizeLabel,
              cloudinary: false,
              uploadedBy: m.uploadedBy
            });
          }
        }
        for (const f of defaultFAQs) {
          if (!await FAQ.findOne({ question: f.question })) {
            await FAQ.create({ question: f.question, answer: f.answer });
          }
        }
        for (const cat of defaultCategories) {
          if (!await Category.findOne({ slug: cat.slug })) {
            await Category.create(cat);
          }
        }
        const legacyPosts = await Post.find({ $or: [{ slug: { $exists: false } }, { slug: "" }, { slug: null }] });
        for (const lp of legacyPosts) {
          lp.slug = `${slugifyTitle(lp.title)}-${String(lp._id).slice(-4)}`;
          lp.normalizedTitle = lp.normalizedTitle || normalizeTitleForDedupe(lp.title);
          await lp.save().catch(() => {
          });
        }
        const settingsExist = await SiteSettings.findOne();
        if (!settingsExist) {
          await SiteSettings.create({
            siteName: "dentalfy",
            heroText: "\u0622\u06A9\u0627\u062F\u0645\u06CC \u0622\u0645\u0648\u0632\u0634 \u062A\u062E\u0635\u0635\u06CC \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC",
            contactEmail: "dentalfyweb@gmail.com",
            adminEmail: "dentalfyweb@gmail.com",
            footerText: "\u067E\u0644\u062A\u0641\u0631\u0645\u06CC \u062A\u062D\u062A \u0648\u0628 \u0628\u0631\u0627\u06CC \u06CC\u06A9\u067E\u0627\u0631\u0686\u0647\u200C\u0633\u0627\u0632\u06CC \u0641\u0631\u0622\u06CC\u0646\u062F\u0647\u0627\u06CC \u0622\u0645\u0648\u0632\u0634\u06CC \u0631\u0641\u0631\u0646\u0633 \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC \u0648 \u062F\u0633\u062A\u0631\u0633\u06CC \u0628\u0647 \u0645\u062D\u062A\u0648\u0627\u06CC \u0628\u0627\u0644\u06CC\u0646\u06CC \u0628\u0627\u0632\u0646\u06AF\u0631\u06CC\u200C\u0634\u062F\u0647.",
            adminRecoveryCodeHash: process.env.ADMIN_RECOVERY_CODE ? hashToken(process.env.ADMIN_RECOVERY_CODE.trim()) : "",
            stats: { coursesCount: 0, postsCount: 0, authorsCount: 0 }
          });
        }
      }
    } catch (error) {
      console.error("\u274C MongoDB connection failed when MONGODB_URI is configured:", error);
      isDBConnected = false;
    }
  } else {
    memoryDB.users.push(...createSeedMemoryUsers());
    memoryDB.courses.push(...defaultCourses.map((c) => ({ ...c })));
    memoryDB.posts.push(...createDefaultPosts());
    memoryDB.libraryDocs.push(...defaultLibraryDocs.map((d) => ({ ...d })));
    memoryDB.mediaAssets.push(...defaultMediaAssets.map((m) => ({ ...m })));
    memoryDB.faqs.push(...defaultFAQs.map((f) => ({ ...f })));
    memoryDB.quizzes.push(...defaultQuizzes.map((q) => ({ ...q })));
    memoryDB.categories.push(
      ...defaultCategories.map((cat, idx) => ({ _id: `mem-cat-${idx + 1}`, ...cat, createdAt: /* @__PURE__ */ new Date() }))
    );
  }
  const ctx = {
    isDBConnected: () => isMongoConfigured ? import_mongoose4.default.connection.readyState === 1 && isDBConnected : false,
    isMongoConfigured,
    useCloudinary,
    memoryDB,
    updateSystemStats: () => syncSystemStats(ctx),
    writeAuditLog: (req, action, target, details) => recordAuditLog(ctx, req, action, target, details),
    getPublicSettings: async () => {
      if (ctx.isDBConnected()) {
        const s = await SiteSettings.findOne().lean() || memoryDB.siteSettings;
        const { adminRecoveryCodeHash: _h2, adminRecoveryCode: _c, ...safe2 } = s;
        return safe2;
      }
      const { adminRecoveryCodeHash: _h, ...safe } = memoryDB.siteSettings;
      return safe;
    }
  };
  app.get("/api/health", (_req, res) => {
    const dbReady = ctx.isDBConnected();
    if (isMongoConfigured && !dbReady) {
      return res.status(503).json({
        ok: false,
        mode: "mongodb",
        dbConnected: false,
        error: "Database unavailable"
      });
    }
    return res.json({
      ok: true,
      mode: isMongoConfigured ? "mongodb" : "memory_sandbox",
      dbConnected: dbReady || !isMongoConfigured,
      uptimeSeconds: Math.round(process.uptime())
    });
  });
  app.use("/api", (req, res, next) => {
    if (req.path === "/health") return next();
    if (isMongoConfigured && !ctx.isDBConnected()) {
      return res.status(503).json({
        success: false,
        error: "\u067E\u0627\u06CC\u06AF\u0627\u0647 \u062F\u0627\u062F\u0647 \u062F\u0631 \u062F\u0633\u062A\u0631\u0633 \u0646\u06CC\u0633\u062A (Database connection offline)"
      });
    }
    return next();
  });
  app.use("/api", (req, res, next) => {
    if (containsMongoOperators(req.body) || containsMongoOperators(req.query)) {
      return res.status(400).json({
        success: false,
        error: "\u067E\u0627\u0631\u0627\u0645\u062A\u0631\u0647\u0627\u06CC \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u062F\u0631 \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0634\u0646\u0627\u0633\u0627\u06CC\u06CC \u0634\u062F"
      });
    }
    return next();
  });
  const { attachAuthUser } = createAuthMiddlewares(ctx);
  app.use(attachAuthUser);
  app.get("/api/init", async (_req, res) => {
    await ctx.updateSystemStats();
    const settings = await ctx.getPublicSettings();
    return res.json({
      dbStatus: ctx.isDBConnected() ? "connected_mongodb" : "in_memory_sandbox",
      settings
    });
  });
  registerAuthRoutes(app, ctx);
  registerContentRoutes(app, ctx);
  registerEducationRoutes(app, ctx);
  registerAdminRoutes(app, ctx);
  app.use(import_express.default.static(import_node_path.default.join(process.cwd(), "public")));
  app.get("/robots.txt", (req, res) => {
    const baseUrl = getPublicBaseUrl(req);
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.send(
      `User-agent: *
Allow: /
Disallow: /api/
Disallow: /panel

Sitemap: ${baseUrl}/sitemap.xml
`
    );
  });
  app.get("/sitemap.xml", async (req, res) => {
    const baseUrl = getPublicBaseUrl(req);
    const formatDate = (dateInput) => {
      try {
        return new Date(dateInput || Date.now()).toISOString().split("T")[0];
      } catch {
        return (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
      }
    };
    try {
      const posts = ctx.isDBConnected() ? await Post.find({ status: "published" }).select("_id slug updatedAt createdAt").lean() : memoryDB.posts.filter((p) => p.status === "published");
      const courses = ctx.isDBConnected() ? await Course.find().select("_id createdAt").lean() : memoryDB.courses;
      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
`;
      xml += `  <url><loc>${escapeHtml(baseUrl)}/</loc><lastmod>${formatDate(/* @__PURE__ */ new Date())}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>
`;
      xml += `  <url><loc>${escapeHtml(baseUrl)}/courses</loc><lastmod>${formatDate(/* @__PURE__ */ new Date())}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>
`;
      xml += `  <url><loc>${escapeHtml(baseUrl)}/library</loc><lastmod>${formatDate(/* @__PURE__ */ new Date())}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>
`;
      for (const c of courses) {
        if (c?._id) {
          xml += `  <url><loc>${escapeHtml(baseUrl)}/courses/${escapeHtml(String(c._id))}</loc><lastmod>${formatDate(c.createdAt)}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>
`;
        }
      }
      for (const p of posts) {
        if (p?._id) {
          const pathKey = p.slug || String(p._id);
          xml += `  <url><loc>${escapeHtml(baseUrl)}/blog/${escapeHtml(pathKey)}</loc><lastmod>${formatDate(p.updatedAt || p.createdAt)}</lastmod><changefreq>daily</changefreq><priority>0.7</priority></url>
`;
        }
      }
      xml += `</urlset>`;
      return res.send(xml);
    } catch {
      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      return res.send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${escapeHtml(baseUrl)}/</loc></url></urlset>`);
    }
  });
  app.get("/rss.xml", async (req, res) => {
    const baseUrl = getPublicBaseUrl(req);
    const escapeXml = (unsafe) => String(unsafe || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
    try {
      const posts = ctx.isDBConnected() ? await Post.find({ status: "published" }).populate("author", "name").sort({ createdAt: -1 }).lean() : memoryDB.posts.filter((p) => p.status === "published");
      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      let xml = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0">
<channel>
`;
      xml += `  <title>\u0622\u06A9\u0627\u062F\u0645\u06CC \u0622\u0645\u0648\u0632\u0634 \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC</title>
  <link>${escapeXml(baseUrl)}</link>
`;
      xml += `  <description>\u0645\u0631\u062C\u0639 \u062A\u062E\u0635\u0635\u06CC \u0645\u0642\u0627\u0644\u0627\u062A \u0628\u0627\u0644\u06CC\u0646\u06CC\u060C \u062A\u0631\u0645\u06CC\u0645\u06CC\u060C \u0627\u0646\u062F\u0648\u062F\u0646\u062A\u06CC\u06A9\u0633 \u0648 \u062C\u0631\u0627\u062D\u06CC \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC</description>
`;
      for (const p of posts) {
        const pathKey = p.slug || String(p._id);
        const link = `${baseUrl}/blog/${pathKey}`;
        const authorName = typeof p.author === "object" && p.author?.name ? p.author.name : "\u0622\u06A9\u0627\u062F\u0645\u06CC \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC";
        xml += `  <item>
    <title>${escapeXml(p.title)}</title>
    <link>${escapeXml(link)}</link>
    <guid>${escapeXml(link)}</guid>
    <description>${escapeXml(p.summary || "")}</description>
    <author>${escapeXml(authorName)}</author>
    <pubDate>${new Date(p.createdAt || Date.now()).toUTCString()}</pubDate>
  </item>
`;
      }
      xml += `</channel>
</rss>`;
      return res.send(xml);
    } catch {
      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      return res.send(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Dentalfy</title><link>${escapeXml(baseUrl)}</link></channel></rss>`);
    }
  });
  app.use((err, _req, res, next) => {
    console.error("Unhandled Server Error:", err);
    if (res.headersSent) return next(err);
    if (err?.name === "MongooseError" || err?.name === "MongoNetworkError" || err?.message?.includes("buffering timed out")) {
      return res.status(503).json({
        success: false,
        error: "Service temporarily unavailable (database offline)"
      });
    }
    return res.status(err?.status || 500).json({
      success: false,
      error: err?.message || "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631 \u062F\u0627\u062E\u0644\u06CC \u0631\u062E \u062F\u0627\u062F\u0647 \u0627\u0633\u062A."
    });
  });
  if (process.env.NODE_ENV !== "production" && process.env.DISABLE_VITE !== "1") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else if (process.env.DISABLE_VITE !== "1") {
    const distPath = import_node_path.default.join(process.cwd(), "dist");
    const indexHtmlPath = import_node_path.default.join(distPath, "index.html");
    app.use(import_express.default.static(distPath, { index: false }));
    app.get("*", async (req, res) => {
      if (!import_node_fs.default.existsSync(indexHtmlPath)) {
        return res.status(404).send("Frontend build not found");
      }
      let html = import_node_fs.default.readFileSync(indexHtmlPath, "utf8");
      const baseUrl = getPublicBaseUrl(req);
      const reqPath = req.path || "/";
      if (reqPath.startsWith("/blog/")) {
        const key = decodeURIComponent(reqPath.slice("/blog/".length)).replace(/\/+$/, "");
        let post = null;
        if (ctx.isDBConnected()) {
          const filter = import_mongoose4.default.Types.ObjectId.isValid(key) ? { _id: key } : { slug: key.toLowerCase() };
          post = await Post.findOne({ ...filter, status: "published" }).populate("author", "name").lean().catch(() => null);
        } else {
          post = memoryDB.posts.find(
            (p) => p.status === "published" && (p._id === key || p.slug === key.toLowerCase())
          );
        }
        if (post) {
          const canonical = `${baseUrl}/blog/${post.slug || post._id}`;
          html = injectSeoIntoHtml(html, {
            title: `${post.seoTitle || post.title} | \u0622\u06A9\u0627\u062F\u0645\u06CC \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC`,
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
              publisher: { "@type": "Organization", name: "\u0622\u06A9\u0627\u062F\u0645\u06CC \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC", url: baseUrl }
            }
          });
        }
      } else if (reqPath.startsWith("/courses/")) {
        const cid = decodeURIComponent(reqPath.slice("/courses/".length)).replace(/\/+$/, "");
        const course = ctx.isDBConnected() ? await Course.findById(cid).lean().catch(() => null) : memoryDB.courses.find((c) => c._id === cid);
        if (course) {
          const canonical = `${baseUrl}/courses/${course._id}`;
          html = injectSeoIntoHtml(html, {
            title: `${course.title} | \u062F\u0648\u0631\u0647\u200C\u0647\u0627\u06CC \u062A\u062E\u0635\u0635\u06CC \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC`,
            description: course.description || course.title,
            canonicalUrl: canonical,
            type: "website",
            jsonLd: {
              "@context": "https://schema.org",
              "@type": "Course",
              name: course.title,
              description: course.description || "",
              provider: { "@type": "Organization", name: "\u0622\u06A9\u0627\u062F\u0645\u06CC \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC", url: baseUrl }
            }
          });
        }
      } else {
        html = injectSeoIntoHtml(html, {
          title: "\u0622\u06A9\u0627\u062F\u0645\u06CC \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC | Dentalfy Academy",
          description: "\u0645\u0631\u062C\u0639 \u062A\u062E\u0635\u0635\u06CC \u0622\u0645\u0648\u0632\u0634 \u062F\u0646\u062F\u0627\u0646\u067E\u0632\u0634\u06A9\u06CC\u060C \u062A\u0631\u0645\u06CC\u0645\u06CC\u060C \u0627\u0646\u062F\u0648\u062F\u0646\u062A\u06CC\u06A9\u0633\u060C \u0627\u062F\u0647\u0632\u06CC\u0648 \u0648 \u062C\u0631\u0627\u062D\u06CC \u062F\u0631 \u0622\u06A9\u0627\u062F\u0645\u06CC \u062F\u0646\u062A\u0627\u0644\u0641\u0627\u06CC",
          canonicalUrl: `${baseUrl}${reqPath === "/" ? "/" : reqPath}`,
          type: "website"
        });
      }
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.send(html);
    });
  }
  const portFlagIdx = process.argv.indexOf("--port");
  const cliPort = portFlagIdx !== -1 && process.argv[portFlagIdx + 1] ? Number(process.argv[portFlagIdx + 1]) : void 0;
  const PORT = Number(
    (Number.isFinite(cliPort) && cliPort ? cliPort : void 0) || process.env.PORT || 3e3
  );
  if (!process.env.VERCEL && process.env.DISABLE_AUTO_LISTEN !== "1") {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`\u{1F30D} dentalfy platform server ready on http://0.0.0.0:${PORT}`);
    });
  }
  return app;
}
var appPromise = process.env.DISABLE_AUTO_LISTEN === "1" ? null : startServer();
async function handler(req, res) {
  const app = appPromise ? await appPromise : await startServer();
  app(req, res);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  startServer
});
//# sourceMappingURL=server_bundle.cjs.map
