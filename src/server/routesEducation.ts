import type { Express, Request, Response } from "express";
import { GoogleGenAI } from "@google/genai";
import { AuditLog, Course, Notification, Post, Qna, Quiz, QuizAttempt, Review, User } from "../db/models";
import { assertString, createRateLimiter, isValidEmail } from "./security";
import { createAuthMiddlewares, generateWithFallbackModel, hasPermission, recordAuditLog, type ServerContext } from "./context";

export function registerEducationRoutes(app: Express, ctx: ServerContext) {
  const { requireAuth, requirePermission } = createAuthMiddlewares(ctx);
  const studentPublicLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 30, keyPrefix: "edupub" });

  // Helper to verify ownership for student endpoints
  function canAccessUserId(req: Request, targetUserId: string): boolean {
    if (!req.authUser) return false;
    return req.authUser.id === targetUserId || req.authUser.role === "admin";
  }

  // --- BOOKMARKS ---
  app.post("/api/student/bookmark", requireAuth, async (req: Request, res: Response) => {
    const postId = assertString(req.body?.postId, 100);
    const userId = assertString(req.body?.userId, 100) || req.authUser!.id;
    if (!canAccessUserId(req, userId)) {
      return res.status(403).json({ success: false, error: "دسترسی غیرمجاز به نشانک‌های کاربر دیگر" });
    }
    if (!postId) return res.status(400).json({ success: false, error: "شناسه پست الزامی است" });

    try {
      if (ctx.isDBConnected()) {
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
        if (!Array.isArray(user.bookmarks)) user.bookmarks = [];
        const index = user.bookmarks.indexOf(postId);
        if (index > -1) user.bookmarks.splice(index, 1);
        else user.bookmarks.push(postId);
        await user.save();
        return res.json({ success: true, bookmarks: user.bookmarks });
      }
      const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === userId);
      if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
      if (!Array.isArray(user.bookmarks)) user.bookmarks = [];
      const index = user.bookmarks.indexOf(postId);
      if (index > -1) user.bookmarks.splice(index, 1);
      else user.bookmarks.push(postId);
      return res.json({ success: true, bookmarks: user.bookmarks });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get("/api/student/bookmarks/:userId", requireAuth, async (req: Request, res: Response) => {
    const { userId } = req.params;
    if (!canAccessUserId(req, userId)) {
      return res.status(403).json({ success: false, error: "دسترسی غیرمجاز" });
    }
    try {
      if (ctx.isDBConnected()) {
        const user = await User.findById(userId).lean();
        if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
        const userBookmarks = Array.isArray(user.bookmarks) ? user.bookmarks : [];
        const posts = await Post.find({ _id: { $in: userBookmarks }, status: "published" })
          .populate({ path: "author", model: User, select: "name email profilePicture" })
          .lean();
        return res.json(posts);
      }
      const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === userId);
      if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
      const userBookmarks = Array.isArray(user.bookmarks) ? user.bookmarks : [];
      const posts = ctx.memoryDB.posts.filter((p) => userBookmarks.includes(p._id) && p.status === "published");
      return res.json(posts);
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // --- READING HISTORY ---
  app.post("/api/student/history", requireAuth, async (req: Request, res: Response) => {
    const userId = assertString(req.body?.userId, 100) || req.authUser!.id;
    const itemId = assertString(req.body?.itemId, 100);
    const itemType = req.body?.itemType === "course" ? "course" : req.body?.itemType === "post" ? "post" : "";
    const title = assertString(req.body?.title, 200) || "محتوا";

    if (!canAccessUserId(req, userId)) {
      return res.status(403).json({ success: false, error: "دسترسی غیرمجاز" });
    }
    if (!itemId || !itemType) {
      return res.status(400).json({ success: false, error: "اطلاعات ارسالی ناکامل است" });
    }

    try {
      if (ctx.isDBConnected()) {
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
        if (!Array.isArray(user.readingHistory)) user.readingHistory = [];
        user.readingHistory = user.readingHistory.filter((h) => h.itemId !== itemId);
        user.readingHistory.unshift({ itemId, itemType, title, visitedAt: new Date() });
        if (user.readingHistory.length > 10) user.readingHistory.pop();
        await user.save();
        return res.json({ success: true, history: user.readingHistory });
      }
      const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === userId);
      if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
      if (!Array.isArray(user.readingHistory)) user.readingHistory = [];
      user.readingHistory = user.readingHistory.filter((h: any) => h.itemId !== itemId);
      user.readingHistory.unshift({ itemId, itemType, title, visitedAt: new Date() });
      if (user.readingHistory.length > 10) user.readingHistory.pop();
      return res.json({ success: true, history: user.readingHistory });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get("/api/student/history/:userId", requireAuth, async (req: Request, res: Response) => {
    const { userId } = req.params;
    if (!canAccessUserId(req, userId)) return res.status(403).json({ success: false, error: "دسترسی غیرمجاز" });

    if (ctx.isDBConnected()) {
      const user = await User.findById(userId).lean();
      if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
      return res.json(Array.isArray(user.readingHistory) ? user.readingHistory : []);
    }
    const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === userId);
    if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
    return res.json(Array.isArray(user.readingHistory) ? user.readingHistory : []);
  });

  app.delete("/api/student/history/:userId", requireAuth, async (req: Request, res: Response) => {
    const { userId } = req.params;
    if (!canAccessUserId(req, userId)) return res.status(403).json({ success: false, error: "دسترسی غیرمجاز" });

    if (ctx.isDBConnected()) {
      const user = await User.findById(userId);
      if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
      user.readingHistory = [];
      await user.save();
    } else {
      const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === userId);
      if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
      user.readingHistory = [];
    }
    return res.json({ success: true, history: [] });
  });

  app.delete("/api/student/history/:userId/:itemId", requireAuth, async (req: Request, res: Response) => {
    const { userId, itemId } = req.params;
    if (!canAccessUserId(req, userId)) return res.status(403).json({ success: false, error: "دسترسی غیرمجاز" });

    if (ctx.isDBConnected()) {
      const user = await User.findById(userId);
      if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
      user.readingHistory = (user.readingHistory || []).filter((h) => h.itemId !== itemId);
      await user.save();
      return res.json({ success: true, history: user.readingHistory });
    }
    const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === userId);
    if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
    user.readingHistory = (user.readingHistory || []).filter((h: any) => h.itemId !== itemId);
    return res.json({ success: true, history: user.readingHistory });
  });

  // --- PROGRESS TRACKER ---
  app.post("/api/student/progress", requireAuth, async (req: Request, res: Response) => {
    const userId = assertString(req.body?.userId, 100) || req.authUser!.id;
    const courseId = assertString(req.body?.courseId, 100);
    const postId = assertString(req.body?.postId, 100);
    if (!canAccessUserId(req, userId)) return res.status(403).json({ success: false, error: "دسترسی غیرمجاز" });
    if (!courseId || !postId) return res.status(400).json({ success: false, error: "شناسه دوره و درس الزامی است" });

    try {
      let totalLessons = ctx.isDBConnected()
        ? await Post.countDocuments({ course: courseId, status: "published" })
        : ctx.memoryDB.posts.filter((p) => String(p.course?._id || p.course) === courseId && p.status === "published").length;
      if (totalLessons === 0) totalLessons = 1;

      if (ctx.isDBConnected()) {
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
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
        user.progress[progIndex].percentage = Math.min(100, Math.round((complCount / totalLessons) * 100));
        await user.save();
        return res.json({ success: true, progress: user.progress[progIndex] });
      }

      const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === userId);
      if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
      if (!Array.isArray(user.progress)) user.progress = [];
      let progIndex = user.progress.findIndex((p: any) => p.courseId === courseId);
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
      user.progress[progIndex].percentage = Math.min(100, Math.round((complCount / totalLessons) * 100));
      return res.json({ success: true, progress: user.progress[progIndex] });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get("/api/student/progress/:userId/:courseId", requireAuth, async (req: Request, res: Response) => {
    const { userId, courseId } = req.params;
    if (!canAccessUserId(req, userId)) return res.status(403).json({ success: false, error: "دسترسی غیرمجاز" });

    if (ctx.isDBConnected()) {
      const user = await User.findById(userId).lean();
      if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
      const progress = (user.progress || []).find((p) => p.courseId === courseId) || {
        courseId,
        completedLessons: [],
        percentage: 0,
      };
      return res.json(progress);
    }
    const user = ctx.memoryDB.users.find((u) => String(u._id || u.id) === userId);
    if (!user) return res.status(404).json({ success: false, error: "کاربر یافت نشد" });
    const progress = (user.progress || []).find((p: any) => p.courseId === courseId) || {
      courseId,
      completedLessons: [],
      percentage: 0,
    };
    return res.json(progress);
  });

  // --- COURSE REVIEWS ---
  app.post("/api/courses/:courseId/review", studentPublicLimiter, async (req: Request, res: Response) => {
    const { courseId } = req.params;
    const caller = req.authUser;
    const studentName = caller ? caller.name : assertString(req.body?.studentName, 120);
    const rawEmail = caller ? caller.email : assertString(req.body?.studentEmail, 254).toLowerCase() || "student@dentalfy.ir";
    const studentEmail = isValidEmail(rawEmail) ? rawEmail : "student@dentalfy.ir";
    const rating = Number(req.body?.rating);
    const comment = assertString(req.body?.comment, 1500);
    if (!studentName || !Number.isFinite(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, error: "نام و امتیاز معتبر (۱ تا ۵) الزامی است" });
    }

    const autoApprove = Boolean(caller);
    if (ctx.isDBConnected()) {
      const review = await Review.create({ courseId, studentName, studentEmail, rating, comment, isApproved: autoApprove });
      await Notification.create({
        targetRole: "admin",
        title: "ارزیابی و نظر جدید",
        content: `ارزیابی ${rating} ستاره توسط ${studentName} ثبت شد.`,
      });
      return res.json({ success: true, review });
    }
    const review = {
      _id: "rev-" + Date.now(),
      courseId,
      studentName,
      studentEmail,
      rating,
      comment,
      isApproved: autoApprove,
      createdAt: new Date(),
    };
    ctx.memoryDB.reviews.unshift(review);
    return res.json({ success: true, review });
  });

  app.get("/api/courses/:courseId/reviews", async (req: Request, res: Response) => {
    const { courseId } = req.params;
    const reviews = ctx.isDBConnected()
      ? await Review.find({ courseId, isApproved: true }).sort({ createdAt: -1 }).lean()
      : ctx.memoryDB.reviews.filter((r) => r.courseId === courseId && r.isApproved);
    return res.json(reviews);
  });

  app.get(
    "/api/reviews/all",
    requireAuth,
    requirePermission("comments:manage", "courses:manage"),
    async (_req: Request, res: Response) => {
      const reviews = ctx.isDBConnected() ? await Review.find().sort({ createdAt: -1 }).lean() : ctx.memoryDB.reviews;
      return res.json(reviews);
    }
  );

  app.post(
    "/api/reviews/:id/approve",
    requireAuth,
    requirePermission("comments:manage", "courses:manage"),
    async (req: Request, res: Response) => {
      const { id } = req.params;
      if (ctx.isDBConnected()) {
        const review = await Review.findByIdAndUpdate(id, { $set: { isApproved: true } }, { new: true });
        if (!review) return res.status(404).json({ success: false, error: "نظر یافت نشد" });
        return res.json({ success: true, review });
      }
      const review = ctx.memoryDB.reviews.find((r) => r._id === id);
      if (!review) return res.status(404).json({ success: false, error: "نظر یافت نشد" });
      review.isApproved = true;
      return res.json({ success: true, review });
    }
  );

  app.delete(
    "/api/reviews/:id",
    requireAuth,
    requirePermission("comments:manage", "courses:manage"),
    async (req: Request, res: Response) => {
      const { id } = req.params;
      if (ctx.isDBConnected()) await Review.deleteOne({ _id: id });
      else ctx.memoryDB.reviews = ctx.memoryDB.reviews.filter((r) => r._id !== id);
      return res.json({ success: true });
    }
  );

  // --- COURSE Q&A ---
  app.post("/api/courses/:courseId/qna", studentPublicLimiter, async (req: Request, res: Response) => {
    const { courseId } = req.params;
    const caller = req.authUser;
    const studentName = caller ? caller.name : assertString(req.body?.studentName, 120);
    const rawEmail = caller ? caller.email : assertString(req.body?.studentEmail, 254).toLowerCase() || "student@dentalfy.ir";
    const studentEmail = isValidEmail(rawEmail) ? rawEmail : "student@dentalfy.ir";
    const question = assertString(req.body?.question, 2000);
    if (!studentName || !question) {
      return res.status(400).json({ success: false, error: "نام و متن پرسش الزامی است" });
    }

    const autoApprove = Boolean(caller);
    if (ctx.isDBConnected()) {
      const qna = await Qna.create({ courseId, studentName, studentEmail, question, isApproved: autoApprove });
      await AuditLog.create({ actorName: studentName, action: "طرح پرسش در دوره", target: question.slice(0, 40) });
      return res.json({ success: true, qna });
    }
    const qna = {
      _id: "qna-" + Date.now(),
      courseId,
      studentName,
      studentEmail,
      question,
      answer: "",
      isApproved: autoApprove,
      createdAt: new Date(),
    };
    ctx.memoryDB.qnas.unshift(qna);
    return res.json({ success: true, qna });
  });

  app.get("/api/courses/:courseId/qna", async (req: Request, res: Response) => {
    const { courseId } = req.params;
    const qnas = ctx.isDBConnected()
      ? await Qna.find({ courseId, isApproved: true }).sort({ createdAt: -1 }).lean()
      : ctx.memoryDB.qnas.filter((q) => q.courseId === courseId && q.isApproved);
    return res.json(qnas);
  });

  app.get(
    "/api/qnas/all",
    requireAuth,
    requirePermission("comments:manage", "courses:manage"),
    async (_req: Request, res: Response) => {
      const qnas = ctx.isDBConnected() ? await Qna.find().sort({ createdAt: -1 }).lean() : ctx.memoryDB.qnas;
      return res.json(qnas);
    }
  );

  app.post(
    "/api/qnas/:id/answer",
    requireAuth,
    requirePermission("comments:manage", "courses:manage"),
    async (req: Request, res: Response) => {
      const { id } = req.params;
      const answer = assertString(req.body?.answer, 2000);
      const repliedBy = req.authUser!.name;
      if (!answer) return res.status(400).json({ success: false, error: "متن پاسخ الزامی است" });

      if (ctx.isDBConnected()) {
        const qna = await Qna.findByIdAndUpdate(id, { $set: { answer, repliedBy, isApproved: true } }, { new: true });
        if (!qna) return res.status(404).json({ success: false, error: "پرسش یافت نشد" });
        return res.json({ success: true, qna });
      }
      const qna = ctx.memoryDB.qnas.find((q) => q._id === id);
      if (!qna) return res.status(404).json({ success: false, error: "پرسش یافت نشد" });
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
    async (req: Request, res: Response) => {
      const { id } = req.params;
      if (ctx.isDBConnected()) {
        const qna = await Qna.findByIdAndUpdate(id, { $set: { isApproved: true } }, { new: true });
        if (!qna) return res.status(404).json({ success: false, error: "پرسش یافت نشد" });
        return res.json({ success: true, qna });
      }
      const qna = ctx.memoryDB.qnas.find((q) => q._id === id);
      if (!qna) return res.status(404).json({ success: false, error: "پرسش یافت نشد" });
      qna.isApproved = true;
      return res.json({ success: true, qna });
    }
  );

  app.delete(
    "/api/qnas/:id",
    requireAuth,
    requirePermission("comments:manage", "courses:manage"),
    async (req: Request, res: Response) => {
      const { id } = req.params;
      if (ctx.isDBConnected()) await Qna.deleteOne({ _id: id });
      else ctx.memoryDB.qnas = ctx.memoryDB.qnas.filter((q) => q._id !== id);
      return res.json({ success: true });
    }
  );

  // --- ONLINE QUIZ ENGINE (MASKED ANSWERS FOR STUDENTS + SERVER-SIDE GRADING & PERSISTENCE) ---
  app.get("/api/courses/:courseId/quiz", async (req: Request, res: Response) => {
    const { courseId } = req.params;
    const caller = req.authUser;
    const canSeeAnswers = Boolean(
      caller &&
        (caller.role === "admin" ||
          caller.role === "editor" ||
          caller.role === "author" ||
          hasPermission(caller, "courses:manage"))
    );

    const quiz = ctx.isDBConnected()
      ? await Quiz.findOne({ courseId }).lean()
      : ctx.memoryDB.quizzes.find((q) => q.courseId === courseId);

    if (!quiz) return res.json(null);
    if (!canSeeAnswers && quiz.isAvailable === false) {
      return res.json(null);
    }

    if (canSeeAnswers) {
      return res.json({ isAvailable: true, ...quiz });
    }

    // Strip correctAnswerIndex AND explanation for public & student callers before submission
    const safeQuiz = {
      ...quiz,
      isAvailable: quiz.isAvailable !== false,
      questions: (quiz.questions || []).map((q: any) => ({
        questionText: q.questionText,
        options: q.options,
      })),
    };
    return res.json(safeQuiz);
  });

  app.post("/api/courses/:courseId/quiz/submit", requireAuth, async (req: Request, res: Response) => {
    const { courseId } = req.params;
    const answers = req.body?.answers;
    if (!Array.isArray(answers)) {
      return res.status(400).json({ success: false, error: "لیست پاسخ‌ها باید آرایه باشد" });
    }

    const quiz = ctx.isDBConnected()
      ? await Quiz.findOne({ courseId }).lean()
      : ctx.memoryDB.quizzes.find((q) => q.courseId === courseId);

    if (!quiz || !Array.isArray(quiz.questions) || quiz.questions.length === 0) {
      return res.status(404).json({ success: false, error: "آزمونی برای این دوره یافت نشد" });
    }
    if (quiz.isAvailable === false) {
      return res.status(403).json({ success: false, error: "این آزمون در حال حاضر غیرفعال است" });
    }

    const totalQuestions = quiz.questions.length;
    const normalizedAnswers = quiz.questions.map((_: any, idx: number) => {
      const val = Number(answers[idx]);
      return Number.isInteger(val) && val >= 0 && val <= 3 ? val : -1;
    });

    const results = quiz.questions.map((q: any, idx: number) => normalizedAnswers[idx] === q.correctAnswerIndex);
    const explanations = quiz.questions.map((q: any) => q.explanation || "");
    const correctAnswers = quiz.questions.map((q: any) => Number(q.correctAnswerIndex));
    const correctCount = results.filter(Boolean).length;
    const score = Math.round((correctCount / totalQuestions) * 100);
    const passing = Number(quiz.passingPercentage || 70);
    const passed = score >= passing;

    let attempt: any = null;
    if (ctx.isDBConnected()) {
      const created = await QuizAttempt.create({
        userId: req.authUser!.id,
        courseId,
        quizId: quiz._id,
        score,
        correctCount,
        totalQuestions,
        passed,
        answers: normalizedAnswers,
      });
      attempt = typeof created?.toObject === "function" ? created.toObject() : created;
    } else {
      attempt = {
        _id: "attempt-" + Date.now(),
        userId: req.authUser!.id,
        courseId,
        quizId: quiz._id,
        score,
        correctCount,
        totalQuestions,
        passed,
        answers: normalizedAnswers,
        createdAt: new Date(),
      };
      ctx.memoryDB.quizAttempts.unshift(attempt);
    }

    await recordAuditLog(ctx, req, "ثبت آزمون آنلاین دوره", `${courseId} (${score}%)`);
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
        passingPercentage: passing,
      },
    });
  });

  app.get("/api/courses/:courseId/quiz/attempts", requireAuth, async (req: Request, res: Response) => {
    const { courseId } = req.params;
    const userId = req.authUser!.id;
    const attempts = ctx.isDBConnected()
      ? await QuizAttempt.find({ userId, courseId }).sort({ createdAt: -1 }).limit(10).lean()
      : ctx.memoryDB.quizAttempts.filter((a) => a.userId === userId && a.courseId === courseId).slice(0, 10);
    return res.json(attempts);
  });

  app.get(
    "/api/courses/:courseId/quiz/stats",
    requireAuth,
    requirePermission("courses:manage"),
    async (req: Request, res: Response) => {
      const { courseId } = req.params;
      const attempts = ctx.isDBConnected()
        ? await QuizAttempt.find({ courseId }).sort({ createdAt: -1 }).limit(100).lean()
        : ctx.memoryDB.quizAttempts.filter((a) => a.courseId === courseId).slice(0, 100);

      const totalAttempts = attempts.length;
      const passedCount = attempts.filter((a: any) => a.passed).length;
      const passRate = totalAttempts > 0 ? Math.round((passedCount / totalAttempts) * 100) : 0;
      const averageScore =
        totalAttempts > 0
          ? Math.round(attempts.reduce((sum: number, a: any) => sum + Number(a.score || 0), 0) / totalAttempts)
          : 0;

      let recentAttempts = attempts.slice(0, 20);
      if (ctx.isDBConnected()) {
        const userIds = Array.from(new Set(recentAttempts.map((a: any) => a.userId).filter(Boolean)));
        const users = userIds.length
          ? await User.find({ _id: { $in: userIds } }).select("_id name email").lean().catch(() => [])
          : [];
        recentAttempts = recentAttempts.map((a: any) => {
          const u = users.find((x: any) => String(x._id) === String(a.userId));
          return { ...a, studentName: u?.name || "دانشجو", studentEmail: u?.email || "" };
        });
      } else {
        recentAttempts = recentAttempts.map((a: any) => {
          const u = ctx.memoryDB.users.find((x) => String(x._id || x.id) === String(a.userId));
          return { ...a, studentName: u?.name || "دانشجو", studentEmail: u?.email || "" };
        });
      }

      return res.json({
        totalAttempts,
        passedCount,
        passRate,
        averageScore,
        recentAttempts,
      });
    }
  );

  app.post(
    "/api/courses/:courseId/quiz/manual",
    requireAuth,
    requirePermission("courses:manage"),
    async (req: Request, res: Response) => {
      const { courseId } = req.params;
      const questions = req.body?.questions;
      const title = assertString(req.body?.title, 200);
      const isAvailable = req.body?.isAvailable !== false;
      const passingPercentage = Math.min(100, Math.max(1, Number(req.body?.passingPercentage || 70)));
      if (!Array.isArray(questions) || questions.length === 0) {
        return res.status(400).json({ success: false, error: "لیست سوالات معتبر الزامی است" });
      }

      const sanitizedQuestions = questions
        .map((q: any) => ({
          questionText: assertString(q?.questionText, 600),
          options: Array.isArray(q?.options) ? q.options.slice(0, 4).map((o: any) => assertString(o, 300)) : [],
          correctAnswerIndex: Math.min(3, Math.max(0, Number(q?.correctAnswerIndex ?? 0))),
          explanation: assertString(q?.explanation, 1000),
        }))
        .filter((q: any) => q.questionText && q.options.length >= 2);

      if (sanitizedQuestions.length === 0) {
        return res.status(400).json({ success: false, error: "حداقل یک سوال استاندارد وارد کنید" });
      }

      if (ctx.isDBConnected()) {
        let quiz = await Quiz.findOne({ courseId });
        if (quiz) {
          quiz.title = title;
          quiz.isAvailable = isAvailable;
          quiz.questions = sanitizedQuestions;
          quiz.passingPercentage = passingPercentage;
          await quiz.save();
        } else {
          quiz = await Quiz.create({ courseId, title, isAvailable, questions: sanitizedQuestions, passingPercentage });
        }
        await recordAuditLog(ctx, req, "ذخیره آزمون تالیفی", `دوره ${courseId}`);
        return res.json({ success: true, quiz });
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
          createdAt: new Date(),
        };
        ctx.memoryDB.quizzes.push(quiz);
      }
      await recordAuditLog(ctx, req, "ذخیره آزمون تالیفی", `دوره ${courseId}`);
      return res.json({ success: true, quiz });
    }
  );

  app.post(
    ["/api/courses/:courseId/quiz/generate", "/api/courses/:courseId/quiz/generate-ai"],
    requireAuth,
    requirePermission("courses:manage"),
    async (req: Request, res: Response) => {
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
          questionText: `کدام مورد از چالش‌های اصلی کلینیکی در "${cTitle || "این دوره"}" به شمار می‌رود؟`,
          options: ["حفظ حیات پالپ و کنترل رطوبت حین باندینگ", "افزایش زمان لایت کیور بدون دلیل", "کاهش شستشوی حفره", "هیچکدام"],
          correctAnswerIndex: 0,
        },
        {
          questionText: `بهترین پروتکل علمی در دوره "${cTitle || "دندانپزشکی"}" کدام است؟`,
          options: ["ایزولاسیون کامل با رابردم و پیروی از پروتکل ادهزیو استاندارد", "صرف‌نظر از مرحله اچینگ", "حذف پالیش نهایی", "همه موارد"],
          correctAnswerIndex: 0,
        },
      ];

      if (!apiKey) {
        return res.json({
          success: true,
          quiz: { courseId, questions: fallbackQuestions, passingPercentage: 70, generatedBy: "Template" },
        });
      }

      try {
        const ai = new GoogleGenAI({ apiKey });
        const prompt = `طراحی ۳ سوال چهارگزینه‌ای تخصصی دندانپزشکی برای دوره "${cTitle}" (${cDesc}) به صورت JSON array خالص با کلیدهای questionText, options (4 گزینه), correctAnswerIndex (0..3).`;
        const response = await generateWithFallbackModel(ai, { contents: prompt });
        const raw = (response.text || "").replace(/```json/g, "").replace(/```/g, "").trim();
        const questions = JSON.parse(raw);

        if (ctx.isDBConnected()) {
          let quiz = await Quiz.findOne({ courseId });
          if (quiz) {
            quiz.questions = questions;
            await quiz.save();
          } else {
            quiz = await Quiz.create({ courseId, questions, passingPercentage: 70 });
          }
          return res.json({ success: true, quiz });
        }
        let quiz = ctx.memoryDB.quizzes.find((q) => q.courseId === courseId);
        if (quiz) quiz.questions = questions;
        else {
          quiz = { _id: "quiz-" + Date.now(), courseId, questions, passingPercentage: 70, createdAt: new Date() };
          ctx.memoryDB.quizzes.push(quiz);
        }
        return res.json({ success: true, quiz });
      } catch {
        return res.json({
          success: true,
          quiz: { courseId, questions: fallbackQuestions, passingPercentage: 70, generatedBy: "Template" },
        });
      }
    }
  );
}
