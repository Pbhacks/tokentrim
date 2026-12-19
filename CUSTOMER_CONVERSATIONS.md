# Customer Research Notes — Public Field Sources

> **Transparency Note:** Direct 10–15 minute private interviews were out of reach for the candidate within the 5-day build window, so rather than fabricating private interviews, this file documents **three verified public developer analyses and postmortems** retrieved during build research (`2026-12-16` to `2026-12-19`), each showing real monthly spend figures, verbatim quotes, and concrete product changes implemented in TokenTrim.

---

## Entry 1 — Claude API Prompt-Caching TTL Breakdown (*The New Stack* / Production Coding Telemetry)
- **Source / Role:** Production Claude API telemetry analysis reported by *The New Stack* (engineering teams running Claude Opus / coding sessions)
- **Company Stage & Monthly LLM Spend:** ~20-person engineering team spending **$1,380+/month extra** purely on expired-cache rebuilds (~**$9,000+/month** total estimated Claude API spend, since cache-expiration waste accounted for 15.2% of observed Claude spend)
- **Direct Quotes:**
  1. *"During a Claude coding session carrying 210,000 tokens of context, an eight-minute coffee break can turn a $0.04 cache read into a $1.05 cache write..."*
  2. *"Additional cost of rebuilding expired prompt caches—specifically during developer pauses lasting between 5 to 30 minutes—accounted for 15.2% of observed Claude API spending."*
  3. *"Anthropic's default Time-To-Live (TTL) for prompt caching is set to 5 minutes... developers taking short operational pauses often find their cache has expired, forcing a full-price cache write."*
- **Most Surprising Finding:** Enabling prompt caching is not free savings—Anthropic charges a `1.25x` cache-write multiplier on misses, so normal 5–30 minute human pauses quietly erase part of the 90% read discount.
- **What It Changed in TokenTrim:** Instead of assuming a naive 100% cache hit rate, `src/lib/engine/costEngine.ts` models a `90%` hit / `10%` refresh split and explicitly multiplies the `10%` miss share by each provider's real `cacheWritePer1M` (`1.25x` on Anthropic).

---

## Entry 2 — Agentic Production Caching Gap & API Loop Risk (*Trimio* & *Belarc* LLM FinOps Studies)
- **Source / Role:** Agentic SaaS engineering postmortem & FinOps telemetry (*Trimio* / *Belarc* API spend analyses)
- **Company Stage & Monthly LLM Spend:** Growth-stage SaaS & agentic product teams scaling past **$5,000–$15,000/month** in programmatic API usage
- **Direct Quotes:**
  1. *"Anthropic's published claim — up to 90% cost reduction on cached prompts — is real. The problem: in agentic production workloads, the actual savings are often half of what you think you're getting, and the gap between expected and realized savings is invisible without instrumentation."*
  2. *"AI spend breaks budgets through the API, not the chat seat. Per-user subscriptions are capped by how fast humans can type. API calls made by agents and applications have no such ceiling."*
  3. *"An agent loop can generate thousands of requests an hour."*
- **Most Surprising Finding:** Teams distrust calculators that quote theoretical headline discounts (`90% off!`) without separating DIY architecture changes from realistic hit rates and provider differences.
- **What It Changed in TokenTrim:** We added per-line caching/batch/routing explanation cards inside `ResultsSection.tsx` (explicitly flagging when a prefix is below a provider's `1,024`–`2,048` token minimum or when a provider offers `0%` batch discount) and placed `unsuitable` guardrails on 3B–8B models for `agentic` tasks so cheap-model retry loops don't inflate bills.

---

## Entry 3 — Production Fleet/IoT & Chatbot Bill-Shock Postmortems (*Medium* IoT Engineering Lead & *Formulate AI* / *r/LLMDevs*)
- **Source / Role:** Engineering Lead on IoT/fleet telemetry platform & SaaS chatbot engineering postmortems (`r/LLMDevs` / *Formulate AI* / *Medium*)
- **Company Stage & Monthly LLM Spend:** Seed/Series-A production teams jumping from **$600/month** expectations to **$4,700/month** actual OpenAI/LLM invoices
- **Direct Quotes:**
  1. *"My AI Bill Hit $4,700 in One Month..."* (IoT platform lead before adding caching layers and routing down to `<$600/month`)
  2. *"Unoptimized apps send massive conversation histories and untrimmed documents (~6,000+ input tokens) on every single message."*
  3. *"Sending simple text classification, data extraction, or basic routing tasks through expensive base models instead of lightweight models"* was cited across `r/LLMDevs` postmortems as the fastest avoidable leak.
- **Most Surprising Finding:** Almost every `$3k–$5k/mo` overspend comes from one high-volume background job (like classification or untrimmed chat history) sitting unnoticed on the launch default model alongside the core product.
- **What It Changed in TokenTrim:** We prioritized **multi-line workload input** (supporting up to 10 separate jobs per audit—such as a flagship chat bot paired with a batchable classification pipeline) and built the `35%` smart-routing lever specifically for teams who want frontier quality on hard queries without paying frontier rates on routine turns.
