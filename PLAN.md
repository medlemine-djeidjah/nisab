# Plan: "Nisab" — AI Personal Finance & Investing Coach

## Context

The user wants a personal finance tool whose **headline feature is responsible, real-world investing guidance** — not stock-picking or a trading terminal, but strategy and discipline: how an individual should allocate surplus income into real assets to grow wealth over time. Two supporting pillars round it out: **expense management** (keep spending in check) and **income management** (track and understand cash flow).

This is a greenfield project. It will be a new sibling project alongside the user's existing apps.

**Decisions locked in with the user:**
- **Markets:** Hybrid — support local real-asset strategies (real estate, SME/business, gold, livestock, savings circles/tontine-daret, fixed deposits) *and* international vehicles (index funds, ETFs, REITs, bonds) for users who can access them.
- **Halal finance:** Built-in **by default** — the AI screens for riba-free, sharia-compliant strategies as the baseline, with a setting to switch to conventional finance.
- **Platform:** Web app first (Next.js), with the backend designed so a mobile client can reuse it later.
- **Data input:** Manual entry + CSV/receipt import for the MVP (no bank-sync APIs — realistic for the target region). Architect for account-sync to be added later.
- **Backend:** PocketBase (auth, database, file storage for receipts, JS hooks).
- **AI scope:** All three AI features, built in phases over the data foundation.
- **AI model:** Google Gemini. Default `gemini-3-pro` for the advisor chat and investment-plan generation (reasoning quality matters most here); use `gemini-2.5-flash` for high-volume, cost-sensitive expense auto-categorization. (Project name "Nisab" is a placeholder — the user can rename.)

> ⚠️ **Compliance guardrail (non-negotiable in the product):** every piece of AI investment output must be framed as *education, not licensed financial advice*, with a persistent disclaimer. The system prompt enforces this and the AI must never guarantee returns.

---

## Architecture overview

```
Next.js (App Router) ── UI: dashboard, advisor chat, plan generator, budgets
        │
        ├── Server Actions / Route Handlers  (server-only PocketBase admin client)
        │        │
        │        ├── @google/genai  ── advisor chat, plan gen, categorization
        │        └── PocketBase JS SDK (admin/superuser) ── privileged reads/writes
        │
   PocketBase (single Go binary + SQLite, self-hostable)
        ├── Auth (email + OAuth2)
        ├── Collections: profiles, accounts, transactions, budgets, goals,
        │                investment_plans, holdings, chat_messages
        ├── File fields: receipt attachment on transactions
        └── JS hooks (pb_hooks): CSV import processor, scheduled (cron) budget-alert checker
```

Financial data is sensitive — all AI calls and all privileged PocketBase access happen **server-side only**. The Gemini key and PocketBase admin credentials never reach the browser.

---

## Tech stack

- **Frontend:** Next.js (App Router) + TypeScript + Tailwind + shadcn/ui. Charts via Recharts.
- **Backend:** PocketBase (JS SDK `pocketbase`). Schema is version-controlled via `pb_migrations/*.js`; scheduled and event logic lives in `pb_hooks/*.pb.js`.
- **AI:** `@google/genai` (TypeScript). Default `gemini-3-pro` with `thinkingLevel` for plan generation, `generateContentStream` for the advisor chat, structured outputs (`responseSchema` / `responseMimeType: "application/json"`) for the plan generator and the categorizer.
- **Auth/session:** PocketBase auth tokens persisted to an httpOnly cookie; Next.js middleware guards authenticated routes.

> Before implementing, pull current docs (via Context7 / web) for **Next.js** (App Router server actions, streaming), the **PocketBase** JS SDK + migrations + hooks, and the **`@google/genai`** SDK — these change between versions.

---

## Data model (PocketBase collections)

Every collection carries a `user` **relation** field pointing at the built-in `users` auth collection (replacing a bare `userId` string). Row-level isolation is enforced with **PocketBase API rules** — on all five actions (list/view/create/update/delete) use `@request.auth.id != "" && user = @request.auth.id`. Do not hand-roll access control.

- **profiles** — 1:1 with `users`: `user`, `currency`, `country`, `halalMode` (bool, default true), `riskTolerance` (conservative|moderate|aggressive), `monthlyIncomeEstimate`, `dependents`, `financialGoalsSummary`.
- **accounts** — `user`, `name`, `type` (cash|bank|mobile_money|investment), `balance`, `currency`.
- **transactions** — `user`, `account` (relation), `date`, `amount`, `direction` (income|expense), `category`, `merchant`, `note`, `receipt` (file field, optional), `source` (manual|csv|receipt), `aiCategorized` (bool).
- **budgets** — `user`, `category`, `monthlyLimit`, `period`.
- **goals** — `user`, `name` (emergency fund, house, hajj, …), `targetAmount`, `currentAmount`, `targetDate`, `priority`.
- **investment_plans** — `user`, `inputsSnapshot` (JSON), `planJson` (structured AI output), `projectionJson`, `halalMode`. (`created` is a PocketBase autodate field.)
- **holdings** — `user`, `assetType` (real_estate|gold|etf|reit|sme|fixed_deposit|livestock|savings_circle|bond), `name`, `amountInvested`, `currentValue`, `notes`.
- **chat_messages** — `user`, `role`, `content`. (`created` is a PocketBase autodate field — advisor conversation history.)

---

## Build phases

> **Status:** All phases (0–4) implemented on branch
> `switch-to-pocketbase-gemini` (build/lint/typecheck green; CSV parser +
> projection math unit-verified). Pending end-to-end verification against a live
> PocketBase + Gemini key. Implementation note: CSV import runs in the Next.js
> app layer (`src/lib/finance/csv.ts` + `importTransactionsCsvAction`) rather
> than a `pb_hooks` route, for testability and reuse of the app's category
> enums. Advisor context caching uses Gemini's **implicit** prefix caching
> (stable system instruction first, volatile context after) — explicit
> `caches.create` isn't used because the stable prefix is below the minimum
> cacheable size.

### Phase 0 — Scaffold & foundation ✅
- `npx create-next-app` (TS + Tailwind, App Router), init shadcn/ui.
- Run PocketBase locally (`./pocketbase serve`); create all collections (with per-user API rules) and the receipt file field via a version-controlled `pb_migrations/*.js` file.
- Env: `GEMINI_API_KEY`, `POCKETBASE_URL`, `POCKETBASE_ADMIN_EMAIL`, `POCKETBASE_ADMIN_PASSWORD` (server-only), `NEXT_PUBLIC_POCKETBASE_URL` (browser).
- Auth: signup/login (email + one OAuth2 provider), onboarding form that fills `profiles` (currency, country, halalMode, riskTolerance, income, goals).

### Phase 1 — Income & expense tracking (the data foundation) ✅
- Manual transaction CRUD; account management with running balances.
- CSV import: a PocketBase JS hook parses uploaded CSVs → transaction rows.
- Receipt upload to the `transactions.receipt` file field (OCR/extraction can come later; store the file + manual fields now).
- Dashboard: income vs. expense, cash-flow trend, category breakdown (Recharts).
- **AI feature #1 — expense auto-categorization** (`gemini-2.5-flash`, structured output): batch-classify uncategorized transactions into a fixed category enum. Surface a "you could redirect ~X/month toward investing" nudge from computed surplus.

### Phase 2 — Budgets & goals ✅
- Budget CRUD (50/30/20 preset + custom per-category limits); overspend indicators.
- Goals with progress tracking, ordered by the responsible sequence: emergency fund → high-interest debt → growth investing.
- Scheduled PocketBase hook (`cronAdd`): nightly budget/goal check → flags overspending (in-app notification record).

### Phase 3 — Investing engine (the headline feature) ✅
- **AI feature #2 — investment-plan generator** (`gemini-3-pro`, `thinkingLevel`, structured output): inputs = profile + surplus + goals + risk + halalMode → returns a structured, halal-aware plan: recommended asset allocation across the **hybrid vehicle set** (local real assets + international funds), the order-of-operations, per-vehicle rationale, and risk warnings. Persist to `investment_plans`.
- Compound-growth **projection calculator** (deterministic TS, not the LLM — the LLM explains, the math is computed) with scenario sliders (monthly contribution, years, expected rate) and charted outcomes.
- `holdings` tracking so users log what they actually invested and see portfolio diversification.
- **AI feature #3 — advisor chat** (`gemini-3-pro`, streaming): full-context conversational planner. The server assembles a context block (profile, recent cash flow, goals, current plan, holdings) as the system instruction and answers "Can I afford X?", "Where should this month's surplus go?", "Am I on track?". Persist turns to `chat_messages`; use **context caching** on the stable context prefix.

### Phase 4 — Polish ✅
- Halal-mode toggle (and full profile edit) on `/settings`, wired through all AI prompts (default on).
- Persistent "educational, not licensed advice" disclaimer in the app footer on every authenticated surface.
- Empty states, streaming chat UX, `loading.tsx` skeletons, mobile-responsive scrollable nav.

---

## Key implementation notes (reuse, don't reinvent)

- **AI calls:** use the `@google/genai` SDK — `generateContentStream()` (accumulate chunks) for the advisor chat, `responseSchema` with a Zod-derived schema (`responseMimeType: "application/json"`) for the plan generator and categorizer, `thinkingLevel` on the plan generator. Apply **context caching** to the advisor's stable context prefix.
- **PocketBase:** keep a strict client vs. server (admin/superuser) SDK split — privileged writes use the server client only. Define schema in `pb_migrations/`, scheduled/event logic in `pb_hooks/`. Use queries/filters and the file API per the current SDK docs.
- **System prompts:** one shared "responsible financial educator" system instruction with the compliance guardrail + halal-mode instruction injected from `profiles`. Keep it stable for cache efficiency; inject volatile per-user financial context as a later message block, not in the frozen prefix.
- **Projections are deterministic** — never let the LLM compute the numbers; it interprets and advises only.

---

## Verification

1. **Auth + onboarding:** sign up → complete profile → confirm a `profiles` record with `halalMode: true` default.
2. **Tracking:** add income + expenses manually and via CSV import → dashboard totals and charts reconcile; run categorizer → uncategorized transactions get categories.
3. **Budgets/goals:** set a budget under current spend → overspend flag appears; nightly hook flags it.
4. **Investing engine:** generate a plan for a sample profile → returns valid structured JSON with halal-screened hybrid allocation + disclaimer; projection chart updates live with slider changes; deterministic math verified against a hand calculation.
5. **Advisor chat:** ask "where should my surplus go this month?" → streamed, context-aware answer citing the user's real numbers, with the education disclaimer.
6. **Security:** confirm in browser devtools that no Gemini key or PocketBase admin credential is exposed and that one user cannot read another user's records (per-user API rules).
7. Run `next build` / `next lint` clean before considering a phase done.

---

## Open follow-ups (post-MVP)
- Receipt OCR (Gemini vision) to auto-extract amount/merchant/date.
- Account-sync integration where regional aggregators are available.
- Mobile client (React Native) reusing the PocketBase backend.
- Push notifications for budget/goal alerts.
