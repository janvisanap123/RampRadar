# RampRadar — The AI Campus Accessibility Co-Pilot

> **Status:** Phase 1 — Documentation and Requirements (No application code has been written yet.)
> **Competition:** Hackcember — *Best Use of Gemma 4* Track
> **Project Owner:** Janvi (Computer Science Student)
> **Documentation Rule:** All architecture, technology, database, and feature proposals in this document are **planned and awaiting approval** unless explicitly marked otherwise.

---

## Feature Status Legend

To keep this project honest and transparent, every feature and component uses one of these labels:

- **Planned:** Designed and documented, not yet built.
- **In Progress:** Actively being developed.
- **Implemented (Untested):** Code exists, not yet verified through testing.
- **Tested:** Implemented and verified with documented checks.

---

## 1. Project Name and Introduction

**RampRadar – The AI Campus Accessibility Co-Pilot** is a proposed web application designed to help students with disabilities and mobility challenges navigate college campuses more independently.

Using multimodal AI powered exclusively by **Google DeepMind's Gemma 4** (accessed via the official Google API), RampRadar will allow students to upload a photograph of a campus location alongside a short text description. Gemma 4 will analyze **both the image and the text** to draft a structured observation about visible accessibility barriers. From there, the application connects those observations to two practical outcomes:

1. **Actionable Accessibility Reporting:** Turning everyday campus friction points into organized, reviewable reports for campus administrators.
2. **Verified Navigation Assistance:** Suggesting alternative accessible routes based on **verified** campus infrastructure data—never treating raw AI guesses as confirmed facts.

---

## 2. Problem Statement

College campuses are often built over decades with uneven terrain, aging buildings, temporary construction zones, and inconsistent accessibility features. Students who use wheelchairs, crutches, walkers, mobility scooters, or who have visual or temporary mobility impairments frequently encounter:

- Blocked, damaged, or overly steep ramps.
- Out-of-service elevators without timely public notices.
- Missing curb cuts, broken tactile paving, or narrow doorways.
- Heavy doors without working automatic openers.
- Construction detours that silently cut off accessible paths.
- Outdated static campus maps that do not reflect real-world conditions.

Even when a student discovers a barrier, reporting it usually involves buried emails, vague descriptions, and no visibility into whether the issue was acknowledged or fixed.

---

## 3. Why This Problem Matters

- **Independence & Dignity:** Students should be able to reach lectures, libraries, labs, and dining halls without constantly relying on guesswork or someone else to scout routes ahead of time.
- **Safety & Time:** Taking an inaccessible route can lead to physical risk (steep slopes, traffic crossings, stairs) and missed classes or exams.
- **Closing the Feedback Loop:** Campus facilities teams often want to fix accessibility issues, but they lack structured, photo-backed, location-aware reports and a simple way to track resolution.
- **Responsible AI Matters:** In accessibility software, confident-sounding AI mistakes can put real people in unsafe or stranded situations. Separating *AI-drafted observations* from *human-verified facts* is essential for trust and safety.

---

## 4. Proposed Solution

RampRadar turns a single student observation into a complete, trustworthy accessibility workflow:

1. **Report with Photo + Text (Planned):** A student captures or uploads a photo of a potential barrier, enters a short description (e.g., *"Elevator in Block B is stuck and door won't open"*), and selects the campus location.
2. **Multimodal Analysis via Gemma 4 (Planned):** The backend securely sends **both the image and text** to the official Google Gemma 4 API. Gemma 4 generates a **draft observation** covering visible barrier type, likely affected mobility needs, suggested severity, follow-up questions for clarity, and a structured report summary. Every AI result is clearly labeled as *"AI-generated draft observation — not yet verified."*
3. **Human Review Before Submission & Verification (Planned):** The student reviews and edits the AI-assisted draft before submitting. Campus administrators (or designated verifiers) later review submitted reports and mark them as verified, in progress, resolved, or rejected—along with notes and timestamps.
4. **Verified Accessible Routing (Planned):** RampRadar stores a curated map/graph of **verified** campus nodes (buildings, entrances, elevators, ramps) and pathways. When a barrier is *verified* as blocking a path, the routing engine avoids that segment and suggests an alternative accessible route based strictly on verified campus data.
5. **Admin Monitoring & Resolution (Planned):** Administrators view a dashboard of pending, verified, and resolved reports, update statuses, and restore pathways once repairs are confirmed.

---

## 5. Target Users

| User Group | Primary Needs | How RampRadar Helps |
| --- | --- | --- |
| **Students with Disabilities & Mobility Challenges** (wheelchair/scooter users, crutch/walker users, students with temporary injuries, low-vision users) | Reliable, independent campus navigation and an easy way to flag barriers. | Suggests alternative routes using verified data; lets them report barriers quickly with photo + text. |
| **Allies, Peers & Campus Volunteers** | A simple way to report broken ramps, blocked paths, or faulty doors they notice while walking around. | Low-friction reporting flow assisted by Gemma 4 to produce clear, actionable submissions. |
| **Campus Administrators & Facilities Teams** | Clear, prioritized, photo-backed accessibility complaints with exact locations and status tracking. | Central dashboard to verify reports, track repair progress, mark issues resolved, and keep route status accurate. |

---

## 6. Core Objectives

1. **Mandatory Gemma 4 Multimodal Integration:** Use Google DeepMind Gemma 4 via the official Google API with **real image + text inputs**—never substituting Gemini Flash, Gemini Pro, Gemini Live, or fake/hardcoded outputs.
2. **Human-in-the-Loop Reliability:** Clearly separate AI-generated draft observations from verified accessibility facts at every step of the UI, API, and database.
3. **Practical Navigation Value:** Provide alternative accessible route suggestions built on a transparent, verified campus path model (even if scoped to one sample/real campus zone for the hackathon MVP).
4. **Security & Privacy First:** Keep API keys strictly on the backend, validate uploaded images, and minimize collection of personal data.
5. **Inclusive UX:** Build an interface that is itself accessible (keyboard navigation, semantic HTML, clear contrast, alt text, screen-reader labels).
6. **Maintainable, Understandable Codebase:** Build incrementally so Janvi understands every module, design trade-off, and test.

---

## 7. Unique Selling Proposition and Innovation

Many hackathon accessibility projects stop at *"upload a photo and ask an AI what is wrong."* RampRadar goes further by connecting three things together responsibly:

1. **Real-World Observation → Structured Action:** Instead of returning a vague paragraph of AI chat text, Gemma 4 converts a photo + description into a structured, editable accessibility report draft (barrier category, visible details, potential impact, suggested severity, and verification checklist).
2. **Honest AI Boundaries ("Co-Pilot, Not Authority"):** RampRadar explicitly refuses to treat AI output as confirmed ground truth. Only human-reviewed/verified reports actively close a pathway on the verified campus map; unverified reports are shown as *unconfirmed warnings* (or queued for admin review) depending on approved design.
3. **Closed-Loop Navigation & Governance:** Reporting a barrier directly connects to campus operations (admin verification & resolution) and student navigation (avoiding verified blocked paths and restoring them once fixed).
4. **Hackathon-Ready Scope:** Focusing on a well-mapped subset of campus buildings makes the end-to-end flow genuinely accurate, testable, and demonstrable—rather than pretending to cover an entire city with fragile mock data.

---

## 8. Planned Features

All features listed below are currently **Planned** (not yet implemented or tested).

### MVP Core Features (Hackathon Round Target)
1. **Multimodal Barrier Submission (Planned):** Upload a campus photo + enter a text description + choose a building/zone or map point.
2. **Gemma 4 Multimodal Draft Analysis (Planned):** Backend calls the official Google Gemma 4 API with both the photo and user text to return structured draft fields (barrier type, visible summary, confidence/uncertainty notes, potential mobility impact, suggested severity, recommended verification checks).
3. **Draft Review & Edit Screen (Planned):** Student reviews, corrects, or cancels the AI draft before officially submitting the report.
4. **Report Verification Lifecycle (Planned):** Clear statuses: `pending_review`, `verified`, `in_progress`, `resolved`, `rejected`.
5. **Verified Accessible Route Finder (Planned):** Pick a starting point and destination on the modeled campus zone; computes an accessible route avoiding **verified** blocked segments and displays step-by-step plain-language directions.
6. **Public Campus Issues List / Map View (Planned):** Browse verified active barriers (and optionally distinguish unverified community reports).
7. **Admin Dashboard (Planned):** Authenticated admin view to inspect submitted reports (photo, user note, AI draft, location), verify/reject issues, add resolution notes, and mark barriers resolved.

### Stretch / Post-MVP Features (Only If Time Permits & Approved)
- **Live Camera Capture Hints (Planned - Optional):** Mobile-friendly photo capture tips (lighting, framing).
- **Duplicate Report Grouping (Planned - Optional):** Helping admins spot multiple reports about the same elevator or ramp.
- **Accessibility Preference Profiles (Planned - Optional):** Filter route preferences (e.g., step-free only, avoid steep slopes, elevator required).
- **Analytics Summary (Planned - Optional):** Basic counts of open vs. resolved issues and average resolution time.

---

## 9. Detailed User Workflows

### Workflow A: Student Reports a Barrier (Planned)
1. Student opens **Report a Barrier**.
2. Student uploads a campus photograph (JPEG/PNG/WebP within size limit) and types a short description.
3. Student selects the campus location (e.g., building entrance, corridor, ramp, or map pin).
4. Frontend sends the photo + text + location to the backend.
5. Backend validates the file and inputs, encodes the image safely, and calls the **official Google Gemma 4 API** with both image and text.
6. Backend validates the AI response format and returns it labeled as an **unverified AI draft observation**.
7. Student sees the AI draft alongside their original photo and text. They can edit any field (category, severity, description) and confirm *"AI suggestions are drafts; I reviewed this information."*
8. Student submits the report. It is saved with status `pending_review` and `ai_verified = false`.

### Workflow B: Student Searches for an Accessible Route (Planned)
1. Student opens **Find Accessible Route**.
2. Student chooses a start location and destination within the mapped campus zone (e.g., *Main Gate → Library*).
3. Frontend requests a route from the backend.
4. Backend runs a shortest-path algorithm (such as Dijkstra/BFS on weighted accessible edges) over **verified** campus nodes and pathways, excluding any segment linked to a `verified` blocking barrier.
5. Backend returns:
   - Primary accessible route with step-by-step instructions.
   - Any active **verified** barriers that were avoided.
   - Optional advisory notice if a **pending (unverified)** report exists near the path, clearly labeled as *unverified*.
   - A clear disclaimer if no verified accessible route is currently available.

### Workflow C: Administrator Reviews & Resolves a Report (Planned)
1. Administrator logs into the protected **Admin Dashboard**.
2. Admin opens a `pending_review` report and sees:
   - Original photograph and student description.
   - Gemma 4 draft observation (clearly marked as AI-generated).
   - Exact location / linked pathway segment.
3. Admin either:
   - **Verifies** the report (marks it `verified` and links it to the affected pathway segment so routing avoids it),
   - **Requests/notes follow-up** (`in_progress`),
   - **Rejects** the report (e.g., duplicate, unclear, or no barrier found) with a brief reason.
4. Once facilities repairs the barrier, admin marks the report `resolved` with resolution notes.
5. The linked pathway segment becomes available again in verified routing results.

---

## 10. How Gemma 4 Will Be Used

### Mandatory Compliance Rules
- **Model Family:** Google DeepMind **Gemma 4** only.
- **Access Channel:** Official Google API only (Google AI Studio / Gemini API developer endpoint hosting Gemma 4, e.g., model IDs such as `gemma-4-31b-it` or `gemma-4-26b-a4b-it`—the exact available model ID and quota must be verified in Janvi's official Google AI Studio account during Phase 6).
- **No Substitutions:** Do **not** replace Gemma 4 with Gemini Flash, Gemini Pro, Gemini Live, or any non-Gemma endpoint for competition functionality.
- **True Multimodality:** Every AI analysis request must send **both** image bytes (the uploaded campus photo) **and** user text (description + location context) together to Gemma 4.
- **Backend Only:** The Google API key lives solely in backend environment variables (`.env`, gitignored) and is never sent to or embedded in frontend code.
- **No Fake Fallbacks:** If the Gemma 4 API call fails or hits a rate limit, the backend must return a clear, honest error message—never silently return a hardcoded fake AI analysis. (Students should still be able to fill out and submit a manual report if AI is temporarily unavailable, clearly labeled as *"Manual report — AI analysis unavailable"*.)

### Planned Multimodal Input → Output Contract

**Input sent to Gemma 4 (Backend → Official Google API):**
- Campus barrier photograph (image payload).
- User's text description + optional location label.
- System prompt instructing Gemma 4 to:
  - Analyze only what is **visible in the image** combined with the **user's text**.
  - Explicitly state uncertainty when lighting, angle, or distance prevents certainty (e.g., *"Cannot confirm ramp slope angle from a single photo alone"*).
  - Never claim compliance or non-compliance with legal accessibility standards (e.g., ADA/local codes) as a verified fact.
  - Return a structured JSON object following a strict schema.

**Expected Structured Draft Output (to be validated on the backend):**
- `summary` — Brief neutral description of what appears in the image + text.
- `possible_barrier_type` — e.g., `blocked_ramp`, `out_of_service_elevator`, `stairs_no_ramp`, `narrow_doorway`, `damaged_surface`, `construction_detour`, `missing_signage`, `other`, or `unclear`.
- `visible_evidence` — Short list of observable visual details.
- `potential_impacts` — Who may be affected (e.g., wheelchair users, crutch users, low-vision users).
- `suggested_severity` — `low`, `medium`, `high`, or `critical` (explicitly marked as a suggestion).
- `uncertainty_notes` — What cannot be confirmed from the photo/text alone.
- `verification_checklist` — 2–4 concrete things a human reviewer should check on-site.
- `ai_disclaimer` — Reminder that this is an AI-generated draft, not a verified accessibility fact.

---

## 11. Proposed System Architecture

> **Status:** Proposed — awaiting Janvi's approval in Phase 2.

```text
+-------------------------------------------------------------------+
|                        Frontend (Browser)                         |
|  - Student Reporting UI (photo + text + location + draft review)  |
|  - Accessible Route Finder UI (map/list + step-by-step guidance)  |
|  - Public Barriers List                                           |
|  - Protected Admin Dashboard (verify / update / resolve reports)  |
+-------------------------------+-----------------------------------+
                                | HTTPS / REST JSON (+ multipart image upload)
                                v
+-------------------------------------------------------------------+
|                        Backend API Server                         |
|  - Input & image validation (type, size, sanitization)            |
|  - Auth & role guard for admin actions                            |
|  - Gemma 4 Service Module (official Google API, secret key only)  |
|  - Report Management & Verification Logic                         |
|  - Verified Accessible Routing Engine (graph shortest-path)       |
+---------------+-----------------------------------+---------------+
                |                                   |
                v                                   v
+-------------------------------+   +-------------------------------+
|  Official Google Gemma 4 API  |   |   Database & Image Storage    |
|  (Image + Text -> Draft JSON) |   |  - Reports & AI draft fields  |
|  (Never called from browser)  |   |  - Campus nodes/edges (graph) |
|                               |   |  - Verification history/logs  |
|                               |   |  - Uploaded barrier photos    |
+-------------------------------+   +-------------------------------+
```

### Key Architectural Principles
- **Separation of Concerns:** UI (frontend), business logic & secrets (backend), AI reasoning (Gemma 4 service), and source-of-truth data (database) are kept strictly separate.
- **Safety Boundary:** Only the backend talks to the Google Gemma 4 API and enforces the database rule that AI drafts cannot automatically mark a pathway as verified-blocked.
- **Graceful Degradation:** If Gemma 4 is unreachable, the user receives a transparent error and can still submit a manual accessibility report for admin review.

---

## 12. Proposed Technology Stack

> **Status:** Proposed options — final selection requires Janvi's approval in Phase 2. No packages or frameworks have been installed yet.

| Layer | Proposed Choice | Alternative Options to Discuss | Why This Is Suggested |
| --- | --- | --- | --- |
| **Frontend** | React + Vite (TypeScript or JavaScript) | Next.js, plain HTML/CSS/JS | Fast setup, clean component structure, easy to understand incrementally. |
| **Styling** | Tailwind CSS or clean modular CSS | Plain CSS Modules | Quick responsive layouts with strong focus on accessible contrast and keyboard focus states. |
| **Mapping / Campus View** | Leaflet + OpenStreetMap (plus simple campus node graph) | Custom interactive SVG campus map | Free, no API key needed, easy to plot buildings, ramps, and routes on a real or sample campus. |
| **Backend** | Python (FastAPI) **or** Node.js (Express) | Flask (Python) | FastAPI has clean automatic docs and great official Google GenAI SDK support; Express keeps frontend & backend in JavaScript. **Needs Janvi's decision.** |
| **AI Integration** | Official Google GenAI SDK calling **Gemma 4** (`gemma-4-31b-it` or `gemma-4-26b-a4b-it`) | Direct HTTPS REST calls to official Google API | Keeps Gemma 4 integration official, minimal, and backend-only. Exact model ID to be verified against Janvi's Google AI Studio account. |
| **Database** | SQLite (for simple local MVP) or PostgreSQL (e.g., Supabase) | Firebase Firestore | SQLite requires zero cloud setup during development; PostgreSQL/Supabase helps if deploying publicly with hosted storage. **Needs Janvi's decision.** |
| **Image Storage** | Local `uploads/` folder (dev only) or cloud object storage (deployment) | Supabase Storage / Cloudinary | Avoids bloating the database with raw image binaries while validating file types and sizes. |
| **Admin Auth** | Simple secure session/token login (backend-verified password hash + JWT/session cookie) | Managed auth provider (Supabase Auth) | Protects admin verify/resolve actions without over-engineering for a hackathon MVP. |
| **Version Control** | Git + GitHub | — | Clean history, easy rollback, safe `.env` exclusion via `.gitignore`. |

---

## 13. Database Planning

> **Status:** Conceptual plan only — no schema code or migrations have been created yet.

Below are the planned data entities and their purpose:

1. **Users / Admins (`users`)**
   - Stores authorized administrator accounts (and optionally student accounts if login is enabled).
   - Key planned fields: `id`, `name`, `email`, `password_hash` (never plaintext), `role` (`admin` / `verifier` / `student`), `created_at`.

2. **Campus Locations / Nodes (`campus_nodes`)**
   - Represents real-world points on the mapped campus zone (e.g., building entrances, elevators, ramp landings, intersections).
   - Key planned fields: `id`, `name`, `building`, `node_type` (`entrance`, `elevator`, `ramp_landing`, `intersection`, `facility`), `latitude`, `longitude`, `accessibility_notes`, `is_verified`, `last_verified_at`.

3. **Campus Pathways / Edges (`campus_edges`)**
   - Connects two `campus_nodes` to represent a walkable/rollable segment.
   - Key planned fields: `id`, `from_node_id`, `to_node_id`, `distance_meters`, `surface_type`, `step_free` (boolean), `has_ramp` (boolean), `has_elevator` (boolean), `slope_note`, `is_verified` (boolean), `status` (`open`, `temporarily_blocked`, `caution`), `active_report_id` (nullable).

4. **Accessibility Reports (`reports`)**
   - Stores student submissions alongside the unverified Gemma 4 draft observation and official verification state.
   - Key planned fields:
     - Core report: `id`, `node_id` / `edge_id` (nullable if general location), `location_text`, `user_description`, `image_path`, `reporter_contact` (optional/minimized), `created_at`.
     - AI analysis fields (strictly separated): `ai_used` (boolean), `ai_model` (e.g., exact Gemma 4 ID used), `ai_draft_json` (structured draft), `ai_disclaimer`, `ai_generated_at`.
     - Human-reviewed report fields: `barrier_type`, `severity`, `reviewed_summary`, `user_confirmed_draft` (boolean).
     - Verification state: `status` (`pending_review`, `verified`, `in_progress`, `resolved`, `rejected`), `is_verified_fact` (boolean, default `false`), `verified_by`, `verified_at`, `admin_notes`, `resolved_at`.

5. **Report Status History / Audit Log (`report_audit_logs`)**
   - Records every status change so judges, students, and admins can trace who verified or resolved an issue and when.
   - Key planned fields: `id`, `report_id`, `previous_status`, `new_status`, `changed_by`, `note`, `changed_at`.

---

## 14. API Endpoint Planning

> **Status:** Planned REST API contract — no backend endpoints have been implemented yet.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Simple health check showing server status (without leaking secrets). |
| `POST` | `/api/analyze-barrier` | Public / Student | Accepts image + text description; sends both to **official Google Gemma 4 API**; returns unverified structured draft JSON. |
| `POST` | `/api/reports` | Public / Student | Saves a finalized report (user-reviewed draft + photo reference + location) with status `pending_review` and `is_verified_fact = false`. |
| `GET` | `/api/reports` | Public | Lists reports with optional filters (`status`, `barrier_type`, `verified_only`). Clearly distinguishes verified vs. unverified items. |
| `GET` | `/api/reports/:id` | Public | Fetches details for a single report (admin-only private fields omitted for public view). |
| `GET` | `/api/campus/graph` | Public | Returns verified campus nodes and edges for map rendering. |
| `GET` | `/api/routes` | Public | Query params (`from`, `to`, optional accessibility filters). Computes accessible route avoiding `verified` blocked edges. |
| `POST` | `/api/auth/login` | Public | Authenticates an admin user and returns a secure session/token. |
| `POST` | `/api/auth/logout` | Admin | Ends the current admin session. |
| `PATCH` | `/api/admin/reports/:id/status` | Admin | Verifies, updates (`in_progress`), rejects, or resolves a report; updates linked edge status and records an audit log entry. |
| `PATCH` | `/api/admin/edges/:id` | Admin | Allows authorized admins to manually update verified pathway status/notes. |

---

## 15. Project Folder Structure (Proposed)

> **Status:** Proposed only — none of these folders or code files exist yet. Only `README.md` and `agent.md` exist right now.

```text
RampRadar/
├── README.md                  # Central project documentation (exists)
├── agent.md                   # Permanent AI agent rules & guidelines (exists)
├── .gitignore                 # Ignore .env, node_modules, venv, uploads, secrets (planned)
├── frontend/                  # Web UI (planned)
│   ├── public/                # Static assets & icons
│   └── src/
│       ├── components/        # Reusable accessible UI components
│       ├── pages/             # Report, Route Finder, Issues List, Admin Dashboard
│       ├── services/          # API client functions calling backend only
│       └── styles/            # Accessible CSS / theme tokens
├── backend/                   # API server & Gemma 4 integration (planned)
│   ├── .env.example           # Placeholder variable names (NO real secrets)
│   ├── src/
│   │   ├── routes/            # REST endpoints (analyze, reports, campus, routes, admin)
│   │   ├── services/
│   │   │   ├── gemmaService   # Official Google Gemma 4 multimodal client
│   │   │   ├── routeService   # Verified campus graph pathfinding
│   │   │   └── storageService # Validated image upload handling
│   │   ├── models/            # Database models & validation schemas
│   │   ├── middleware/        # Auth guard, error handler, upload limits
│   │   └── data/              # Seed file for initial verified campus nodes/edges
│   └── tests/                 # Automated backend & routing tests
└── docs/                      # Architecture notes, UI sketches, pitch notes (planned)
```

---

## 16. Security and Privacy Considerations

1. **API Key Protection:** Store the Google Gemma 4 API key exclusively in backend environment variables (`.env`). Add `.env` to `.gitignore` before the first commit. Never expose keys in frontend bundles, logs, screenshots, or GitHub.
2. **File Upload Safety:** Validate image MIME type (JPEG/PNG/WebP), enforce a maximum file size (e.g., 5–10 MB), generate safe random server filenames (never trust user filenames), and prevent executable uploads.
3. **Privacy in Campus Photos:** Remind students not to capture faces, ID cards, license plates, or sensitive personal information unnecessarily. Do not store sensitive reporter details publicly.
4. **Admin Authorization:** Protect verify/reject/resolve and edge-update endpoints with real backend authentication and hashed passwords. Never rely on hiding an admin button in the frontend.
5. **Input & Output Validation:** Sanitize text inputs to prevent XSS/injection attacks and validate Gemma 4's structured JSON output against an expected schema before rendering or saving it.
6. **Rate Limiting & Error Hygiene:** Plan basic request rate limiting on `/api/analyze-barrier` to protect API quota and return friendly error messages without exposing stack traces or secret tokens.

---

## 17. Accessibility and Reliability Considerations

### App Accessibility (Walking the Talk)
Because RampRadar is built for students with disabilities, the app itself should strive to follow core WCAG principles:
- Semantic HTML landmarks (`<header>`, `<main>`, `<nav>`, `<button>`).
- Full keyboard navigation with visible focus indicators.
- High color contrast and never relying on color alone to show status (pair colors with clear text labels and icons, e.g., `Verified`, `Pending Review`, `Blocked`).
- Proper `alt` text on images and ARIA labels on map controls and form fields.
- Clear, plain-language error messages and screen-reader announcements (`aria-live`) when AI analysis completes or a route changes.
- Responsive layout usable on both mobile phones (field reporting) and laptops (admin monitoring).

### Reliability & AI Honesty
- **Explicit Uncertainty Labeling:** Every AI result displays a visible badge: *"AI-Generated Draft — Not Yet Verified."*
- **No Unverified Auto-Blocking:** Unverified AI observations cannot silently close official campus routes; human review controls verified pathway status.
- **No Legal/Safety Guarantees:** Clarify that RampRadar provides campus assistance based on available verified records and should not replace official emergency or disability-services guidance.
- **Manual Fallback:** If the Gemma 4 API is unavailable, users are informed transparently and can still submit a manual report.
- **Freshness Transparency:** Display `last_verified_at` timestamps on campus route data and resolved barriers so students know how current the information is.

---

## 18. Development Roadmap

We will progress strictly one phase at a time, stopping for Janvi's review and approval before moving to the next phase.

| Phase | Name | Goal | Status |
| --- | --- | --- | --- |
| **Phase 1** | Documentation & Requirements | Create `README.md` and `agent.md`; inspect workspace; align on assumptions. | **In Progress** |
| **Phase 2** | Product Planning & Architecture Approval | Finalize MVP scope, tech stack, database choice, campus zone data plan, and API contract. | Planned |
| **Phase 3** | UI/UX Design Approval | Sketch wireframes/user flows, accessibility standards, and clear AI-vs-verified UI indicators. | Planned |
| **Phase 4** | Frontend Development | Build responsive, accessible UI screens incrementally (Report, Review Draft, Route Finder, Issues, Admin). | Planned |
| **Phase 5** | Backend Development | Set up server, validation, file upload safety, auth, and REST API endpoints. | Planned |
| **Phase 6** | Gemma 4 API Integration | Connect backend exclusively to official Google Gemma 4 multimodal API; test real image + text inputs and error handling. | Planned |
| **Phase 7** | Database & Campus Mapping Integration | Persist reports, audit logs, and verified campus graph; wire shortest-path routing to verified report status. | Planned |
| **Phase 8** | Testing, Debugging & Optimization | End-to-end testing, accessibility checks, edge-case testing, security checks, and performance polish. | Planned |
| **Phase 9** | Final Deployment & Hackathon Presentation | Deploy safely with backend secrets, prepare realistic demo dataset, verify live flow, and finalize pitch. | Planned |

---

## 19. Testing Strategy

> **Status:** Planned — no automated tests exist yet.

1. **Unit Tests (Planned):**
   - Routing engine logic: returns shortest accessible route, skips verified blocked edges, ignores unverified reports for hard blocks, handles unreachable destinations gracefully.
   - Gemma 4 JSON response validator: accepts valid structured drafts, safely handles malformed/incomplete AI responses.
   - Upload validation: rejects oversized or non-image files.
2. **API Integration Tests (Planned):**
   - Health endpoint, report creation, status transitions (`pending_review` → `verified` → `resolved`), audit logging, and unauthorized access blocked on admin endpoints.
   - Clear separation of any labelled mock tests (unit tests) vs. live official Gemma 4 API integration tests.
3. **Real Multimodal Gemma 4 Checks (Planned — Phase 6):**
   - Test with diverse real/sample images + text pairs (e.g., blocked ramp, stairs without ramp, blurry/ambiguous photo, non-barrier photo) to confirm Gemma 4 processes **both** image and text and expresses uncertainty when appropriate.
4. **End-to-End User Flow Checks (Planned):**
   - Student submits photo + text → reviews Gemma 4 draft → submits → Admin verifies → Route Finder updates to avoid segment → Admin resolves → Route Finder restores segment.
5. **Accessibility & Security Checks (Planned):**
   - Keyboard-only navigation test, contrast/label audit, verify `.env` is ignored by Git and no API keys appear in frontend build output.

---

## 20. Current Development Status

- **Active Phase:** Full-Stack Connected (Frontend ↔ Express Backend ↔ MongoDB Atlas ↔ Encrypted Cookies ↔ Gemma 4 Ready).
- **Last Updated:** 2026-12-29.
- **Application Code Status:** Public website, **all 4 live role-based workspaces** (Platform Admin, College Management, Student / Reporter, Maintenance Staff), photo + GPS + optional EXIF reporting, interactive Leaflet + OpenStreetMap campus map, Dijkstra accessible navigation UI, notifications, and live analytics are wired directly to `/api/v1` using **AES-256-GCM encrypted `HttpOnly` cookies**. Backend passes **18/18 live MongoDB Atlas tests**. `GEMMA_API_KEY` is verified valid for both `gemma-4-26b-a4b-it` and `gemma-4-31b-it` (awaiting Google's temporary `503` high-demand spike to clear for end-to-end JSON test).
- **Next Gate:** Run live end-to-end browser testing (`cd backend && npm run dev` + `cd frontend && npm run dev`), seed your Platform Admin account, verify live Gemma 4 inference once Google's `503` spike clears, and prepare for Render/Vercel deployment.

---

## 21. Completed Features

### Documentation (Completed)
- Inspected empty `RampRadar` workspace directory.
- Created `README.md` with full project plan, honest status tracking, and Gemma 4 requirements.
- Created `agent.md` with permanent AI coding agent rules and development lifecycle gates.

### Application Features (Completed — Stage 2: Design System)
- Created root `.gitignore` protecting `.env`, `node_modules/`, `uploads/`, and build outputs.
- Updated `architecture.md` with approved Stage 1/2 additions (Parul University pilot, Forgot Password, GPS/EXIF capture fields, QR indoor checkpoints, Notifications, and approved frontend stack).
- Scaffolded `frontend/` (React 18 + Vite, JavaScript) with `react-router-dom`, `lucide-react`, `leaflet`, `react-leaflet`, `recharts`, and `exifr`.
- Implemented `src/styles/tokens.css` & `global.css` matching `design.md` (`#F4F0FF`, `#FFFFFF`, `#2864C7`, `#5B43B5`, `#F8F9FF`, WCAG 2.2 AA contrast & focus rings).
- Built reusable UI components (`Button`, `Input`, `Select`, `Textarea`, `Card`, `KpiCard`, `Badge`, `ReportStatusBadge`, `SeverityBadge`, `TaskStatusBadge`, `AiDraftBadge`, `Alert`, `Modal`, `DataTable`, `Stepper`, `Tabs`, `BrandMark`).
- Built system state components (`LoadingState`, `ErrorState`, `EmptyState`, `PreviewBanner`).
- Built `src/utils/statusConfig.js`, `src/contexts/AuthContext.jsx` (clearly labeled preview session only), `src/routes/ProtectedRoute.jsx`, `src/layouts/PublicLayout.jsx`, and `src/layouts/DashboardLayout.jsx` (4 role-specific navigation menus).
- Added temporary `Stage2DesignSystem.jsx` showcase page at `/`.
### Application Features (Completed — Stage 3: Public Website)
- Built `src/styles/public.css` (calm, authentic university SaaS layout — no excessive gradients or glassmorphism).
- Implemented all 7 public pages: `LandingPage` (`/`), `AboutPage` (`/about`), `HowItWorksPage` (`/how-it-works`), `FeaturesPage` (`/features`), `LoginPage` (`/login`), `RegisterPage` (`/register`), and `ForgotPasswordPage` (`/forgot-password`).
- Preserved `/design-system` route to inspect Stage 2 components anytime.
- Added accessible form validation, password show/hide toggles (paste enabled per WCAG 2.2 SC 3.3.8), and honest notices when backend auth endpoints are not yet connected.
- Added clearly labeled UI Preview Role Switcher on `/login` leading to role-protected `DashboardLayout` shells (full dashboards scheduled for Stage 4).
### Backend & Database Features (Implemented — Task 4)
- Created `backend/` (Node.js ESM + Express + Mongoose 8 + `zod` + `multer@2.x` + `bcryptjs` + `jsonwebtoken` + `helmet` + `cors` + `express-rate-limit` + `exifr` + `@google/genai`).
- Implemented **11 Mongoose models with indexes**: `users`, `colleges`, `buildings`, `campuslocations`, `campuspathways`, `reports`, `aianalyses`, `maintenancetasks`, `notifications`, `auditlogs`, `systemsettings`.
- Implemented **14 modular capabilities** under `/api/v1` (auth w/ rotating refresh & password reset, users, colleges, campus, reports, magic-byte uploads, centralised **Gemma 4 ONLY** AI service with code-level model allowlist, geolocation/EXIF/boundary check, Dijkstra accessible routing, maintenance workflow w/ before-after evidence & approval, notifications, real MongoDB analytics, audit logs, system settings).
- Created idempotent `seedInitialData.js` (seeds Parul University shell with `isPilotDataUnverified: true` — zero invented building coordinates).
- Created `frontend/src/services/apiClient.js` and `frontend/src/services/index.js` mapped 1:1 to `/api/v1`.
- Authored `backend-implementation-plan.md`, `backend/README.md`, `database-schema.md`, `API_DOCUMENTATION.md`, `API_TESTING.md`, `SECURITY.md`, and `backend/.env.example`.
- **Tested (18/18 passed against live MongoDB Atlas!):** health endpoint, `401` auth checks, `403 CORS`, `400 INVALID_JSON`, `404` handler, AES-256-GCM encrypted `HttpOnly` cookie auth & tamper detection, Gemma 4 allowlist & `503 AI_UNAVAILABLE` check, Zod AI schema validation, magic-byte JPEG/PNG/WebP check, bcrypt hashing, coordinate/boundary/Haversine checks, Dijkstra stairs/blocked-edge avoidance, **plus full live MongoDB integration flow** (student/management/staff provisioning, cross-college `403` isolation, multipart upload, verify → block pathway → route rejected → maintenance staff self-approve blocked `403` → `awaiting_verification` → management approval → route restored, with automatic cleanup).
- **Pending live verification:** Live **Gemma 4** API key is **verified valid** and lists both official models (`gemma-4-26b-a4b-it`, `gemma-4-31b-it`), but Google returned a temporary `503 UNAVAILABLE` high-demand spike during testing; re-run inference test once demand clears to verify live structured JSON output.
- *Frontend still pending:* Full Stage 4 role dashboards, Stage 5 GPS reporting UI, Stage 6 Leaflet map UI, Stage 7 navigation UI, Stage 8 Gemma 4 draft UI wiring.

---

## 22. Pending Features

- [ ] Approval of Phase 1 docs and open assumptions (Phase 1 → Phase 2).
- [ ] Final tech stack, database, hosting, and campus zone decisions (Phase 2).
- [ ] Wireframes / UI/UX approval (Phase 3).
- [ ] Accessible frontend pages and components (Phase 4).
- [ ] Backend API server, file validation, and admin auth (Phase 5).
- [ ] Live official Google Gemma 4 multimodal API integration (Phase 6).
- [ ] Database persistence, campus node/edge data, and verified route finder (Phase 7).
- [ ] Automated, manual, accessibility, and security testing (Phase 8).
- [ ] Deployment, demo prep, and pitch readiness (Phase 9).

---

## 23. Known Limitations

1. **No Working Software Yet:** Only planning documentation exists at this stage.
2. **Single-Photo Uncertainty:** A single photograph cannot reliably measure exact engineering values such as ramp slope percentage, doorway clearance in centimeters, or tactile grip quality—human on-site verification remains necessary.
3. **Campus Data Coverage:** Accurate accessible routing depends on having verified campus node/pathway data. For the hackathon timeframe, coverage will likely focus on one well-modeled campus (or representative campus zone) rather than all campuses universally.
4. **API Availability & Rate Limits:** Official Google Gemma 4 API quotas, exact model IDs, latency, and image size constraints must be checked during Phase 6 against Janvi's API account.
5. **No Legal Compliance Certification:** RampRadar is an assistive reporting and navigation co-pilot, not an official ADA or statutory accessibility auditing tool.
6. **Authentication Scope:** Student accounts and SSO (e.g., college email login) are out of scope for initial MVP unless approved later.

---

## 24. Setup and Installation Instructions

> **Frontend Status:** Stage 2 Design System runnable locally. Backend, MongoDB, and Gemma 4 API setup are still pending.

To run the current Stage 2 frontend preview:
```bash
cd frontend
npm install
npm run dev
```
Then open the local URL printed by Vite (typically `http://localhost:5173`).

To verify a production build:
```bash
cd frontend
npm run build
```

Backend & official Google **Gemma 4** API environment setup will be added once backend implementation begins (never put `GEMMA_API_KEY` in `frontend/`).
