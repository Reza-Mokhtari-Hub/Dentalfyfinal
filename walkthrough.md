# Security Summary

Dentalfy (`https://dentalfy.ir`) underwent a comprehensive full-stack security, architecture, functional, UI/UX, SEO, and AI-automation-readiness hardening pass across backend (`server.ts`, `src/server/*`, `src/db/*`), shared sanitization (`src/utils/safety.ts`), and frontend (`index.html`, `src/App.tsx`, `src/components/*`).

## Key Security Controls Implemented

1. **Cryptographic Session Authentication & Revocation (`src/server/security.ts`, `src/server/context.ts`, `src/server/routesAuth.ts`):**
   - Replaced client-trusted `localStorage` identity with HMAC-SHA256 signed session tokens (`dentalfy_sid` `HttpOnly` cookie + optional Bearer header) validated against per-user `tokenVersion`.
   - `POST /api/auth/logout` and password/role changes increment `tokenVersion`, immediately revoking prior tokens.
   - Removed all session persistence and sensitive fields from `localStorage`.

2. **Password Hashing, OTP & Recovery Hardening (`src/server/security.ts`, `src/server/routesAuth.ts`):**
   - Passwords hashed with per-user 16-byte random salt using `crypto.scryptSync` (`scrypt$<salt>$<hash>`) and verified via `crypto.timingSafeEqual`, with transparent upgrade of legacy plaintext records upon login.
   - Removed the hardcoded `"1234"` OTP backdoor; OTP verification now generates a 6-digit `crypto.randomInt(100000, 999999)`, stores SHA-256 digests with a 5-minute TTL and 5-attempt lockout, and never echoes plaintext OTPs in `NODE_ENV=production`.
   - Replaced destructive forgot-password overwrite with single-use hashed 15-minute reset tokens (`?resetToken=...`), and gated admin emergency recovery strictly behind `ADMIN_RECOVERY_CODE` / hashed `adminRecoveryCodeHash` (no hardcoded recovery default).

3. **Fail-Closed RBAC, Ownership Enforcement & Secret Scrubbing (`src/server/routesAuth.ts`, `src/server/routesContent.ts`, `src/server/routesEducation.ts`, `src/server/routesAdmin.ts`):**
   - Added fail-closed `requireAuth`, `requireRole`, and granular `requirePermission` guards across all administrative, user, audit-log, export, moderation, course, and quiz-authoring endpoints.
   - Enforced post ownership checks on edits/deletes (`owner || posts:edit_all / posts:delete`), coerced author-submitted `published` posts to `pending`, derived comment/review/QnA `role` exclusively from `req.authUser`, and removed `adminRecoveryCode` / password hashes from `/api/init`, `/api/users`, `/api/requests/list`, and `/api/system/export`.

4. **Server-Side Quiz Integrity (`src/server/routesEducation.ts`, `src/components/StudentPanel.tsx`):**
   - `GET /api/courses/:courseId/quiz` strips `correctAnswerIndex` for public and student callers.
   - `POST /api/courses/:courseId/quiz/submit` grades answers authoritatively on the server and persists `QuizAttempt` records.

5. **XSS, HTML Block Sandboxing, Upload Magic Bytes & NoSQL Injection Defenses (`src/components/ClinicalHtmlRenderer.tsx`, `src/utils/safety.ts`, `src/server/security.ts`):**
   - Replaced unsandboxed `dangerouslySetInnerHTML` in `ClinicalHtmlRenderer` with an isolated `<iframe srcDoc>` using `sandbox="allow-scripts allow-popups allow-forms allow-modals"` (omitting `allow-same-origin`) paired with `DOMParser` tag/attribute sanitization.
   - Added `sanitizeUrl` / `sanitizeClientUrl` to block `javascript:`, `vbscript:`, and `data:text/html` links across posts, PDFs, embeds, and avatars.
   - Validated Base64 uploads via MIME allowlist, size limits, and binary magic-byte inspection (`PNG`, `JPEG`, `GIF`, `WEBP`, `PDF`, `MP4`, `WEBM`).
   - Added global `/api` middleware rejecting `$`-prefixed or dotted MongoDB operator keys (`400 Bad Request`).

6. **Fail-Loudly Database Policy & Phase 10 Automation API (`server.ts`, `src/server/routesAdmin.ts`):**
   - When `MONGODB_URI` is configured and unreachable, `/api/health` and `/api/*` fail loudly with HTTP `503` instead of falling back silently to `memoryDB`.
   - Added admin-managed scoped API tokens (`dfy_live_...`, hashed at rest, copy-once reveal, rotate, revoke) and `POST /api/automation/posts` enforcing `"pending" | "draft"` status only, `Idempotency-Key` replay protection, duplicate/near-duplicate `409 Conflict` detection, and audit logging.

---

## PoC Verification

### 1. Automated Integration & Security Test Suite (`npm test`)
Command: `npm test` (`tsx --test tests/*.test.ts`)
Observed Result: **10 / 10 passed (0 failed)** in `2661ms`:
- `1. /api/health & /api/init respond cleanly and scrub all secrets` — PASS
- `2. Password hashing uses scrypt salts & NoSQL operator guard blocks injection` — PASS
- `3. Unauthenticated access to private/admin endpoints fails closed with 401` — PASS
- `4. Admin login sets HttpOnly session cookie, /api/auth/me works, and logout revokes tokenVersion` — PASS
- `5. OTP hardening rejects '1234' backdoor and registers student with real 6-digit OTP` — PASS
- `6. RBAC, ownership, status coercion & granular editor permissions work end-to-end` — PASS
- `7. Server-side quiz grading masks answers from students and persists attempts` — PASS
- `8. Upload magic-byte validation rejects disguised SVG/HTML and comment rejects spoofed role` — PASS
- `9. Phase 10 Automation API enforces token auth, pending/draft status, idempotency, deduplication & revocation` — PASS
- `10. Technical SEO endpoints (/robots.txt, /sitemap.xml, /rss.xml) and slug post lookup work on https://dentalfy.ir` — PASS

### 2. Dependency Vulnerability Audit (`npm audit --json`)
Command: `npm i --package-lock-only && npm audit --json`
Observed Result: **239 packages audited, 0 vulnerabilities** (`info: 0, low: 0, moderate: 0, high: 0, critical: 0`).

### 3. TypeScript & Production Bundle Verification
- `npx tsc --noEmit` (`npm run lint`): **0 errors (exit code 0)**
- `npm run build` (`vite build && esbuild server.ts ... --outfile=api/server_bundle.cjs`): **Build succeeded**

### 4. Live HTTP PoCs

**A. Port 3000 (Container with configured `MONGODB_URI` unreachable from sandbox — Fail-Loudly Policy):**
- `GET http://127.0.0.1:3000/api/health` -> `HTTP 503` (`{"ok":false,"mode":"mongodb","dbConnected":false,"error":"Database unavailable"}`)
- `GET http://127.0.0.1:3000/api/init` -> `HTTP 503` (`{"success":false,"error":"پایگاه داده در دسترس نیست (Database connection offline)"}`)
- `GET http://127.0.0.1:3000/robots.txt`, `/sitemap.xml`, `/rss.xml`, `/blog/mem-post-1` -> `HTTP 200`

**B. Live Server Instance (`MONGODB_URI="" PORT=3005 APP_URL="https://dentalfy.ir" npx tsx server.ts`):**
- `GET /api/health` -> `HTTP 200` (`{"ok":true,"mode":"memory_sandbox","dbConnected":true}`)
- `GET /api/init` -> `{ dbStatus: 'in_memory_sandbox', siteName: 'dentalfy', hasRecoveryCode: false, hasHash: false }`
- Unauthenticated `GET /api/users` -> `401`, `GET /api/system/export` -> `401`, `GET /api/audit-logs` -> `401`
- `POST /api/auth/login` -> `Set-Cookie: dentalfy_sid=<REDACTED>; Path=/; HttpOnly; Max-Age=604800; SameSite=Lax`
- `GET /api/auth/me` (valid token) -> `200`; `POST /api/auth/logout` -> `200`; `GET /api/auth/me` (same token after logout) -> `401`
- Phase 10 `POST /api/automation/tokens` -> `tokenPrefix: dfy_live_Ytn60A-`; `POST /api/automation/posts` with `status: "published"` -> `400`; with `status: "pending"` + `Idempotency-Key: live-poc-1` -> `201`; replay -> `200` (`idempotentReplay: true`); near-duplicate title -> `409`; after `DELETE /api/automation/tokens/:id` -> `401`
- `GET /robots.txt` -> `200` (`Sitemap: https://dentalfy.ir/sitemap.xml`, `Disallow: /panel`); `GET /sitemap.xml` -> `200`; `GET /rss.xml` -> `200`; `GET /blog/mem-post-1` -> `200`
