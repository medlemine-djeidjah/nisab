# Nisab — AI Personal Finance & Investing Coach

Responsible, educational guidance for managing money and investing surplus
income. See [`PLAN.md`](./PLAN.md) for the full product/design plan.

**Stack:** Next.js (App Router, TS) · Tailwind + shadcn/ui · **PocketBase**
(auth/db/storage/hooks) · **Google Gemini** (`@google/genai`).

## Getting started

### 1. Backend (PocketBase)

See [`pocketbase/README.md`](./pocketbase/README.md): download the binary,
create a superuser, and run `./pocketbase serve` (applies the schema migration
in `pocketbase/pb_migrations/`).

### 2. Environment

Copy `.env.example` to `.env.local` and fill in:

- `GEMINI_API_KEY` — server-only Gemini key.
- `POCKETBASE_URL`, `POCKETBASE_ADMIN_EMAIL`, `POCKETBASE_ADMIN_PASSWORD` — server-only.
- `NEXT_PUBLIC_POCKETBASE_URL` — browser-facing PocketBase URL.

### 3. App

```bash
npm install
npm run dev
```

Open <http://localhost:3000> → you'll be routed to `/login`. Sign up → complete
onboarding → land on the dashboard.

## Architecture notes

- **Auth:** PocketBase tokens persisted to an httpOnly cookie (`pb_auth`).
  Route guarding lives in `src/proxy.ts` (Next.js 16 renamed `middleware` →
  `proxy`). Privileged work uses the server/admin PocketBase client only
  (`src/lib/pb/server.ts`); the browser client (`src/lib/pb/client.ts`) is for
  OAuth + realtime.
- **Row-level isolation:** enforced by PocketBase API rules
  (`@request.auth.id != "" && user = @request.auth.id`) on every collection.
- **AI:** `src/lib/ai/gemini.ts` wires the Gemini client + the shared
  "responsible financial educator" system instruction (no AI features built
  yet — Phases 1–3).

## Scripts

```bash
npm run dev     # dev server
npm run build   # production build
npm run lint    # eslint
```
