# SECURITY.md — RampRadar Security & Privacy Architecture

## 1. AI Model & Credential Security
- **Strict Gemma 4 ONLY Allowlist:** Enforced in code inside `backend/src/config/env.js` and `backend/src/modules/ai/gemma.service.js`. Any model ID other than verified `gemma-4-31b-it` or `gemma-4-26b-a4b-it` throws immediately.
- **Zero Alternatives / No Fallbacks:** On API error or missing key, the server returns `503 AI_UNAVAILABLE` and preserves the report for manual review.
- **Backend-Only API Key:** `GEMMA_API_KEY` lives exclusively in `backend/.env` (gitignored). Zero AI keys or SDKs exist in `frontend/`.
- **Safe Logging:** `safeLogger.js` redacts passwords, tokens, authorization headers, and API keys.

## 2. Authentication, Encrypted Cookies & Authorization
- Passwords hashed using `bcryptjs` (12 salt rounds). Plaintext passwords are never stored or returned.
- Short-lived JWT access tokens (`15m`) + rotating SHA-256-hashed refresh tokens (`7d`).
- **AES-256-GCM Encrypted HttpOnly Cookies:** Both `rr_access_token` and `rr_refresh_token` cookies are encrypted using `COOKIE_ENCRYPTION_KEY` (32 bytes, unique 96-bit random IV + 128-bit auth tag). Even raw cookie contents cannot be decoded or tampered with without failing authentication immediately.
- Cookies set `HttpOnly: true`, `SameSite: lax` (`strict` in production), and `Secure: true` in production.
- `frontend/src/services/apiClient.js` relies on encrypted cookies (`credentials: 'include'`) and does **not** store JWTs in `localStorage`.
- `requireAuth` loads the live database account and rejects `inactive`/`suspended` accounts.
- `requireRole` enforces least-privilege access across all 4 roles.
- `assertCollegeAccess` / `resolveCollegeScope` enforce strict multi-college tenant isolation (`collegeId`).
- Public registration is locked strictly to the `student` role.
- Maintenance staff cannot self-approve completion (`403` on `completed`).

## 3. Input, Injection & Upload Security
- **Schema Validation:** `zod` validates request bodies on auth, users, colleges, campus, reports, navigation, maintenance, and settings.
- **NoSQL Injection Protection:** `sanitizeRequest` recursively strips `$` operators, `.` paths, `__proto__`, and `constructor` keys from all untrusted `req.body`/`req.query`/`req.params` inputs, paired with `zod` schema validation and `mongoose.set('strictQuery', true)`.
- **File Upload Protection:** `multer@2.x` in-memory limits + MIME allowlist + real **magic-byte signature inspection** (JPEG/PNG/WebP) + random UUID storage filenames + path-traversal guards + `X-Content-Type-Options: nosniff` on served uploads.
- **HTTP Hardening:** `helmet`, strict CORS origin allowlist, `express-rate-limit` (global, auth, and AI routes), and `1mb` JSON body limits.

## 4. Privacy
- Location is requested only during barrier reporting with user permission (no continuous tracking).
- Other students' personal emails, reporter IDs, and precise unverified coordinates are stripped from `public_verified` report views.
- Password reset endpoint returns a generic response to prevent email enumeration.

## 5. Known Production Hardening Items (Before Public Launch)
- Configure HTTPS termination and `NODE_ENV=production` with strong 32+ byte `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`.
- Replace local `backend/uploads/` storage with cloud object storage (e.g., S3 / Cloudinary / Supabase Storage) so uploads persist across container restarts.
- Connect an SMTP/transactional email provider for password reset & email verification delivery.
- Review `npm audit` output (noted 3 transitive/dev advisories during install) prior to final deployment.
