import mongoose, { Schema, Document, Model } from "mongoose";

// --- USER INTERFACE & SCHEMA ---
export interface IUser extends Document {
  name: string;
  email: string;
  password?: string;
  role: "admin" | "editor" | "author" | "student";
  permissions?: string[];
  gender?: "male" | "female" | "other" | "";
  profilePicture: string;
  bio?: string;
  specialty?: string;
  enrolledCourses?: string[];
  lastLoginAt?: Date | null;
  resetPasswordRequested: boolean;
  temporaryPassword?: string;
  resetPasswordTokenHash?: string;
  resetPasswordExpires?: Date | null;
  tokenVersion: number;
  isBot?: boolean;
  isSuspended?: boolean;
  phoneNumber?: string;
  bookmarks: string[]; // array of post IDs
  readingHistory: {
    itemId: string;
    itemType: "post" | "course";
    title: string;
    visitedAt: Date;
  }[];
  progress: {
    courseId: string;
    completedLessons: string[]; // array of post IDs
    percentage: number;
  }[];
  createdAt: Date;
}

const UserSchema = new Schema<IUser>({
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


// --- COURSE INTERFACE & SCHEMA ---
export interface ICourseChapter {
  id: string;
  title: string;
  description?: string;
  lessonPostIds: string[];
}

export interface ICourse extends Document {
  title: string;
  description: string;
  syllabus: string[];
  status: "draft" | "published";
  visibility: "public" | "students_only";
  thumbnail?: string;
  instructorName?: string;
  instructorId?: string;
  category?: string;
  objectives?: string[];
  chapters?: ICourseChapter[];
  createdAt: Date;
}

const CourseChapterSchema = new Schema<ICourseChapter>({
  id: { type: String, required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  lessonPostIds: { type: [String], default: [] },
}, { _id: false });

const CourseSchema = new Schema<ICourse>({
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


// --- POST INTERFACE & SCHEMA ---
export interface IBlock {
  id: string;
  type: string;
  value: any; // Stored block-specific values like content, Cloudinary URLs, lists, etc.
}

export interface IPostReference {
  title: string;
  url?: string;
  authors?: string;
  year?: string;
  source?: string;
  doi?: string;
}

export type PostStatus = "draft" | "pending" | "revision_required" | "approved" | "published" | "rejected";

export interface IPost extends Document {
  title: string;
  slug?: string;
  normalizedTitle?: string;
  content: IBlock[];
  author: mongoose.Types.ObjectId | IUser | string;
  course: mongoose.Types.ObjectId | ICourse | string | null;
  category?: string;
  status: PostStatus;
  tags?: string[];
  references?: IPostReference[];
  summary?: string;
  coverImage?: string;
  rejectionReason: string;
  revisionNote?: string;
  reviewedBy?: string;
  reviewedAt?: Date | null;
  publishedAt?: Date | null;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
  views?: number;
  isAiGenerated?: boolean;
  automationSource?: string;
  idempotencyKey?: string;
  publishAt?: Date; // Scheduled publishing
  createdAt: Date;
  updatedAt: Date;
}

const BlockSchema = new Schema<IBlock>({
  id: { type: String, required: true },
  type: { type: String, required: true },
  value: { type: Schema.Types.Mixed, required: true }
}, { _id: false });

const PostReferenceSchema = new Schema<IPostReference>({
  title: { type: String, required: true, trim: true },
  url: { type: String, default: "" },
  authors: { type: String, default: "" },
  year: { type: String, default: "" },
  source: { type: String, default: "" },
  doi: { type: String, default: "" }
}, { _id: false });

const PostSchema = new Schema<IPost>({
  title: { type: String, required: true, trim: true },
  slug: { type: String, trim: true, lowercase: true },
  normalizedTitle: { type: String, trim: true, lowercase: true },
  content: { type: [BlockSchema], default: [] },
  author: { type: Schema.Types.ObjectId, ref: "User", required: true },
  course: { type: Schema.Types.ObjectId, ref: "Course", default: null },
  category: { type: String, default: "" },
  status: {
    type: String,
    enum: ["draft", "pending", "revision_required", "approved", "published", "rejected"],
    default: "pending",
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
  idempotencyKey: { type: String, default: undefined },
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


// --- SITE SETTINGS INTERFACE & SCHEMA ---
export interface ISiteSettings extends Document {
  siteName: string;
  heroText: string;
  contactEmail: string;
  adminEmail?: string;
  contactPhone?: string;
  address?: string;
  footerText?: string;
  colorTheme: {
    primary: string;
    secondary: string;
    clinicalBlue: string;
  };
  adminRecoveryCodeHash?: string;
  stats: {
    coursesCount: number;
    postsCount: number;
    authorsCount: number;
  };
}

const SiteSettingsSchema = new Schema<ISiteSettings>({
  siteName: { type: String, default: "dentalfy" },
  heroText: { type: String, default: "آکادمی آموزش تخصصی دندانپزشکی" },
  contactEmail: { type: String, default: "dentalfyweb@gmail.com" },
  adminEmail: { type: String, default: "dentalfyweb@gmail.com" },
  contactPhone: { type: String, default: "" },
  address: { type: String, default: "" },
  footerText: { type: String, default: "پلتفرمی تحت وب برای یکپارچه‌سازی فرآیندهای آموزشی رفرنس دندانپزشکی و دسترسی به محتوای بالینی بازنگری‌شده." },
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


// --- ACCOUNT REQUEST INTERFACE & SCHEMA ---
export interface IAccountRequest extends Document {
  name: string;
  email: string;
  bio: string;
  password?: string;
  phoneNumber?: string;
  gender?: "male" | "female" | "other" | "";
  status: "pending" | "approved" | "rejected";
  createdAt: Date;
}

const AccountRequestSchema = new Schema<IAccountRequest>({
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


// --- LIBRARY DOC INTERFACE & SCHEMA ---
export interface ILibraryDoc extends Document {
  title: string;
  file: string;
  size: string;
  fileType?: string;
  uploadedBy?: string;
  createdAt: Date;
}

const LibraryDocSchema = new Schema<ILibraryDoc>({
  title: { type: String, required: true, trim: true },
  file: { type: String, required: true },
  size: { type: String, required: true },
  fileType: { type: String, default: "application/pdf" },
  uploadedBy: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now }
});


// --- MEDIA ASSET INTERFACE & SCHEMA ---
export interface IMediaAsset extends Document {
  title: string;
  url: string;
  mimeType: string;
  resourceType: "image" | "raw";
  sizeLabel: string;
  publicId?: string;
  cloudinary: boolean;
  uploadedBy: string;
  uploadedById?: string;
  createdAt: Date;
}

const MediaAssetSchema = new Schema<IMediaAsset>({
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


// --- COMMENT INTERFACE & SCHEMA ---
export interface IComment extends Document {
  postId: mongoose.Types.ObjectId;
  name: string;
  role: "public" | "author" | "admin" | "editor" | "student";
  email: string;
  text: string;
  reply?: string;
  repliedBy?: string;
  isApproved: boolean;
  createdAt: Date;
}

const CommentSchema = new Schema<IComment>({
  postId: { type: Schema.Types.ObjectId, ref: "Post", required: true },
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


// --- FAQ INTERFACE & SCHEMA ---
export interface IFAQ extends Document {
  question: string;
  answer: string;
  createdAt: Date;
}

const FAQSchema = new Schema<IFAQ>({
  question: { type: String, required: true },
  answer: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});


// --- REVIEW INTERFACE & SCHEMA ---
export interface IReview extends Document {
  courseId: mongoose.Types.ObjectId;
  studentName: string;
  studentEmail: string;
  rating: number;
  comment: string;
  isApproved: boolean;
  createdAt: Date;
}

const ReviewSchema = new Schema<IReview>({
  courseId: { type: Schema.Types.ObjectId, ref: "Course", required: true },
  studentName: { type: String, required: true },
  studentEmail: { type: String, required: true, lowercase: true, trim: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, default: "" },
  isApproved: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

ReviewSchema.index({ courseId: 1, isApproved: 1, createdAt: -1 });


// --- Q&A INTERFACE & SCHEMA ---
export interface IQna extends Document {
  courseId: mongoose.Types.ObjectId;
  studentName: string;
  studentEmail: string;
  question: string;
  answer?: string;
  repliedBy?: string;
  isApproved: boolean;
  createdAt: Date;
}

const QnaSchema = new Schema<IQna>({
  courseId: { type: Schema.Types.ObjectId, ref: "Course", required: true },
  studentName: { type: String, required: true },
  studentEmail: { type: String, required: true, lowercase: true, trim: true },
  question: { type: String, required: true },
  answer: { type: String, default: "" },
  repliedBy: { type: String, default: "" },
  isApproved: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

QnaSchema.index({ courseId: 1, isApproved: 1, createdAt: -1 });


// --- QUIZ INTERFACE & SCHEMA ---
export interface IQuizQuestion {
  questionText: string;
  options: string[];
  correctAnswerIndex: number;
  explanation?: string;
}

export interface IQuiz extends Document {
  courseId: mongoose.Types.ObjectId;
  title?: string;
  isAvailable?: boolean;
  questions: IQuizQuestion[];
  passingPercentage: number;
  createdAt: Date;
}

const QuizQuestionSchema = new Schema<IQuizQuestion>({
  questionText: { type: String, required: true },
  options: { type: [String], required: true },
  correctAnswerIndex: { type: Number, required: true, min: 0, max: 3 },
  explanation: { type: String, default: "" }
}, { _id: false });

const QuizSchema = new Schema<IQuiz>({
  courseId: { type: Schema.Types.ObjectId, ref: "Course", required: true },
  title: { type: String, default: "" },
  isAvailable: { type: Boolean, default: true },
  questions: { type: [QuizQuestionSchema], default: [] },
  passingPercentage: { type: Number, default: 70 },
  createdAt: { type: Date, default: Date.now }
});

QuizSchema.index({ courseId: 1 });


// --- QUIZ ATTEMPT INTERFACE & SCHEMA ---
export interface IQuizAttempt extends Document {
  userId: string;
  courseId: mongoose.Types.ObjectId;
  quizId: mongoose.Types.ObjectId;
  score: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  answers: number[];
  createdAt: Date;
}

const QuizAttemptSchema = new Schema<IQuizAttempt>({
  userId: { type: String, required: true },
  courseId: { type: Schema.Types.ObjectId, ref: "Course", required: true },
  quizId: { type: Schema.Types.ObjectId, ref: "Quiz", required: true },
  score: { type: Number, required: true },
  correctCount: { type: Number, required: true },
  totalQuestions: { type: Number, required: true },
  passed: { type: Boolean, required: true },
  answers: { type: [Number], default: [] },
  createdAt: { type: Date, default: Date.now }
});

QuizAttemptSchema.index({ userId: 1, courseId: 1, createdAt: -1 });


// --- API TOKEN INTERFACE & SCHEMA (PHASE 10 AUTOMATION) ---
export interface IApiToken extends Document {
  name: string;
  tokenHash: string;
  tokenPrefix: string;
  userId: mongoose.Types.ObjectId | string;
  scopes: string[];
  isRevoked: boolean;
  lastUsedAt?: Date | null;
  expiresAt?: Date | null;
  createdBy: string;
  createdAt: Date;
}

const ApiTokenSchema = new Schema<IApiToken>({
  name: { type: String, required: true, trim: true },
  tokenHash: { type: String, required: true, unique: true },
  tokenPrefix: { type: String, required: true },
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  scopes: { type: [String], default: ["posts:create"] },
  isRevoked: { type: Boolean, default: false },
  lastUsedAt: { type: Date, default: null },
  expiresAt: { type: Date, default: null },
  createdBy: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

ApiTokenSchema.index({ userId: 1, isRevoked: 1 });


// --- CATEGORY INTERFACE & SCHEMA ---
export interface ICategory extends Document {
  name: string;
  parent: string | null;
  slug: string;
  createdAt: Date;
}

const CategorySchema = new Schema<ICategory>({
  name: { type: String, required: true, trim: true },
  parent: { type: String, default: null },
  slug: { type: String, required: true, trim: true, lowercase: true },
  createdAt: { type: Date, default: Date.now }
});

CategorySchema.index({ slug: 1 });


// --- AUDIT LOG INTERFACE & SCHEMA ---
export interface IAuditLog extends Document {
  actorId?: string;
  actorName: string;
  userEmail?: string;
  ipAddress?: string;
  action: string;
  target: string;
  details?: string;
  createdAt: Date;
}

const AuditLogSchema = new Schema<IAuditLog>({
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


// --- NOTIFICATION INTERFACE & SCHEMA ---
export interface INotification extends Document {
  userId?: string;
  targetRole?: string;
  title: string;
  content: string;
  isRead: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>({
  userId: { type: String, default: null },
  targetRole: { type: String, default: null },
  title: { type: String, required: true },
  content: { type: String, required: true },
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

NotificationSchema.index({ userId: 1, targetRole: 1, createdAt: -1 });


// --- EXPORTS / MODEL RETRIEVAL (SAFE FOR HOT-RELOADS) ---
export const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
export const Course: Model<ICourse> = mongoose.models.Course || mongoose.model<ICourse>("Course", CourseSchema);
export const Post: Model<IPost> = mongoose.models.Post || mongoose.model<IPost>("Post", PostSchema);
export const SiteSettings: Model<ISiteSettings> = mongoose.models.SiteSettings || mongoose.model<ISiteSettings>("SiteSettings", SiteSettingsSchema);
export const AccountRequest: Model<IAccountRequest> = mongoose.models.AccountRequest || mongoose.model<IAccountRequest>("AccountRequest", AccountRequestSchema);
export const LibraryDoc: Model<ILibraryDoc> = mongoose.models.LibraryDoc || mongoose.model<ILibraryDoc>("LibraryDoc", LibraryDocSchema);
export const MediaAsset: Model<IMediaAsset> = mongoose.models.MediaAsset || mongoose.model<IMediaAsset>("MediaAsset", MediaAssetSchema);
export const Comment: Model<IComment> = mongoose.models.Comment || mongoose.model<IComment>("Comment", CommentSchema);
export const FAQ: Model<IFAQ> = mongoose.models.FAQ || mongoose.model<IFAQ>("FAQ", FAQSchema);
export const Review: Model<IReview> = mongoose.models.Review || mongoose.model<IReview>("Review", ReviewSchema);
export const Qna: Model<IQna> = mongoose.models.Qna || mongoose.model<IQna>("Qna", QnaSchema);
export const Quiz: Model<IQuiz> = mongoose.models.Quiz || mongoose.model<IQuiz>("Quiz", QuizSchema);
export const QuizAttempt: Model<IQuizAttempt> = mongoose.models.QuizAttempt || mongoose.model<IQuizAttempt>("QuizAttempt", QuizAttemptSchema);
export const ApiToken: Model<IApiToken> = mongoose.models.ApiToken || mongoose.model<IApiToken>("ApiToken", ApiTokenSchema);
export const Category: Model<ICategory> = mongoose.models.Category || mongoose.model<ICategory>("Category", CategorySchema);
export const AuditLog: Model<IAuditLog> = mongoose.models.AuditLog || mongoose.model<IAuditLog>("AuditLog", AuditLogSchema);
export const Notification: Model<INotification> = mongoose.models.Notification || mongoose.model<INotification>("Notification", NotificationSchema);
