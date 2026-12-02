import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";

process.env.DISABLE_AUTO_LISTEN = "1";
process.env.DISABLE_VITE = "1";
process.env.NODE_ENV = "test";
process.env.APP_URL = "https://dentalfy.ir";
delete process.env.MONGODB_URI;

const { startServer } = await import("../server.ts");
const { containsMongoOperators, hashPassword, verifyPassword, validateBase64Upload } = await import(
  "../src/server/security.ts"
);

let server: http.Server;
let baseUrl = "";

async function requestJson(
  path: string,
  options: {
    method?: string;
    headers?: Record<string, string>;
    body?: any;
  } = {}
) {
  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const text = await res.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { res, status: res.status, headers: res.headers, json, text };
}

before(async () => {
  const app = await startServer();
  server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const addr = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

describe("Dentalfy Security, RBAC, SEO & Automation API Suite", () => {
  let adminToken = "";
  let studentToken = "";
  let author1Token = "";
  let author2Token = "";
  let editorToken = "";
  let createdPostId = "";
  let createdAutomationToken = "";
  let createdAutomationTokenId = "";

  it("1. /api/health & /api/init respond cleanly and scrub all secrets", async () => {
    const health = await requestJson("/api/health");
    assert.equal(health.status, 200);
    assert.equal(health.json.ok, true);
    assert.equal(health.json.mode, "memory_sandbox");

    const init = await requestJson("/api/init");
    assert.equal(init.status, 200);
    assert.equal(init.json.settings.siteName, "dentalfy");
    assert.equal("adminRecoveryCode" in init.json.settings, false);
    assert.equal("adminRecoveryCodeHash" in init.json.settings, false);
  });

  it("2. Password hashing uses scrypt salts & NoSQL operator guard blocks injection", () => {
    const hash1 = hashPassword("SecretPass123!");
    const hash2 = hashPassword("SecretPass123!");
    assert.notEqual(hash1, hash2);
    assert.equal(verifyPassword("SecretPass123!", hash1), true);
    assert.equal(verifyPassword("WrongPass", hash1), false);
    assert.equal(containsMongoOperators({ email: { $ne: null } }), true);
    assert.equal(containsMongoOperators({ email: "user@dentalfy.ir" }), false);
  });

  it("3. Unauthenticated access to private/admin endpoints fails closed with 401", async () => {
    const u = await requestJson("/api/users");
    assert.equal(u.status, 401);

    const exp = await requestJson("/api/system/export");
    assert.equal(exp.status, 401);

    const logs = await requestJson("/api/audit-logs");
    assert.equal(logs.status, 401);

    const reqs = await requestJson("/api/requests/list");
    assert.equal(reqs.status, 401);

    const nosql = await requestJson("/api/auth/login", {
      method: "POST",
      body: { email: { $gt: "" }, password: "x" },
    });
    assert.equal(nosql.status, 400);
  });

  it("4. Admin login sets HttpOnly session cookie, /api/auth/me works, and logout revokes tokenVersion", async () => {
    const bad = await requestJson("/api/auth/login", {
      method: "POST",
      body: { email: "dentalfyweb@gmail.com", password: "wrong-password" },
    });
    assert.equal(bad.status, 401);

    const login = await requestJson("/api/auth/login", {
      method: "POST",
      body: { email: "dentalfyweb@gmail.com", password: "rmo2026" },
    });
    assert.equal(login.status, 200);
    assert.equal(login.json.success, true);
    assert.ok(login.json.token);
    const setCookie = login.headers.get("set-cookie") || "";
    assert.match(setCookie, /dentalfy_sid=/);
    assert.match(setCookie, /HttpOnly/i);

    const oldToken = login.json.token;

    const me = await requestJson("/api/auth/me", {
      headers: { Authorization: `Bearer ${oldToken}` },
    });
    assert.equal(me.status, 200);
    assert.equal(me.json.user.role, "admin");

    const logout = await requestJson("/api/auth/logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${oldToken}` },
    });
    assert.equal(logout.status, 200);

    // Reusing revoked token must fail closed with 401
    const meAfterLogout = await requestJson("/api/auth/me", {
      headers: { Authorization: `Bearer ${oldToken}` },
    });
    assert.equal(meAfterLogout.status, 401);

    // Re-login as admin for remaining tests
    const relogin = await requestJson("/api/auth/login", {
      method: "POST",
      body: { email: "dentalfyweb@gmail.com", password: "rmo2026" },
    });
    assert.equal(relogin.status, 200);
    adminToken = relogin.json.token;
  });

  it("5. OTP hardening rejects '1234' backdoor and registers student with real 6-digit OTP", async () => {
    const email = "student.audit@dentalfy.ir";
    const sendOtp = await requestJson("/api/auth/send-otp", {
      method: "POST",
      body: { email },
    });
    assert.equal(sendOtp.status, 200);
    assert.match(String(sendOtp.json.code), /^\d{6}$/);

    const backdoorAttempt = await requestJson("/api/auth/register-student", {
      method: "POST",
      body: {
        name: "دانشجوی تست",
        email,
        password: "Password123",
        phoneNumber: "09120000000",
        gender: "male",
        otpCode: "1234",
      },
    });
    assert.equal(backdoorAttempt.status, 400);

    const shortPwd = await requestJson("/api/auth/register-student", {
      method: "POST",
      body: {
        name: "دانشجوی تست",
        email,
        password: "123",
        phoneNumber: "09120000000",
        gender: "male",
        otpCode: sendOtp.json.code,
      },
    });
    assert.equal(shortPwd.status, 400);

    const reg = await requestJson("/api/auth/register-student", {
      method: "POST",
      body: {
        name: "دانشجوی تست",
        email,
        password: "Password123",
        phoneNumber: "09120000000",
        gender: "male",
        otpCode: sendOtp.json.code,
      },
    });
    assert.equal(reg.status, 200);
    assert.equal(reg.json.user.role, "student");
    studentToken = reg.json.token;
  });

  it("6. RBAC, ownership, status coercion & granular editor permissions work end-to-end", async () => {
    const stuCreate = await requestJson("/api/posts/create", {
      method: "POST",
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { title: "تلاش غیرمجاز دانشجو", content: [{ id: "1", type: "text", value: "test" }] },
    });
    assert.equal(stuCreate.status, 403);

    const a1Login = await requestJson("/api/auth/login", {
      method: "POST",
      body: { email: "karimi@dentalfy.local", password: "author2026" },
    });
    assert.equal(a1Login.status, 200);
    author1Token = a1Login.json.token;

    const a2Login = await requestJson("/api/auth/login", {
      method: "POST",
      body: { email: "rad@dentalfy.local", password: "author2026" },
    });
    assert.equal(a2Login.status, 200);
    author2Token = a2Login.json.token;

    // Author requesting status=published must be coerced to pending
    const authorPost = await requestJson("/api/posts/create", {
      method: "POST",
      headers: { Authorization: `Bearer ${author1Token}` },
      body: {
        title: "مقاله تخصصی ادهزیو نسل هشتم",
        summary: "بررسی باندینگ جهانی در دندانپزشکی ترمیمی",
        status: "published",
        content: [{ id: "b1", type: "text", value: "متن علمی مقاله" }],
        references: [{ title: "Adhesive Dentistry Guidelines", authors: "Van Meerbeek B", year: "2023" }],
      },
    });
    assert.equal(authorPost.status, 200);
    assert.equal(authorPost.json.post.status, "pending");
    createdPostId = authorPost.json.post._id;

    // Author 2 cannot delete Author 1's post
    const crossDelete = await requestJson(`/api/posts/${createdPostId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${author2Token}` },
    });
    assert.equal(crossDelete.status, 403);

    // Admin grants editor role + posts:publish permission to Author 2
    const grantEditor = await requestJson(`/api/users/${a2Login.json.user.id}/role`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        role: "editor",
        permissions: ["posts:publish", "posts:edit_all", "comments:manage"],
      },
    });
    assert.equal(grantEditor.status, 200);

    // Re-login Author 2 (since role update bumps tokenVersion)
    const edLogin = await requestJson("/api/auth/login", {
      method: "POST",
      body: { email: "rad@dentalfy.local", password: "author2026" },
    });
    assert.equal(edLogin.status, 200);
    assert.equal(edLogin.json.user.role, "editor");
    editorToken = edLogin.json.token;

    // Editor approves the pending post
    const approve = await requestJson("/api/posts/action", {
      method: "POST",
      headers: { Authorization: `Bearer ${editorToken}` },
      body: { postId: createdPostId, action: "approve" },
    });
    assert.equal(approve.status, 200);

    // Editor still cannot access admin-only /api/system/export
    const edExport = await requestJson("/api/system/export", {
      headers: { Authorization: `Bearer ${editorToken}` },
    });
    assert.equal(edExport.status, 403);
  });

  it("7. Server-side quiz grading masks answers from students and persists attempts", async () => {
    const quizRes = await requestJson("/api/courses/mem-course-1/quiz", {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(quizRes.status, 200);
    assert.ok(Array.isArray(quizRes.json.questions));
    assert.equal("correctAnswerIndex" in quizRes.json.questions[0], false);

    const submit = await requestJson("/api/courses/mem-course-1/quiz/submit", {
      method: "POST",
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { answers: [0, 1] },
    });
    assert.equal(submit.status, 200);
    assert.equal(submit.json.score, 100);
    assert.equal(submit.json.passed, true);
    assert.deepEqual(submit.json.results, [true, true]);

    const attempts = await requestJson("/api/courses/mem-course-1/quiz/attempts", {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(attempts.status, 200);
    assert.equal(attempts.json.length, 1);
    assert.equal(attempts.json[0].score, 100);
  });

  it("8. Upload magic-byte validation rejects disguised SVG/HTML and comment rejects spoofed role", async () => {
    const fakePng = `data:image/png;base64,${Buffer.from("<svg onload=alert(1)></svg>").toString("base64")}`;
    assert.equal(validateBase64Upload(fakePng).ok, false);

    const badUpload = await requestJson("/api/media/upload", {
      method: "POST",
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { file: fakePng },
    });
    assert.equal(badUpload.status, 400);

    // Valid 1x1 PNG header
    const validPng =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
    const okUpload = await requestJson("/api/media/upload", {
      method: "POST",
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { file: validPng },
    });
    assert.equal(okUpload.status, 200);

    // Spoofed admin role in comment body must be overridden by verified session role
    const cmt = await requestJson("/api/posts/mem-post-1/comments", {
      method: "POST",
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { text: "سوال بالینی دانشجو", role: "admin" },
    });
    assert.equal(cmt.status, 200);
    assert.equal(cmt.json.comment.role, "student");
  });

  it("9. Phase 10 Automation API enforces token auth, pending/draft status, idempotency, deduplication & revocation", async () => {
    const tokRes = await requestJson("/api/automation/tokens", {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { name: "Cloudflare Research Pipeline" },
    });
    assert.equal(tokRes.status, 201);
    assert.match(tokRes.json.token, /^dfy_live_/);
    createdAutomationToken = tokRes.json.token;
    createdAutomationTokenId = tokRes.json.tokenRecord._id;

    // Cannot publish directly
    const pubReject = await requestJson("/api/automation/posts", {
      method: "POST",
      headers: { Authorization: `Bearer ${createdAutomationToken}` },
      body: {
        title: "مقاله اتوماتیک درمان ریشه دیجیتال",
        status: "published",
        content: [{ type: "text", value: "محتوای علمی" }],
      },
    });
    assert.equal(pubReject.status, 400);

    // Valid pending post with Idempotency-Key
    const postCreate = await requestJson("/api/automation/posts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${createdAutomationToken}`,
        "Idempotency-Key": "cf-worker-run-2026-01",
      },
      body: {
        title: "کاربرد لیزر دایود در جراحی بافت نرم لثه",
        summary: "بررسی پارامترهای لیزر دایود و مزایای هموستاز بالینی",
        category: "جراحی لثه و افزایشی طول تاج",
        status: "pending",
        tags: ["لیزر", "پریودنتیکس"],
        references: [
          {
            title: "Diode Laser Applications in Periodontal Surgery",
            authors: "Aoki A, Mizutani K",
            year: "2024",
            source: "Journal of Periodontology",
            url: "https://pubmed.ncbi.nlm.nih.gov/example",
          },
        ],
        content: [
          { type: "heading", value: { text: "مکانیسم اثر لیزر دایود", level: "h2" } },
          { type: "text", value: "طول موج ۸۱۰ تا ۹۸۰ نانومتر جذب بالایی در هموگلوبین و ملانین دارد." },
        ],
      },
    });
    assert.equal(postCreate.status, 201);
    assert.equal(postCreate.json.post.status, "pending");
    assert.equal(postCreate.json.post.isAiGenerated, true);

    // Idempotency replay returns 200 with idempotentReplay: true
    const replay = await requestJson("/api/automation/posts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${createdAutomationToken}`,
        "Idempotency-Key": "cf-worker-run-2026-01",
      },
      body: {
        title: "کاربرد لیزر دایود در جراحی بافت نرم لثه",
        status: "pending",
        content: [{ type: "text", value: "duplicate" }],
      },
    });
    assert.equal(replay.status, 200);
    assert.equal(replay.json.idempotentReplay, true);

    // Near-duplicate title without idempotency key returns 409 Conflict
    const dup = await requestJson("/api/automation/posts", {
      method: "POST",
      headers: { Authorization: `Bearer ${createdAutomationToken}` },
      body: {
        title: "کاربرد لیزر دایود در جراحی بافت نرم لثه!",
        status: "pending",
        content: [{ type: "text", value: "near duplicate test" }],
      },
    });
    assert.equal(dup.status, 409);

    // Revoke token and verify rejection
    const revoke = await requestJson(`/api/automation/tokens/${createdAutomationTokenId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(revoke.status, 200);

    const revokedUse = await requestJson("/api/automation/posts", {
      method: "POST",
      headers: { Authorization: `Bearer ${createdAutomationToken}` },
      body: {
        title: "مقاله جدید پس از ابطال توکن",
        status: "pending",
        content: [{ type: "text", value: "should fail" }],
      },
    });
    assert.equal(revokedUse.status, 401);
  });

  it("10. Technical SEO endpoints (/robots.txt, /sitemap.xml, /rss.xml) and slug post lookup work on https://dentalfy.ir", async () => {
    const robots = await requestJson("/robots.txt");
    assert.equal(robots.status, 200);
    assert.match(robots.text, /Sitemap: https:\/\/dentalfy\.ir\/sitemap\.xml/);
    assert.match(robots.text, /Disallow: \/panel/);

    const sitemap = await requestJson("/sitemap.xml");
    assert.equal(sitemap.status, 200);
    assert.match(sitemap.text, /https:\/\/dentalfy\.ir\/blog\//);
    assert.match(sitemap.text, /https:\/\/dentalfy\.ir\/courses\//);

    const rss = await requestJson("/rss.xml");
    assert.equal(rss.status, 200);
    assert.match(rss.text, /<rss version="2\.0">/);
    assert.match(rss.text, /https:\/\/dentalfy\.ir\/blog\//);

    // Look up published post by slug
    const byId = await requestJson(`/api/posts/${createdPostId}`);
    assert.equal(byId.status, 200);
    const bySlug = await requestJson(`/api/posts/${encodeURIComponent(byId.json.slug)}`);
    assert.equal(bySlug.status, 200);
    assert.equal(bySlug.json._id, createdPostId);
  });

  it("11. Editorial workflow (draft -> pending -> request_revision -> approve_only -> publish -> unpublish) and 409 optimistic locking", async () => {
    // Author creates a draft
    const draftRes = await requestJson("/api/posts/create", {
      method: "POST",
      headers: { Authorization: `Bearer ${author1Token}` },
      body: {
        title: "مقاله تکنیک ایزولاسیون رابردم در دندان‌های خلفی",
        status: "draft",
        content: [{ id: "d1", type: "text", value: "نسخه اولیه پیش‌نویس" }],
      },
    });
    assert.equal(draftRes.status, 200);
    assert.equal(draftRes.json.post.status, "draft");
    const draftId = draftRes.json.post._id;
    const firstUpdatedAt = draftRes.json.post.updatedAt;

    // Wait briefly or simulate stale timestamp to trigger 409 conflict after an update
    const autoUpdate = await requestJson("/api/posts/update", {
      method: "POST",
      headers: { Authorization: `Bearer ${author1Token}` },
      body: {
        postId: draftId,
        title: "مقاله تکنیک ایزولاسیون رابردم در دندان‌های خلفی",
        status: "pending",
        isAutosave: false,
        content: [{ id: "d1", type: "text", value: "نسخه تکمیل‌شده جهت داوری" }],
      },
    });
    assert.equal(autoUpdate.status, 200);
    assert.equal(autoUpdate.json.post.status, "pending");

    // Sending stale expectedUpdatedAt (offset by 60s) must return 409 Conflict
    const staleDate = new Date(new Date(firstUpdatedAt).getTime() - 60000).toISOString();
    const conflictRes = await requestJson("/api/posts/update", {
      method: "POST",
      headers: { Authorization: `Bearer ${author1Token}` },
      body: {
        postId: draftId,
        title: "مقاله تکنیک ایزولاسیون رابردم در دندان‌های خلفی",
        status: "draft",
        expectedUpdatedAt: staleDate,
        content: [{ id: "d1", type: "text", value: "نسخه قدیمی" }],
      },
    });
    assert.equal(conflictRes.status, 409);
    assert.equal(conflictRes.json.conflict, true);

    // Editor requests revision with feedback note -> creates author notification
    const revRes = await requestJson("/api/posts/action", {
      method: "POST",
      headers: { Authorization: `Bearer ${editorToken}` },
      body: {
        postId: draftId,
        action: "request_revision",
        reason: "لطفاً رفرنس پروتکل کلمپ را اضافه کنید",
      },
    });
    assert.equal(revRes.status, 200);
    assert.equal(revRes.json.status, "revision_required");

    const authorNotifs = await requestJson("/api/notifications", {
      headers: { Authorization: `Bearer ${author1Token}` },
    });
    assert.equal(authorNotifs.status, 200);
    assert.ok(authorNotifs.json.some((n: any) => String(n.content || "").includes("کلمپ")));

    // Approve only -> Publish -> Unpublish
    const appOnly = await requestJson("/api/posts/action", {
      method: "POST",
      headers: { Authorization: `Bearer ${editorToken}` },
      body: { postId: draftId, action: "approve_only" },
    });
    assert.equal(appOnly.status, 200);
    assert.equal(appOnly.json.status, "approved");

    const pub = await requestJson("/api/posts/action", {
      method: "POST",
      headers: { Authorization: `Bearer ${editorToken}` },
      body: { postId: draftId, action: "publish" },
    });
    assert.equal(pub.status, 200);
    assert.equal(pub.json.status, "published");

    const unpub = await requestJson("/api/posts/action", {
      method: "POST",
      headers: { Authorization: `Bearer ${editorToken}` },
      body: { postId: draftId, action: "unpublish" },
    });
    assert.equal(unpub.status, 200);
    assert.equal(unpub.json.status, "draft");
  });

  it("12. Course draft visibility hides from students, /api/courses/:id & /enroll work", async () => {
    const draftCourseRes = await requestJson("/api/courses/create", {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        title: "دوره پیش‌نویس ایمپلنت دیجیتال",
        description: "در حال آماده سازی",
        status: "draft",
        visibility: "students_only",
        objectives: ["آشنایی با گاید جراحی"],
      },
    });
    assert.equal(draftCourseRes.status, 200);
    const draftCourseId = draftCourseRes.json.course._id;

    // Student list should NOT contain draft course
    const stuCourses = await requestJson("/api/courses", {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(stuCourses.status, 200);
    assert.equal(stuCourses.json.some((c: any) => c._id === draftCourseId), false);

    // Student detail GET on draft course returns 404
    const stuDraftDetail = await requestJson(`/api/courses/${draftCourseId}`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(stuDraftDetail.status, 404);

    // Enroll and unenroll on published mem-course-1
    const enrollRes = await requestJson("/api/courses/mem-course-1/enroll", {
      method: "POST",
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { action: "enroll" },
    });
    assert.equal(enrollRes.status, 200);
    assert.equal(enrollRes.json.isEnrolled, true);
    assert.ok(enrollRes.json.enrollmentCount >= 1);

    const detailRes = await requestJson("/api/courses/mem-course-1", {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.json.isEnrolled, true);

    const unenrollRes = await requestJson("/api/courses/mem-course-1/enroll", {
      method: "POST",
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { action: "unenroll" },
    });
    assert.equal(unenrollRes.status, 200);
    assert.equal(unenrollRes.json.isEnrolled, false);
  });

  it("13. Quiz explanations strip/return, isAvailable guard & /quiz/stats analytics", async () => {
    // Save quiz with explanation + isAvailable=true on mem-course-2
    const saveQuiz = await requestJson("/api/courses/mem-course-2/quiz/manual", {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        title: "آزمون اندو پیشرفته",
        isAvailable: true,
        passingPercentage: 50,
        questions: [
          {
            questionText: "بهترین محلول شستشوی کانال ریشه چیست؟",
            options: ["هیپوکلریت سدیم", "آب مقطر", "الکل", "بتادین"],
            correctAnswerIndex: 0,
            explanation: "هیپوکلریت سدیم خاصیت حل‌کنندگی بافت نکروتیک و ضدعفونی قوی دارد.",
          },
        ],
      },
    });
    assert.equal(saveQuiz.status, 200);

    // Student GET strips explanation and correctAnswerIndex
    const getStuQuiz = await requestJson("/api/courses/mem-course-2/quiz", {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(getStuQuiz.status, 200);
    assert.equal("explanation" in getStuQuiz.json.questions[0], false);
    assert.equal("correctAnswerIndex" in getStuQuiz.json.questions[0], false);

    // Student submit returns explanations & correctAnswers
    const submitQuiz = await requestJson("/api/courses/mem-course-2/quiz/submit", {
      method: "POST",
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { answers: [0] },
    });
    assert.equal(submitQuiz.status, 200);
    assert.equal(submitQuiz.json.score, 100);
    assert.match(submitQuiz.json.explanations[0], /هیپوکلریت سدیم/);
    assert.deepEqual(submitQuiz.json.correctAnswers, [0]);

    // Admin checks quiz stats
    const statsRes = await requestJson("/api/courses/mem-course-2/quiz/stats", {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(statsRes.status, 200);
    assert.ok(statsRes.json.totalAttempts >= 1);
    assert.equal(statsRes.json.passRate, 100);

    // Set isAvailable=false -> Student GET returns null & POST submit returns 403
    await requestJson("/api/courses/mem-course-2/quiz/manual", {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        title: "آزمون اندو پیشرفته",
        isAvailable: false,
        passingPercentage: 50,
        questions: [
          {
            questionText: "بهترین محلول شستشوی کانال ریشه چیست؟",
            options: ["هیپوکلریت سدیم", "آب مقطر", "الکل", "بتادین"],
            correctAnswerIndex: 0,
            explanation: "توضیح",
          },
        ],
      },
    });
    const hiddenQuiz = await requestJson("/api/courses/mem-course-2/quiz", {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(hiddenQuiz.status, 200);
    assert.equal(hiddenQuiz.json, null);

    const blockedSubmit = await requestJson("/api/courses/mem-course-2/quiz/submit", {
      method: "POST",
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { answers: [0] },
    });
    assert.equal(blockedSubmit.status, 403);
  });

  it("14. Last-admin protection prevents demoting sole active admin & /api/users/:id/activity works", async () => {
    const usersRes = await requestJson("/api/users", {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(usersRes.status, 200);
    const soleAdmin = usersRes.json.find((u: any) => u.role === "admin");
    assert.ok(soleAdmin);

    const demoteAttempt = await requestJson(`/api/users/${soleAdmin.id}/role`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { role: "editor", permissions: [] },
    });
    assert.equal(demoteAttempt.status, 400);

    const studentUser = usersRes.json.find((u: any) => u.role === "student");
    const actRes = await requestJson(`/api/users/${studentUser.id}/activity`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(actRes.status, 200);
    assert.ok(actRes.json.quizAttemptsCount >= 1);
  });

  it("15. Media library listing & deletion RBAC + analytics & email-status endpoints", async () => {
    const validPng =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
    const uploadRes = await requestJson("/api/media/upload", {
      method: "POST",
      headers: { Authorization: `Bearer ${author1Token}` },
      body: { title: "تصویر آزمایشی نویسنده", file: validPng },
    });
    assert.equal(uploadRes.status, 200);
    const assetId = uploadRes.json.asset._id;

    // Student cannot list full media library (403), Author can (200)
    const stuMedia = await requestJson("/api/media/list", {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(stuMedia.status, 403);

    const authMedia = await requestJson("/api/media/list", {
      headers: { Authorization: `Bearer ${author1Token}` },
    });
    assert.equal(authMedia.status, 200);
    assert.ok(authMedia.json.some((m: any) => m._id === assetId));

    // Editor without settings/courses manage cannot delete Author1's media (403)
    const crossDel = await requestJson(`/api/media/${assetId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${editorToken}` },
    });
    assert.equal(crossDel.status, 403);

    // Owner deletes their own media (200)
    const ownDel = await requestJson(`/api/media/${assetId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${author1Token}` },
    });
    assert.equal(ownDel.status, 200);

    // Analytics & email-status
    const analyticsRes = await requestJson("/api/analytics", {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(analyticsRes.status, 200);
    assert.ok(analyticsRes.json.counters.totalStudents >= 1);
    assert.ok("postStatusCounts" in analyticsRes.json);

    const emailStatusAdmin = await requestJson("/api/settings/email-status", {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(emailStatusAdmin.status, 200);
    assert.equal("emailConfigured" in emailStatusAdmin.json, true);

    const emailStatusAuthor = await requestJson("/api/settings/email-status", {
      headers: { Authorization: `Bearer ${author1Token}` },
    });
    assert.equal(emailStatusAuthor.status, 403);
  });
});

