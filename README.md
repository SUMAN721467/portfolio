# Suman Samanta — Professional Cinematic Portfolio & CMS

Personal portfolio website and private single-administrator CMS for **Suman Samanta** (*Cinematographer | Photographer | Video Editor*).

- **Frontend:** Vite + React + TypeScript (strict) + Tailwind CSS + Framer Motion + React Router
- **Backend:** Node.js + Express + TypeScript (`server/`)
- **Database & Auth:** Supabase PostgreSQL + Supabase Auth (single administrator, RLS)
- **Media:** Cloudinary signed uploads + YouTube / Vimeo / Cloudinary lazy-loaded video player

---

## 1. Remove Unused Next.js Files (Optional Disk Cleanup)

Because this workspace was converted from Next.js back to **Vite + TypeScript + Tailwind + Node.js**, run this once in PowerShell to remove the leftover Next.js files from disk (`tsconfig.app.json` and `eslint.config.js` already exclude them):

```powershell
Remove-Item -Recurse -Force -ErrorAction SilentlyContinue src/app, src/middleware.ts, src/lib/supabase/server.ts, src/lib/supabase/admin.ts, src/lib/supabase/auth.ts, src/lib/cloudinary.ts, src/lib/email.ts, src/lib/rate-limit.ts, next.config.ts, next-env.d.ts, eslint.config.mjs, .next
```

---

## 2. Install & Configure Environment Variables

```bash
npm install
```

Copy `.env.example` to `.env` and fill in your credentials:

```powershell
Copy-Item .env.example .env
```

### Vite Browser Variables (safe with Supabase RLS)
- `VITE_SITE_URL` — Public site URL (e.g. `http://localhost:5173` locally)
- `VITE_SUPABASE_URL` — Supabase project URL
- `VITE_SUPABASE_ANON_KEY` — Supabase anon public key
- `VITE_CLOUDINARY_CLOUD_NAME` — Cloudinary cloud name

### Node.js Server-Only Variables (never exposed to browser)
- `PORT` — Node.js Express server port (default `4000`)
- `SUPABASE_URL` — Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service-role key
- `ADMIN_LOGIN_ID` — Fixed single-administrator login ID
- `ADMIN_LOGIN_PASSWORD` — Fixed single-administrator password
- `ADMIN_SESSION_SECRET` — Secret used to sign `HttpOnly` admin session cookies
- `ADMIN_EMAIL` — Optional Supabase Auth admin email
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — Cloudinary credentials for signed uploads & deletion
- `RESEND_API_KEY`, `ENQUIRY_NOTIFICATION_EMAIL` — Optional email alerts for new enquiries

---

## 3. Supabase Database & Single-Admin Setup

1. Create a project at [Supabase](https://supabase.com/).
2. Run [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql) in the Supabase **SQL Editor**.
3. Disable public signups in Supabase **Authentication &rarr; Providers &rarr; Email**.
4. Create one administrator user in **Authentication &rarr; Users** matching `ADMIN_EMAIL`.

---

## 4. Development & Production Commands

```bash
# Run both Vite frontend (port 5173) and Node.js Express API (port 4000)
npm run dev

# Type-check client + Node.js server
npm run typecheck

# Lint project
npm run lint

# Build Vite client (dist/) + Node.js server (dist-server/)
npm run build

# Run production Node.js server (serves /api/* and dist/)
npm start
```
