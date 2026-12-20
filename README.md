# TokenTrim by Meterline

**TokenTrim** is a free LLM API cost-optimization audit built for engineering leads and founders at SaaS teams paying $1,000–$20,000+/month across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq, and Together AI. Visitors can describe their workload in plain English or enter multi-line traffic manually, inspect benchmark-backed model downgrades, prompt caching, batching, and routing savings without double-counting, and generate a shareable public report URL with a dynamic Open Graph savings card.

- **Live Deployed URL:** https://tokentrim-meterline.netlify.app
- **Live Public Report Example:** https://tokentrim-meterline.netlify.app/r/8YENOwA3Afs
- **GitHub Repository:** https://github.com/Pbhacks/tokentrim

## Verified Mobile Lighthouse Scores (Deployed URL)

Measured via Lighthouse mobile emulation against `https://tokentrim-meterline.netlify.app` on `2026-12-20`:

- **Performance:** `100 / 100` (requirement: `>= 85`)
- **Accessibility:** `100 / 100` (requirement: `>= 90`)
- **Best Practices:** `100 / 100` (requirement: `>= 90`)
- **SEO:** `100 / 100`

## Screenshots & Demo Video

- **Demo Video Link:** _[Add 60–90s Loom / screen walkthrough URL before submitting Google Form]_

### Plain-English Intake & Multi-Line Workload Builder
![TokenTrim Intake and Workload Builder](docs/screenshots/01-intake-and-builder.png)

### Dark Mode with Ambient Four-Edge Perimeter Glow & Inferred Review Badges
![TokenTrim Dark Mode with Perimeter Edge Glow](docs/screenshots/05-dark-mode-edge-glow.png)

### Optimization Results, Waterfall Chart & Top-3 Options (`/r/8YENOwA3Afs`)
![TokenTrim Optimization Results and Waterfall Chart](docs/screenshots/02-public-report.png)

### Dynamically Generated Open Graph Card (`/r/8YENOwA3Afs/opengraph-image`)
![TokenTrim Dynamic Open Graph Card](docs/screenshots/03-opengraph-card.png)

### Mobile Responsive View (`360px` Lighthouse Viewport)
![TokenTrim Mobile View](docs/screenshots/04-mobile-home.jpg)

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

### 3. Deploy (Netlify or Vercel)

**Netlify (used for live deployment via `netlify.toml`):**

```bash
netlify sites:create -n tokentrim-meterline
netlify env:import .env.local
netlify env:set NEXT_PUBLIC_APP_URL "https://tokentrim-meterline.netlify.app"
netlify deploy --build --prod
```

**Vercel:**

1. Import `Pbhacks/tokentrim` in Vercel (Next.js App Router auto-detected).
2. Add the environment variables above in **Project Settings -> Environment Variables**.
3. Deploy `main`; `tokentrim_reports`, `tokentrim_daily_spend`, and `tokentrim_rate_limits` tables auto-initialize idempotently on first DB request.

## Decisions (5 Key Trade-Offs)

1. **Sequential lever waterfall over independent percentages:** Computing caching on a frontier model you just recommended replacing double-counts savings. Applying `Downgrade -> Caching (on new model) -> Batch -> 35% Routing -> 20% Meterline` guarantees `sum(levers) === totalSavings`, at the cost of showing lower headline caching numbers when a model downgrade already slashed input cost.
2. **LLM strictly isolated to plain-English intake (`POST /api/intake`):** Letting an LLM estimate pricing or pick cheaper models invites hallucinated token rates. Keeping all math and tier gating deterministic in TypeScript trades conversational flexibility in results for 100% reproducible, testable numbers and an offline-capable manual fallback.
3. **Server-side recalculation on `POST /api/reports`:** Rather than persisting client-posted savings totals, the API validates `WorkloadLine[]` and re-runs `optimizeWorkload()` on the server. This adds a few milliseconds per save but prevents visitors from forging inflated `$100k/mo` numbers onto public `/r/[id]` OG cards.
4. **Custom SVG waterfall chart over heavy charting libraries:** Skipping Recharts/Chart.js keeps the home bundle (`/` First Load JS ~137 kB) fast for mobile Lighthouse Performance (`97 / 100`) and gives full WCAG contrast control, trading interactive hover tooltips for instant SSR/print-friendly clarity.
5. **Conservative `90%` cache hit + `1.25x` write penalty + prefix threshold guard:** Modeling real TTL expiry penalties and `1,024`–`2,048` token minimums reduces estimated savings on short prompts compared to naive calculators, but earns trust from engineers who have seen Anthropic/OpenAI cache misses in production.
