# design.md — RampRadar UI/UX Design & Accessibility Specification

> **Document Status:** Proposed Design System — Documentation & Planning Only (Awaiting Janvi's Approval)
> **Project:** RampRadar — The AI Campus Accessibility Co-Pilot
> **Accessibility Target:** **WCAG 2.2 Level AA**
> **Last Updated:** 2026-12-29
> **Consistency Note:** Every role, screen, status badge, and folder reference matches [architecture.md](file:///c:/Users/JANVI/OneDrive/Desktop/RampRadar/architecture.md).

---

## 1. Brand Identity and Visual Direction

### Who RampRadar Looks Like
RampRadar should feel like a **dependable, modern university SaaS platform**—closer to clean academic operations software than a flashy startup demo or a generic dark-mode AI chatbot.

### Core Personality
- **Trustworthy:** Students rely on verified routes; college officers rely on clear records.
- **Calm & Clear:** High readability, generous white space, and predictable layouts reduce cognitive load.
- **Honest:** Visual separation immediately distinguishes **AI-generated drafts** (subtle light-purple dashed/labeled callouts) from **human-verified facts** (solid crisp status badges with checkmark icon).
- **Accessible by Default:** Accessibility is built into the visual language—never treated as an afterthought.

### Explicit Visual Anti-Patterns (What We Avoid)
- Excessive multi-color gradients or neon glow effects.
- Heavy glassmorphism, blurred overlays, or low-contrast translucent cards.
- Generic "AI sparkle" hero sections, floating abstract blobs, or sci-fi typography.
- Decorative bouncy/parallax animations that distract or trigger motion sensitivity.
- Overcrowded KPI walls with 12 competing charts on one screen.
- Ultra-pill rounded corners on every container (use restrained, crisp border radii).

---

## 2. Colour Palette and Design Tokens

### Primary Brand Colours (Mandatory)
| Token Name | Hex | Role | Contrast Notes (Verified) |
| --- | --- | --- | --- |
| `--color-surface-lavender` | `#F4F0FF` | Subtle accent surfaces (active sidebar item, AI draft callout tint, highlighted info panel) | Pairs with `#5B43B5` (**6.43:1**), `#2864C7` (**5.02:1**), `#475569` (**6.77:1**) |
| `--color-surface-white` | `#FFFFFF` | Cards, tables, forms, modals, top bar, sidebar background | Pairs with `#1E293B` (**14.63:1**), `#2864C7` (**5.62:1**), `#5B43B5` (**7.20:1**) |
| `--color-primary-blue` | `#2864C7` | Primary buttons, links, active tabs, selected map route, focus rings | On `#FFFFFF`: **5.62:1** (AA normal text); on `#F8F9FF`: **5.35:1** |
| `--color-deep-purple` | `#5B43B5` | Brand mark, AI Draft badge text/border, secondary high-emphasis accents, active nav indicator | On `#FFFFFF`: **7.20:1** (AAA); on `#F4F0FF`: **6.43:1** |
| `--color-bg-app` | `#F8F9FF` | Main page canvas behind white cards | Pairs with `#1E293B` (**13.92:1**) and `#475569` (**7.21:1**) |

### Supporting Neutral Tokens
| Token Name | Hex | Usage | Contrast vs. `#FFFFFF` |
| --- | --- | --- | --- |
| `--color-text-primary` | `#1E293B` | Headings, body text, table values | **14.63:1** (AAA) |
| `--color-text-secondary` | `#475569` | Captions, metadata, table headers, secondary labels | **7.58:1** (AAA) |
| `--color-text-muted` | `#64748B` | Helper text, placeholders *(never for critical warnings)* | **4.76:1** (AA normal) |
| `--color-border-subtle` | `#CBD5E1` | Decorative card dividers & horizontal rules only | 1.48:1 *(decorative only)* |
| `--color-border-strong` | `#64748B` | Interactive input/select borders & checkbox outlines (WCAG 1.4.11 non-text ≥ 3:1) | **4.76:1** (Passes UI AA) |
| `--color-primary-blue-hover` | `#1F4E9E` | Hover/active state for primary blue buttons | **7.95:1** |
| `--color-deep-purple-hover` | `#483494` | Hover/active state for deep purple actions | **9.57:1** |

### Semantic Status Tokens (Always Paired with Text + Icon)
| Status | Background | Text / Border | Contrast Ratio | Used For |
| --- | --- | --- | --- | --- |
| **Verified / Resolved / Open** | `#DCFCE7` | `#166534` | **6.49:1** | `verified` (pathway open/confirmed), `resolved`, `completed` |
| **Pending / Caution** | `#FEF3C7` | `#92400E` | **6.37:1** | `pending_review`, `awaiting_verification`, `caution` |
| **Blocked / Critical / Error** | `#FEE2E2` | `#991B1B` | **6.80:1** | `temporarily_blocked`, `critical` severity, `rejected`, form errors |
| **Assigned / In Progress / Info** | `#DBEAFE` | `#1E40AF` | **7.15:1** | `assigned`, `in_progress`, verified route info |
| **AI Draft (Unverified)** | `#F4F0FF` | `#5B43B5` | **6.43:1** | **Gemma 4** draft analysis callouts (always paired with dashed `1px` `#5B43B5` border & `"AI Draft — Not Verified"` label) |

> **WCAG Rule:** Never convey meaning by color alone. Every badge includes a clear **text label + small outline icon** (e.g., checkmark for Verified, clock for Pending, alert-triangle for Blocked, sparkle-info/document icon for AI Draft).

---

## 3. Typography

- **Primary Font Family:** `Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` (clean, legible, great numeric alignment; loads fast and has safe system fallbacks).
- **Monospace (IDs & Codes only):** `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` (for report IDs like `RPT-1042` or college codes like `EEC-01`).
- **Tabular Numerals:** Apply `font-variant-numeric: tabular-nums;` on KPI numbers, distances, and table date/count columns so columns align vertically.

| Role | Size | Weight | Line Height | Usage |
| --- | --- | --- | --- | --- |
| Page Title (`H1`) | `28px` (`1.75rem`) | `700` | `1.25` | Top heading of each dashboard/page |
| Section Heading (`H2`) | `20px` (`1.25rem`) | `600` | `1.3` | Major cards, modal titles, form sections |
| Card Title (`H3`) | `16px` (`1rem`) | `600` | `1.4` | Table titles, detail panels, route cards |
| Body Text | `15px` (`0.9375rem`) | `400` | `1.55` | Descriptions, instructions, AI summaries |
| Form Label | `14px` (`0.875rem`) | `600` | `1.4` | Always visible above inputs (never placeholder-only) |
| Table / Meta / Badge | `13px` (`0.8125rem`) | `500` | `1.4` | Table cells, timestamps, status badges |
| Legal / AI Disclaimer | `12px` (`0.75rem`) | `400` | `1.45` | Fine-print reminders (still ≥ 4.5:1 contrast) |

**Minimum body rule:** Keep readable prose between `55–75` characters per line and avoid body text smaller than `14px`.

---

## 4. Spacing, Shape & Elevation System

### Spacing Scale (`4px` base unit)
- `--space-1`: `4px` (tight icon-to-label gap)
- `--space-2`: `8px` (compact inline spacing)
- `--space-3`: `12px` (form hint spacing, badge padding)
- `--space-4`: `16px` (standard gap between fields or small cards)
- `--space-6`: `24px` (card internal padding, section gaps)
- `--space-8`: `32px` (major page section spacing)
- `--space-12`: `48px` (auth page margins / empty state breathing room)

### Restrained Border Radii
- Inputs & buttons: `6px`
- Cards, tables, alerts & callouts: `8px`
- Modals: `10px`
- Status badges: `4px` (crisp SaaS pill-lite tags, not bulky ovals everywhere)

### Minimal Elevation (Flat-First Approach)
- Standard cards: `1px solid #CBD5E1` border on `#FFFFFF` with **no heavy drop shadow**.
- Popovers/modals/dropdowns only: `0 8px 24px rgba(30, 41, 59, 0.08)` subtle shadow.

---

## 5. Buttons and Form Styles

### Buttons
- **Minimum touch/click target:** `44px` height (`min-height: 44px`) on mobile and primary actions (exceeds WCAG 2.2 AA `24×24px` target size minimum).
- **Primary Button:** Background `#2864C7`, text `#FFFFFF`, hover `#1F4E9E`, `6px` radius, `font-weight: 600`.
- **Secondary Button:** Background `#FFFFFF`, border `1px solid #2864C7`, text `#2864C7`, hover background `#F4F0FF`.
- **AI Action Button (e.g., "Analyze with Gemma 4"):** Background `#5B43B5`, text `#FFFFFF`, hover `#483494` — clearly distinct so users know an AI request will run.
- **Ghost / Cancel Button:** Transparent background, text `#475569`, hover background `#F4F0FF`.
- **Destructive Action (e.g., Suspend / Reject):** Background `#FFFFFF`, border `1px solid #991B1B`, text `#991B1B`; solid `#991B1B` only inside a confirmation modal.
- **Disabled State:** Visual dimming **plus** `disabled` attribute and clear helper text explaining *why* it is disabled (e.g., *"Add a photo and description to analyze"*).
- **Focus Ring (All interactive elements):** `outline: 3px solid #2864C7; outline-offset: 2px;` — never removed (`outline: none` is forbidden).

### Forms
- Every input has a **persistent visible `<label>`** linked via `htmlFor`/`id`.
- Required fields show a clear text indicator (`*` with legend *"Fields marked * are required"*).
- Input border: `1px solid #64748B` (passes 4.76:1 non-text contrast).
- Error state: `2px solid #991B1B` border + inline error message right below the field with `role="alert"` and `aria-describedby`.
- Helper text stays directly below the label or input (never hidden inside tooltip-only icons).

---

## 6. Cards and Tables

### KPI / Summary Cards
- Clean `#FFFFFF` background, `1px solid #CBD5E1` border, `20px` padding.
- Layout: Small uppercase/muted label → Large bold tabular number → Short contextual line (e.g., *"+2 this week"* or *"Updated 10m ago"*).
- Maximum **4 KPI cards** in a single top row on desktop (2×2 on tablet, stacked on mobile).

### Data Tables
- Contained in a `#FFFFFF` bordered wrapper with horizontal scroll fallback (`overflow-x: auto`) on narrow screens.
- Table header: `#F8F9FF` background, `#475569` `13px` semibold text, `1px solid #CBD5E1` bottom border.
- Row height: comfortable `52px–56px` with subtle `#F4F0FF` hover highlight.
- Column discipline: keep desktop tables to **5–7 essential columns**; put full details in a dedicated detail page or slide-over drawer.
- Always include **search/filter bar** above management tables and clear pagination when lists grow.
- Mobile view (`< 768px`): collapse dense rows into clean stacked summary cards so students/staff never pinch-zoom tables.

---

## 7. Sidebar and Navigation

### Application Shell (Authenticated Dashboards)
- **Left Sidebar (`248px` fixed width on desktop, `#FFFFFF` background, right border `#CBD5E1`):**
  - Top: RampRadar wordmark + subtle role badge (e.g., *Student*, *College Management*, *Platform Admin*, *Maintenance*).
  - Middle: 4–6 clear navigation links max, grouped cleanly with icon + text label.
  - Active nav item: `#F4F0FF` background, `#5B43B5` text (`font-weight: 600`), `3px` left border `#5B43B5`.
  - Bottom: Logged-in user name, college name, and *Sign Out* button.
- **Top Bar (`64px` height, `#FFFFFF` background, bottom border `#CBD5E1`):**
  - Left: Page title (`H1`) or breadcrumb (`Reports / RPT-1042`).
  - Right: Primary contextual action (e.g., *+ Report Barrier* for students, *+ Assign Task* for management) + simple notification/status indicator.
- **Skip Link:** First focusable element on every page is *"Skip to main content"* (visible on keyboard focus).
- **Mobile Navigation (`< 1024px`):** Sidebar becomes an accessible slide-out drawer toggled by a labeled hamburger button (`aria-expanded`, traps focus when open, closes on `Escape`).

---

## 8. Responsive Layout

| Breakpoint | Range | Layout Behavior |
| --- | --- | --- |
| **Desktop** | `≥ 1280px` | Fixed `248px` sidebar + fluid main area (`max-width: 1200px` centered inside workspace), 4-col KPI row, side-by-side detail panels. |
| **Laptop / Tablet Landscape** | `1024px–1279px` | Fixed `220px` sidebar, 2×2 or 4-col KPI grid, comfortable table padding. |
| **Tablet Portrait** | `768px–1023px` | Collapsible drawer sidebar, 2-col KPI row, stacked form/map split views. |
| **Mobile** | `< 768px` | Drawer nav, single-column stacked layout, `44px+` full-width primary CTAs, camera/photo upload optimized for phone use, tables convert to cards. |

---

## 9. Accessibility Requirements (WCAG 2.2 AA Checklist)

Every screen built in RampRadar must satisfy these core criteria:

1. **Perceivable**
   - Text contrast ≥ **4.5:1** normal text, ≥ **3:1** large text (18pt+/14pt bold).
   - Non-text UI contrast ≥ **3:1** for input borders, icons, focus rings, and chart series.
   - Color is **never** the sole indicator (always pair with label + icon).
   - Meaningful `alt` text for barrier photos (e.g., *"Uploaded photo of Block B east entrance ramp"*); empty `alt=""` for decorative icons.
   - Support browser zoom up to **200%** and reflow at `320px` width without horizontal scrolling of body prose.
2. **Operable**
   - 100% keyboard operable (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape`).
   - Focus order matches visual reading order; visible `3px` `#2864C7` focus ring; **Focus Not Obscured** (WCAG 2.2 SC 2.4.11 — sticky headers must not hide focused inputs).
   - Target size ≥ `44×44px` on primary controls (exceeds WCAG 2.2 SC 2.5.8).
   - Respect `prefers-reduced-motion: reduce` (disable non-essential transitions).
3. **Understandable**
   - Plain English labels and error messages explaining *what went wrong* and *how to fix it*.
   - Consistent navigation placement across every role dashboard.
   - No silent timeouts or surprise auto-submits; draft review requires explicit user confirmation.
   - Accessible authentication (WCAG 2.2 SC 3.3.8 — allow password paste and password visibility toggle; no cognitive puzzle CAPTCHAs).
4. **Robust**
   - Valid semantic HTML landmarks (`<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>`).
   - Proper `<table scope="col">`, `aria-live="polite"` announcements when Gemma 4 analysis finishes or a route updates, and `role="alert"` for errors.
   - Interactive maps **always** provide a text-based accessible alternative (dropdown start/end selectors + step-by-step plain-language route list).

---

## 10. System States: Loading, Error, Success & Empty

| State | Design Treatment | Example Copy |
| --- | --- | --- |
| **Loading (Page / Table)** | Neutral `#F4F0FF` / `#E2E8F0` static skeleton blocks (subtle shimmer disabled under reduced-motion) + `aria-busy="true"`. | *"Loading campus reports..."* |
| **Loading (Gemma 4 AI)** | Dedicated purple-tinted progress card with step text, elapsed hint, and `aria-live="polite"`. Disable double-submit. | *"Analyzing your photo and description with Google Gemma 4. This usually takes a few seconds."* |
| **Error (Validation / API)** | `#FEE2E2` banner with `#991B1B` border/text + alert icon + actionable retry button. | *"Could not connect to Gemma 4 right now. Please try again or submit your report manually without AI analysis."* |
| **Success** | `#DCFCE7` banner with `#166534` text + checkmark icon + clear next step link. | *"Report RPT-1042 submitted for College Management review. Track its status under My Reports."* |
| **Empty** | Clean centered card (`max-width: 440px`), simple outline icon, short explanation, and **one** primary action button. | *"No reports submitted yet. Help improve campus access by reporting a barrier you notice."* → **[Report a Barrier]** |

---

## 11. Shared Core Flow Specifications

### 11.1 Login & Registration
- Centered single card (`max-width: 440px`) on `#F8F9FF` background — no busy split-screen illustrations or fake marketing statistics.
- Clean RampRadar wordmark + short 1-line subtitle: *"Campus Accessibility Management & Verified Navigation."*
- **Login:** Email, password (with show/hide toggle, paste allowed), error banner, *Sign In* button, link to Student Registration.
- **Student Registration:** Full Name, College selector (populated from `/api/v1/colleges/public`), Email, Password + clear requirements text. Note stating: *"Staff and College Management accounts are created by your institution or Platform Admin."*

### 11.2 Accessibility Issue Reporting & Image Upload
- Clean **3-step progress indicator** (`1. Photo & Details` → `2. Review AI Draft` → `3. Submitted`), using plain labels + step state (not color alone).
- **Step 1 — Input Form:**
  - **Image Upload Dropzone:** Clear dashed `2px` `#64748B` border on `#FFFFFF`; accepts click-to-browse, drag-and-drop, and mobile camera capture (`accept="image/jpeg,image/png,image/webp"`). Shows instant thumbnail preview, file name, size, and *Remove / Replace* button.
  - **Privacy Reminder (inline):** *"Please avoid photographing people's faces, ID cards, or license plates."*
  - **Text Description:** Required textarea explaining what the student sees/experienced (character counter + example placeholder).
  - **Location Selection:** Building dropdown + optional campus node/pathway dropdown + free-text location details (e.g., *"Near east staircase door"*).
  - **Actions:** Primary purple button **[Analyze with Gemma 4]** + quiet secondary link **[Skip AI & Fill Manually]** (honest fallback!).

### 11.3 AI Analysis Result Screen (Draft Review)
- Side-by-side desktop layout (stacked on mobile):
  - **Left Column:** Uploaded photo + student's original description + location (read-only reference).
  - **Right Column:** **Gemma 4 Draft Observation Card** (`#F4F0FF` subtle tint, dashed `1px solid #5B43B5` border):
    - **Prominent Top Badge:** `[AI Draft — Not Yet Verified]`
    - **Disclaimer Strip:** *"Generated by Google Gemma 4 from your photo and text. It is a helpful draft—not a verified accessibility fact."*
    - **Editable Draft Fields** (pre-filled from Gemma 4, fully editable by student):
      - Suggested Title
      - Possible Barrier Type dropdown
      - Suggested Severity selector (`low` / `medium` / `high` / `critical`)
      - Summary & Observable Details (`visible_evidence`)
      - Who May Be Affected (`potential_impacts`)
    - **Read-only Transparency Sections:**
      - *What the photo alone cannot confirm* (`uncertainty_notes`)
      - *Suggested on-site verification checklist* (`verification_checklist`)
    - **Explicit Confirmation Checkbox:** *"I reviewed these details and understand this report must be verified by college management."*
    - **Actions:** **[Submit for Verification]** (blue primary) and **[Edit Photo / Description]** (secondary).

### 11.4 Report Tracking
- Accessible horizontal status stepper (vertical on mobile):
  `Pending Review` → `Verified` → `Assigned / In Progress` → `Awaiting Verification` → `Resolved` (or `Rejected` with reason banner).
- Displays photo, student note, separate collapsible *"Original AI Draft (Unverified)"* section, human verification timestamp/notes, and linked maintenance status (without exposing staff private data).

### 11.5 Maintenance Task Management
- Split into **Task Summary Header** (Priority badge, Status badge, Due date, Building/Location) + **Work Panel**:
  - Verified barrier summary + original photo + Management instructions.
  - Status update selector (`In Progress`, `Blocked — Needs Parts`, `Ready for Verification`).
  - Completion evidence uploader (photo required before submitting `Ready for Verification`).
  - Maintenance notes log (chronological, plain text with author & timestamp).

### 11.6 Campus Map and Verified Route Guidance
- Two-panel layout (desktop: `380px` controls/directions panel + fluid interactive map; mobile: tabs toggling **Directions List** and **Map View** so screen-reader & mobile users have effortless access).
- **Controls:** Start Location dropdown, Destination dropdown, checkbox *"Step-free routes only"*, button **[Find Accessible Route]**.
- **Route Legend:** Solid blue line = *Verified accessible route*; Red dashed segment + alert icon = *Verified blocked pathway*; Amber dot = *Unverified pending notice (caution only)*.
- **Step-by-Step Directions Card:** Numbered plain-language steps with total distance (`m`), surface note, `last_verified_at` timestamp, and explicit callout of any **verified barriers avoided** (and honest disclaimer if no verified route is available).

### 11.7 Analytics View
- Keep focused and scannable (avoid overcrowded dashboards):
  - Row 1: 4 clean KPI cards (Open Reports, Verified Active Barriers, Avg. Resolution Time, Resolved This Month).
  - Row 2: Two clean charts using accessible palette (`#2864C7`, `#5B43B5`, `#166534`, `#92400E` — always paired with labels/values or accompanying data table toggle for screen readers):
    1. *Reports by Barrier Type* (horizontal bar chart).
    2. *Issues by Building* (simple bar chart).
  - Row 3: *Recent Status Changes / Audit Summary* compact table.

---

## 12. Role-Specific Dashboard Specifications

### A. Platform Admin Dashboard (`platform_admin`)
- **Purpose:** Global governance across registered colleges, user accounts, roles, and platform health.
- **Sidebar Navigation:**
  1. Overview
  2. Colleges
  3. Users & Roles
  4. Activity & Audit Logs
  5. System Settings
- **Overview Page Structure:**
  - Top Row (4 KPIs): Active Colleges, Total Users, Total Reports Processed, Pending College Approvals.
  - Main Left (2/3): **Colleges Directory Table** (Name, Code, Status badge, Users count, Open Reports, Action: *Manage*).
  - Main Right (1/3): **Recent Platform Activity** (chronological compact feed from `audit_logs`).
- **Key UX Details:** Clean confirmation modals before suspending a college or changing a user's role. Settings page groups *Upload Limits*, *AI Disclaimer Text*, and *Feature Toggles* into bordered cards with explicit *Save Changes* buttons.

### B. College Management Dashboard (`college_management`)
- **Purpose:** Central operations hub for reviewing reports, inspecting Gemma 4 drafts, assigning maintenance, managing campus infrastructure, and monitoring analytics.
- **Sidebar Navigation:**
  1. Overview
  2. Reports Queue *(with numeric badge showing `pending_review` count)*
  3. Maintenance Tasks
  4. Campus Map & Buildings
  5. Analytics
  6. Audit Log
- **Overview Page Structure:**
  - Top Row (4 KPIs): Pending Review, Verified Active Barriers, In Maintenance, Resolved This Month.
  - Primary Action Card: **Needs Review Queue** (table of newest `pending_review` reports — Photo thumb, Title, Building, AI Suggested Severity badge, Submitted date, Action: *Review*).
  - Secondary Split Row: **Verified Campus Issues Mini-Map** + **Overdue / Awaiting Verification Tasks** list.
- **Key UX Details:** On a report detail page, **original photo + student text**, **Gemma 4 unverified draft**, and **Management Verification Decision panel** sit clearly separated. Buttons make consequences crystal clear:
  - *Verify & Block Pathway* (explicit checkbox choosing which `campus_edge` to temporarily block)
  - *Verify (Advisory Only — Does Not Block Route)*
  - *Reject Report* (requires reason text)
  - Once verified: primary action becomes **[Assign Maintenance Task]**.

### C. Student / Reporter Dashboard (`student`)
- **Purpose:** Fast, calm self-service hub for navigating campus safely, reporting barriers with Gemma 4, and tracking personal submissions.
- **Sidebar Navigation:**
  1. Home
  2. Find Accessible Route
  3. Report a Barrier
  4. My Reports
  5. Active Campus Alerts
- **Home Page Structure:**
  - Friendly, practical header: *"Welcome back, [Name]. Where are you heading today?"*
  - **Two Equal Hero Action Cards (clean white cards, thin border, no flashy banner):**
    1. **Find Accessible Route** (Blue primary CTA) — quick start/destination pickers right inside the card.
    2. **Report a Barrier** (Deep Purple CTA) — *"Upload a photo and description to draft a report with Gemma 4."*
  - **Active Verified Alerts** (concise list of current verified blockers in the student's college, max 3–5 with *"View all"* link).
  - **My Recent Reports** (compact status tracker cards showing latest state of up to 3 personal submissions).
- **Key UX Details:** Mobile-first clarity—students standing near a blocked ramp should reach the photo upload and submit flow in 2 taps without clutter.

### D. Maintenance Staff Dashboard (`maintenance_staff`)
- **Purpose:** Focused, distraction-free field work dashboard showing **only** assigned tasks and repair completion actions.
- **Sidebar Navigation:**
  1. My Tasks
  2. Completed History
  3. Campus Reference Map *(read-only)*
- **My Tasks Page Structure:**
  - Top Row (3 concise KPIs): Assigned / New, In Progress, Awaiting Approval.
  - Filter tabs: *All Active* | *High Priority* | *Due Soon* | *Needs Info*.
  - **Task Cards / Compact Table:** Task ID, Barrier Title, Building / Exact Location, Priority badge, Due Date, Status badge, CTA: *Open Task*.
- **Key UX Details:** Large `44px+` mobile-friendly buttons for updating task status and taking/uploading completion proof photos directly from a phone on-site. Submitting proof clearly states: *"Sent to College Management to confirm resolution before reopening the pathway."*

---

## 13. Design-to-Code Mapping

When implementation begins (after approval), design assets map straight to the folder structure documented in [architecture.md](file:///c:/Users/JANVI/OneDrive/Desktop/RampRadar/architecture.md):

| Design Area | Planned Location |
| --- | --- |
| Color, typography, spacing, focus tokens | `frontend/src/styles/tokens.css` & `global.css` |
| Buttons, Inputs, Badges, Cards, Tables, Modals | `frontend/src/components/ui/` |
| AppShell, Sidebar, TopBar, MobileNav, SkipLink | `frontend/src/components/layout/` |
| Loading, Error, Empty, Success states | `frontend/src/components/states/` |
| Login & Student Registration | `frontend/src/features/auth/` |
| Platform Admin Dashboard & screens | `frontend/src/features/platform/` |
| College Management Dashboard, Review & Analytics | `frontend/src/features/college/` |
| Student Home, Report, AI Draft Review, Route Finder | `frontend/src/features/student/` |
| Maintenance Staff Tasks & Evidence Upload | `frontend/src/features/maintenance/` |
