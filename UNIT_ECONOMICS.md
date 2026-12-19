# Unit Economics — TokenTrim by Meterline

## 1. Value of a Converted Customer to Meterline
Meterline's target high-savings lead spends **$6,000/month** at list API prices before optimization. After TokenTrim's architecture recommendations (model downgrade, caching, batch, routing), their normalized baseline spend is **$3,500/month** at list price.

- **Customer Committed Contract Size:** Meterline sells committed capacity at a flat **20% discount off list** -> **$2,800/month** billed to the customer (**$33,600/year** gross volume).
- **Wholesale Capacity Cost & Gross Margin:** Assuming Meterline procures pooled enterprise/cloud reservations at ~**34% off list** (`$2,310/month` COGS), Meterline retains **$490/month** in gross margin (~**17.5% gross margin** on committed capacity + routing gateway fees).
- **Customer Lifetime Value (LTV):** With conservative B2B infrastructure churn of 6%/month (average 16.5-month lifespan) and 110% net dollar retention as customer token volume grows, a single converted account yields:
  - **12-Month Net Gross Profit:** `$490 x 12 = $5,880`
  - **Blended LTV (Gross Profit):** `~$8,100`

## 2. Customer Acquisition Cost (CAC) by GTM Channel
With zero paid ad spend in Phase 1, CAC consists of engineering/founder hours ($60/hr imputed) plus serverless LLM intake costs (`~$0.0004/parse`) and Resend/DB infra (`~$25/month`):

| Channel | Effort / Cost per Month | Expected Paying Customers / Mo | Imputed CAC per Paying Customer |
| :--- | :--- | :--- | :--- |
| **Show HN / Reddit / Discord Launches** | 12 hrs (`$720`) + `$10` infra | 4 customers | **~$183** |
| **Open-Source Repo Teardowns & PRs** | 16 hrs (`$960`) | 5 customers | **~$192** |
| **Shareable `/r/[id]` OG Viral Loop** | `$15` infra (compounding) | 3 customers | **~$5** (near-zero marginal) |
| **Newsletter Blurbs & Outbound Audits** | 8 hrs (`$480`) | 3 customers | **~$160** |
| **Blended Phase-1 CAC** | **~$2,185/mo** | **15 customers/mo** | **~$146 CAC** |

At **$8,100 LTV** vs. **$146 CAC**, the **LTV:CAC ratio exceeds 55:1**, and CAC payback happens inside **Month 1** (`$490` gross profit > `$146` CAC). Even if Meterline later layers on paid search/sponsor placements raising blended CAC to **$1,200**, LTV:CAC remains **6.75:1** with a **2.5-month** payback period.

## 3. Funnel Conversion Rates Required for Profitability
Working backward from a **$1,200 scaled CAC ceiling**:
- Target **report -> email saved (all tiers)**: `18%`
- Target **qualified (`>$1,000/mo` savings) -> booked call**: `25%`
- Target **booked call -> paying Meterline customer**: `25%`
- Combined **qualified report -> paying customer** conversion: `18% x 25% x 25% = 1.125%` (or ~`6.25%` of *email-captured high-savings leads*).

To remain profitable under a `$1,200` fully-loaded CAC (including sales engineer call time of ~$300/deal), every **16 qualified high-savings saved reports** must yield **1 closed customer** (`$490/mo` net margin -> profitable in `<3 months`).

## 4. Path to $1M ARR in 18 Months
Depending on how Meterline accounts for ARR:
- **On Gross Committed Revenue (`$33,600/yr` per customer):** `$1,000,000 / $33,600 = 30 active customers`. Adding 2 net new customers/month over 18 months hits `$1M` gross ARR easily—requiring only **~160 qualified audits/month** (~`1,400` total monthly audits across all spend tiers).
- **On Net Margin / SaaS Take-Home (`$5,880/yr` gross profit per customer):** `$1,000,000 / $5,880 = 170 active customers`. Reaching 170 net active accounts in 18 months requires averaging **~10 net new customers/month** (accounting for ~5% monthly churn), which translates to:
  1. **~900 qualified (`>$1,000/mo` savings) audits/month** (~`4,500` total monthly TokenTrim runs across all tiers),
  2. Sustaining **>= 20% report-to-email capture** and **>= 6% lead-to-close**, and
  3. Keeping `/api/intake` abuse-free (`<$150/mo` total Gemini spend) while expanding average customer volume via Meterline's multi-provider routing gateway.
