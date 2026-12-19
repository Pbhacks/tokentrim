# Landing Copy — TokenTrim by Meterline

## Hero Copy
- **Headline (8 words):** Cut your LLM API bill without losing quality.
- **Subheadline (22 words):** Describe your AI workload in plain English and get an exact, benchmark-backed savings plan across 7 providers in under 30 seconds.
- **Primary CTA:** `Extract & Audit My Spend →` (secondary: `Enter Workload Manually`)

## Social Proof Block *(Mocked / Illustrative Placeholders)*
> **Note:** The quotes and metrics below are **mocked placeholder testimonials** representing TokenTrim's target persona until post-launch customer stories are collected.

- *"We were sending 180k support tags a month to GPT-4o just because it was our launch default. TokenTrim spotted $3,420/mo in immediate downgrade + batch savings."* — **[Mocked]** Maya Lin, VP Engineering at SupportLoop (Seed)
- *"Loved that it actually warned us our 400-token prefix wouldn't cache instead of inflating savings."* — **[Mocked]** Dev Patel, Staff Engineer at LedgerFlow (Series A)
- *"Shared the `/r/` link in Slack and got finance sign-off for routing + Meterline capacity the same afternoon."* — **[Mocked]** Hannah Brooks, CTO at DocuPulse (Series A)

## FAQ

### 1. Is my data stored?
No workload descriptions or calculations are stored while you use the calculator—form drafts live solely in your browser's `localStorage` and are deleted whenever you clear site data. Only if you choose to enter your email after seeing your results do we save a report snapshot in Postgres so your `/r/[id]` share link works, and your email and company name are **always stripped** from the public page.

### 2. How accurate is this?
Every dollar is calculated deterministically using published per-1M-token list rates, real cache write/read multipliers, and documented batch discounts verified on `2026-12-16` (see `PRICING_SOURCES.md`). We apply levers sequentially—downgrade first, then caching on the *new* model, then batching, then a 35% routine-query routing split—so savings are never double-counted.

### 3. Why don't you recommend the cheapest 3B/8B model for everything?
Tiny models save money per token on paper, but fail silently on multi-file coding and multi-step agentic tool loops, causing retries that raise costs. Every recommendation is gated by task-specific quality tiers backed by SWE-bench Verified, Terminal-Bench 4.1, LiveBench, and GPQA Diamond (`MODEL_TIERS.md`).

### 4. What happens if I turn off AI or the plain-English parser fails?
Only the optional plain-English text parser uses an LLM—and you can toggle AI off anytime. If the LLM times out, hits its `$5/day` safety cap, or returns invalid JSON, TokenTrim automatically switches to the manual multi-line form with zero loss of functionality.

### 5. Where does Meterline's extra 20% discount come from?
Meterline pools committed-use API capacity across providers and passes a flat **20% discount off list price** to customers through a drop-in routing gateway—applied in our calculator strictly on top of your post-optimization spend so you see both DIY API savings and Meterline upside separately.
