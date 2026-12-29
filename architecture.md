# architecture.md — RampRadar Software Architecture Specification

> **Document Status:** Proposed Architecture — Documentation & Planning Only (Awaiting Janvi's Approval)
> **Project:** RampRadar — The AI Campus Accessibility Co-Pilot (Hackcember — *Best Use of Gemma 4* Track)
> **Last Updated:** 2026-12-29
> **Important Note:** No frontend, backend, database, or AI integration code has been written yet. Only `README.md`, `agent.md`, `architecture.md`, and `design.md` exist in this repository.

---

## Relationship to Existing Documentation

While inspecting the existing repository (`README.md` and `agent.md`), we preserved all core non-negotiables:

- **Mandatory Gemma 4 compliance:** Google DeepMind **Gemma 4** via the official Google API only, using **both image and text** inputs, with API keys strictly on the backend and no substitution with Gemini Flash, Gemini Pro, or Gemini Live.
- **Human-in-the-loop verification:** AI observations are **drafts**, never verified accessibility facts.
- **Incremental, beginner-friendly development:** No coding begins until architecture and design are approved.

**Approved Stage 1/2 Additions (2026-12-29):**
1. **Pilot Institution:** Parul University, Vadodara, Gujarat, India (multi-college SaaS architecture preserved). Unverified coordinates must never be presented as verified facts.
2. **Four distinct user roles** (`platform_admin`, `college_management`, `student`, `maintenance_staff`).
3. **MongoDB** documented as the proposed database (9 core collections + proposed `notifications` collection).
4. **Expanded report lifecycle** adding `assigned` and `awaiting_verification` before final `resolved` approval.
5. **Automatic GPS + optional EXIF metadata** capture fields in `reports`, with explicit user confirmation when values differ.
6. **Public website additions:** About, How It Works, Features, and Forgot Password (`POST /api/v1/auth/forgot-password`).
7. **Indoor positioning support:** Optional QR-code checkpoints and manual building/floor selection on `campus_nodes` (never claiming GPS works reliably indoors).
8. **Frontend Stack Approved:** React + Vite (JavaScript `.jsx`), `react-router-dom`, `lucide-react`, `leaflet` + `react-leaflet` (OpenStreetMap), `recharts`, and `exifr`.

---

## 1. Project Overview

### What RampRadar Does
**RampRadar** is a web-based campus accessibility management platform that turns everyday accessibility observations into structured, reviewable reports, actionable maintenance tasks, and verified accessible campus navigation.

### The Problem It Solves
Students with disabilities and mobility challenges face unexpected barriers on college campuses—blocked ramps, broken elevators, stairs without step-free access, narrow doorways, and unmarked construction detours. Existing reporting processes are slow and invisible, while static maps fail to reflect real-world conditions.

### Target Users
1. **Platform Admins** overseeing the RampRadar SaaS platform across colleges.
2. **College Management** (accessibility officers, deans, facilities managers) operating campus infrastructure, verification, and maintenance workflows.
3. **Students / Reporters** navigating campus and reporting visible barriers.
4. **Maintenance Staff** repairing verified issues and uploading proof of completion.

### Main Objectives
- Deliver authentic, backend-secured multimodal AI analysis using **Google DeepMind Gemma 4** (photo + text).
- Keep a strict boundary between **AI-generated draft observations** and **human-verified accessibility facts**.
- Connect reporting directly to maintenance resolution and verified accessible route guidance.
- Keep the system clean, modular, secure, WCAG 2.2 AA accessible, and understandable for a student developer.

---

## 2. User Roles and Responsibilities

Every authenticated user receives **one primary role** stored in the database and enforced by backend middleware (not just hidden in the UI).

| Role Key | Display Name | Scope of Access |
| --- | --- | --- |
| `platform_admin` | **Platform Admin** | Global (across all registered colleges) |
| `college_management` | **College Management** | Single assigned college (`college_id`) |
| `student` | **Student / Reporter** | Single college (`college_id`) + own submitted reports |
| `maintenance_staff` | **Maintenance Staff** | Single college (`college_id`) + assigned maintenance tasks |

### A. Platform Admin (`platform_admin`)
- Manage user accounts (create, activate, suspend, reset access).
- Manage role assignments and permissions.
- Manage college registrations (onboard new colleges, approve/suspend colleges, edit basic profiles).
- Monitor platform-wide activity logs and system health metrics.
- Configure global system settings (e.g., max upload size, allowed file types, feature toggles, AI analysis disclaimer text).
- **Security Note:** Does *not* secretly bypass audit logs—every administrative action is recorded.

### B. College Management (`college_management`)
- Manage campus profile and metadata for their own college.
- Manage **buildings**, **campus locations (nodes)**, and **accessible pathways (edges)**.
- View all accessibility reports submitted for their college.
- Review **Gemma 4 AI-generated draft findings** alongside the original student photo and text.
- Verify or reject reports (and link verified blocking barriers to the affected pathway edge).
- Create and assign **maintenance tasks** to Maintenance Staff with priority and due date.
- Review staff completion evidence and confirm final resolution (`resolved`), which reopens the pathway on the verified campus map.
- View college-level analytics (open vs. resolved issues, resolution times, barrier categories, hotspots by building).

### C. Student / Reporter (`student`)
- Register and log in to their college account.
- Submit accessibility problem reports by uploading a photo, writing a text description, and choosing a building/location.
- Review and edit the **Gemma 4 draft observation** before submitting.
- Track the live status of their own submitted reports (`pending_review` → `verified` → `assigned` / `in_progress` → `awaiting_verification` → `resolved` or `rejected`).
- Browse verified active campus barriers and view **verified accessible route guidance** between campus locations.
- **Note on privacy:** Students see their own full report details and public verified barrier notices, not other students' private contact details.

### D. Maintenance Staff (`maintenance_staff`)
- View **only the maintenance tasks assigned to them** (and relevant campus context).
- Inspect the barrier photo, location, verified summary, and management notes.
- Update task status (`assigned` → `in_progress` → `awaiting_verification`, or flag `blocked_needs_parts`).
- Upload completion evidence photos (e.g., photo of cleared ramp or repaired elevator).
- Add maintenance notes describing what was fixed.
- Submit completed work for **College Management** review (staff cannot silently self-close a campus pathway without verification, keeping the human-in-the-loop safety rule intact).

---

## 3. System Architecture

### Plain-English Mental Model
Think of RampRadar as four layers talking politely to one another:
1. **Frontend (the storefront):** What users see in their browser—dashboards, forms, maps, and accessible controls.
2. **Backend API (the manager):** Checks *who you are*, validates inputs, keeps secret API keys safe, runs route calculations, and talks to Gemma 4.
3. **Database & File Storage (the filing cabinet):** Stores structured records (MongoDB collections) and uploaded photos (secure file/object storage).
4. **Google Gemma 4 API (the specialist assistant):** Looks at a photo + text sent by the backend and returns a structured draft observation.

### Architecture Diagram (Mermaid)

```mermaid
flowchart TB
    subgraph Client["Frontend Layer (Browser - React Web App)"]
        UI_PA["Platform Admin Dashboard"]
        UI_CM["College Management Dashboard"]
        UI_ST["Student / Reporter Dashboard & Route Finder"]
        UI_MS["Maintenance Staff Dashboard"]
    end

    subgraph Backend["Backend Layer (REST API Server)"]
        GW["Express / FastAPI Router + Security Middleware"]
        AUTH["Auth & RBAC Middleware (JWT + Role Guard)"]
        MOD_PLAT["Platform Module"]
        MOD_CAMP["Campus Infrastructure Module"]
        MOD_REP["Accessibility Reports Module"]
        MOD_AI["Gemma 4 AI Service Module"]
        MOD_MAINT["Maintenance Tasks Module"]
        MOD_ROUTE["Verified Routing Engine"]
        MOD_ANALYT["Analytics & Audit Module"]
    end

    subgraph External["External AI Service (Official Google Only)"]
        GEMMA["Google DeepMind Gemma 4 API<br/>(Multimodal: Image + Text -> Structured Draft)"]
    end

    subgraph Storage["Data & Storage Layer"]
        MONGO[("MongoDB Database<br/>(9 Collections)")]
        FILES[("Image Storage<br/>(Local dev / Cloud object storage prod)")]
    end

    Client -->|"HTTPS REST JSON + Multipart Photo Upload"| GW
    GW --> AUTH
    AUTH --> MOD_PLAT
    AUTH --> MOD_CAMP
    AUTH --> MOD_REP
    AUTH --> MOD_MAINT
    AUTH --> MOD_ROUTE
    AUTH --> MOD_ANALYT
    MOD_REP -->|"Image Bytes + Text Prompt"| MOD_AI
    MOD_AI -->|"Backend-Only Official API Key"| GEMMA
    GEMMA -->|"Unverified Structured Draft"| MOD_AI
    MOD_PLAT --> MONGO
    MOD_CAMP --> MONGO
    MOD_REP --> MONGO
    MOD_MAINT --> MONGO
    MOD_ROUTE --> MONGO
    MOD_ANALYT --> MONGO
    MOD_REP --> FILES
    MOD_MAINT --> FILES
```

### Layer-by-Layer Breakdown

#### 3.1 Frontend Architecture (Proposed: React + Vite)
- **Single-Page Application (SPA)** with role-based route protection (redirecting users to the dashboard matching their role).
- Organized by **feature modules** (`auth`, `platform`, `college`, `student`, `maintenance`, `shared`) so each dashboard stays small and maintainable.
- Central **API client service** (`services/apiClient`) that attaches authentication tokens cleanly and handles loading/error responses consistently.
- **No AI keys, no database credentials, and no direct calls to Google's API** ever exist in frontend code.
- Styling follows shared CSS design tokens defined in `design.md` (meeting WCAG 2.2 AA).

#### 3.2 Backend Architecture (Proposed: Node.js + Express *or* Python + FastAPI)
> See Section 10 (Architecture Decision Log) — choosing between **Node.js/Express** (one language across frontend & backend) and **Python/FastAPI** (great built-in validation + official Google GenAI SDK) still requires Janvi's approval.

Follows a clean 3-layer pattern inside every module:
1. **Routes / Controllers:** Receive HTTP requests, validate input format, return HTTP status codes.
2. **Services (Business Logic):** Perform rules (e.g., *"only `college_management` can verify a report"*, *"only verified blocking reports remove a campus edge from routing"*).
3. **Models / Repositories:** Read and write MongoDB collections cleanly.

#### 3.3 Database Architecture (Proposed: MongoDB)
- **MongoDB** stores records as JSON-like **documents** inside **collections** (similar to tables in SQL).
- **Why MongoDB fits RampRadar well:** Accessibility reports contain flexible, nested AI draft objects (`ai_draft`) and structured checklists that map naturally to documents, while still referencing `college_id`, `building_id`, `node_id`, and `edge_id` via `ObjectId` relationships.
- **Tenant Isolation Rule:** Every college-scoped collection includes `college_id`, so a manager or student at College A can **never** read or modify College B's private data.

#### 3.4 AI Integration Architecture
- Isolated inside a single backend service (`gemmaService`).
- Receives validated image bytes (JPEG/PNG/WebP) + user text description + building/location label.
- Calls the **official Google API for Gemma 4** using an API key read exclusively from backend environment variables (`.env`).
- Validates the returned JSON schema before returning it to the frontend.
- Returns `is_verified_fact: false` and an explicit disclaimer on every response.

#### 3.5 API Communication
- **Protocol:** HTTPS REST API over JSON (`application/json`).
- **File Uploads:** `multipart/form-data` for barrier photos and maintenance completion evidence.
- **Consistent Response Envelope:** Every endpoint returns predictable JSON:
  - Success: `{ "success": true, "data": { ... }, "message": "..." }`
  - Error: `{ "success": false, "error": { "code": "...", "message": "..." } }`
- **Why this helps beginners:** Frontend components always know where to look for data or a user-friendly error message.

#### 3.6 Authentication and Authorization
- **Authentication ("Who are you?"):** Email + password login verified against a salted password hash (`bcrypt` or `argon2`). On success, the backend issues a signed JWT (or HttpOnly secure session cookie — decision noted in Section 10).
- **Authorization ("What are you allowed to do?"):** Every protected route passes through:
  1. `requireAuth` — verifies the user is logged in and active.
  2. `requireRole([...])` — verifies the user's role is permitted for that action.
  3. `requireCollegeScope` — verifies non-`platform_admin` users only access records belonging to their own `college_id`.

---

## 4. Module Breakdown

Each module is designed to be built, understood, and tested independently.

| # | Module | Purpose | Responsibilities | Main Features | Inputs → Outputs | Dependencies | Allowed Roles |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **1** | **Auth & Access (`auth`)** | Verify user identity and enforce roles. | Register students, log in/out, hash passwords, issue tokens, protect routes. | Login, Student Registration, Current Profile (`/me`), Logout, Password rules. | Email/password → User session + role profile. | `users`, `colleges` | Public (login/register), All roles (profile/logout) |
| **2** | **Platform Admin (`platform`)** | Manage the multi-college SaaS platform. | Onboard colleges, manage accounts/roles, view platform activity, edit global settings. | College CRUD, User directory & role edits, Platform activity feed, System settings form. | Admin actions → Updated colleges/users/settings. | `auth`, `colleges`, `users`, `system_settings`, `audit_logs` | `platform_admin` |
| **3** | **Campus Infrastructure (`campus`)** | Maintain verified campus layout & map data. | Manage buildings, nodes (entrances/elevators/ramps), and pathway edges with accessibility attributes. | Building list/editor, Campus node editor, Edge status & attribute manager, Map data feed. | Building/node/edge details → Verified campus graph. | `auth`, `colleges`, `buildings`, `campus_nodes`, `campus_edges` | `college_management` (edit), All college users (read) |
| **4** | **Accessibility Reports (`reports`)** | Manage the full barrier reporting & verification lifecycle. | Validate photo uploads, store reports + separate AI draft, let students edit before submitting, let management verify/reject/resolve. | Report submission form, Draft review screen, Report tracker, Verification queue, Status filters. | Photo + text + location → Stored report & status history. | `auth`, `ai`, `storage`, `campus`, `reports`, `audit_logs` | `student` (create, view own), `college_management` (view all in college, verify/reject/resolve), `maintenance_staff` (read linked report for assigned task) |
| **5** | **Gemma 4 Multimodal AI (`ai`)** | Turn photo + text into an honest, structured draft observation. | Build strict prompt, call official Google **Gemma 4** API, validate JSON output, attach disclaimer, handle failures cleanly. | Image + text analysis, Barrier classification, Severity suggestion, Uncertainty notes, Verification checklist. | Image bytes + text + context → Structured draft JSON (unverified). | Official Google Gemma 4 API, Backend `.env` key | Invoked by `reports` module for `student` / `college_management` |
| **6** | **Maintenance Tasks (`maintenance`)** | Coordinate repair work from verified report to proof of fix. | Assign tasks to staff, track task status, accept completion photo evidence & notes, send back to management for final verification. | Assign task modal, Staff task queue, Status updates, Completion photo upload, Notes log. | Verified report + assignee → Task lifecycle updates & evidence. | `auth`, `reports`, `storage`, `maintenance_tasks`, `audit_logs` | `college_management` (create, assign, approve), `maintenance_staff` (view assigned, update, upload evidence) |
| **7** | **Verified Accessible Routing (`routing`)** | Compute safe, step-free routes using verified campus data. | Run shortest-path graph algorithm (Dijkstra/BFS) over `campus_nodes` and `campus_edges`, skip **verified** blocked edges, attach warnings for unverified reports. | Start/destination selector, Step-free filter, Step-by-step plain-language directions, Avoided-barriers summary. | Start node + end node + preferences → Route path, distance, steps, warnings. | `campus`, `reports` (read verified status only) | `student`, `college_management`, `maintenance_staff` |
| **8** | **Analytics & Audit (`analytics` / `audit`)** | Provide transparency, accountability, and campus insights. | Record every sensitive action in `audit_logs`; aggregate counts, categories, and resolution metrics per college or platform. | College KPIs, Barrier category breakdown, Building hotspots, Avg. resolution time, Audit log viewer. | Filter range → Aggregated stats & audit log records. | `reports`, `maintenance_tasks`, `colleges`, `audit_logs` | `platform_admin` (global), `college_management` (college-scoped) |

---

## 5. Database Design (Proposed MongoDB Collections)

> **Status:** Conceptual schema only — no MongoDB instance, Mongoose/Beanie models, or migrations exist yet.

### Entity Relationship Overview (Mermaid)

```mermaid
erDiagram
    COLLEGES ||--o{ USERS : "employs / enrolls"
    COLLEGES ||--o{ BUILDINGS : "contains"
    COLLEGES ||--o{ CAMPUS_NODES : "maps"
    COLLEGES ||--o{ CAMPUS_EDGES : "connects"
    COLLEGES ||--o{ REPORTS : "receives"
    BUILDINGS ||--o{ CAMPUS_NODES : "hosts"
    CAMPUS_NODES ||--o{ CAMPUS_EDGES : "from / to"
    USERS ||--o{ REPORTS : "submits / verifies"
    REPORTS ||--o| MAINTENANCE_TASKS : "spawns"
    USERS ||--o{ MAINTENANCE_TASKS : "assigned to"
    REPORTS ||--o{ AUDIT_LOGS : "tracks"
    MAINTENANCE_TASKS ||--o{ AUDIT_LOGS : "tracks"
```

### Detailed Collection Specifications

#### 1. `colleges`
- **Responsibility:** Represents each registered college/university on RampRadar.
- **Important fields:**
  - `_id` (ObjectId)
  - `name` (String, required) — e.g., *"Example Engineering College"*
  - `code` (String, unique) — short campus identifier (e.g., `EEC-01`)
  - `city`, `state`, `address` (Strings)
  - `status` (Enum: `active`, `pending_approval`, `suspended`)
  - `map_center` (`{ lat: Number, lng: Number }`)
  - `accessibility_contact_email` (String)
  - `created_by` (ObjectId → `users`)
  - `created_at`, `updated_at` (Date)

#### 2. `users`
- **Responsibility:** Stores user accounts across all four roles.
- **Important fields:**
  - `_id` (ObjectId)
  - `full_name` (String, required)
  - `email` (String, unique, lowercase, indexed)
  - `password_hash` (String, required — **never** returned in API responses)
  - `role` (Enum: `platform_admin`, `college_management`, `student`, `maintenance_staff`)
  - `college_id` (ObjectId → `colleges`, nullable only for `platform_admin`, indexed)
  - `department` / `specialty` (String, optional — e.g., *"Civil Maintenance"*, *"Elevators"*)
  - `status` (Enum: `active`, `inactive`, `suspended`)
  - `last_login_at`, `created_at`, `updated_at` (Date)

#### 3. `buildings`
- **Responsibility:** Stores campus buildings so reports and analytics can group issues cleanly.
- **Important fields:**
  - `_id` (ObjectId)
  - `college_id` (ObjectId → `colleges`, indexed)
  - `name` (String, required) — e.g., *"Central Library"*
  - `code` (String) — e.g., *"LIB"*
  - `floors` (Number)
  - `has_elevator` (Boolean)
  - `has_accessible_entrance` (Boolean)
  - `accessibility_notes` (String)
  - `is_verified` (Boolean, default `false`)
  - `last_verified_at` (Date)
  - `created_at`, `updated_at` (Date)

#### 4. `campus_nodes`
- **Responsibility:** Specific mapped points on campus used by the routing engine (entrances, elevators, ramp landings, intersections).
- **Important fields:**
  - `_id` (ObjectId)
  - `college_id` (ObjectId → `colleges`, indexed)
  - `building_id` (ObjectId → `buildings`, nullable for outdoor intersections)
  - `name` (String, required) — e.g., *"Block B East Ramp Landing"*
  - `node_type` (Enum: `entrance`, `elevator`, `ramp_landing`, `intersection`, `restroom`, `facility`, `gate`)
  - `floor` (Number, default `0`)
  - `coordinates` (`{ lat: Number, lng: Number }`)
  - `qr_checkpoint_code` (String, optional — enables indoor check-in where GPS is unreliable)
  - `is_verified` (Boolean, default `false`)
  - `last_verified_by` (ObjectId → `users`)
  - `last_verified_at` (Date)

#### 5. `campus_edges`
- **Responsibility:** Connects two `campus_nodes` to represent a walkable/rollable pathway segment.
- **Important fields:**
  - `_id` (ObjectId)
  - `college_id` (ObjectId → `colleges`, indexed)
  - `from_node_id` (ObjectId → `campus_nodes`)
  - `to_node_id` (ObjectId → `campus_nodes`)
  - `bidirectional` (Boolean, default `true`)
  - `distance_meters` (Number)
  - `surface_type` (Enum: `paved`, `concrete`, `tile`, `gravel`, `indoor_corridor`, `other`)
  - `step_free` (Boolean)
  - `has_ramp` (Boolean)
  - `has_elevator` (Boolean)
  - `slope_note` (String, optional)
  - `is_verified` (Boolean, default `false`)
  - `status` (Enum: `open`, `temporarily_blocked`, `caution`)
  - `active_blocking_report_id` (ObjectId → `reports`, nullable)
  - `last_verified_at` (Date)

#### 6. `reports`
- **Responsibility:** Stores student accessibility submissions, **strictly separating** the raw Gemma 4 draft from the human-reviewed and verified fields.
- **Important fields:**
  - `_id` (ObjectId)
  - `college_id` (ObjectId → `colleges`, indexed)
  - `reporter_id` (ObjectId → `users`, indexed)
  - `building_id` (ObjectId → `buildings`, nullable)
  - `node_id` (ObjectId → `campus_nodes`, nullable)
  - `edge_id` (ObjectId → `campus_edges`, nullable — linked when blocking a pathway)
  - `location_text` (String, required)
  - `location_capture`:
    - `gps`: `{ lat: Number, lng: Number, accuracy_meters: Number, captured_at: Date }` (nullable if unavailable)
    - `exif_gps`: `{ lat: Number, lng: Number, source: "photo_exif" }` (optional secondary metadata, never assumed present)
    - `confirmed_location`: `{ lat: Number, lng: Number, source: "gps" | "exif" | "manual" }` (explicitly confirmed by student)
    - `manual_override`: Boolean
  - `user_description` (String, required)
  - `image` (`{ storage_key: String, url: String, mime_type: String, size_bytes: Number, uploaded_at: Date }`)
  - **Nested `ai_draft` object (clearly unverified):**
    - `ai_used` (Boolean)
    - `model_id` (String — e.g., verified Gemma 4 model ID)
    - `summary` (String)
    - `possible_barrier_type` (String)
    - `visible_evidence` (Array of Strings)
    - `potential_impacts` (Array of Strings)
    - `suggested_severity` (Enum: `low`, `medium`, `high`, `critical`)
    - `uncertainty_notes` (Array of Strings)
    - `verification_checklist` (Array of Strings)
    - `disclaimer` (String)
    - `is_verified_fact` (Boolean, always `false` inside `ai_draft`)
    - `generated_at` (Date)
  - **Student-reviewed fields:**
    - `barrier_type` (Enum: `blocked_ramp`, `out_of_service_elevator`, `stairs_no_ramp`, `narrow_doorway`, `damaged_surface`, `construction_detour`, `missing_signage`, `heavy_door`, `other`, `unclear`)
    - `severity` (Enum: `low`, `medium`, `high`, `critical`)
    - `title` (String, required)
    - `reviewed_summary` (String)
    - `user_confirmed_draft` (Boolean)
  - **Verification & lifecycle fields:**
    - `status` (Enum: `pending_review`, `verified`, `assigned`, `in_progress`, `awaiting_verification`, `resolved`, `rejected`, indexed)
    - `blocks_pathway` (Boolean, default `false` — takes effect in routing **only** when `is_verified_fact === true`)
    - `is_verified_fact` (Boolean, default `false`)
    - `verified_by` (ObjectId → `users`, nullable)
    - `verified_at` (Date, nullable)
    - `management_notes` (String)
    - `rejection_reason` (String, nullable)
    - `resolved_at` (Date, nullable)
    - `created_at`, `updated_at` (Date)

#### 7. `maintenance_tasks`
- **Responsibility:** Tracks repair work assigned by College Management to Maintenance Staff for a verified report.
- **Important fields:**
  - `_id` (ObjectId)
  - `college_id` (ObjectId → `colleges`, indexed)
  - `report_id` (ObjectId → `reports`, indexed)
  - `assigned_by` (ObjectId → `users` — `college_management`)
  - `assigned_to` (ObjectId → `users` — `maintenance_staff`, indexed)
  - `priority` (Enum: `low`, `medium`, `high`, `critical`)
  - `instructions` (String)
  - `due_date` (Date, nullable)
  - `status` (Enum: `assigned`, `in_progress`, `blocked_needs_parts`, `awaiting_verification`, `completed`, `reopened`)
  - `staff_notes` (Array of `{ author_id: ObjectId, note: String, created_at: Date }`)
  - `completion_evidence` (Array of `{ storage_key: String, url: String, mime_type: String, uploaded_at: Date }`)
  - `submitted_for_review_at` (Date, nullable)
  - `approved_by` (ObjectId → `users`, nullable)
  - `approved_at` (Date, nullable)
  - `created_at`, `updated_at` (Date)

#### 8. `audit_logs`
- **Responsibility:** Immutable-style log of critical changes for accountability and hackathon demo transparency.
- **Important fields:**
  - `_id` (ObjectId)
  - `college_id` (ObjectId → `colleges`, nullable for platform-level events)
  - `actor_id` (ObjectId → `users`)
  - `actor_role` (String)
  - `entity_type` (Enum: `college`, `user`, `building`, `campus_node`, `campus_edge`, `report`, `maintenance_task`, `system_settings`)
  - `entity_id` (ObjectId)
  - `action` (String — e.g., `report_verified`, `edge_blocked`, `task_assigned`, `evidence_uploaded`, `report_resolved`)
  - `previous_state` (Object, lightweight snapshot)
  - `new_state` (Object, lightweight snapshot)
  - `note` (String, optional)
  - `created_at` (Date, indexed)

#### 9. `system_settings`
- **Responsibility:** Global configuration controlled by Platform Admin.
- **Important fields:**
  - `_id` (ObjectId)
  - `setting_key` (String, unique — e.g., `upload_policy`, `ai_disclaimer`, `feature_flags`)
  - `value` (Object — e.g., `{ max_image_mb: 5, allowed_mime_types: ["image/jpeg","image/png","image/webp"] }`)
  - `description` (String)
  - `updated_by` (ObjectId → `users`)
  - `updated_at` (Date)

#### 10. `notifications` (Planned Addition)
- **Responsibility:** In-app notifications for report status updates, verification results, and maintenance task assignments.
- **Important fields:**
  - `_id` (ObjectId)
  - `user_id` (ObjectId → `users`, indexed)
  - `college_id` (ObjectId → `colleges`, nullable)
  - `type` (Enum: `report_verified`, `report_rejected`, `task_assigned`, `task_awaiting_verification`, `report_resolved`, `system_notice`)
  - `title`, `message` (Strings)
  - `related_entity` (`{ entity_type: String, entity_id: ObjectId }`)
  - `is_read` (Boolean, default `false`)
  - `created_at` (Date, indexed)

---

## 6. API Architecture (Proposed REST Endpoints)

> **Status:** Planned API contract — none of these endpoints are implemented yet.
> Base prefix: `/api/v1`

### Health & Authentication
| Method | Endpoint | Access | Responsibility |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Public | Server and database readiness check (never leaks secrets). |
| `POST` | `/api/v1/auth/register` | Public | Registers a new `student` account linked to an active college. |
| `POST` | `/api/v1/auth/login` | Public | Verifies credentials and issues auth session/JWT. |
| `POST` | `/api/v1/auth/logout` | Any authenticated | Ends active session / clears cookie. |
| `POST` | `/api/v1/auth/forgot-password` | Public | Initiates password reset email/token flow (backend pending). |
| `GET` | `/api/v1/auth/me` | Any authenticated | Returns current logged-in user profile and role. |
| `GET` | `/api/v1/notifications` | Any authenticated | Lists in-app notifications for the current user (backend pending). |
| `PATCH` | `/api/v1/notifications/:id/read` | Any authenticated | Marks a notification as read (backend pending). |

### Platform Admin Endpoints
| Method | Endpoint | Access | Responsibility |
| --- | --- | --- | --- |
| `GET` | `/api/v1/platform/overview` | `platform_admin` | Platform-wide summary counts and recent activity. |
| `GET` | `/api/v1/platform/colleges` | `platform_admin` | List all registered colleges (searchable/paginated). |
| `POST` | `/api/v1/platform/colleges` | `platform_admin` | Register a new college. |
| `PATCH` | `/api/v1/platform/colleges/:id` | `platform_admin` | Approve, edit, or suspend a college. |
| `GET` | `/api/v1/platform/users` | `platform_admin` | List/filter user accounts across colleges. |
| `POST` | `/api/v1/platform/users` | `platform_admin` | Create `college_management` or `platform_admin` account. |
| `PATCH` | `/api/v1/platform/users/:id` | `platform_admin` | Update user role or status (active/suspended). |
| `GET` | `/api/v1/platform/settings` | `platform_admin` | View global platform settings. |
| `PATCH` | `/api/v1/platform/settings` | `platform_admin` | Update global platform settings (writes audit log). |
| `GET` | `/api/v1/platform/audit-logs` | `platform_admin` | View platform-wide audit history. |

### Campus Infrastructure & Verified Routing
| Method | Endpoint | Access | Responsibility |
| --- | --- | --- | --- |
| `GET` | `/api/v1/colleges/public` | Public | Returns list of active colleges (for student registration dropdown). |
| `GET` | `/api/v1/campus/buildings` | Authenticated (college-scoped) | List buildings in the user's college. |
| `POST` | `/api/v1/campus/buildings` | `college_management` | Add a campus building. |
| `PATCH` | `/api/v1/campus/buildings/:id` | `college_management` | Edit building details / accessibility flags. |
| `GET` | `/api/v1/campus/graph` | Authenticated (college-scoped) | Returns verified `campus_nodes` and `campus_edges` for map rendering. |
| `POST` | `/api/v1/campus/nodes` | `college_management` | Add a campus node (entrance, elevator, ramp landing). |
| `PATCH` | `/api/v1/campus/nodes/:id` | `college_management` | Update node metadata or verification status. |
| `POST` | `/api/v1/campus/edges` | `college_management` | Add a pathway edge connecting two nodes. |
| `PATCH` | `/api/v1/campus/edges/:id` | `college_management` | Update edge accessibility attributes or open/blocked status. |
| `GET` | `/api/v1/routes` | Authenticated (college-scoped) | Query: `from`, `to`, `stepFreeOnly`. Computes accessible route avoiding `verified` blocked edges. |

### AI Analysis & Accessibility Reports
| Method | Endpoint | Access | Responsibility |
| --- | --- | --- | --- |
| `POST` | `/api/v1/ai/analyze-barrier` | `student`, `college_management` | Multipart upload: image + text + optional location. Sends both to **official Google Gemma 4 API**. Returns unverified structured draft JSON. |
| `POST` | `/api/v1/reports` | `student` | Saves reviewed report (`pending_review`, `is_verified_fact: false`). |
| `GET` | `/api/v1/reports/mine` | `student` | Lists reports submitted by the logged-in student. |
| `GET` | `/api/v1/reports/public` | Authenticated (college-scoped) | Lists verified active barriers (and optionally unverified notices marked clearly). |
| `GET` | `/api/v1/reports` | `college_management` | Lists all reports for their college with filters (`status`, `severity`, `building_id`, `barrier_type`). |
| `GET` | `/api/v1/reports/:id` | Owner `student`, assigned `maintenance_staff`, `college_management` | Fetch detailed report view (field visibility scoped by role). |
| `PATCH` | `/api/v1/reports/:id/review` | `college_management` | Verify, reject, or resolve a report; if verified blocking, updates linked `campus_edge`; writes `audit_logs`. |

### Maintenance Task Management
| Method | Endpoint | Access | Responsibility |
| --- | --- | --- | --- |
| `GET` | `/api/v1/maintenance/staff` | `college_management` | List maintenance staff belonging to their college (for task assignment dropdown). |
| `POST` | `/api/v1/maintenance/tasks` | `college_management` | Assign a maintenance task for a verified report. |
| `GET` | `/api/v1/maintenance/tasks` | `college_management` (all in college), `maintenance_staff` (assigned to self only) | List maintenance tasks with status/priority filters. |
| `GET` | `/api/v1/maintenance/tasks/:id` | `college_management`, assigned `maintenance_staff` | View full task details, instructions, notes, and evidence. |
| `PATCH` | `/api/v1/maintenance/tasks/:id/status` | assigned `maintenance_staff` | Update progress (`in_progress`, `blocked_needs_parts`, `awaiting_verification`) and add note. |
| `POST` | `/api/v1/maintenance/tasks/:id/evidence` | assigned `maintenance_staff` | Upload completion evidence photo (`multipart/form-data`). |
| `PATCH` | `/api/v1/maintenance/tasks/:id/approve` | `college_management` | Approve completed repair (marks task `completed`, report `resolved`, reopens edge) OR reopen task with feedback. |

### Analytics & College Audit
| Method | Endpoint | Access | Responsibility |
| --- | --- | --- | --- |
| `GET` | `/api/v1/analytics/college` | `college_management` | KPI counts, barrier categories, building hotspots, average resolution duration. |
| `GET` | `/api/v1/audit-logs/college` | `college_management` | Audit history scoped to their own college. |

---

## 7. AI Integration — Official Google DeepMind Gemma 4

### Strict Compliance Rules (GEMMA 4 ONLY — Zero Alternatives)
- **Exclusive Model Family:** Google DeepMind **Gemma 4** ONLY (`gemma-4-31b-it` or `gemma-4-26b-a4b-it` — exact model ID and API compatibility to be verified against official Google AI Studio documentation during AI implementation).
- **API:** Official Google API / Google GenAI SDK **only** — hosting verified Gemma 4 models. Never invent model names or endpoints.
- **Strictly Prohibited Models & Providers:** Gemini models (Flash, Pro, Live, etc.), OpenAI GPT, Claude, Llama, Mistral, DeepSeek, Cohere, and any other third-party AI model, provider, or endpoint across frontend, backend, and future features.
- **No Fallbacks or Automatic Model Switching:** If Gemma 4 is unavailable, return a clear service-unavailable response (`503 AI_UNAVAILABLE`) and offer manual reporting. Never switch to another model.
- **Centralised AI Architecture:** All AI-powered features (image analysis, text analysis, classification, severity suggestions, explanations, recommendations) must pass through **one** centralised backend service: `backend/src/modules/ai/gemmaService`. Do not create separate AI clients in other modules.
- **Key Protection:** API key stored exclusively in `backend/.env` as `GEMMA_API_KEY` (never in frontend code, never committed to Git).
- **Multimodal Requirement:** Every analysis call must send **both** the uploaded campus image **and** the user's text description together.

### Step-by-Step Analysis Pipeline

1. **Image & Text Validation (Backend):**
   - Check file size (e.g., max 5 MB), real MIME type (JPEG/PNG/WebP), and non-empty description.
2. **Prompt Construction (`gemmaService`):**
   - System instruction tells Gemma 4 to act as a **careful, neutral campus accessibility observer**:
     - Combine what is *visible in the photograph* with the *user's text description*.
     - Do **not** guess hidden measurements (exact ramp slope %, doorway width in cm) — list those under `uncertainty_notes`.
     - Do **not** claim legal code compliance/non-compliance (e.g., ADA certification) as a fact.
     - Return **strict JSON** matching the schema below.
3. **Structured Output Responsibilities:**
   - **Image Analysis:** Lists observable elements (`visible_evidence`), such as *"metal cart blocking the lower half of the concrete ramp"*.
   - **Issue Classification:** Suggests a standardized `possible_barrier_type` (e.g., `blocked_ramp`, `out_of_service_elevator`, `stairs_no_ramp`, `unclear`).
   - **Severity Suggestion:** Recommends `low`, `medium`, `high`, or `critical` — clearly tagged as a suggestion for human review.
   - **Explanations & Uncertainty:** Plain-language `summary`, `potential_impacts` (who might be affected), and `uncertainty_notes` (what the photo alone cannot prove).
   - **Verification Checklist:** 2–4 concrete checks for College Management or Maintenance Staff to confirm on-site.
4. **Output Validation (Backend):**
   - Parse JSON safely and validate every field against a strict schema (e.g., Zod in Node.js or Pydantic in Python).
   - Always overwrite/attach `is_verified_fact: false` and the official `disclaimer` on the backend (never trust the AI to set verification flags).
5. **Human Verification Loop:**
   - **Step 1 (Student):** Reviews and edits the AI draft before submitting.
   - **Step 2 (College Management):** Inspects photo + student text + AI draft, then chooses *Verify*, *Reject*, or *Request Clarification*. Only a verified report can block a pathway on the route finder.
   - **Step 3 (Maintenance Staff → Management):** Staff uploads repair proof; Management confirms resolution before reopening the route.
6. **Error Handling (No Fake Fallbacks):**
   - If the Gemma 4 API times out, hits quota, or returns invalid JSON:
     - Log the technical error safely on the backend (never logging the API key or raw private tokens).
     - Return an honest error to the frontend (e.g., `503 AI_UNAVAILABLE` or `502 AI_INVALID_RESPONSE`).
     - Offer the student a **clearly labeled manual reporting option**: *"AI draft unavailable right now — continue with a manual report."*
     - Never fabricate fake AI results.

---

## 8. Security Architecture

| Security Area | Planned Control | Plain-English Explanation |
| --- | --- | --- |
| **Authentication** | Signed JWT (or HttpOnly cookie) with short expiration + logout support. | Like a temporary campus ID badge that expires automatically. |
| **Role-Based Access Control (RBAC)** | Backend `requireRole` + `requireCollegeScope` middleware on **every** protected route. | Even if someone guesses a URL, the server checks their role and college before answering. |
| **Password Security** | Hash passwords using `bcrypt` or `argon2` with per-user salt; enforce minimum length; never store or log plaintext passwords. | Passwords are scrambled one-way so nobody—not even a developer opening the database—can read them. |
| **Input Validation** | Strict server-side schema validation (Zod/Pydantic) + MongoDB query sanitization against operator injection (`$where`, `$gt`). | Rejects unexpected or malicious form data before it reaches the database. |
| **Image Upload Security** | Allowlist JPEG/PNG/WebP, check magic bytes (not just `.jpg` extension), cap size (e.g., 5 MB), store under random UUID filenames, strip executable risks. | Stops attackers from disguising a harmful file as a photo. |
| **API Security** | HTTPS in production, strict CORS allowlist (only our frontend domain), rate limiting on `/auth/login` and `/ai/analyze-barrier`, security headers (`helmet` / FastAPI equivalents). | Reduces brute-force logins, API quota abuse, and cross-site attacks. |
| **Secret Management** | All keys (`GEMMA_API_KEY`, `MONGODB_URI`, `JWT_SECRET`) live only in backend `.env` (gitignored); `.env.example` holds placeholders only. | Keeps secrets off GitHub and out of the browser. |
| **Data Privacy** | Minimize personal data; avoid exposing student emails publicly; remind uploaders not to capture faces/IDs; scope queries by `college_id`. | Protects student dignity and prevents leaking personal info. |

---

## 9. Development Roadmap

Dependencies are explicit so we never build a screen or endpoint before the layer it relies on is ready.

| Phase | Milestone | Depends On | Key Deliverable | Status |
| --- | --- | --- | --- | --- |
| **Phase 1** | Documentation & Requirements | — | `README.md`, `agent.md` | Completed (Docs) |
| **Phase 2** | Architecture & UI/UX Design | Phase 1 | `architecture.md`, `design.md` | **In Progress (Awaiting Review)** |
| **Phase 3** | Tech Stack & Setup Foundations | Phase 2 approval | Finalize open decisions, create `.gitignore`, backend/frontend skeleton, DB connection test | Planned |
| **Phase 4** | Auth, Roles & Multi-College Core | Phase 3 | `colleges`, `users`, auth APIs, RBAC middleware, Login/Register UI | Planned |
| **Phase 5** | Campus Infrastructure & Design System | Phase 4 | Shared UI components/tokens, `buildings`, `campus_nodes`, `campus_edges`, Campus Map UI | Planned |
| **Phase 6** | Gemma 4 AI & Student Reporting | Phase 5 | Official Google **Gemma 4** multimodal service, secure image upload, Student Report + Draft Review + Tracking | Planned |
| **Phase 7** | Management Verification & Maintenance | Phase 6 | College Management review queue, `maintenance_tasks`, Staff Dashboard, completion evidence upload | Planned |
| **Phase 8** | Verified Accessible Routing & Analytics | Phase 5 & Phase 7 | Shortest-path routing engine honoring verified blocks, College & Platform Analytics, Audit Log viewer | Planned |
| **Phase 9** | Testing, Accessibility Audit & Deployment | Phase 8 | Unit/API/E2E tests, live Gemma 4 tests, WCAG 2.2 AA check, security check, deploy & pitch demo | Planned |

---

## 10. Architecture Decision Log (ADL)

### Proposed Decisions (Documented Reasoning)
| ID | Decision | Proposed Choice | Reasoning | Status |
| --- | --- | --- | --- | --- |
| **ADR-01** | AI Model & Provider | Official Google DeepMind **Gemma 4** API (`gemma-4-31b-it` or `gemma-4-26b-a4b-it`) | Mandatory Hackcember track requirement; multimodal image+text input; backend-only key. | **Locked (Mandatory)** |
| **ADR-02** | Human-in-the-Loop Safety | Separate `ai_draft` from verified report fields; only verified reports block routing | Prevents AI mistakes from silently closing campus pathways or misleading students. | **Proposed — Needs Approval** |
| **ADR-03** | Role Model | 4 roles (`platform_admin`, `college_management`, `student`, `maintenance_staff`) | Cleanly mirrors real university SaaS workflows with least-privilege access. | **Proposed — Needs Approval** |
| **ADR-04** | Database | MongoDB (9 collections) | Requested in Task 2; flexible nested schema for Gemma 4 structured drafts and audit snapshots. | **Proposed — Needs Approval** |
| **ADR-05** | Tenant Isolation | `college_id` on all college-scoped collections | Allows multi-college SaaS cleanly while demoing easily with 1 primary college. | **Proposed — Needs Approval** |
| **ADR-06** | Routing Algorithm | Weighted graph shortest-path (Dijkstra) on `campus_nodes` / `campus_edges` | Transparent, deterministic, testable, and explains *why* a route avoided a blocked segment. | **Proposed — Needs Approval** |
| **ADR-07** | Completion Workflow | Maintenance Staff submits `awaiting_verification` → Management approves `resolved` | Preserves human verification before reopening accessible pathways. | **Proposed — Needs Approval** |

### Open Decisions Requiring Janvi's Approval Before Coding Starts
1. **Backend Stack:** **Node.js + Express** (one language—JavaScript/TypeScript—across frontend and backend) vs. **Python + FastAPI** (built-in API docs, great Pydantic validation, clean official Google GenAI SDK).
2. **Frontend Language:** **JavaScript** (faster/simpler if newer to typing) vs. **TypeScript** (catches bugs early, standard in SaaS).
3. **Auth Storage:** **HttpOnly Secure Cookie** (better XSS safety) vs. **JWT in memory + Authorization header** (simpler for beginner local testing with CORS).
4. **MongoDB Hosting:** **MongoDB Atlas free tier** (zero local install, ready for cloud deployment) vs. **local MongoDB Community Server**.
5. **Image Storage:** **Local `uploads/` folder** for MVP dev vs. **Cloudinary / Supabase Storage / S3-compatible bucket** for live deployment (free-tier cloud storage is safer when deploying on Render/Railway so files aren't wiped on restart).
6. **Campus Map Library:** **Leaflet + OpenStreetMap** (real map coordinates, free, no key) vs. **custom interactive SVG floor/campus map** (clean indoors + easy to draw custom sample campus).
7. **Hackathon Demo Scope:** Should **Platform Admin** and **Maintenance Staff** dashboards be built in full MVP or with a streamlined core feature set so the **Student → Gemma 4 → Management → Route Finder** golden path shines brightest?
8. **Exact Gemma 4 Model ID:** Confirm `gemma-4-31b-it` vs. `gemma-4-26b-a4b-it` availability and free-tier rate limits in your Google AI Studio account.

---

## 11. Proposed Project Folder Structure

> **Status:** Proposed only — do **not** create or reorganize these folders until approved. Currently only `README.md`, `agent.md`, `architecture.md`, and `design.md` exist.

```text
RampRadar/
├── README.md                          # Project overview & live status tracker (exists)
├── agent.md                           # Permanent AI coding rules (exists)
├── architecture.md                    # System architecture specification (exists)
├── design.md                          # UI/UX & WCAG 2.2 AA design specification (exists)
├── .gitignore                         # Exclude .env, node_modules, venv, uploads, build
│
├── frontend/                          # React + Vite web application
│   ├── public/                        # Favicons, static accessible icons
│   ├── index.html                     # Root HTML with proper lang attribute & title
│   └── src/
│       ├── main.jsx                   # App entry point
│       ├── App.jsx                    # Route definitions & role-based guards
│       ├── styles/                    # Design tokens from design.md (tokens.css, global.css)
│       ├── components/                # Shared accessible UI primitives
│       │   ├── ui/                    # Button, Input, Select, Card, Table, Badge, Modal, Alert
│       │   ├── layout/                # AppShell, Sidebar, TopBar, MobileNav, SkipLink
│       │   └── states/                # LoadingSkeleton, ErrorState, EmptyState, SuccessBanner
│       ├── context/                   # AuthContext (current user & role)
│       ├── services/                  # Backend API client wrappers (no secrets)
│       │   ├── apiClient.js
│       │   ├── authService.js
│       │   ├── platformService.js
│       │   ├── campusService.js
│       │   ├── reportService.js
│       │   ├── maintenanceService.js
│       │   └── analyticsService.js
│       ├── features/                  # Organized by role & domain
│       │   ├── auth/                  # Login, Register pages
│       │   ├── platform/              # Platform Admin dashboard, Colleges, Users, Settings, Audit
│       │   ├── college/               # College Management dashboard, Review Queue, Buildings, Map, Analytics
│       │   ├── student/               # Student dashboard, Report Barrier, AI Draft Review, My Reports, Route Finder
│       │   └── maintenance/           # Maintenance Staff dashboard, Task Detail, Evidence Upload
│       └── utils/                     # Formatters, status label maps, validation helpers
│
├── backend/                           # REST API Server (Express OR FastAPI — pending decision)
│   ├── .env.example                   # Placeholder env variable names (NO real secrets)
│   ├── src/
│   │   ├── config/                    # Env loader, MongoDB connection, upload config
│   │   ├── middleware/                # requireAuth, requireRole, requireCollegeScope, rateLimiter, errorHandler
│   │   ├── models/                    # 9 MongoDB collection models (colleges, users, buildings, nodes, edges, reports, tasks, audit_logs, system_settings)
│   │   ├── modules/                   # Independent backend feature modules
│   │   │   ├── auth/                  # Routes, controller, service, validator
│   │   │   ├── platform/              # Colleges, users, settings, platform overview
│   │   │   ├── campus/                # Buildings, nodes, edges
│   │   │   ├── reports/               # Report CRUD, draft review, verification
│   │   │   ├── ai/                    # gemmaService.js/.py (official Google Gemma 4 API) + prompt + schema validator
│   │   │   ├── maintenance/           # Task assignment, status updates, evidence, approval
│   │   │   ├── routing/               # Dijkstra accessible shortest-path engine
│   │   │   └── analytics/             # Aggregations + audit log helpers
│   │   ├── services/                  # storageService (validated image upload)
│   │   ├── utils/                     # API response helper, password hashing, safe logger
│   │   └── seeds/                     # Demo seed script (clearly labeled sample college + campus graph)
│   ├── uploads/                       # Dev-only local photo storage (gitignored!)
│   └── tests/                         # Unit tests (routing, AI schema validator, RBAC) + API tests
│
└── docs/                              # Wireframes, test notes, demo script (optional)
```
