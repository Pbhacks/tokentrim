# Product Metrics — TokenTrim by Meterline

## North Star Metric
**Qualified High-Savings Reports Captured per Week (QSR/wk):** the weekly count of unique completed audits identifying **`>=$1,000/month`** in recoverable spend where the visitor saves/emails the report or shares the `/r/[id]` link.

**Why this metric (and not DAU):** Engineers only audit their LLM architecture when bills spike, new features ship, or quarterly budgets reset—maybe 2–4 times a year. Optimizing for Daily Active Users would push us toward vanity notifications or noisy dashboards instead of high-trust, one-session clarity. QSR/wk directly measures whether TokenTrim attracts real commercial workloads, earns enough trust for an engineer to enter their work email, and creates pipeline for Meterline.

## 3 Input Metrics That Drive It
1. **Intake-to-Calculation Completion Rate (`%` of visitors who reach Results):** Measures whether plain-English extraction + manual review feels effortless instead of stalling users on token estimation. Target: `>= 40%`.
2. **High-Savings Lead Capture Rate (`%` of `>=$1,000/mo` results saved via email):** Measures whether engineers trust our deterministic numbers, benchmark citations, and waterfall math enough to attach their email and share internally. Target: `>= 22%`.
3. **Public Share Viral Coefficient (`/r/[id]` referral audits per saved report):** Measures how often a shared Slack/X link brings a teammate or peer back to run their own audit. Target: `>= 0.25` new audits per share.

## What We Instrument First
Before adding advanced analytics, instrument a minimal 5-event funnel (privacy-safe, zero PII in event props):
1. `intake_submitted` (`mode`: `"ai"` vs `"manual"`, `fallbackTriggered`: boolean)
2. `workload_reviewed` (`inferredCount`: number, `editedInferredField`: boolean)
3. `report_calculated` (`lineCount`: number, `tierBucket`: `"high_savings" | "moderate_savings" | "already_efficient"`)
4. `lead_captured` (`tierBucket`, `priceDropAlerts`: boolean)
5. `public_report_viewed` (`reportId`, `referrerDomain`)

## What Number Would Make Us Change Direction
- **Trigger 1 (`lead_captured / report_calculated < 5%` on `high_savings` reports after 300+ runs):** Signals engineers love the free numbers but do not trust Meterline enough to hand over their email—meaning we must pivot from gated email capture toward interactive live prompt spot-checks or open-source CLI usage export (`CSV`/`HAR` import) before asking for a call.
- **Trigger 2 (`AI fallback rate > 30%` or `editedInferredField > 80%`):** Signals plain-English extraction is frustrating users; we would prioritize OpenAI/Anthropic billing CSV upload over free-text parsing.
