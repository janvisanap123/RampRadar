# RampRadar Backend API

> Node.js + Express + MongoDB (Mongoose) backend for **RampRadar — AI-Powered Campus Accessibility Co-Pilot**.
> **AI Policy:** Official **Google DeepMind Gemma 4 ONLY** (`gemma-4-31b-it` / `gemma-4-26b-a4b-it`). Zero alternative AI models or fallbacks.

## Quick Setup

1. Install dependencies:
   ```bash
   cd backend
   npm install
   ```
2. Create your local environment file (never commit `.env`):
   ```bash
   cp .env.example .env
   ```
3. Fill in `MONGODB_URI`, strong random `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` (32+ chars), and optionally `GEMMA_API_KEY` (official Google AI Studio key for Gemma 4).
4. Optional seed (creates Parul University pilot record shell with **unverified** geometry flag, default settings, and Platform Admin if `SEED_PLATFORM_ADMIN_PASSWORD` is provided):
   ```bash
   npm run seed
   ```
5. Start the server:
   ```bash
   npm run dev
   ```
6. Verify health:
   ```text
   GET http://localhost:5000/api/v1/health
   ```

## Running Tests

- Unit & API tests (no DB required):
  ```bash
  npm test
  ```
- Full live MongoDB integration tests (requires a disposable test MongoDB URI):
  ```bash
  TEST_MONGODB_URI="mongodb+srv://..." npm test
  ```

## Folder Overview

```text
backend/
├── .env.example
├── src/
│   ├── config/        # env.js (strict Gemma 4 allowlist), database.js
│   ├── middleware/    # auth, role & college scope, validate, sanitize, upload, error
│   ├── models/        # 11 Mongoose models with indexes
│   ├── modules/       # auth, users, colleges, campus, reports, ai, navigation,
│   │                  # maintenance, notifications, analytics, audit, settings
│   ├── services/      # storage (magic bytes), geolocation (EXIF/Haversine), audit, notification
│   ├── utils/         # constants, apiError, apiResponse, asyncHandler, security, safeLogger
│   ├── seeds/         # seedInitialData.js (honest pilot seed — zero fake coords)
│   ├── app.js         # Express app factory
│   └── server.js      # HTTP bootstrap & graceful shutdown
└── tests/
    ├── unit.test.js
    └── api.test.js
```

See also: [database-schema.md](../database-schema.md), [API_DOCUMENTATION.md](../API_DOCUMENTATION.md), [API_TESTING.md](../API_TESTING.md), and [SECURITY.md](../SECURITY.md).
