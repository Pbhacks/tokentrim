# TokenTrim by Meterline

**TokenTrim** is a free LLM API cost-optimization audit built for engineering leads and founders at SaaS teams paying $1,000–$20,000+/month across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq, and Together AI. Visitors can describe their workload in plain English or enter multi-line traffic manually, inspect benchmark-backed model downgrades, prompt caching, batching, and routing savings without double-counting, and generate a shareable public report URL with a dynamic Open Graph savings card.

- **Live Deployed URL:** *(Scheduled for Day 5 live Vercel deploy — `2026-12-20`)*
- **GitHub Repository:** https://github.com/Pbhacks/tokentrim

## Screenshots & Demo Video

*(Screenshots and demo recording link will be added on Day 5 after live Vercel deployment verification.)*

## Quick Start

### 1. Prerequisites & Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Required / optional environment variables:

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Optional (for AI intake) | Server-side Gemini key for `POST /api/intake`; tool falls back to manual mode if unset |
| `OPENAI_API_KEY` | Optional fallback | Used if `GEMINI_API_KEY` is unset |
| `LLM_DAILY_SPEND_CAP_USD` | Recommended (`5.00`) | Hard daily ceiling clamped in code to `<= $5.00/day` |
| `DATABASE_URL` | Required for persistence | PostgreSQL connection string (Supabase/Neon pooler) for reports & rate limits |
| `RESEND_API_KEY` | Optional (for email) | Resend API key to email `/r/[id]` links |
| `RESEND_FROM_EMAIL` | Optional | Verified sender address (defaults to `onboarding@resend.dev`) |
| `NEXT_PUBLIC_APP_URL` | Required in prod | Base URL for canonical Open Graph & share links |

### 2. Install & Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

Run the full verification suite:

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

### 3. Deploy (Vercel)

1. Import `Pbhacks/tokentrim` in Vercel (Next.js App Router auto-detected).
2. Add the environment variables above in **Project Settings -> Environment Variables**.
3. Deploy `main`; `tokentrim_reports`, `tokentrim_daily_spend`, and `tokentrim_rate_limits` tables auto-initialize idempotently on first DB request.

## Decisions (5 Key Trade-Offs)

1. **Sequential lever waterfall over independent percentages:** Computing caching on a frontier model you just recommended replacing double-counts savings. Applying `Downgrade -> Caching (on new model) -> Batch -> 35% Routing -> 20% Meterline` guarantees `sum(levers) === totalSavings`, at the cost of showing lower headline caching numbers when a model downgrade already slashed input cost.
2. **LLM strictly isolated to plain-English intake (`POST /api/intake`):** Letting an LLM estimate pricing or pick cheaper models invites hallucinated token rates. Keeping all math and tier gating deterministic in TypeScript trades conversational flexibility in results for 100% reproducible, testable numbers and an offline-capable manual fallback.
3. **Server-side recalculation on `POST /api/reports`:** Rather than persisting client-posted savings totals, the API validates `WorkloadLine[]` and re-runs `optimizeWorkload()` on the server. This adds a few milliseconds per save but prevents visitors from forging inflated `$100k/mo` numbers onto public `/r/[id]` OG cards.
4. **Custom SVG waterfall chart over heavy charting libraries:** Skipping Recharts/Chart.js keeps the home bundle (`/` First Load JS ~137 kB) fast for mobile Lighthouse Performance (`>= 85`) and gives full WCAG contrast control, trading interactive hover tooltips for instant SSR/print-friendly clarity.
5. **Conservative `90%` cache hit + `1.25x` write penalty + prefix threshold guard:** Modeling real TTL expiry penalties and `1,024`–`2,048` token minimums reduces estimated savings on short prompts compared to naive calculators, but earns trust from engineers who have seen Anthropic/OpenAI cache misses in production.
