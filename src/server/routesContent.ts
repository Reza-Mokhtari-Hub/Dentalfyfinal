import type { Express, Request, Response } from "express";
import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";
import { GoogleGenAI, Type } from "@google/genai";
import { Category, Comment, Course, FAQ, LibraryDoc, MediaAsset, Notification, Post, Review, Qna, User } from "../db/models";
import {
  assertString,
  createRateLimiter,
  isValidEmail,
  sanitizeUrl,
  validateBase64Upload,
} from "./security";
import {
  createAuthMiddlewares,
  ensureUniquePostSlug,
  extractPostFullText,
  generateWithFallbackModel,
  hasPermission,
  normalizePersianText,
  normalizeTitleForDedupe,
  recordAuditLog,
  sanitizePostContent,
  sanitizePostReferences,
  type ServerContext,
} from "./context";
import { defaultCategories } from "./seedData";

export function registerContentRoutes(app: Express, ctx: ServerContext) {
  const { requireAuth, requirePermission } = createAuthMiddlewares(ctx);
  const publicWriteLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 30, keyPrefix: "pubcmt" });
  const aiGenLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 15, keyPrefix: "aigen" });

  function sanitizeChapters(rawChapters: unknown) {
    if (!Array.isArray(rawChapters)) return [];
    return rawChapters
      .map((ch: any, idx: number) => ({
        id: assertString(ch?.id, 80) || `ch-${Date.now()}-${idx}`,
        title: assertString(ch?.title, 200),
        description: assertString(ch?.description, 500),
        lessonPostIds: Array.isArray(ch?.lessonPostIds)
          ? ch.lessonPostIds.map((pid: any) => assertString(pid, 100)).filter(Boolean)
          : [],
      }))
      .filter((ch: any) => Boolean(ch.title));
  }

  // --- COURSES ---
  app.get("/api/courses", async (req: Request, res: Response) => {
    try {
      const caller = req.authUser;
      const isStaff = Boolean(
        caller && (["admin", "editor", "author"].includes(caller.role) || hasPermission(caller, "courses:manage"))
      );

      let courses: any[] = ctx.isDBConnected()
        ? await Course.find().sort({ createdAt: 1 }).lean()
        : ctx.memoryDB.courses;

      if (!isStaff) {
        courses = courses.filter((c) => c.status !== "draft");
      }

      if (ctx.isDBConnected()) {
        const [usersWithEnrollments, publishedPosts] = await Promise.all([
          User.find({ enrolledCourses: { $exists: true, $ne: [] } }).select("enrolledCourses").lean(),
          Post.find({ status: "published" }).select("course").lean(),
        ]);
        courses = courses.map((c: any) => {
          const cid = String(c._id);
          const enrollmentCount = usersWithEnrollments.filter(
            (u: any) => Array.isArray(u.enrolledCourses) && u.enrolledCourses.includes(cid)
          ).length;
          const publishedPostsCount = publishedPosts.filter((p: any) => String(p.course || "") === cid).length;
          return {
            status: c.status || "published",
            visibility: c.visibility || "public",
            ...c,
            enrollmentCount,
            publishedPostsCount,
          };
        });
      } else {
        courses = courses.map((c: any) => {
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
            publishedPostsCount,
          };
        });
      }

      return res.json(courses);
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get("/api/courses/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const caller = req.authUser;
      const isStaff = Boolean(
        caller && (["admin", "editor", "author"].includes(caller.role) || hasPermission(caller, "courses:manage"))
      );

      let course: any = null;
      if (ctx.isDBConnected()) {
        course = await Course.findById(id).lean().catch(() => null);
      } else {
        course = ctx.memoryDB.courses.find((c) => String(c._id) === id) || null;
      }
      if (!course || (!isStaff && course.status === "draft")) {
        return res.status(404).json({ success: false, error: "دوره مورد نظر یافت نشد" });
      }

      let posts: any[] = [];
      let enrollmentCount = 0;
      let reviewsCount = 0;
      let qnaCount = 0;

      if (ctx.isDBConnected()) {
        const [coursePosts, enrolledUsers, rc, qc] = await Promise.all([
          Post.find({ course: id, status: "published" })
            .populate({ path: "author", model: User, select: "name profilePicture specialty" })
            .select("title slug summary coverImage category tags views createdAt author")
            .sort({ createdAt: 1 })
            .lean(),
          User.countDocuments({ enrolledCourses: id }),
          Review.countDocuments({ courseId: id, isApproved: true }),
          Qna.countDocuments({ courseId: id, isApproved: true }),
        ]);
        posts = coursePosts;
        enrollmentCount = enrolledUsers;
        reviewsCount = rc;
        qnaCount = qc;
      } else {
        posts = ctx.memoryDB.posts
          .filter((p) => p.status === "published" && String(p.course?._id || p.course || "") === id)
          .map((p) => {
            const aid = typeof p.author === "object" ? p.author?._id || p.author?.id : p.author;
            const authorObj = ctx.memoryDB.users.find((u) => String(u._id || u.id) === String(aid));
            return {
              ...p,
              author: authorObj
                ? { _id: authorObj._id, name: authorObj.name, profilePicture: authorObj.profilePicture, specialty: authorObj.specialty || "" }
                : p.author,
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
        posts,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || "خطا در دریافت اطلاعات دوره" });
    }
  });

  app.post("/api/courses/:id/enroll", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const action = req.body?.action === "unenroll" ? "unenroll" : "enroll";

      const course = ctx.isDBConnected()
        ? await Course.findById(id).lean().catch(() => null)
        : ctx.memoryDB.courses.find((c) => String(c._id) === id);
      if (!course || course.status === "draft") {
        return res.status(404).json({ success: false, error: "دوره قابل ثبت‌نام یافت نشد" });
      }

      let enrolledCourses: string[] = [];
      let enrollmentCount = 0;

      if (ctx.isDBConnected()) {
        const user = await User.findById(req.authUser!.id);
        if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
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
        const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === req.authUser!.id);
        if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
        const current = Array.isArray(user.enrolledCourses) ? user.enrolledCourses.map(String) : [];
        if (action === "unenroll") {
          user.enrolledCourses = current.filter((cid: string) => cid !== id);
        } else if (!current.includes(id)) {
          user.enrolledCourses = [...current, id];
        }
        enrolledCourses = user.enrolledCourses;
        enrollmentCount = ctx.memoryDB.users.filter(
          (u) => Array.isArray(u.enrolledCourses) && u.enrolledCourses.includes(id)
        ).length;
      }

      const isEnrolled = enrolledCourses.includes(id);
      await recordAuditLog(ctx, req, isEnrolled ? "ثبت‌نام در دوره" : "لغو ثبت‌نام دوره", course.title || id);
      return res.json({
        success: true,
        isEnrolled,
        enrolledCourses,
        enrollmentCount,
        message: isEnrolled ? "ثبت‌نام شما در این دوره با موفقیت انجام شد" : "ثبت‌نام شما لغو شد",
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || "خطا در ثبت‌نام دوره" });
    }
  });

  app.post(
    "/api/courses/create",
    requireAuth,
    requirePermission("courses:manage"),
    async (req: Request, res: Response) => {
      const title = assertString(req.body?.title, 200);
      const description = assertString(req.body?.description, 2000);
      const syllabus = Array.isArray(req.body?.syllabus)
        ? req.body.syllabus.map((s: any) => assertString(s, 300)).filter(Boolean)
        : [];
      const status = req.body?.status === "draft" ? "draft" : "published";
      const visibility = req.body?.visibility === "students_only" ? "students_only" : "public";
      const thumbnail = sanitizeUrl(req.body?.thumbnail || "", { allowDataImage: true });
      const instructorName = assertString(req.body?.instructorName, 120);
      const instructorId = assertString(req.body?.instructorId, 100);
      const category = assertString(req.body?.category, 150);
      const objectives = Array.isArray(req.body?.objectives)
        ? req.body.objectives.map((o: any) => assertString(o, 300)).filter(Boolean)
        : [];
      const chapters = sanitizeChapters(req.body?.chapters);

      if (!title) {
        return res.status(400).json({ success: false, error: "عنوان درس الزامی است" });
      }

      let createdCourse: any = null;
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
          chapters,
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
          createdAt: new Date(),
        };
        ctx.memoryDB.courses.push(createdCourse);
      }

      await ctx.updateSystemStats();
      await recordAuditLog(ctx, req, "ایجاد دوره آموزشی", title);
      return res.json({ success: true, message: "درس با موفقیت اضافه شد", course: createdCourse });
    }
  );

  app.post(
    "/api/courses/update",
    requireAuth,
    requirePermission("courses:manage"),
    async (req: Request, res: Response) => {
      const courseId = assertString(req.body?.courseId, 100);
      const title = assertString(req.body?.title, 200);
      const description = assertString(req.body?.description, 2000);
      const syllabus = Array.isArray(req.body?.syllabus)
        ? req.body.syllabus.map((s: any) => assertString(s, 300)).filter(Boolean)
        : [];
      const status = req.body?.status === "draft" ? "draft" : "published";
      const visibility = req.body?.visibility === "students_only" ? "students_only" : "public";
      const thumbnail =
        req.body?.thumbnail !== undefined
          ? sanitizeUrl(req.body.thumbnail || "", { allowDataImage: true })
          : undefined;
      const instructorName = req.body?.instructorName !== undefined ? assertString(req.body.instructorName, 120) : undefined;
      const instructorId = req.body?.instructorId !== undefined ? assertString(req.body.instructorId, 100) : undefined;
      const category = req.body?.category !== undefined ? assertString(req.body.category, 150) : undefined;
      const objectives = Array.isArray(req.body?.objectives)
        ? req.body.objectives.map((o: any) => assertString(o, 300)).filter(Boolean)
        : undefined;
      const chapters = req.body?.chapters !== undefined ? sanitizeChapters(req.body.chapters) : undefined;

      if (!courseId || !title) {
        return res.status(400).json({ success: false, error: "اطلاعات دوره ناقص است" });
      }

      if (ctx.isDBConnected()) {
        const updatePayload: any = { title, description, syllabus, status, visibility };
        if (thumbnail !== undefined) updatePayload.thumbnail = thumbnail;
        if (instructorName !== undefined) updatePayload.instructorName = instructorName;
        if (instructorId !== undefined) updatePayload.instructorId = instructorId;
        if (category !== undefined) updatePayload.category = category;
        if (objectives !== undefined) updatePayload.objectives = objectives;
        if (chapters !== undefined) updatePayload.chapters = chapters;

        const result = await Course.updateOne({ _id: courseId }, { $set: updatePayload });
        if (result.matchedCount === 0) {
          return res.status(404).json({ success: false, error: "دوره مورد نظر یافت نشد" });
        }
      } else {
        const idx = ctx.memoryDB.courses.findIndex((c) => c._id === courseId);
        if (idx === -1) return res.status(404).json({ success: false, error: "دوره مورد نظر یافت نشد" });
        ctx.memoryDB.courses[idx] = {
          ...ctx.memoryDB.courses[idx],
          title,
          description,
          syllabus,
          status,
          visibility,
          ...(thumbnail !== undefined ? { thumbnail } : {}),
          ...(instructorName !== undefined ? { instructorName } : {}),
          ...(instructorId !== undefined ? { instructorId } : {}),
          ...(category !== undefined ? { category } : {}),
          ...(objectives !== undefined ? { objectives } : {}),
          ...(chapters !== undefined ? { chapters } : {}),
        };
      }

      await recordAuditLog(ctx, req, "ویرایش دوره آموزشی", title);
      return res.json({ success: true, message: "دوره با موفقیت بروزرسانی شد" });
    }
  );

  app.delete(
    "/api/courses/:id",
    requireAuth,
    requirePermission("courses:manage"),
    async (req: Request, res: Response) => {
      const { id } = req.params;
      if (ctx.isDBConnected()) {
        const del = await Course.deleteOne({ _id: id });
        if (del.deletedCount === 0) {
          return res.status(404).json({ success: false, error: "دوره یافت نشد" });
        }
        await Post.updateMany({ course: id }, { $set: { course: null } });
      } else {
        const before = ctx.memoryDB.courses.length;
        ctx.memoryDB.courses = ctx.memoryDB.courses.filter((c) => c._id !== id);
        if (ctx.memoryDB.courses.length === before) {
          return res.status(404).json({ success: false, error: "دوره یافت نشد" });
        }
        ctx.memoryDB.posts = ctx.memoryDB.posts.map((p) => (p.course === id ? { ...p, course: null } : p));
      }

      await ctx.updateSystemStats();
      await recordAuditLog(ctx, req, "حذف دوره آموزشی", id);
      return res.json({ success: true, message: "دوره با موفقیت حذف شد" });
    }
  );

  // --- POSTS (STRICT AUTH-BASED VISIBILITY & OWNERSHIP) ---
  app.get("/api/posts", async (req: Request, res: Response) => {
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

      let posts: any[] = [];
      if (ctx.isDBConnected()) {
        const query: any = {};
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

        posts = await Post.find(query)
          .populate({ path: "author", model: User, select: "name email profilePicture role permissions bio specialty" })
          .populate({ path: "course", model: Course, select: "title description syllabus" })
          .sort({ createdAt: -1 })
          .lean();
      } else {
        posts = ctx.memoryDB.posts.map((post) => {
          const authorIdVal = typeof post.author === "object" ? post.author?._id || post.author?.id : post.author;
          const authorObj = ctx.memoryDB.users.find((u) => String(u._id || u.id) === String(authorIdVal));
          const courseObj = ctx.memoryDB.courses.find((c) => c._id === post.course);
          return {
            ...post,
            author: authorObj
              ? {
                  name: authorObj.name,
                  email: authorObj.email,
                  profilePicture: authorObj.profilePicture,
                  bio: authorObj.bio || "",
                  specialty: authorObj.specialty || "",
                  _id: authorObj._id || authorObj.id,
                  id: authorObj._id || authorObj.id,
                  role: authorObj.role,
                  permissions: authorObj.permissions || [],
                }
              : post.author,
            course: courseObj ? { title: courseObj.title, description: courseObj.description, syllabus: courseObj.syllabus, _id: courseObj._id } : null,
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
    } catch (err: any) {
      return res.status(500).json({ success: false, error: "خطا در پردازش لیست مقالات" });
    }
  });

  // Single Post by ID OR Slug
  app.get("/api/posts/:idOrSlug", async (req: Request, res: Response) => {
    const { idOrSlug } = req.params;
    let post: any = null;

    if (ctx.isDBConnected()) {
      const isObjId = mongoose.Types.ObjectId.isValid(idOrSlug);
      const filter = isObjId ? { $or: [{ _id: idOrSlug }, { slug: idOrSlug.toLowerCase() }] } : { slug: idOrSlug.toLowerCase() };
      post = await Post.findOne(filter)
        .populate({ path: "author", model: User, select: "name email profilePicture role permissions bio specialty" })
        .populate({ path: "course", model: Course, select: "title description syllabus" })
        .lean();
    } else {
      const rawPost = ctx.memoryDB.posts.find(
        (p) => p._id === idOrSlug || (p.slug && p.slug.toLowerCase() === idOrSlug.toLowerCase())
      );
      if (rawPost) {
        const authorIdVal = typeof rawPost.author === "object" ? rawPost.author?._id || rawPost.author?.id : rawPost.author;
        const authorObj = ctx.memoryDB.users.find((u) => String(u._id || u.id) === String(authorIdVal));
        const courseObj = ctx.memoryDB.courses.find((c) => c._id === rawPost.course);
        post = {
          ...rawPost,
          author: authorObj
            ? {
                name: authorObj.name,
                email: authorObj.email,
                profilePicture: authorObj.profilePicture,
                bio: authorObj.bio || "",
                specialty: authorObj.specialty || "",
                _id: authorObj._id,
              }
            : rawPost.author,
          course: courseObj
            ? { title: courseObj.title, description: courseObj.description, syllabus: courseObj.syllabus, _id: courseObj._id }
            : null,
        };
      }
    }

    if (!post) {
      return res.status(404).json({ success: false, error: "پست یافت نشد" });
    }

    const authorId = String(post.author?._id || post.author?.id || post.author || "");
    const caller = req.authUser;
    const canViewUnpublished = Boolean(
      caller &&
        (caller.role === "admin" ||
          hasPermission(caller, "posts:edit_all") ||
          hasPermission(caller, "posts:publish") ||
          authorId === caller.id)
    );

    if (post.status !== "published" && !canViewUnpublished) {
      return res.status(404).json({ success: false, error: "پست یافت نشد" });
    }

    // Track real view count for published posts
    if (post.status === "published") {
      if (ctx.isDBConnected()) {
        await Post.updateOne({ _id: post._id }, { $inc: { views: 1 } }).catch(() => {});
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

  // Create Post (Authenticated author/editor/admin only)
  app.post("/api/posts/create", requireAuth, async (req: Request, res: Response) => {
    try {
      const caller = req.authUser!;
      if (!["admin", "editor", "author"].includes(caller.role) && !hasPermission(caller, "posts:create")) {
        return res.status(403).json({ success: false, error: "شما مجوز ثبت مقاله ندارید" });
      }

      const title = assertString(req.body?.title, 300);
      if (!title) {
        return res.status(400).json({ success: false, error: "عنوان مقاله الزامی است" });
      }

      const requestedStatus = assertString(req.body?.status, 30) || "pending";
      let finalStatus: "draft" | "pending" | "published" = "pending";
      if (requestedStatus === "draft") finalStatus = "draft";
      else if (requestedStatus === "published" && hasPermission(caller, "posts:publish")) finalStatus = "published";
      else finalStatus = "pending";

      const sanitizedContent = sanitizePostContent(req.body?.content);
      const references = sanitizePostReferences(req.body?.references);
      const courseId = assertString(req.body?.courseId, 100) || null;
      const category = assertString(req.body?.category, 150);
      const summary = assertString(req.body?.summary, 1000);
      const coverImage = sanitizeUrl(req.body?.coverImage || "", { allowDataImage: true });
      const tags = Array.isArray(req.body?.tags)
        ? req.body.tags.map((t: any) => assertString(t, 60)).filter(Boolean).slice(0, 15)
        : [];
      const seoTitle = assertString(req.body?.seoTitle, 200);
      const seoDescription = assertString(req.body?.seoDescription, 400);
      const seoKeywords = Array.isArray(req.body?.seoKeywords)
        ? req.body.seoKeywords.map((k: any) => assertString(k, 60)).filter(Boolean).slice(0, 15)
        : [];

      const slug = await ensureUniquePostSlug(ctx, assertString(req.body?.slug, 120) || title);
      const normalizedTitle = normalizeTitleForDedupe(title);

      if (ctx.isDBConnected()) {
        const tenSecondsAgo = new Date(Date.now() - 10000);
        const recentDup = await Post.findOne({
          normalizedTitle,
          author: caller.id,
          createdAt: { $gte: tenSecondsAgo },
        }).lean();
        if (recentDup) {
          return res.json({ success: true, message: "این مقاله قبلاً ثبت شده است.", post: recentDup });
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
          views: 0,
        });

        await ctx.updateSystemStats();
        await recordAuditLog(ctx, req, "ایجاد مقاله جدید", `${title} (${finalStatus})`);
        return res.json({
          success: true,
          message:
            finalStatus === "draft"
              ? "پست با موفقیت به صورت پیش‌نویس ذخیره شد"
              : finalStatus === "published"
              ? "پست با موفقیت منتشر شد"
              : "پست با موفقیت ثبت شد و در صف بررسی قرار گرفت",
          post: newPost,
        });
      } else {
        const tenSecondsAgo = Date.now() - 10000;
        const recentDup = ctx.memoryDB.posts.find(
          (p) =>
            p.normalizedTitle === normalizedTitle &&
            String(p.author?._id || p.author?.id || p.author) === caller.id &&
            new Date(p.createdAt).getTime() >= tenSecondsAgo
        );
        if (recentDup) {
          return res.json({ success: true, message: "این مقاله قبلاً ثبت شده است.", post: recentDup });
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
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        ctx.memoryDB.posts.unshift(newPost);
        await ctx.updateSystemStats();
        await recordAuditLog(ctx, req, "ایجاد مقاله جدید", `${title} (${finalStatus})`);
        return res.json({
          success: true,
          message:
            finalStatus === "draft"
              ? "پست با موفقیت به صورت پیش‌نویس ذخیره شد"
              : finalStatus === "published"
              ? "پست با موفقیت منتشر شد"
              : "پست با موفقیت ثبت شد و در صف بررسی قرار گرفت",
          post: newPost,
        });
      }
    } catch (err: any) {
      return res.status(500).json({ success: false, error: "خطا در ذخیره پست: " + (err?.message || "خطای سرور") });
    }
  });

  // Update Post (Owner OR posts:edit_all) with optimistic concurrency & autosave support
  app.post("/api/posts/update", requireAuth, async (req: Request, res: Response) => {
    try {
      const caller = req.authUser!;
      const postId = assertString(req.body?.postId, 100);
      const title = assertString(req.body?.title, 300);
      if (!postId || !title) {
        return res.status(400).json({ success: false, error: "شناسه پست و عنوان الزامی است" });
      }

      const isAutosave = Boolean(req.body?.isAutosave);
      const expectedUpdatedAt = assertString(req.body?.expectedUpdatedAt, 80);
      const requestedStatus = assertString(req.body?.status, 30) || "pending";
      let finalStatus: "draft" | "pending" | "revision_required" | "approved" | "published" | "rejected" = "pending";
      if (requestedStatus === "draft") finalStatus = "draft";
      else if (requestedStatus === "revision_required" && isAutosave) finalStatus = "revision_required";
      else if (requestedStatus === "approved" && hasPermission(caller, "posts:publish")) finalStatus = "approved";
      else if (requestedStatus === "published" && hasPermission(caller, "posts:publish")) finalStatus = "published";
      else finalStatus = "pending";

      const sanitizedContent = sanitizePostContent(req.body?.content);
      const references = sanitizePostReferences(req.body?.references);
      const courseId = assertString(req.body?.courseId, 100) || null;
      const category = assertString(req.body?.category, 150);
      const summary = assertString(req.body?.summary, 1000);
      const coverImage = sanitizeUrl(req.body?.coverImage || "", { allowDataImage: true });
      const tags = Array.isArray(req.body?.tags)
        ? req.body.tags.map((t: any) => assertString(t, 60)).filter(Boolean).slice(0, 15)
        : [];
      const seoTitle = assertString(req.body?.seoTitle, 200);
      const seoDescription = assertString(req.body?.seoDescription, 400);
      const seoKeywords = Array.isArray(req.body?.seoKeywords)
        ? req.body.seoKeywords.map((k: any) => assertString(k, 60)).filter(Boolean).slice(0, 15)
        : [];
      const requestedSlug = assertString(req.body?.slug, 120);

      let savedPost: any = null;

      if (ctx.isDBConnected()) {
        const post = await Post.findById(postId).catch(() => null);
        if (!post) return res.status(404).json({ success: false, error: "پست مورد نظر یافت نشد" });

        const ownerId = String(post.author);
        if (ownerId !== caller.id && !hasPermission(caller, "posts:edit_all")) {
          return res.status(403).json({ success: false, error: "شما مجوز ویرایش مقاله سایر نویسندگان را ندارید" });
        }

        if (expectedUpdatedAt && post.updatedAt) {
          const expectedTs = new Date(expectedUpdatedAt).getTime();
          const currentTs = new Date(post.updatedAt).getTime();
          if (Number.isFinite(expectedTs) && Math.abs(currentTs - expectedTs) > 1500) {
            return res.status(409).json({
              success: false,
              conflict: true,
              error: "این مقاله اخیراً در تب یا نشست دیگری تغییر یافته است. لطفاً پیش از ذخیره، نسخه جدید را بررسی کنید.",
              serverUpdatedAt: post.updatedAt,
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
          post.publishedAt = new Date();
        }
        await post.save();
        savedPost = typeof post.toObject === "function" ? post.toObject() : post;
      } else {
        const idx = ctx.memoryDB.posts.findIndex((p) => p._id === postId);
        if (idx === -1) return res.status(404).json({ success: false, error: "پست مورد نظر یافت نشد" });

        const existing = ctx.memoryDB.posts[idx];
        const ownerId = String(existing.author?._id || existing.author?.id || existing.author || "");
        if (ownerId !== caller.id && !hasPermission(caller, "posts:edit_all")) {
          return res.status(403).json({ success: false, error: "شما مجوز ویرایش مقاله سایر نویسندگان را ندارید" });
        }

        if (expectedUpdatedAt && existing.updatedAt) {
          const expectedTs = new Date(expectedUpdatedAt).getTime();
          const currentTs = new Date(existing.updatedAt).getTime();
          if (Number.isFinite(expectedTs) && Math.abs(currentTs - expectedTs) > 1500) {
            return res.status(409).json({
              success: false,
              conflict: true,
              error: "این مقاله اخیراً در تب یا نشست دیگری تغییر یافته است. لطفاً پیش از ذخیره، نسخه جدید را بررسی کنید.",
              serverUpdatedAt: existing.updatedAt,
            });
          }
        }

        const nextSlug = requestedSlug
          ? await ensureUniquePostSlug(ctx, requestedSlug, postId)
          : existing.slug || (await ensureUniquePostSlug(ctx, title, postId));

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
          publishedAt: finalStatus === "published" ? existing.publishedAt || new Date() : existing.publishedAt || null,
          updatedAt: new Date(),
        };
        savedPost = ctx.memoryDB.posts[idx];
      }

      await ctx.updateSystemStats();
      if (!isAutosave) {
        await recordAuditLog(ctx, req, "ویرایش مقاله", title);
      }
      return res.json({
        success: true,
        post: savedPost,
        message: isAutosave
          ? "پیش‌نویس به صورت خودکار ذخیره شد"
          : finalStatus === "draft"
          ? "پست با موفقیت ویرایش و به صورت پیش‌نویس ذخیره شد"
          : finalStatus === "published"
          ? "پست با موفقیت ویرایش و منتشر شد"
          : "پست با موفقیت بروزرسانی شد و جهت تایید ارسال گردید",
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: "خطا در بروزرسانی پست: " + (err?.message || "خطای سرور") });
    }
  });

  // Full Editorial Workflow Actions (posts:publish permission)
  app.post(
    "/api/posts/action",
    requireAuth,
    requirePermission("posts:publish"),
    async (req: Request, res: Response) => {
      const postId = assertString(req.body?.postId, 100);
      const action = assertString(req.body?.action, 30);
      const reason = assertString(req.body?.reason, 1000);
      const validActions = ["approve", "approve_only", "publish", "unpublish", "request_revision", "reject"];
      if (!postId || !validActions.includes(action)) {
        return res.status(400).json({ success: false, error: "اطلاعات ارسالی نامعتبر است" });
      }

      const now = new Date();
      let status: "draft" | "approved" | "published" | "revision_required" | "rejected" = "published";
      let rejectionReason = "";
      let revisionNote = "";
      let auditVerb = "انتشار/تایید مقاله";

      if (action === "approve" || action === "publish") {
        status = "published";
        auditVerb = "انتشار مقاله";
      } else if (action === "approve_only") {
        status = "approved";
        auditVerb = "تایید علمی مقاله (آماده انتشار)";
      } else if (action === "unpublish") {
        status = "draft";
        auditVerb = "خروج مقاله از حالت انتشار";
      } else if (action === "request_revision") {
        status = "revision_required";
        revisionNote = reason || "نیاز به بازبینی و تکمیل علمی بر اساس نظر دبیر تحریریه";
        auditVerb = "ارسال مقاله جهت اصلاح نویسنده";
      } else if (action === "reject") {
        status = "rejected";
        rejectionReason = reason || "رد شده توسط مدیر علمی";
        auditVerb = "رد مقاله";
      }

      let authorIdToNotify = "";
      let postTitle = postId;

      if (ctx.isDBConnected()) {
        const post = await Post.findById(postId);
        if (!post) {
          return res.status(404).json({ success: false, error: "مقاله یافت نشد" });
        }
        post.status = status;
        post.rejectionReason = rejectionReason;
        post.revisionNote = revisionNote;
        post.reviewedBy = req.authUser!.name;
        post.reviewedAt = now;
        if (status === "published") post.publishedAt = post.publishedAt || now;
        await post.save();
        authorIdToNotify = String(post.author || "");
        postTitle = post.title;
      } else {
        const idx = ctx.memoryDB.posts.findIndex((p) => p._id === postId);
        if (idx === -1) return res.status(404).json({ success: false, error: "مقاله یافت نشد" });
        ctx.memoryDB.posts[idx].status = status;
        ctx.memoryDB.posts[idx].rejectionReason = rejectionReason;
        ctx.memoryDB.posts[idx].revisionNote = revisionNote;
        ctx.memoryDB.posts[idx].reviewedBy = req.authUser!.name;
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
        const notifTitle =
          status === "published"
            ? "مقاله شما منتشر شد"
            : status === "approved"
            ? "مقاله شما تایید علمی شد"
            : status === "revision_required"
            ? "نیاز به اصلاح مقاله"
            : "مقاله رد شد";
        const notifContent =
          status === "revision_required"
            ? `مقاله «${postTitle}» نیازمند اصلاح است: ${revisionNote}`
            : status === "rejected"
            ? `مقاله «${postTitle}» تایید نشد: ${rejectionReason}`
            : `مقاله «${postTitle}» با موفقیت بررسی و وضعیت آن به ${status === "published" ? "منتشرشده" : "تاییدشده"} تغییر یافت.`;
        if (ctx.isDBConnected()) {
          await Notification.create({ userId: authorIdToNotify, title: notifTitle, content: notifContent, isRead: false });
        } else {
          ctx.memoryDB.notifications.unshift({
            _id: "not-" + Date.now() + Math.random().toString(36).slice(2, 5),
            userId: authorIdToNotify,
            title: notifTitle,
            content: notifContent,
            isRead: false,
            createdAt: now,
          });
        }
      }

      await ctx.updateSystemStats();
      await recordAuditLog(ctx, req, auditVerb, postTitle, revisionNote || rejectionReason);
      return res.json({ success: true, status, message: "تغییر وضعیت پست با موفقیت اعمال شد" });
    }
  );

  // Delete Post (Owner OR posts:delete)
  app.delete("/api/posts/:id", requireAuth, async (req: Request, res: Response) => {
    const { id } = req.params;
    const caller = req.authUser!;
    try {
      if (ctx.isDBConnected()) {
        const post = await Post.findById(id).lean().catch(() => null);
        if (!post) return res.status(404).json({ success: false, error: "مقاله یافت نشد" });
        if (String(post.author) !== caller.id && !hasPermission(caller, "posts:delete")) {
          return res.status(403).json({ success: false, error: "شما مجوز حذف این مقاله را ندارید" });
        }
        await Post.deleteOne({ _id: id });
      } else {
        const existing = ctx.memoryDB.posts.find((p) => p._id === id);
        if (!existing) return res.status(404).json({ success: false, error: "مقاله یافت نشد" });
        const ownerId = String(existing.author?._id || existing.author?.id || existing.author || "");
        if (ownerId !== caller.id && !hasPermission(caller, "posts:delete")) {
          return res.status(403).json({ success: false, error: "شما مجوز حذف این مقاله را ندارید" });
        }
        ctx.memoryDB.posts = ctx.memoryDB.posts.filter((p) => p._id !== id);
      }

      await ctx.updateSystemStats();
      await recordAuditLog(ctx, req, "حذف مقاله", id);
      return res.json({ success: true, message: "پست با موفقیت حذف شد" });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // --- AUTHORS LIST (PUBLIC SAFE PROFILES) ---
  app.get("/api/authors", async (_req: Request, res: Response) => {
    try {
      let authorsList: any[] = [];
      if (ctx.isDBConnected()) {
        const authorUsers = await User.find({
          role: { $in: ["author", "editor", "admin"] },
          isSuspended: { $ne: true },
        })
          .select("_id name email profilePicture role permissions bio specialty")
          .lean();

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
            postCount: count,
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
            postCount: count,
          };
        });
      }
      return res.json(authorsList);
    } catch (err: any) {
      return res.status(500).json({ success: false, error: "خطا در دریافت لیست نویسندگان و اساتید" });
    }
  });

  // --- VALIDATED MEDIA UPLOAD & MEDIA LIBRARY ---
  app.post("/api/media/upload", requireAuth, async (req: Request, res: Response) => {
    const file = req.body?.file;
    const title = assertString(req.body?.title, 180) || `فایل ${new Date().toLocaleDateString("fa-IR")}`;
    const validation = validateBase64Upload(file);
    if ("error" in validation) {
      return res.status(400).json({ success: false, error: validation.error });
    }

    const sizeBytes = Math.round((file.length * 3) / 4);
    const sizeLabel = sizeBytes > 1048576 ? `${(sizeBytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;

    let finalUrl = file;
    let isCloudinary = false;
    let publicId = "";
    let warning: string | undefined;

    if (ctx.useCloudinary) {
      try {
        const uploadResponse = await cloudinary.uploader.upload(file, {
          resource_type: validation.data.resourceType,
          folder: "dentalfy_platform",
        });
        finalUrl = uploadResponse.secure_url;
        publicId = uploadResponse.public_id || "";
        isCloudinary = true;
      } catch (error) {
        console.error("Cloudinary upload error:", error);
        warning = "آپلود ابری ناموفق بود. فایل به صورت امن ذخیره شد.";
      }
    }

    const mediaAssetResourceType: "image" | "raw" =
      validation.data.resourceType === "image" ? "image" : "raw";

    let asset: any = null;
    if (ctx.isDBConnected()) {
      asset = await MediaAsset.create({
        title,
        url: finalUrl,
        mimeType: validation.data.mimeType,
        resourceType: mediaAssetResourceType,
        sizeLabel,
        publicId,
        cloudinary: isCloudinary,
        uploadedBy: req.authUser!.name,
        uploadedById: req.authUser!.id,
      }).catch(() => null);
    } else {
      asset = {
        _id: "media-" + Date.now() + Math.random().toString(36).slice(2, 5),
        title,
        url: finalUrl,
        mimeType: validation.data.mimeType,
        resourceType: mediaAssetResourceType,
        sizeLabel,
        publicId,
        cloudinary: isCloudinary,
        uploadedBy: req.authUser!.name,
        uploadedById: req.authUser!.id,
        createdAt: new Date(),
      };
      ctx.memoryDB.mediaAssets.unshift(asset);
    }

    return res.json({
      success: true,
      url: finalUrl,
      cloudinary: isCloudinary,
      fallback: !isCloudinary,
      warning,
      asset,
    });
  });

  app.get("/api/media/list", requireAuth, async (req: Request, res: Response) => {
    const caller = req.authUser!;
    if (
      !["admin", "editor", "author"].includes(caller.role) &&
      !hasPermission(caller, "posts:create") &&
      !hasPermission(caller, "courses:manage") &&
      !hasPermission(caller, "settings:manage")
    ) {
      return res.status(403).json({ success: false, error: "دسترسی به کتابخانه رسانه فقط برای همکاران مجاز است" });
    }

    const search = typeof req.query.search === "string" ? normalizePersianText(req.query.search.trim()) : "";
    const resourceType = typeof req.query.type === "string" ? req.query.type : "";

    let assets: any[] = ctx.isDBConnected()
      ? await MediaAsset.find().sort({ createdAt: -1 }).limit(120).lean()
      : ctx.memoryDB.mediaAssets;

    if (resourceType && ["image", "raw"].includes(resourceType)) {
      assets = assets.filter((a) => a.resourceType === resourceType);
    }
    if (search) {
      assets = assets.filter(
        (a) =>
          normalizePersianText(a.title || "").includes(search) ||
          normalizePersianText(a.uploadedBy || "").includes(search)
      );
    }
    return res.json(assets);
  });

  app.delete("/api/media/:id", requireAuth, async (req: Request, res: Response) => {
    const { id } = req.params;
    const caller = req.authUser!;
    const isManager =
      caller.role === "admin" ||
      hasPermission(caller, "settings:manage") ||
      hasPermission(caller, "courses:manage");

    if (ctx.isDBConnected()) {
      const asset = await MediaAsset.findById(id).lean().catch(() => null);
      if (!asset) return res.status(404).json({ success: false, error: "رسانه یافت نشد" });
      if (!isManager && String(asset.uploadedById || "") !== caller.id) {
        return res.status(403).json({ success: false, error: "شما مجوز حذف این فایل را ندارید" });
      }
      if (asset.cloudinary && asset.publicId && ctx.useCloudinary) {
        await cloudinary.uploader.destroy(asset.publicId, { resource_type: asset.resourceType }).catch(() => {});
      }
      await MediaAsset.deleteOne({ _id: id });
    } else {
      const asset = ctx.memoryDB.mediaAssets.find((a) => a._id === id);
      if (!asset) return res.status(404).json({ success: false, error: "رسانه یافت نشد" });
      if (!isManager && String(asset.uploadedById || "") !== caller.id) {
        return res.status(403).json({ success: false, error: "شما مجوز حذف این فایل را ندارید" });
      }
      ctx.memoryDB.mediaAssets = ctx.memoryDB.mediaAssets.filter((a) => a._id !== id);
    }
    await recordAuditLog(ctx, req, "حذف فایل از کتابخانه رسانه", id);
    return res.json({ success: true });
  });

  // --- GEMINI AI ASSISTED POST GENERATION (STAFF ONLY + RATE LIMITED) ---
  app.post("/api/ai/generate-post", requireAuth, aiGenLimiter, async (req: Request, res: Response) => {
    const caller = req.authUser!;
    if (!["admin", "editor", "author"].includes(caller.role)) {
      return res.status(403).json({ success: false, error: "دسترسی تولید مقاله با هوش مصنوعی فقط برای نویسندگان و مدیران مجاز است" });
    }

    const topic = assertString(req.body?.topic, 300);
    const audience = assertString(req.body?.audience, 40) || "specialists";
    const format = assertString(req.body?.format, 40) || "comprehensive_article";
    const depth = assertString(req.body?.depth, 40) || "ultra_deep";
    if (!topic) {
      return res.status(400).json({ success: false, error: "موضوع مقاله الزامی است" });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        success: false,
        error: "کلید ارتباطی هوش مصنوعی (GEMINI_API_KEY) در سرور پیکربندی نشده است.",
      });
    }

    try {
      const ai = new GoogleGenAI({ apiKey });
      const audienceDescription =
        audience === "patients"
          ? "مخاطب: بیماران و عموم مردم (زبان ساده و روان علمی)"
          : "مخاطب: دندانپزشکان، رزیدنت‌ها و دانشجویان دندانپزشکی (سطح تخصصی بالینی با اصطلاحات معتبر)";
      const formatDescription =
        format === "case_report"
          ? "فرمت: گزارش کیس بالینی"
          : format === "step_by_step"
          ? "فرمت: راهنمای عملی گام‌به‌گام"
          : format === "faq_guide"
          ? "فرمت: پاسخ تخصصی به پرسش‌های شایع بالینی"
          : "فرمت: مقاله جامع بالینی مرجع دندانپزشکی";
      const depthRequirement = depth === "ultra_deep" ? "حداقل ۱۰ بلوک محتوایی غنی" : "۷ تا ۱۰ بلوک محتوایی";

      const prompt = `شما عضو ارشد هیئت علمی و نویسنده مقالات مرجع آکادمی "دنتالفای" هستید.
موضوع: "${topic}"
${audienceDescription}
${formatDescription}
${depthRequirement}
لطفاً مقاله ساختاریافته به زبان فارسی شامل title, summary, tags, references و blocks با نوع‌های heading, text, quote, list, html, quiz تولید کنید.`;

      const response = await generateWithFallbackModel(ai, {
        contents: prompt,
        config: {
          systemInstruction: "شما مقالات تخصصی دندانپزشکی با دقت علمی بالا تولید می‌کنید.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              summary: { type: Type.STRING },
              tags: { type: Type.ARRAY, items: { type: Type.STRING } },
              blocks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    type: { type: Type.STRING },
                    textValue: { type: Type.STRING },
                    headingLevel: { type: Type.STRING },
                    quoteAuthor: { type: Type.STRING },
                    listType: { type: Type.STRING },
                    listItems: { type: Type.ARRAY, items: { type: Type.STRING } },
                    htmlCode: { type: Type.STRING },
                    quizData: {
                      type: Type.OBJECT,
                      properties: {
                        questionText: { type: Type.STRING },
                        options: { type: Type.ARRAY, items: { type: Type.STRING } },
                        correctAnswerIndex: { type: Type.INTEGER },
                        explanation: { type: Type.STRING },
                      },
                    },
                  },
                  required: ["type"],
                },
              },
            },
            required: ["title", "summary", "tags", "blocks"],
          },
        },
      });

      if (!response.text) throw new Error("پاسخی از هوش مصنوعی دریافت نشد.");
      const rawJson = JSON.parse(response.text.trim());
      const mappedBlocks = (rawJson.blocks || []).map((block: any, index: number) => {
        const id = `b-ai-${Date.now()}-${index}`;
        if (block.type === "heading") return { id, type: "heading", value: { text: block.textValue || "", level: block.headingLevel || "h2" } };
        if (block.type === "quote") return { id, type: "quote", value: { text: block.textValue || "", author: block.quoteAuthor || "نکته بالینی" } };
        if (block.type === "list") return { id, type: "list", value: { items: block.listItems || [], listType: block.listType || "bullet" } };
        if (block.type === "html") return { id, type: "html", value: { code: block.htmlCode || block.textValue || "" } };
        if (block.type === "quiz") {
          return {
            id,
            type: "quiz",
            value: {
              question: block.quizData?.questionText || "سوال خودآزمایی",
              options: block.quizData?.options || ["گزینه ۱", "گزینه ۲", "گزینه ۳", "گزینه ۴"],
              correctAnswer: block.quizData?.correctAnswerIndex ?? 0,
              explanation: block.quizData?.explanation || "",
            },
          };
        }
        return { id, type: "text", value: block.textValue || "" };
      });

      return res.json({
        success: true,
        title: rawJson.title || "",
        summary: rawJson.summary || "",
        tags: Array.isArray(rawJson.tags) ? rawJson.tags.join(", ") : "",
        blocks: mappedBlocks,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: `خطا در تولید محتوا: ${err?.message || "خطای نامشخص"}` });
    }
  });

  // --- LIBRARY DOCS ---
  app.get("/api/library", async (_req: Request, res: Response) => {
    try {
      const docs = ctx.isDBConnected() ? await LibraryDoc.find().sort({ createdAt: -1 }).lean() : ctx.memoryDB.libraryDocs;
      return res.json(docs);
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post(
    "/api/library/create",
    requireAuth,
    requirePermission("courses:manage", "settings:manage"),
    async (req: Request, res: Response) => {
      const title = assertString(req.body?.title, 200);
      const file = req.body?.file;
      const size = assertString(req.body?.size, 40) || "1.0 MB";
      if (!title || typeof file !== "string" || !file.trim()) {
        return res.status(400).json({ success: false, error: "عنوان و فایل معتبر الزامی هستند" });
      }
      if (file.startsWith("data:")) {
        const check = validateBase64Upload(file);
        if ("error" in check) return res.status(400).json({ success: false, error: check.error });
      } else if (!sanitizeUrl(file)) {
        return res.status(400).json({ success: false, error: "آدرس فایل نامعتبر است" });
      }

      if (ctx.isDBConnected()) {
        const newDoc = await LibraryDoc.create({ title, file, size });
        return res.json({ success: true, doc: newDoc });
      }
      const newDoc = { _id: "mem-doc-" + Date.now(), title, file, size, createdAt: new Date() };
      ctx.memoryDB.libraryDocs.unshift(newDoc);
      return res.json({ success: true, doc: newDoc });
    }
  );

  app.delete(
    "/api/library/:id",
    requireAuth,
    requirePermission("courses:manage", "settings:manage"),
    async (req: Request, res: Response) => {
      const { id } = req.params;
      if (ctx.isDBConnected()) {
        const del = await LibraryDoc.deleteOne({ _id: id });
        if (del.deletedCount === 0) return res.status(404).json({ success: false, error: "فایل یافت نشد" });
      } else {
        const before = ctx.memoryDB.libraryDocs.length;
        ctx.memoryDB.libraryDocs = ctx.memoryDB.libraryDocs.filter((d) => d._id !== id);
        if (ctx.memoryDB.libraryDocs.length === before) return res.status(404).json({ success: false, error: "فایل یافت نشد" });
      }
      return res.json({ success: true });
    }
  );

  // --- COMMENTS ---
  app.get("/api/comments", requireAuth, requirePermission("comments:manage"), async (_req: Request, res: Response) => {
    const comments = ctx.isDBConnected() ? await Comment.find().sort({ createdAt: -1 }).lean() : ctx.memoryDB.comments;
    return res.json(comments);
  });

  app.get("/api/comments/pending", requireAuth, requirePermission("comments:manage"), async (_req: Request, res: Response) => {
    const comments = ctx.isDBConnected()
      ? await Comment.find({ isApproved: false }).sort({ createdAt: -1 }).lean()
      : ctx.memoryDB.comments.filter((c) => !c.isApproved);
    return res.json(comments);
  });

  app.post(
    "/api/comments/:commentId/approve",
    requireAuth,
    requirePermission("comments:manage"),
    async (req: Request, res: Response) => {
      const { commentId } = req.params;
      if (ctx.isDBConnected()) {
        const comment = await Comment.findByIdAndUpdate(commentId, { $set: { isApproved: true } }, { new: true });
        if (!comment) return res.status(404).json({ success: false, error: "دیدگاه یافت نشد" });
        return res.json({ success: true, comment });
      }
      const comment = ctx.memoryDB.comments.find((c) => c._id === commentId);
      if (!comment) return res.status(404).json({ success: false, error: "دیدگاه یافت نشد" });
      comment.isApproved = true;
      return res.json({ success: true, comment });
    }
  );

  app.get("/api/posts/:postId/comments", async (req: Request, res: Response) => {
    const { postId } = req.params;
    const comments = ctx.isDBConnected()
      ? await Comment.find({
          postId,
          $or: [{ isApproved: true }, { role: { $in: ["admin", "editor", "author"] } }],
        })
          .sort({ createdAt: -1 })
          .lean()
      : ctx.memoryDB.comments.filter(
          (c) => c.postId === postId && (c.isApproved || ["admin", "editor", "author"].includes(c.role))
        );
    return res.json(comments);
  });

  app.post("/api/posts/:postId/comments", publicWriteLimiter, async (req: Request, res: Response) => {
    const { postId } = req.params;
    const caller = req.authUser;
    // Never trust role from req.body! Derive strictly from verified session.
    const verifiedRole: "public" | "author" | "admin" | "editor" | "student" = caller ? caller.role : "public";
    const name = caller ? caller.name : assertString(req.body?.name || req.body?.authorName, 100) || "کاربر دنتالفای";
    const rawEmail = caller ? caller.email : assertString(req.body?.email, 254).toLowerCase() || "guest@dentalfy.ir";
    const email = isValidEmail(rawEmail) ? rawEmail : "guest@dentalfy.ir";
    const text = assertString(req.body?.text || req.body?.content, 2000);
    if (!text) return res.status(400).json({ success: false, error: "متن نظر یا پرسش الزامی است" });

    const autoApprove = verifiedRole === "admin" || verifiedRole === "editor" || verifiedRole === "author" || verifiedRole === "student";
    if (ctx.isDBConnected()) {
      const comment = await Comment.create({ postId, name, email, text, role: verifiedRole, isApproved: autoApprove });
      return res.json({ success: true, comment });
    }
    const comment = {
      _id: "mem-cmt-" + Date.now(),
      postId,
      name,
      email,
      text,
      role: verifiedRole,
      isApproved: autoApprove,
      createdAt: new Date(),
    };
    ctx.memoryDB.comments.unshift(comment);
    return res.json({ success: true, comment });
  });

  app.post(
    "/api/comments/:commentId/reply",
    requireAuth,
    requirePermission("comments:manage"),
    async (req: Request, res: Response) => {
      const { commentId } = req.params;
      const reply = assertString(req.body?.reply, 2000);
      const repliedBy = req.authUser!.name;
      if (!reply) return res.status(400).json({ success: false, error: "متن پاسخ خالی است" });

      if (ctx.isDBConnected()) {
        const comment = await Comment.findByIdAndUpdate(
          commentId,
          { $set: { reply, repliedBy, isApproved: true } },
          { new: true }
        );
        if (!comment) return res.status(404).json({ success: false, error: "دیدگاه یافت نشد" });
        return res.json({ success: true, comment });
      }
      const comment = ctx.memoryDB.comments.find((c) => c._id === commentId);
      if (!comment) return res.status(404).json({ success: false, error: "دیدگاه یافت نشد" });
      comment.reply = reply;
      comment.repliedBy = repliedBy;
      comment.isApproved = true;
      return res.json({ success: true, comment });
    }
  );

  app.delete("/api/comments/:id", requireAuth, requirePermission("comments:manage"), async (req: Request, res: Response) => {
    const { id } = req.params;
    if (ctx.isDBConnected()) {
      await Comment.deleteOne({ _id: id });
    } else {
      ctx.memoryDB.comments = ctx.memoryDB.comments.filter((c) => c._id !== id);
    }
    return res.json({ success: true });
  });

  // --- CATEGORIES ---
  app.get("/api/categories", async (_req: Request, res: Response) => {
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
    async (req: Request, res: Response) => {
      const name = assertString(req.body?.name, 120);
      const slug = assertString(req.body?.slug, 120).toLowerCase();
      const parent = req.body?.parent ? assertString(req.body.parent, 120) : null;
      if (!name || !slug) return res.status(400).json({ success: false, error: "نام دسته‌بندی و اسلاگ الزامی هستند" });

      if (ctx.isDBConnected()) {
        const cat = await Category.create({ name, parent, slug });
        return res.json({ success: true, category: cat });
      }
      const cat = { _id: "cat-" + Date.now(), name, parent, slug, createdAt: new Date() };
      ctx.memoryDB.categories.push(cat);
      return res.json({ success: true, category: cat });
    }
  );

  app.put(
    "/api/categories/:id",
    requireAuth,
    requirePermission("courses:manage", "settings:manage"),
    async (req: Request, res: Response) => {
      const { id } = req.params;
      const name = assertString(req.body?.name, 120);
      const slug = assertString(req.body?.slug, 120).toLowerCase();
      const parent = req.body?.parent ? assertString(req.body.parent, 120) : null;
      if (!name || !slug) return res.status(400).json({ success: false, error: "نام دسته‌بندی و اسلاگ الزامی هستند" });

      if (ctx.isDBConnected()) {
        const cat = await Category.findByIdAndUpdate(id, { $set: { name, parent, slug } }, { new: true });
        if (!cat) return res.status(404).json({ success: false, error: "دسته‌بندی یافت نشد" });
        return res.json({ success: true, category: cat });
      }
      const cat = ctx.memoryDB.categories.find((c) => c._id === id);
      if (!cat) return res.status(404).json({ success: false, error: "دسته‌بندی یافت نشد" });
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
    async (_req: Request, res: Response) => {
      if (ctx.isDBConnected()) {
        for (const cat of defaultCategories) {
          const exists = await Category.findOne({ slug: cat.slug }).lean();
          if (!exists) await Category.create(cat);
        }
        return res.json({ success: true, categories: await Category.find().sort({ createdAt: 1 }).lean() });
      }
      for (const cat of defaultCategories) {
        if (!ctx.memoryDB.categories.some((c) => c.slug === cat.slug)) {
          ctx.memoryDB.categories.push({ _id: "cat-" + Date.now() + Math.random().toString(36).slice(2, 6), ...cat, createdAt: new Date() });
        }
      }
      return res.json({ success: true, categories: ctx.memoryDB.categories });
    }
  );

  app.delete(
    "/api/categories/:id",
    requireAuth,
    requirePermission("courses:manage", "settings:manage"),
    async (req: Request, res: Response) => {
      const { id } = req.params;
      if (ctx.isDBConnected()) {
        const deleted = await Category.findByIdAndDelete(id);
        if (!deleted) return res.status(404).json({ success: false, error: "دسته‌بندی یافت نشد" });
        return res.json({ success: true });
      }
      const idx = ctx.memoryDB.categories.findIndex((c) => c._id === id);
      if (idx === -1) return res.status(404).json({ success: false, error: "دسته‌بندی یافت نشد" });
      ctx.memoryDB.categories.splice(idx, 1);
      return res.json({ success: true });
    }
  );

  // --- FAQs ---
  app.get("/api/faqs", async (_req: Request, res: Response) => {
    const faqs = ctx.isDBConnected() ? await FAQ.find().sort({ createdAt: 1 }).lean() : ctx.memoryDB.faqs;
    return res.json(faqs);
  });

  app.post("/api/faqs/create", requireAuth, requirePermission("settings:manage"), async (req: Request, res: Response) => {
    const question = assertString(req.body?.question, 500);
    const answer = assertString(req.body?.answer, 2000);
    if (!question || !answer) return res.status(400).json({ success: false, error: "سوال و جواب الزامی هستند" });

    if (ctx.isDBConnected()) {
      const faq = await FAQ.create({ question, answer });
      return res.json({ success: true, faq });
    }
    const faq = { _id: "mem-faq-" + Date.now(), question, answer, createdAt: new Date() };
    ctx.memoryDB.faqs.push(faq);
    return res.json({ success: true, faq });
  });

  app.delete("/api/faqs/:id", requireAuth, requirePermission("settings:manage"), async (req: Request, res: Response) => {
    const { id } = req.params;
    if (ctx.isDBConnected()) {
      await FAQ.deleteOne({ _id: id });
    } else {
      ctx.memoryDB.faqs = ctx.memoryDB.faqs.filter((f) => f._id !== id);
    }
    return res.json({ success: true });
  });
}
