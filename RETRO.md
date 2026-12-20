# Retrospective — TokenTrim by Meterline

## 1. The Hardest Bug You Hit, and How You Found It

The trickiest bug hit on Day 2 when wiring `POST /api/intake` to Google's Gemini API. The provided API key began with `AQ.`, which matched Google's Vertex AI Express Mode key prefix pattern. Based on that prefix, I suspected the endpoint belonged to `aiplatform.googleapis.com/v1/publishers/google/models/...` using an `x-goog-api-key` header. When I ran a live `npm run start` smoke test against `/api/intake`, the route fell back cleanly to manual mode with HTTP 502 (`LLM intake service returned HTTP 403`).

First, I tried switching the model slug from `gemini-2.5-flash-lite` to `gemini-2.5-flash` and passing `?key=` as a query parameter instead of a header—still 403. Next, I wrote a small PowerShell diagnostic script printing the full upstream JSON error body instead of our generic 502 wrapper. The raw payload revealed `SERVICE_DISABLED: Agent Platform API has not been used in project...`. That proved the `AQ.` key was actually provisioned for Google AI Studio (`generativelanguage.googleapis.com/v1beta`), not Vertex AI Express. Testing `generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent` returned `200 OK` immediately. I updated `src/lib/intake/llmClient.ts` to default to the `generativelanguage.googleapis.com` endpoint (gating Vertex Express behind an explicit flag), verified `200 OK` end to end, and confirmed Supabase logged the `tokentrim_daily_spend` row.

## 2. A Decision You Reversed During the Week, and What Changed My Mind

Initially, I planned to compute prompt caching with an optimistic 100% cache hit rate on every provider's `cacheReadPer1M` rate, and let the client submit precomputed `OptimizationReport` JSON directly to `POST /api/reports` to keep the API stateless and fast.

I reversed both choices by Day 3 after reviewing real production caching behavior and threat-modeling the shareable `/r/[id]` growth loop. Published telemetry showed that Anthropic's default 5-minute TTL causes frequent cache misses during normal user pauses, triggering a `1.25x` write penalty that eats into theoretical 90% read discounts. Ignoring write penalties and provider minimum prefix thresholds (`1,024`–`2,048` tokens) would have overstated savings—hurting engineer trust. I changed `costEngine.ts` to model a conservative `90% hit / 10% write` blend and explicitly return `$0` when prefixes fall below provider minimums. Similarly, accepting client-computed savings in `POST /api/reports` meant anyone could `curl` fake `$99,999/mo` numbers onto a public `/r/[id]` Open Graph card. Reversing that to recompute `optimizeWorkload(lines)` strictly server-side from validated `WorkloadLine[]` inputs eliminated report spoofing with negligible CPU overhead.

## 3. How Your Intake Prompt Evolved

An early prompt broke on the classic multi-job input:

> *"We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."*

In v1, two things went wrong. First, without explicit catalog grounding or alias normalization, the LLM emitted `"gpt-4-class"` or `"gpt-4-0613"`, which failed strict lookup and fell back to `gpt-5`—mispricing a legacy GPT-4o workload by 2x on input tokens. Second, the model inferred `avgOutputTokens: 500` for *both* the support bot and the ticket tagger, inflating projected output costs for 50-token classification tags by 10x.

To fix both without bloating latency, I embedded the exact `provider` and `modelId` catalog list directly in `buildIntakeSystemPrompt()`, added task-anchored token estimation rules (`chat -> avgOutputTokens: 350`, `classification/tagging -> 50`, `long system prompt -> avgInputTokens: 2200, repeatedPrefixShare: 0.65`, `nightly -> batchableShare: 1.0`), enforced an explicit `inferredFields` array so guessed numbers show amber `"Inferred"` badges before calculation, and hardened `src/lib/intake/schema.ts` with a deterministic `MODEL_ALIASES` map, `"provider:"` prefix stripping, and `.default(0)` fallbacks when the model omits zero-value shares.

## 4. How You Used AI Coding Tools

I used Antigravity (Gemini) as a pair-programming tool across the 5-day build for scaffolding Next.js App Router boilerplate, drafting Tailwind form layouts and the SVG waterfall chart, generating initial Vitest unit-test scaffolding, and organizing documentation drafts. Every line was reviewed, edited, and verified locally before committing.

There were three areas I did not trust AI with blindly: (1) model pricing and benchmark tiers—I cross-checked every token rate and capability placement against official provider docs and benchmark sources in `PRICING_SOURCES.md` and `MODEL_TIERS.md`; (2) sequential cost-engine conservation math—I verified by hand and via tests that `downgrade + caching + batch + routing + committedCapacity` strictly equals `currentCost - finalCost`; and (3) security guardrails—I audited the SQL `WHERE spent_usd + $2 <= $3` atomic spend check and `sanitizePublicReport` PII stripping myself.

Two specific times AI output was wrong and I caught it via live smoke tests: first, it assumed `AQ.`-prefixed Gemini keys exclusively required Vertex AI Express (`aiplatform.googleapis.com`), causing a 403 until endpoint diagnostics proved `generativelanguage.googleapis.com` worked; second, its generated `opengraph-image.tsx` JSX placed multiple expressions inside a `<div>` without `display: "flex"`, crashing Satori until fixed and verified at `200 OK image/png`.

## 5. Self-Rating (1–10)

- **Discipline (8/10):** Commits and `BUILD_LOG.md` entries span 5 consecutive calendar days (`2026-12-16` to `2026-12-20`) with green CI on every push, though direct 1-on-1 customer outreach was substituted with verified public developer field studies due to reach constraints.
- **Code quality (9/10):** Strict TypeScript across engine, Zod schemas, DB repository, and API routes, backed by 23 automated tests proving zero double-counting, schema fallback safety, and PII isolation.
- **Design sense (8/10):** Crisp financial typography with tabular numerals, high-contrast WCAG-compliant surfaces, a custom lightweight SVG waterfall chart, and clean `1200x630` dynamic OG cards built without prebuilt dashboard templates.
- **Problem-solving (9/10):** Diagnosed and resolved real integration failures quickly—including the Gemini `AQ.` endpoint mismatch, Satori flex-node crash on OG image generation, and server-side report recalculation hardening.
- **Product thinking (8/10):** Kept the LLM strictly bounded to intake with an explicit human review step, surfaced honest `<$50/mo` no-savings messaging alongside `>$1,000/mo` Meterline calls, and grounded GTM and unit economics in concrete funnel math.
