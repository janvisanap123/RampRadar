# API_DOCUMENTATION.md — RampRadar REST API (`/api/v1`)

> Base URL (local dev): `http://localhost:5000/api/v1`
> All protected routes require `Authorization: Bearer <accessToken>` (or HttpOnly cookie `rr_access_token`).

## Standard Response Format

**Success:**
```json
{
  "success": true,
  "message": "Human-readable message",
  "data": {}
}
```

**Error:**
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Plain-English explanation"
  }
}
```

---

## Health
- `GET /health` *(Public)* — Returns server status, MongoDB state, `aiPolicy: "Gemma 4 ONLY"`, allowed models, and whether `GEMMA_API_KEY` is configured. Never exposes secrets.

## Authentication (`/auth`)
- `POST /auth/register` *(Public)* — Registers a **student** for an approved college. Body: `{ fullName, email, password, collegeId, department? }`.
- `POST /auth/login` *(Public)* — Returns `{ accessToken, refreshToken, user }`.
- `POST /auth/refresh` *(Public w/ refresh token)* — Issues a new rotating access/refresh pair.
- `POST /auth/forgot-password` *(Public)* — Records hashed reset token (generic response to prevent account enumeration; SMTP pending).
- `POST /auth/reset-password` *(Public w/ valid token)* — Resets password and revokes old refresh sessions.
- `POST /auth/logout` *(Authenticated)* — Revokes refresh token and clears cookies.
- `GET /auth/me` *(Authenticated)* — Returns current safe user profile.

## Users (`/users`)
- `GET /users/profile` *(Authenticated)*
- `PATCH /users/profile` *(Authenticated)* — Updates `fullName` / `department`.
- `GET /users` *(`platform_admin`, `college_management`)* — Scoped to own college for management.
- `POST /users` *(`platform_admin` any role; `college_management` `maintenance_staff` only)*.
- `PATCH /users/:id/status` *(`platform_admin`, `college_management`)* — Activate/suspend accounts (role changes restricted to Platform Admin).

## Colleges (`/colleges`)
- `GET /colleges/public` *(Public)* — Approved colleges list for student registration.
- `GET /colleges` *(`platform_admin`, `college_management`)*
- `POST /colleges` *(`platform_admin`)*
- `GET /colleges/:id` *(Authenticated, college-scoped)*
- `PATCH /colleges/:id` *(`platform_admin`, `college_management`)*
- `PATCH /colleges/:id/approval` *(`platform_admin`)* — Approve/reject/suspend college.

## Campus (`/campus`)
- `GET /campus/:collegeId` *(Authenticated, college-scoped)* — Full bundle: college, buildings, locations, pathways.
- `POST /campus/buildings` | `PATCH /campus/buildings/:id` *(`college_management`, `platform_admin`)*
- `POST /campus/locations` *(`college_management`, `platform_admin`)*
- `POST /campus/pathways` | `PATCH /campus/pathways/:id` *(`college_management`, `platform_admin`)*

## Reports (`/reports`)
- `POST /reports` *(`student`, `college_management`, `platform_admin`)* — `multipart/form-data` with optional `image` (JPEG/PNG/WebP, magic-byte checked), `title`, `description`, `issueCategory`, `severity`, `latitude`, `longitude`, `locationAccuracy`, `locationSource`, `manualOverride`, `locationText`, `buildingId`, `locationId`, `pathwayId`.
- `GET /reports` *(Authenticated, role & college-scoped)* — Supports filters: `verificationStatus`, `issueCategory`, `severity`, `scope=public_verified`.
- `GET /reports/:id` *(Owner student, assigned staff, college management, platform admin)*
- `PATCH /reports/:id` *(Owner student while unverified, management, platform admin)*
- `PATCH /reports/:id/status` *(`college_management`, `platform_admin`)* — Lifecycle transitions. Verifying with `blocksPathway: true` blocks linked `CampusPathway`; resolving reopens it.

## AI — Centralised Gemma 4 ONLY (`/ai`)
- `POST /ai/analyze/:reportId` *(`student` own, `college_management`, `platform_admin`)* — Sends report image + text strictly to Google DeepMind **Gemma 4**. Returns structured unverified draft or `503 AI_UNAVAILABLE` (zero fallback models).
- `GET /ai/analysis/:reportId` *(Role & college-scoped)* — Fetches latest stored `AIAnalysis`.

## Accessible Navigation (`/navigation`)
- `POST /navigation/route` *(Authenticated, college-scoped)* — Body: `{ startLocationId, endLocationId, wheelchairAccessible?, requireRampOrElevator? }`. Runs Dijkstra shortest accessible path, returning `primaryRoute`, optional `alternativeRoute`, ordered instructions, distance, travel time, and `knownObstacles`.
- `GET /navigation/locations/:collegeId` *(Authenticated, college-scoped)*
- `GET /navigation/obstacles/:collegeId` *(Authenticated, college-scoped)*

## Maintenance (`/maintenance`)
- `POST /maintenance/tasks` *(`college_management`, `platform_admin`)* — Assigns verified report to `maintenance_staff`.
- `GET /maintenance/tasks` *(Role & college-scoped — staff see assigned only)*.
- `GET /maintenance/tasks/:id` *(Assigned staff, college management, platform admin)*.
- `PATCH /maintenance/tasks/:id` — Staff update progress (`in_progress`, `blocked_needs_parts`, `awaiting_verification`) & add notes; cannot self-approve `completed`. Management approves (`resolved` + reopens pathway) or reopens.
- `POST /maintenance/tasks/:id/evidence` — `multipart/form-data` with `image` + `kind` (`before` | `after`).

## Notifications (`/notifications`)
- `GET /notifications` *(Authenticated — own only)*
- `PATCH /notifications/:id/read` *(Authenticated — own only)*

## Analytics, Audit & Settings
- `GET /analytics/platform` *(`platform_admin`)*
- `GET /analytics/college` *(`college_management`, `platform_admin`)*
- `GET /analytics/reports` *(Role-scoped)*
- `GET /analytics/maintenance` *(`maintenance_staff`, `college_management`, `platform_admin`)*
- `GET /audit-logs` *(`platform_admin`, `college_management`)*
- `GET /settings` | `PUT /settings` *(`platform_admin`)*
