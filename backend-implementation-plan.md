# backend-implementation-plan.md — RampRadar Backend & Database Plan

> **Status:** Implementation Started (Task 4)
> **Stack:** Node.js (ESM) + Express + MongoDB (Mongoose) + Official `@google/genai` (**Gemma 4 ONLY**)
> **Base API Prefix:** `/api/v1` (aligned with `architecture.md`)
> **Strict AI Policy:** Google DeepMind **Gemma 4 ONLY** (`gemma-4-31b-it` / `gemma-4-26b-a4b-it`). Zero prohibited models, zero fallbacks.

---

## 1. Backend Architecture

Layered modular architecture inside `backend/src/`:

```text
Request → Security Middleware (Helmet, CORS, Rate Limit, Size Limit)
        → Auth Middleware (requireAuth → requireRole → requireCollegeScope)
        → Validator Middleware (Zod schema checks + sanitization)
        → Route → Controller → Service → Mongoose Model → MongoDB
```

Every module separates:
- **Routes** (`*.routes.js`): URL paths + middleware chain only.
- **Controllers** (`*.controller.js`): Parse request, call service, return consistent JSON envelope.
- **Services** (`*.service.js`): Real business logic, state transitions, tenant checks, audit logging.
- **Validators** (`*.validator.js`): Strict Zod input validation.
- **Models** (`src/models/*.model.js`): MongoDB schemas, constraints, indexes.

### Consistent API Response Envelope
- Success: `{ "success": true, "message": "...", "data": ... }`
- Error: `{ "success": false, "error": { "code": "...", "message": "...", "details": ... } }`

---

## 2. Database Architecture (MongoDB — 10 Core Collections + Audit/Settings)

1. `users` — Accounts, bcrypt password hashes, 4 roles, college link, status, refresh token hash, password reset token hash.
2. `colleges` — Multi-college registry, boundary polygon/center, admin IDs, verification/approval status.
3. `buildings` — Campus buildings, code, coordinates, floors, accessibility flags.
4. `campus_locations` — Graph nodes (entrances, elevators, ramps, intersections, gates, QR checkpoints, coordinates, floor).
5. `campus_pathways` — Graph edges (start/end location IDs, distance, pathway type, slope, surface condition, width, accessibility status, obstruction status, active blocking report ID).
6. `reports` — Accessibility reports (reporter, college, image metadata, GPS + optional EXIF + confirmed coordinates, description, category, severity, verification status, maintenance status, status history).
7. `ai_analyses` — Strictly separated Gemma 4 prediction records (`model_name`, `model_version`, `detected_issue`, `confidence_score`, `severity_recommendation`, `explanation`, `observations`, `recommended_action`, `requires_human_verification: true`, `analysis_status`).
8. `maintenance_tasks` — Repair assignments linked to verified reports, staff ID, priority, notes, before/after image arrays, dates.
9. `notifications` — User-owned notifications for submission, AI completion, verification, rejection, assignment, progress, resolution.
10. `audit_logs` — Append-only tracking of security, role, verification, campus, and task actions.
11. `system_settings` — Platform Admin configurable settings (upload policy, AI disclaimer, feature flags).

---

## 3. User Roles and Permissions (RBAC)

| Role | Scope | Key Permissions |
| --- | --- | --- |
| `platform_admin` | Global | Manage/approve colleges, manage accounts & roles, platform analytics, audit logs, system settings, suspend accounts. |
| `college_management` | Single `college_id` | Manage own campus (buildings, locations, pathways), register maintenance staff, view college reports, verify/reject reports & AI findings, assign maintenance, approve fixes, college analytics. |
| `student` | Single `college_id` + own reports | Register, login, submit reports + photos + GPS, view AI predictions, track own reports, view verified barriers & accessible routes, receive notifications. |
| `maintenance_staff` | Single `college_id` + assigned tasks | View assigned tasks + linked report details, update status (`in_progress`, `blocked_needs_parts`, `awaiting_verification`), add notes, upload before/after photos. |

---

## 4. API Modules (14 Logical Modules)

1. `auth` — Register, login, logout, refresh, forgot-password, reset-password, me.
2. `users` — Profile view/update, role-scoped user listing, admin status/role updates, staff registration.
3. `colleges` — Public active list, college CRUD, approval/rejection.
4. `campus` — Buildings, campus locations (nodes), pathways (edges), Parul University pilot support.
5. `reports` — Create (multipart photo + GPS/EXIF + description), list/filter, detail, update, lifecycle status transitions.
6. `uploads` — Magic-byte validated image storage service (`backend/uploads/` locally, replaceable with cloud storage).
7. `ai` — **Single centralised `gemmaService`** using official `@google/genai` (**Gemma 4 ONLY**).
8. `geolocation` — Coordinate validation, optional EXIF GPS extraction (`exifr`), optional campus boundary check (Haversine/bounding box).
9. `navigation` — Graph-based **Dijkstra shortest accessible path** engine honoring verified barriers & temporary closures.
10. `maintenance` — Assign tasks, view assigned tasks, update progress, notes, before/after evidence, management approval/reopen.
11. `notifications` — Create & read user-owned notifications.
12. `analytics` — Real MongoDB aggregation queries for Platform Admin, College Management, Student, and Maintenance dashboards.
13. `audit` — Centralized audit log writer + scoped viewers.
14. `settings` — Platform Admin system configuration.

---

## 5. Data Flow & AI Integration Flow

```text
Student → POST /api/v1/reports (photo + description + GPS)
        → Multer memory buffer + magic-byte check + EXIF read + coordinate check
        → Save image & Report (`submitted`) + Audit log + Notification
        → Trigger POST /api/v1/ai/analyze/:reportId (or inline trigger)
        → Centralised gemmaService sends image bytes + text ONLY to Gemma 4
        → Validate JSON output with Zod → Save AIAnalysis (`requires_human_verification: true`)
        → If Gemma 4 unavailable/unconfigured → Mark `failed` / return 503 (NO fallback model!)
        → College Management reviews photo + text + Gemma 4 prediction → Verifies/Rejects
        → Verified blocking report marks CampusPathway `obstruction_status: blocked`
        → Navigation engine immediately avoids that pathway
        → Management assigns MaintenanceTask → Staff uploads proof → `awaiting_verification`
        → Management approves completion → Report `resolved` → Pathway reopened → Student notified
```

---

## 6. Campus Navigation Logic (Dijkstra Graph Engine)

- Nodes: `campus_locations` (entrances, elevators, ramp landings, intersections, gates, QR checkpoints).
- Edges: `campus_pathways` (`distance_meters`, `pathway_type`, `slope_info`, `surface_condition`, `width_meters`, `accessibility_status`, `obstruction_status`).
- When `wheelchair_accessible = true` (default accessible profile):
  - Rejects any edge where `pathway_type === 'stairs'` or `accessibility_status === 'inaccessible'` or `obstruction_status === 'blocked'` or `accessibility_status === 'closed'`.
  - Prefers wider, ramp/elevator-supported, smooth paved edges with gentle weighting penalties for `caution` or `poor` surfaces.
  - Returns honest `route_found: false` message if no verified accessible path connects origin and destination.

---

## 7. Security Strategy

- `bcrypt` (12 salt rounds) for password hashing; never expose hashes or reset/refresh tokens.
- Short-lived JWT access token (`15m`) + hashed rotating refresh token (`7d`).
- Strict RBAC + `college_id` tenant isolation enforced on every private route.
- `helmet`, allowlisted `cors`, `express-rate-limit`, JSON body limits, custom NoSQL `$`/`.` key sanitizer.
- Magic-byte verification for JPEG/PNG/WebP uploads + random UUID filenames + max size limit.
- `GEMMA_API_KEY` read solely from backend `.env`; code-level allowlist enforces `gemma-4-*` model names only.

---

## 8. Testing Strategy

- Automated test suite using Node's built-in `node:test` + `supertest`:
  - Unit tests: Geolocation/boundary checks, Dijkstra accessible routing, Gemma 4 JSON validator & model allowlist guard, magic-byte file validator.
  - Integration tests (real Express + MongoDB queries via `mongodb-memory-server` or `MONGODB_URI`): Auth, RBAC, multi-college isolation, report lifecycle, upload rejections, maintenance evidence/approval, notifications, analytics aggregations, audit logs.
  - Live Gemma 4 test: Runs ONLY when `GEMMA_API_KEY` is configured — otherwise explicitly reported as `SKIPPED` (never mocked as passing!).

---

## 9. Implementation Milestones

1. **M1:** Backend config, security middleware, utilities, env validator (`gemma-4-*` lock).
2. **M2:** 11 Mongoose models with strict validation, relationships, and indexes.
3. **M3:** Auth, RBAC, college isolation, audit log & notification helpers.
4. **M4:** Upload/EXIF/geolocation service + centralised Gemma 4 AI service.
5. **M5:** Campus management + Dijkstra accessible navigation engine.
6. **M6:** Reports, maintenance workflow, colleges, users, analytics, settings APIs.
7. **M7:** Comprehensive automated tests + live server verification.
8. **M8:** Complete documentation suite (`backend/README.md`, `database-schema.md`, `API_DOCUMENTATION.md`, `API_TESTING.md`, `SECURITY.md`, `.env.example`).
9. **M9:** Frontend API service layer (`src/services/*`) wired cleanly to `/api/v1`.
