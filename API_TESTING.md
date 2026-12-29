# API_TESTING.md — Verification & Test Guide

## Automated Test Suite (`node:test` + `supertest`)

Run from the repository root:

```bash
cd backend
npm test
```

### Executed Tests — ALL PASSED (18/18, Live MongoDB Atlas Verified 2026-12-29)
- **Passed (18/18, `0` failed, `28.9s`):**
  1–12. All unit, security, CORS (`403`), malformed JSON (`400`), tampered cookie (`401`), AES-256-GCM encryption/tamper test, Gemma 4 allowlist, `503 AI_UNAVAILABLE`, Zod AI schema, magic-byte image signature, bcrypt, geolocation/boundary, and Dijkstra unit tests.
  13–18. **Full Live MongoDB Atlas Integration Flow** (`tests/api.test.js`):
     - College Management creation, Student registration, Staff provisioning.
     - **AES-256-GCM encrypted `HttpOnly` cookie** set on register/login, hides plaintext JWT, authenticates `/api/v1/auth/me`.
     - Cross-college tenant isolation (`College B` blocked with `403` from `College A`'s report).
     - Multipart JPEG upload + pathway verification blocking route + Dijkstra rejecting blocked route.
     - Staff blocked from self-approving `completed` (`403`) + `awaiting_verification` → management approval resolving report & reopening pathway.
     - Automatic cleanup left **only** seeded `Parul University, Vadodara (PU-VAD)` in MongoDB Atlas.

### Still Pending
- **Live Google Gemma 4 Inference Test:** `GEMMA_API_KEY` is **verified valid** on Google's official API and confirms access to both `models/gemma-4-26b-a4b-it` (**Gemma 4 26B A4B IT**) and `models/gemma-4-31b-it` (**Gemma 4 31B IT**). During testing on 2026-12-29, both returned Google's temporary `503 UNAVAILABLE` ("experiencing high demand"). Our backend handled this cleanly without switching models or fabricating output. Re-run `scratch/test_gemma4_live.mjs` (or `POST /api/v1/ai/analyze/:reportId`) once the demand spike clears to confirm full structured JSON output.
