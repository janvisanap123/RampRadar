# DEPLOYMENT.md — RampRadar Deployment Guide (Cloudflare + Render + MongoDB Atlas)

This deployment setup keeps **100% of RampRadar working reliably** with zero risky rewrites:

- **Frontend (`frontend/`)** → **Cloudflare Workers Static Assets** (global HTTPS CDN, instant SPA routing via official `cf` CLI)
- **Backend (`backend/`)** → **Render Web Service** (keeps Express + Mongoose + AES-256-GCM encrypted `HttpOnly` cookies + magic-byte upload safety + Dijkstra routing + official **Google Gemma 4 ONLY** API intact)
- **Database** → **MongoDB Atlas** (already connected & verified!)

---

## Step 1: Push Latest Code to GitHub
Make sure `backend/.env` is **NOT** staged (`.gitignore` already excludes it):
```powershell
git status
git add .
git commit -m "Complete full-stack RampRadar with encrypted cookies and deploy configs"
git push origin main
```

---

## Step 2: Deploy Backend (`backend/`) on Render

1. Go to https://render.com and sign in with GitHub.
2. Click **New + → Blueprint** (reads [render.yaml](render.yaml) automatically) — OR **New + → Web Service** pointing to your `RampRadar` repo with:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/v1/health`
3. Add these **Environment Variables** in Render's dashboard (never commit them to GitHub!):
   - `NODE_ENV` = `production`
   - `COOKIE_SAME_SITE` = `none` *(required so encrypted `HttpOnly` cookies work from Cloudflare HTTPS → Render HTTPS)*
   - `MONGODB_URI` = your MongoDB Atlas connection string
   - `GEMMA_API_KEY` = your official Google AI Studio Gemma 4 key
   - `GEMMA_MODEL_ID` = `gemma-4-31b-it` (or `gemma-4-26b-a4b-it`)
   - `JWT_ACCESS_SECRET` = strong random 32+ char string
   - `JWT_REFRESH_SECRET` = strong random 32+ char string
   - `COOKIE_ENCRYPTION_KEY` = 64 hex chars (generate locally: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
   - `PUBLIC_API_BASE_URL` = your Render service URL (e.g. `https://rampradar-backend.onrender.com`)
   - `CLIENT_ORIGIN` = your Cloudflare URL from Step 3 (update after Step 3!)
4. In **MongoDB Atlas → Network Access**, allow Render to connect (for hackathon demo: temporarily allow `0.0.0.0/0`, or add Render's outbound IPs).
5. Verify your live backend opens `https://<your-render-url>/api/v1/health` with `"database": "connected"` and `"aiPolicy": "Gemma 4 ONLY"`.

> **Important Note on Photo Uploads in Production:** Render's free tier disk resets on restart. For permanent uploaded photos beyond a hackathon demo, swap `backend/src/services/storage.service.js` to **Cloudflare R2** (or S3/Cloudinary).

---

## Step 3: Deploy Frontend (`frontend/`) on Cloudflare Workers Static Assets

Uses Cloudflare's official **`cf` CLI** (recommended for new projects without a Wrangler file):

```powershell
# 1. Install the official Cloudflare CLI (requires Node 22.18+)
npm install --global cf

# 2. Sign in to your Cloudflare account (opens browser)
cf auth login

# 3. Go to the frontend folder and initialize Cloudflare config for the React + Vite SPA
cd frontend
cf init .
```

During `cf init .`, make sure `cloudflare.config.ts` includes:
- `compatibilityDate: "2026-12-29"`
- `worker.assets.notFoundHandling: "single-page-application"` (so refreshing `/login` or `/student/report` works cleanly!)
- Observability enabled (`logs.enabled: true` and `traces.enabled: true`).

Then set your live backend URL for the Vite build and deploy:
```powershell
$env:VITE_API_BASE_URL="https://<your-render-url>/api/v1"
npm run build
cf deploy
```

*(Copy the live `https://rampradar.<your-subdomain>.workers.dev` URL printed by Cloudflare!)*

---

## Step 4: Connect CORS Between Cloudflare & Render
1. Go back to **Render → rampradar-backend → Environment**.
2. Set `CLIENT_ORIGIN` to your exact Cloudflare URL (no trailing slash!):
   ```text
   https://rampradar.<your-subdomain>.workers.dev
   ```
3. Render automatically restarts. Now test **Sign Up → Encrypted Cookie Login → Report Barrier → Campus Map → Navigate Campus** live on your Cloudflare URL!

---

## AI Policy Reminder
Do **not** enable Cloudflare Workers AI models on this project. RampRadar strictly uses **Google DeepMind Gemma 4 ONLY** via `GEMMA_API_KEY` on the backend.
