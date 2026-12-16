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
