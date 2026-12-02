export interface IUser {
  id: string;
  _id?: string;
  name: string;
  email: string;
  role: "admin" | "editor" | "author" | "student";
  permissions?: string[];
  gender?: "male" | "female" | "other" | "";
  profilePicture: string;
  bio?: string;
  specialty?: string;
  enrolledCourses?: string[];
  lastLoginAt?: string | null;
  resetPasswordRequested: boolean;
  temporaryPassword?: string;
  isBot?: boolean;
  isSuspended?: boolean;
  phoneNumber?: string;
  bookmarks?: string[];
  readingHistory?: {
    itemId: string;
    itemType: "post" | "course";
    title: string;
    visitedAt: string;
  }[];
  progress?: {
    courseId: string;
    completedLessons: string[];
    percentage: number;
  }[];
  createdAt?: string;
}

export interface ICourseChapter {
  id: string;
  title: string;
  description?: string;
  lessonPostIds: string[];
}

export interface ICourse {
  _id: string;
  title: string;
  description: string;
  syllabus: string[];
  status?: "draft" | "published";
  visibility?: "public" | "students_only";
  thumbnail?: string;
  instructorName?: string;
  instructorId?: string;
  category?: string;
  objectives?: string[];
  chapters?: ICourseChapter[];
  enrollmentCount?: number;
  publishedPostsCount?: number;
  createdAt?: string;
}

export interface IBlock {
  id: string;
  type: "text" | "heading" | "image" | "video" | "pdf" | "quote" | "list" | "divider" | "html" | "quiz" | "code";
  value: any;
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

export interface IPost {
  _id: string;
  title: string;
  slug?: string;
  content: IBlock[];
  category?: string;
  author: {
    _id?: string;
    id?: string;
    name: string;
    email: string;
    profilePicture: string;
    bio?: string;
    specialty?: string;
  } | string;
  course: {
    _id: string;
    title: string;
    description?: string;
    syllabus?: string[];
    chapters?: ICourseChapter[];
  } | null;
  status: PostStatus;
  tags?: string[];
  references?: IPostReference[];
  summary?: string;
  coverImage?: string;
  rejectionReason: string;
  revisionNote?: string;
  reviewedBy?: string;
  reviewedAt?: string | null;
  publishedAt?: string | null;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
  views?: number;
  isAiGenerated?: boolean;
  automationSource?: string;
  publishAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ISiteSettings {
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
  adminRecoveryCode?: string;
  stats: {
    coursesCount: number;
    postsCount: number;
    authorsCount: number;
  };
}

export interface IAccountRequest {
  _id: string;
  name: string;
  email: string;
  bio: string;
  phoneNumber?: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export interface ILibraryDoc {
  _id: string;
  title: string;
  file: string;
  size: string;
  fileType?: string;
  uploadedBy?: string;
  createdAt: string;
}

export interface IMediaAsset {
  _id: string;
  title: string;
  url: string;
  mimeType: string;
  resourceType: "image" | "raw";
  sizeLabel: string;
  publicId?: string;
  cloudinary: boolean;
  uploadedBy: string;
  uploadedById?: string;
  createdAt: string;
}

export interface IComment {
  _id: string;
  postId: string;
  name: string;
  role: "public" | "author" | "admin" | "editor" | "student";
  email: string;
  text: string;
  reply?: string;
  repliedBy?: string;
  isApproved: boolean;
  createdAt: string;
}

export interface IFAQ {
  _id: string;
  question: string;
  answer: string;
  createdAt: string;
}

export interface IReview {
  _id?: string;
  courseId: string;
  studentName: string;
  studentEmail: string;
  rating: number;
  comment: string;
  isApproved: boolean;
  createdAt?: string;
}

export interface IQna {
  _id?: string;
  courseId: string;
  studentName: string;
  studentEmail: string;
  question: string;
  answer?: string;
  repliedBy?: string;
  isApproved: boolean;
  createdAt?: string;
}

export interface IQuizQuestion {
  questionText: string;
  options: string[];
  correctAnswerIndex?: number;
  explanation?: string;
}

export interface IQuiz {
  _id?: string;
  courseId: string;
  title?: string;
  isAvailable?: boolean;
  questions: IQuizQuestion[];
  passingPercentage: number;
  createdAt?: string;
}

export interface IQuizAttempt {
  _id?: string;
  userId: string;
  courseId: string;
  quizId: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  answers?: number[];
  results?: boolean[];
  explanations?: string[];
  correctAnswers?: number[];
  createdAt?: string;
}

export interface IApiToken {
  _id: string;
  name: string;
  tokenPrefix: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  scopes: string[];
  isRevoked: boolean;
  lastUsedAt?: string | null;
  expiresAt?: string | null;
  createdBy: string;
  createdAt: string;
}

export interface ICategory {
  _id?: string;
  name: string;
  parent: string | null;
  slug: string;
  createdAt?: string;
}

export interface IAuditLog {
  _id?: string;
  actorId?: string;
  actorName: string;
  userEmail?: string;
  ipAddress?: string;
  action: string;
  target: string;
  details?: string;
  createdAt?: string;
  timestamp?: string;
  message?: string;
}

export interface INotification {
  _id?: string;
  userId?: string;
  targetRole?: string;
  title: string;
  content: string;
  isRead: boolean;
  createdAt?: string;
}
