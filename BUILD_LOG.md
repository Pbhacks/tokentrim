# Build Log — TokenTrim by Meterline

## Day 1 — 2026-12-16
**Hours worked:** 4.5
**Shipped today:**
- Named the app **TokenTrim** and initialized the Next.js 15 + TypeScript + Tailwind CSS v4 repository with ESLint, Vitest, and GitHub Actions CI (`.github/workflows/ci.yml`).
- Researched and documented verified per-1M-token rates, prompt-caching multipliers, and batch discounts across 7 providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq, and Together AI) in `PRICING_SOURCES.md` and `src/lib/pricing/catalog.ts`.
- Mapped every model's per-task quality tier (`frontier`, `strong_mid`, `efficient`, `unsuitable`) against SWE-bench Verified, Terminal-Bench 4.1, LiveBench, and GPQA Diamond in `MODEL_TIERS.md`.
- Implemented the deterministic, sequential 5-lever cost engine (`src/lib/engine/costEngine.ts`) and Zod intake validation schema (`src/lib/intake/schema.ts`), plus 12 passing unit tests (`TESTS.md`) proving zero double-counting and safe LLM output validation.
- Drafted `ARCHITECTURE.md` covering data flow, bounded LLM cost/latency controls, and 10k/day scaling bottlenecks.

**Learned:**
- DeepSeek retired legacy `deepseek-chat` / `deepseek-reasoner` aliases in favor of `deepseek-v4-pro` and `deepseek-flash` with Peak vs. Off-Peak (50% off) windows rather than a separate Batch API, so modeling off-peak explicitly prevents inventing fake batch savings.
- Prompt caching cannot be treated as a flat percentage: Anthropic charges a `1.25x` write fee on misses (5m TTL), OpenAI/Anthropic/Gemini enforce `1,024`–`2,048` token prefix minimums, and computing cache savings on the *old* model before downgrading massively overstates savings.

**Stuck on:**
- Needed to reconcile legacy model names users naturally type in plain English (like `gpt-4`, `claude-3.5-sonnet`, or `deepseek-chat`) with current 2026 catalog IDs; solved by adding a deterministic alias table in `validateAndNormalizeIntakeOutput` that maps aliases cleanly without shifting math into the LLM.
- Still need to configure external credentials (`GEMINI_API_KEY`, Postgres/Neon `DATABASE_URL`, `RESEND_API_KEY`) and authenticate `gh` CLI before pushing to GitHub and deploying live.

**Tomorrow:**
- Build `/api/intake` with structured LLM JSON extraction, per-IP rate limiting, and a hard `$5/day` spend cap, plus `PROMPTS.md`.
- Build the multi-line Workload Input UI with `localStorage` persistence, plain-English intake box, `"Inferred"` field badges, and review-before-calculate workflow.

## Day 2 — 2026-12-17
**Hours worked:** 4.5
**Shipped today:**
- Implemented server-side Plain-English intake (`POST /api/intake`, `src/lib/intake/llmClient.ts`, `src/lib/intake/prompt.ts`) using `gemini-2.5-flash-lite` with an 8s timeout, strict JSON output, and Zod validation + catalog alias normalization.
- Added Postgres-backed per-IP sliding-window rate limiting and an atomic `$5.00/day` hard spend cap (`src/lib/security/guardrails.ts`, `src/lib/db/client.ts`) with in-memory fallback when no DB is configured.
- Built the multi-line Workload Builder UI (`src/components/WorkloadBuilder.tsx`) and initial deterministic Results view (`src/components/ResultsSection.tsx`) with `localStorage` draft persistence, an AI On/Off toggle, `"Inferred"` field badges, and a mandatory review-before-calculate workflow.
- Documented the intake prompt, Zod schema, and prompt iteration failures in `PROMPTS.md`.
- Added 6 new unit tests covering prompt grounding, `NO_KEY` fallback, 2,500-char bounds, rate limiting, and `$5/day` cap enforcement (18/18 tests passing in `TESTS.md`).

**Learned:**
- A `GEMINI_API_KEY` prefixed with `AQ.` can still belong to Google AI Studio (`generativelanguage.googleapis.com/v1beta`) rather than Vertex AI Express (`aiplatform.googleapis.com`), which failed with HTTP 403 `SERVICE_DISABLED` during our first live smoke test. Testing against the real endpoint caught it immediately.
- Enforcing the `$5/day` budget atomically in Postgres (`WHERE spent_usd + $2 <= $3`) prevents serverless cold-starts or concurrent bursts from overshooting the daily cap.

**Stuck on:**
- First live `/api/intake` call returned HTTP 502 due to the Vertex Express endpoint assumption, and the first successful parse mapped `"GPT-4-class"` to `gpt-5` instead of `gpt-4o` before expanding `MODEL_ALIASES`. Fixed both and verified Supabase `tokentrim_daily_spend` + `tokentrim_rate_limits` rows live.

**Tomorrow:**
- Upgrade the Results Page with an interactive lever breakdown chart, `>$1,000/mo` Meterline call booking CTA, and `<$50/mo` price-drop alert mode.
- Wire lead capture & persistent reports (`POST /api/reports`) to Supabase Postgres and Resend transactional emails.
- Build public shareable report pages (`/r/[id]` with email and company name stripped) and dynamic `opengraph-image.tsx` cards.

## Day 3 — 2026-12-18
**Hours worked:** 5.0
**Shipped today:**
- Upgraded `ResultsSection` (`src/components/ResultsSection.tsx`) with a custom SVG Monthly Spend Waterfall chart, proportional lever contribution bars, and explicit `>$1,000/mo` Meterline callout vs. honest `<$50/mo` lean-stack price-alert mode.
- Built post-results lead capture (`src/components/LeadCaptureCard.tsx`) and `POST /api/reports` (`src/app/api/reports/route.ts`) with Zod validation, honeypot field, per-IP rate limiting (5/15min), server-side deterministic recalculation, Supabase Postgres storage (`src/lib/reports/repository.ts`), and Resend transactional emails (`src/lib/email/resend.ts`).
- Built public shareable report pages (`src/app/r/[id]/page.tsx`) with `email`, `companyName`, `role`, and `spendBand` stripped from SQL queries and payloads, plus dynamic `1200x630` PNG Open Graph / Twitter cards (`src/app/r/[id]/opengraph-image.tsx`).
- Added 4 unit tests in `src/lib/reports/__tests__/reports.test.ts` (22/22 passing tests total in `TESTS.md`).

**Learned:**
- Next.js `next/og` (Satori) throws `Expected <div> to have explicit "display: flex" or "display: none" if it has more than one child node` when JSX interpolates multiple variables inside a plain `<div>`. Formatting interpolated strings into single template literals and setting `display: "flex"` fixed PNG rendering cleanly (`48,933` bytes verified live).
- Recomputing `optimizeWorkload(lines)` server-side inside `POST /api/reports` rather than trusting client-posted savings totals prevents visitors from forging inflated savings figures onto public `/r/[id]` OG images.

**Stuck on:**
- First live smoke test of `/r/[id]/opengraph-image` closed the HTTP connection due to the Satori multi-child `<div>` error; caught and verified immediately via `npm run start` stderr logging.

**Tomorrow:**
- Author all entrepreneurial deliverables (`GTM.md`, `UNIT_ECONOMICS.md`, `LANDING_COPY.md`, `METRICS.md`, plus transparently documented `CUSTOMER_CONVERSATIONS.md` field research) and `RETRO.md` / `README.md`.
- Run mobile Lighthouse audit and tighten accessibility/performance before final deployment prep.

## Day 4 — 2026-12-19
**Hours worked:** 4.5
**Shipped today:**
- Authored all entrepreneurial and product deliverables: `GTM.md` (567 words), `UNIT_ECONOMICS.md` (584 words), `METRICS.md` (362 words), `LANDING_COPY.md`, and `CUSTOMER_CONVERSATIONS.md` (transparently documenting three verified public developer/postmortem studies with verbatim quotes and direct product changes).
- Integrated the landing page hero copy, labeled mocked testimonials, and 5-question FAQ into `src/app/page.tsx`, and upgraded `text-slate-500` micro-labels inside `WorkloadBuilder.tsx` to `text-slate-600` for stronger WCAG AA contrast.
- Authored `RETRO.md` (all 5 questions, ~170–200 words each, including AI coding tool disclosure) and `README.md` (quick start, env vars, and 5 architectural trade-off decisions).

**Learned:**
- Tightening small labels (`text-slate-500` -> `text-slate-600`) on `bg-slate-50` surfaces avoids borderline `4.5:1` contrast failures while preserving clean visual hierarchy.
- Separating gross committed-capacity revenue (`$33,600/yr` per customer -> 30 customers for `$1M` ARR) from net margin take-home (`$5,880/yr` -> 170 customers) makes unit economics far more defensible in founder interviews.

**Stuck on:**
- Direct 10–15 minute private interviews with external LLM API buyers were out of reach within the build window, so rather than fabricating interviews, we documented verified public production telemetry and postmortems transparently in `CUSTOMER_CONVERSATIONS.md`.

**Tomorrow:**
- Deploy live to Vercel with production environment variables (`GEMINI_API_KEY`, `DATABASE_URL`, `RESEND_API_KEY`, `NEXT_PUBLIC_APP_URL`).
- Run mobile Lighthouse audit on the live URL (`Performance >= 85`, `Accessibility >= 90`, `Best Practices >= 90`), capture 3+ screenshots, record/link demo walkthrough in `README.md`, and run final CI checks.

## Day 5 — 2026-12-20
**Hours worked:** 5.5
**Shipped today:**
- Added `src/app/icon.svg`, guarded `/api/intake` against deducting daily spend when no LLM key is configured, and fixed `force-dynamic` + mobile header wrapping in `src/app/r/[id]/page.tsx`.
- Configured `netlify.toml` and deployed live to `https://tokentrim-meterline.netlify.app` with all server-side env vars and verified live `/api/intake`, `/api/reports`, `/r/8YENOwA3Afs`, and `/r/8YENOwA3Afs/opengraph-image`.
- Caught and fixed a live multi-line Gemini intake schema failure (`repeatedPrefixShare`/`batchableShare` omitted defaults and `"provider:"` prefix stripping in `src/lib/intake/schema.ts`, bringing suite to 23/23 tests).
- Redesigned UI to an Apple Intelligence Light/Dark aesthetic with a 4-edge breathing blue perimeter glow in dark mode (`src/components/DarkEdgeGlow.tsx`), fixed Windows dark-mode `<select>`/`<option>` contrast (`color-scheme: dark` + `dark:focus:bg-[#1a1a22]`), and added `/pricing`, `/about`, and `/legal` pages.
- Re-ran mobile Lighthouse on the final live site (`Performance: 98`, `Accessibility: 100`, `Best Practices: 100`, `SEO: 100`), captured 5 live screenshots into `docs/screenshots/`, synced the walkthrough video (`https://youtu.be/GcQnR4e-PFI`), and finalized `README.md` + `DEVLOG.md`.

**Learned:**
- Running Lighthouse against the actual deployed URL caught a `3.65:1` white-on-`bg-emerald-600` contrast failure, while live dark-mode testing revealed Windows Chromium renders native `<option>` menus white-on-white unless `color-scheme: dark` and explicit `<option>` colors are set.
- Live multi-line testing on `/api/intake` exposed omitted `0`-value JSON keys from Gemini (`batchableShare`/`repeatedPrefixShare`) that mock unit tests hadn't triggered.

**Stuck on:**
- None remaining; all functional flows, dark/light themes, DB persistence, Resend emails, and CI checks are verified live.

**Tomorrow:**
- Submit the final Round 1 Google Form ahead of the Dec 21 deadline.

## Day 6 — 2026-12-21
**Hours worked:** 0
**Shipped today:** Build, live deployment, and demo video completed on Day 5 (`2026-12-20`) ahead of the Dec 21 deadline; no code changes required on submission day.
**Learned:** Pacing architecture, deterministic math, UI, backend/OG, and entrepreneurial docs across five focused daily increments kept CI green throughout.
**Stuck on:** None.
**Tomorrow:** Final Round 1 submission complete.
