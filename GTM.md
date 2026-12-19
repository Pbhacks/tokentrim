# Go-To-Market Plan — TokenTrim by Meterline

## 1. Exact Target User
**VP of Engineering or Founding Staff Engineer at a Seed-to-Series-B B2B SaaS company (10–80 employees)** running 2–5 LLM features in production and spending **$2,500–$20,000/month** across OpenAI or Anthropic. At Seed/Series A, nobody has a dedicated FinOps hire, yet the engineering lead owns both feature velocity and cloud gross margins.

## 2. The Exact Moment They Need TokenTrim
Two days after month-end close, the CEO or Head of Finance forwards the OpenAI/Anthropic invoice with one line: *"Why did our AI bill jump from $3,100 to $7,400 last month?"* Usually a new RAG pipeline, nightly enrichment job, or uncached system prompt scaled up silently. That evening, the engineering lead opens a browser and searches:
- `"OpenAI vs Claude API cost calculator"`
- `"how to reduce LLM API bill without hurting quality"`
- `"GPT-4o to mini migration savings"`

They do not want to integrate an SDK proxy or schedule a sales demo just to get a number. They want a 60-second sanity check they can paste into Slack for their CEO.

## 3. Where They Spend Time Online
- **Communities & Discords:** Latent Space Discord (`#model-evals`, `#ai-infra`), AI Engineer / MLOps Community Slack, `r/LLMDevs`, and Hacker News (`Show HN` / monthly `Ask HN` infra threads).
- **Newsletters:** *The Pragmatic Engineer*, *Latent Space*, *TLDR AI*, and *Ben's Bites*.
- **X (Twitter) Lists:** AI engineering leads, independent benchmarkers (`Artificial Analysis`, `LMArena`), and B2B SaaS CTOs sharing open-source stack breakdowns.

## 4. First 100 Users in 30 Days ($0 Paid Budget)
- **Days 1–7 (Benchmark Data Drop + Show HN):** Publish a concise teardown post (*"We audited 24 models across 7 providers — here is where prompt caching actually loses money"*) referencing our open `PRICING_SOURCES.md` and `MODEL_TIERS.md` datasets on Hacker News, `r/LLMDevs`, and Latent Space Discord, linking directly to TokenTrim with zero login gate.
- **Days 8–14 (Public Teardowns of Open-Source SaaS Stacks):** Audit 15 popular open-source AI SaaS templates/repos on GitHub (many still hardcode `gpt-4o` for simple classification) and open friendly PRs or X threads showing the exact dollar impact via public `/r/[id]` links.
- **Days 15–21 (Newsletter & Indie Founder Swaps):** Pitch a 2-sentence tool blurb to *TLDR AI*, *Ben's Bites*, and *Console.dev* highlighting that TokenTrim computes sequential non-double-counted savings in 30 seconds.
- **Days 22–30 (Viral `/r/[id]` Loop):** Encourage engineers who save `>$1,000/mo` to share their anonymized `/r/[id]` link (whose OG card displays the monthly/annual savings figure cleanly in Slack and X) in internal engineering channels and founder groups.

## 5. One Distribution Channel Only Meterline Can Use
**Actionable Committed-Capacity Guarantee on High-Savings Reports:** Generic pricing calculators stop at *"you could save $2,400/mo if you rewrite your prompts."* Only **Meterline** can attach a 1-click **"Lock in an extra 20% off + automated routing right now"** offer directly onto `>$1,000/mo` reports—turning every high-spend audit into a live commercial contract rather than a passive spreadsheet. Meterline can also embed TokenTrim inside outbound teardown emails sent to prospects already requesting committed-capacity quotes, letting them benchmark their current bill before signing.

## 6. What Good Week-1 Numbers Look Like
- **450+ unique visitors** (primarily from Show HN + Discord/X posts)
- **160+ completed audits** (`>= 35%` visitor-to-calculation completion)
- **28+ saved reports / emails** (`>= 17%` report-to-email capture)
- **7+ qualified high-savings leads (`>$1,000/mo` savings)** and **2+ booked 15-minute Meterline capacity calls**
- **15+ public `/r/[id]` shares** generating **50+ secondary referral visits**
