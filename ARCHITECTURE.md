# Architecture — TokenTrim by Meterline

## System Diagram

```mermaid
flowchart TD
    Visitor["Cold Visitor (Browser)"] -->|"1. Plain-English or Manual Form (localStorage persisted)"| UI["Next.js App Router UI"]
    UI -->|"2. POST /api/intake (max 2,500 chars)"| RateLimit["Rate Limiter & Daily $5 Spend Cap"]
    RateLimit -->|"Allowed"| LLM["Serverless LLM Adapter (Gemini Flash / OpenAI Mini)"]
    RateLimit -->|"Cap Hit / Rate Limited"| Fallback["Manual Form Fallback"]
    LLM -->|"Strict JSON"| Zod["Zod Schema & Catalog Validator"]
    Zod -->|"Valid + Inferred Field Badges"| Review["User Review & Edit Step"]
    Zod -->|"Invalid / Timeout"| Fallback
    Review -->|"3. Confirmed WorkloadLines"| Engine["Deterministic Cost Engine (TypeScript, Zero AI)"]
    Engine -->|"4. Breakdown + Top 3 Options + Lever Chart"| Results["Results View"]
    Results -->|"5. Optional Lead Form (POST /api/reports)"| ReportAPI["Lead Validation & Rate Limit"]
    ReportAPI -->|"Strip PII on Public Read"| DB["Postgres / Neon Storage"]
    ReportAPI -->|"Send Report Link"| Email["Transactional Email (Resend)"]
    DB -->|"6. Public Read (No Email/Company)"| Share["/r/[id] + Dynamic OG Image"]
```

## Data Flow: Plain-English Input to Shareable Report

1. **Intake & Persistence**: The visitor enters either a plain-English workload description or fills out one or more structured workload lines directly. Form state is saved to `localStorage` on every edit so page reloads never wipe inputs.
2. **Bounded AI Extraction (`/api/intake`)**: When using plain-English intake, the client submits up to 2,500 characters to a server-side route. The route checks per-IP rate limits and the global daily LLM spend cap (`<= $5.00/day`), calls the configured LLM with structured JSON output and an 8-second timeout, and validates the response against `IntakeExtractionResponseSchema` (Zod). Legacy model names (e.g., `gpt-4`, `claude-3.5-sonnet`) are normalized to catalog IDs, and every guessed parameter is tagged in `inferredFields`.
3. **Human-in-the-Loop Review**: Extracted lines are rendered inside the editable workload form with explicit `"Inferred"` badges. No costs are calculated until the user reviews and confirms or edits the numbers. If the LLM endpoint fails, times out, or hits its daily budget, the app falls back to the manual form with a clear non-blocking banner.
4. **Deterministic Cost Engine (`src/lib/engine/costEngine.ts`)**: Confirmed `WorkloadLine[]` entries are evaluated deterministically in five sequential, non-double-counting stages:
   - **Baseline spend** from published per-1M input/output rates (`src/lib/pricing/catalog.ts`).
   - **Model downgrade** to the cheapest catalog model meeting the line's task capability tier (`MODEL_TIERS.md`).
   - **Prompt caching** applied only to the *post-downgrade* model when repeated prefix tokens meet that provider's minimum prefix threshold (`>= 1,024` or `2,048` tokens).
   - **Batch pricing** applied to the post-cache spend on the user's 24-hour-tolerant traffic share (only on providers offering a Batch API).
   - **Smart routing** (assumed 35% simple queries offloaded to the cheapest capable small model when the primary recommendation is flagship/mid-tier) plus **Meterline committed capacity** (flat 20% off remaining spend).
5. **Results, Lead Capture & Public Share (`/r/[id]`)**: Results render headline savings, per-line actions, top-3 model comparisons, and a lever contribution chart. Entering an email saves the report in Postgres (`POST /api/reports`), emails the link via Resend, and mints a public `/r/[id]` URL that strips `email` and `companyName` and serves a dynamic `next/og` image (`opengraph-image.tsx`).

## Why This Stack

- **Next.js (App Router) + TypeScript**: Unifies the interactive client calculator, server-only LLM/DB/email API routes (preventing secret leakage), SSR metadata for `/r/[id]`, and built-in `ImageResponse` Open Graph image generation in one deployable unit.
- **Tailwind CSS v4**: Zero-runtime CSS overhead, strong Lighthouse mobile Performance (`>= 85`) and Accessibility (`>= 90`) out of the box, and full custom design control without prebuilt dashboard templates.
- **Zod**: Shared single-source-of-truth validation for LLM JSON parsing, API request payloads, and lead capture inputs.
- **Vitest**: Fast sub-second TypeScript test execution in CI without browser spin-up overhead for deterministic engine and schema suites.
- **Postgres (Neon) + Resend**: Serverless-friendly persistent storage for reports/rate-limit counters and reliable transactional email delivery on free tiers.

## Keeping LLM Cost and Latency Bounded

- **Single LLM surface**: Only plain-English intake uses an LLM; all cost math, tier filtering, and chart numbers run deterministically in TypeScript.
- **Small, fast intake model**: Uses a flash/mini-class model (`gemini-2.5-flash-lite` or `gpt-4.1-mini` / `gpt-5-nano`) with `maxOutputTokens` capped at `1,000` and an `8s` `AbortController` timeout.
- **Strict input cap**: Descriptions are capped at `2,500` characters (~650 tokens max input).
- **Per-IP rate limiting + Hard $5/day global spend cap**: Each request tracks estimated worst-case token cost against a daily counter (`$5.00/day` hard ceiling, supporting thousands of intake parses/day at `~$0.0005` per parse). Once the daily cap or IP rate limit is reached, `/api/intake` returns HTTP `429` with a structured fallback flag so the manual calculator continues working uninterrupted.

## What Would Change at 10,000 Reports / Day

1. **Distributed Rate Limiting & Spend Ledger**: Move daily spend tracking and sliding-window IP rate limits from Postgres/in-memory hybrid to **Upstash Redis** (`INCRBYFLOAT` + `EXPIRE`) so rate-limit checks stay sub-5ms without adding connection load to the primary database.
2. **Async Email & OG Caching**: Offload transactional emails to a background queue (e.g., Inngest or QStash) so `POST /api/reports` returns immediately, and cache generated OG images at the CDN edge (`Cache-Control: public, immutable, s-maxage=86400`) since report figures for a given ID are immutable.
3. **Intake Prompt Caching & Deterministic Pre-Parser**: Enable provider-side prompt caching on the intake system prompt + model catalog block, and add a fast regex pre-parser for obvious single-model queries (e.g., `"50k requests on gpt-4o"`) to skip the LLM call entirely for simple inputs.
4. **Read Replicas / Edge KV for `/r/[id]`**: Replicate viral shareable reports to edge KV or CDN cache so Product Hunt / Hacker News traffic spikes on `/r/[id]` never saturate Postgres connections.
