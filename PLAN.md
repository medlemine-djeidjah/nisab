# Plan: "Nisab" — AI Personal Finance & Investing Coach

## Context

The user wants a personal finance tool whose **headline feature is responsible, real-world investing guidance** — not stock-picking or a trading terminal, but strategy and discipline: how an individual should allocate surplus income into real assets to grow wealth over time. Two supporting pillars round it out: **expense management** (keep spending in check) and **income management** (track and understand cash flow).

This is a greenfield project in `/home/medlemine/Documents/Projects` (no repo yet). It will be a new sibling project alongside the user's existing apps.

**Decisions locked in with the user:**
- **Markets:** Hybrid — support local real-asset strategies (real estate, SME/business, gold, livestock, savings circles/tontine-daret, fixed deposits) *and* international vehicles (index funds, ETFs, REITs, bonds) for users who can access them.
- **Halal finance:** Built-in **by default** — the AI screens for riba-free, sharia-compliant strategies as the baseline, with a setting to switch to conventional finance.
- **Platform:** Web app first (Next.js), with the backend designed so a mobile client can reuse it later.
- **Data input:** Manual entry + CSV/receipt import for the MVP (no bank-sync APIs — realistic for the target region). Architect for account-sync to be added later.
- **Backend:** Appwrite (auth, database, storage for receipts, functions).
- **AI scope:** All three AI features, built in phases over the data foundation.
- **AI model:** Claude. Default `claude-opus-4-8` for the advisor chat and investment-plan generation (reasoning quality matters most here); use `claude-haiku-4-5` for high-volume, cost-sensitive expense auto-categorization. (Project name "Nisab" is a placeholder — the user can rename.)

> ⚠️ **Compliance guardrail (non-negotiable in the product):** every piece of AI investment output must be framed as *education, not licensed financial advice*, with a persistent disclaimer. The system prompt enforces this and the AI must never guarantee returns.

---

## Architecture overview

```
Next.js (App Router) ── UI: dashboard, advisor chat, plan generator, budgets
        │
        ├── Server Actions / Route Handlers  (server-only Appwrite API key)
        │        │
        │        ├── Anthropic SDK (@anthropic-ai/sdk)  ── advisor chat, plan gen, categorization
        │        └── Appwrite Node SDK (admin)          ── privileged reads/writes
        │
   Appwrite (self-hostable)
        ├── Auth (email + OAuth)
        ├── Databases: users_profile, accounts, transactions, budgets, goals,
        │              investment_plans, chat_messages, holdings
        ├── Storage: receipts bucket
        └── Functions: CSV import processor, scheduled budget-alert checker
```

Financial data is sensitive — all AI calls and all privileged Appwrite access happen **server-side only**. The Anthropic key and Appwrite API key never reach the browser.

---

## Tech stack

- **Frontend:** Next.js (App Router) + TypeScript + Tailwind + shadcn/ui. Charts via Recharts.
- **Backend:** Appwrite (use the `appwrite:typescript` skill for SDK patterns; `appwrite:cli` to provision the project, databases, buckets, and functions).
- **AI:** `@anthropic-ai/sdk` (TypeScript). See the `claude-api` skill — default `claude-opus-4-8`, `thinking: {type: "adaptive"}` for plan generation, streaming for the advisor chat, structured outputs (`output_config.format`) for the plan generator and the categorizer.
- **Auth/session:** Appwrite sessions; Next.js middleware guards authenticated routes.

> Before implementing, pull current docs via Context7 for **Next.js** (App Router server actions, streaming) and confirm **Appwrite TypeScript SDK** specifics via the bundled `appwrite:typescript` skill — these change between versions.

---

## Data model (Appwrite collections)

- **users_profile** — `userId`, `currency`, `country`, `halalMode` (bool, default true), `riskTolerance` (conservative|moderate|aggressive), `monthlyIncomeEstimate`, `dependents`, `financialGoalsSummary`.
- **accounts** — `userId`, `name`, `type` (cash|bank|mobile_money|investment), `balance`, `currency`.
- **transactions** — `userId`, `accountId`, `date`, `amount`, `direction` (income|expense), `category`, `merchant`, `note`, `receiptFileId?`, `source` (manual|csv|receipt), `aiCategorized` (bool).
- **budgets** — `userId`, `category`, `monthlyLimit`, `period`.
- **goals** — `userId`, `name` (emergency fund, house, hajj, …), `targetAmount`, `currentAmount`, `targetDate`, `priority`.
- **investment_plans** — `userId`, `createdAt`, `inputsSnapshot` (JSON), `planJson` (structured AI output), `projectionJson`, `halalMode`.
- **holdings** — `userId`, `assetType` (real_estate|gold|etf|reit|sme|fixed_deposit|livestock|savings_circle|bond), `name`, `amountInvested`, `currentValue`, `notes`.
- **chat_messages** — `userId`, `role`, `content`, `createdAt` (advisor conversation history).

Reuse Appwrite's built-in `userId`-scoped **document permissions** for row-level isolation — do not hand-roll access control.

---

## Build phases

### Phase 0 — Scaffold & foundation
- `npx create-next-app` in `/home/medlemine/Documents/Projects/nisab` (TS + Tailwind), init shadcn/ui.
- Provision Appwrite project with `appwrite:cli`: create the database, collections above (with per-user permissions), and the receipts bucket.
- Env: `ANTHROPIC_API_KEY`, `APPWRITE_ENDPOINT`, `APPWRITE_PROJECT_ID`, `APPWRITE_API_KEY` (server-only).
- Auth: signup/login (email + one OAuth), onboarding form that fills `users_profile` (currency, country, halalMode, riskTolerance, income, goals).

### Phase 1 — Income & expense tracking (the data foundation)
- Manual transaction CRUD; account management with running balances.
- CSV import: an Appwrite Function parses uploaded CSVs → transaction rows.
- Receipt upload to the storage bucket (OCR/extraction can come later; store the file + manual fields now).
- Dashboard: income vs. expense, cash-flow trend, category breakdown (Recharts).
- **AI feature #1 — expense auto-categorization** (`claude-haiku-4-5`, structured output): batch-classify uncategorized transactions into a fixed category enum. Surface a "you could redirect ~X/month toward investing" nudge from computed surplus.

### Phase 2 — Budgets & goals
- Budget CRUD (50/30/20 preset + custom per-category limits); overspend indicators.
- Goals with progress tracking, ordered by the responsible sequence: emergency fund → high-interest debt → growth investing.
- Scheduled Appwrite Function: nightly budget/goal check → flags overspending (in-app notification record).

### Phase 3 — Investing engine (the headline feature)
- **AI feature #2 — investment-plan generator** (`claude-opus-4-8`, adaptive thinking, structured output): inputs = profile + surplus + goals + risk + halalMode → returns a structured, halal-aware plan: recommended asset allocation across the **hybrid vehicle set** (local real assets + international funds), the order-of-operations, per-vehicle rationale, and risk warnings. Persist to `investment_plans`.
- Compound-growth **projection calculator** (deterministic TS, not the LLM — the LLM explains, the math is computed) with scenario sliders (monthly contribution, years, expected rate) and charted outcomes.
- `holdings` tracking so users log what they actually invested and see portfolio diversification.
- **AI feature #3 — advisor chat** (`claude-opus-4-8`, streaming): full-context conversational planner. The server assembles a context block (profile, recent cash flow, goals, current plan, holdings) as the system prompt and answers "Can I afford X?", "Where should this month's surplus go?", "Am I on track?". Persist turns to `chat_messages`; use prompt caching on the stable context prefix.

### Phase 4 — Polish
- Halal-mode toggle wired through all AI prompts (default on).
- Persistent "educational, not licensed advice" disclaimer on every investing surface.
- Empty states, loading/streaming UX, mobile-responsive layout.

---

## Key implementation notes (reuse, don't reinvent)

- **AI calls:** follow the `claude-api` skill exactly — TypeScript `@anthropic-ai/sdk`, `client.messages.stream()` + `.finalMessage()` for chat, `output_config.format` (or `messages.parse()` with a Zod schema) for the plan generator and categorizer, `thinking: {type: "adaptive"}` on the plan generator. Apply **prompt caching** to the advisor's stable context prefix.
- **Appwrite:** follow the `appwrite:typescript` skill for client vs. server (admin) SDK split, queries, file uploads, and realtime; provision with `appwrite:cli`.
- **System prompts:** one shared "responsible financial educator" system prompt with the compliance guardrail + halal-mode instruction injected from `users_profile`. Keep it stable for cache efficiency; inject volatile per-user financial context as a later message block, not in the frozen prefix.
- **Projections are deterministic** — never let the LLM compute the numbers; it interprets and advises only.

---

## Verification

1. **Auth + onboarding:** sign up → complete profile → confirm `users_profile` row with `halalMode: true` default.
2. **Tracking:** add income + expenses manually and via CSV import → dashboard totals and charts reconcile; run categorizer → uncategorized transactions get categories.
3. **Budgets/goals:** set a budget under current spend → overspend flag appears; nightly function flags it.
4. **Investing engine:** generate a plan for a sample profile → returns valid structured JSON with halal-screened hybrid allocation + disclaimer; projection chart updates live with slider changes; deterministic math verified against a hand calculation.
5. **Advisor chat:** ask "where should my surplus go this month?" → streamed, context-aware answer citing the user's real numbers, with the education disclaimer.
6. **Security:** confirm in browser devtools that no Anthropic/Appwrite secret is exposed and that one user cannot read another user's documents (per-user permissions).
7. Run `next build` / `next lint` clean before considering a phase done.

---

## Open follow-ups (post-MVP)
- Receipt OCR (Claude vision) to auto-extract amount/merchant/date.
- Account-sync integration where regional aggregators are available.
- Mobile client (React Native) reusing the Appwrite backend.
- Push notifications for budget/goal alerts.
