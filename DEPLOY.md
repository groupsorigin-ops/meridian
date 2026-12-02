# Deploying Meridian EPC to Vercel or Netlify

This package is pre-configured for **one-click serverless deployment** to either **Vercel** or **Netlify**, as well as standard Node.js hosting.

## Source completeness

The workspace entry point is `src/main.tsx`. If the exported UI or API source is missing, the build publishes `recovery/index.html` as a status page instead of publishing a broken workspace. The build log lists the missing paths. Restore the complete export, keeping the original `src/`, `server/`, and `netlify/functions/` directory structure, to build the workspace again. The status page does not serve the workspace API.

## 1. Environment Variables (Required on Both Platforms)

Set these in **Vercel Project Settings → Environment Variables** or **Netlify Site Settings → Environment Variables**:

| Variable | Required | Description |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | **Yes** | Google Gemini API key for live web search grounding, prompt optimization, and extraction. |
| `WORKSPACE_API_TOKEN` | Recommended | Shared Bearer token to protect `/api/*` endpoints in production. Leave unset only for open internal demos. |
| `OPENROUTER_API_KEY` / `GROQ_API_KEY` / `OPENCODE_API_KEY` | Optional | Alternative free-tier AI provider keys selectable in **Settings**. |
| `DATABASE_URL` | Optional (Prod) | PostgreSQL 16+ connection string. Apply `db/schema.sql` for multi-tenant Row-Level Security persistence. |

> **Serverless Storage Note:** Without `DATABASE_URL`, `server/store.ts` automatically uses `/tmp/meridian-epc-data/epc-workspace.json` on Vercel/Netlify so the app runs immediately with zero setup. Data in `/tmp` is ephemeral across cold starts—export your `.xlsx` workbook or connect PostgreSQL (`db/schema.sql`) for durable team persistence.

---

## 2. Deploy to Vercel

1. Push this folder to GitHub/GitLab/Bitbucket (or run `npx vercel` from the project root).
2. Vercel auto-detects `vercel.json`:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **API Handler:** `api/index.ts` (routes `/api/*` to the Express app).
3. Add `GEMINI_API_KEY` in Environment Variables and deploy.
4. Verify `/api/health` returns `{"ok":true,"geminiConfigured":true,"deploymentMode":"vercel",...}`.

---

## 3. Deploy to Netlify

1. Connect the repository to Netlify (or run `npx netlify deploy --prod` after `npm install && npm run build`).
2. Netlify auto-detects `netlify.toml`:
   - **Build Command:** `npm run build`
   - **Publish Directory:** `dist`
   - **Functions Directory:** `netlify/functions` (`netlify/functions/api.ts` wraps Express via `serverless-http`).
   - **Redirects:** `/api/*` → `/.netlify/functions/api/:splat`, `/*` → `/index.html`.
3. Add `GEMINI_API_KEY` in **Site configuration → Environment variables** and trigger a deploy.
4. Verify `/api/health` returns `{"ok":true,"geminiConfigured":true,"deploymentMode":"netlify",...}`.
