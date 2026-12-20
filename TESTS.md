# Automated Tests

## How to Run

```bash
npm test
```

To run in watch mode during development:

```bash
npm run test:watch
```

To run the full CI check suite (lint, type-check, tests, production build):

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

## Test Inventory (23 Tests)

### 1. Cost Engine Suite — `src/lib/engine/__tests__/costEngine.test.ts` (8 tests)

1. **`calculates baseline monthly cost accurately from published per-1M rates`**
   Verifies `computeBaseMonthlyCost` matches hand-calculated input and output token totals for `gpt-4o`.
2. **`never double-counts levers: caching applies only to the downgraded model and all levers sum exactly to total savings`**
   Proves that when `claude-opus-5-5` is downgraded, prompt caching savings are computed on the *recommended* model's rates (not Opus 5.5's `$4/1M` rate), and verifies the conservation identity `downgrade + caching + batch + routing + committedCapacity === currentCost - finalOptimizedCost`.
3. **`respects task capability floors: never recommends unsuitable nano/8B models for complex code or agentic work`**
   Confirms that even under `"cheapest_that_works"`, `agentic` workloads never get routed to `gpt-5-nano`, `llama-3.1-8b-instant`, or `ministral-3-3b`.
4. **`does not apply prompt caching when repeated prefix is below the provider minimum token threshold`**
   Verifies that a 320-token repeated prefix returns `$0` caching savings with an explanatory minimum-threshold note.
5. **`does not invent batch or caching savings for providers that do not offer them`**
   Verifies Together AI serverless SKUs report `null` caching and `0` batch discount, and smallest-tier recommendations report `$0` routing savings.
6. **`identifies already-efficient low-spend workloads honestly without inventing downgrade savings`**
   Confirms an already-optimal `llama-3.1-8b-instant` classification workload produces `$0` downgrade savings, `$0` routing savings, and classifies as `already_efficient` (`<$50/month`).
7. **`aggregates multi-line workloads, applies 35% routing for frontier stays, and flags >$1,000/mo high_savings`**
   Tests a multi-line enterprise workload (`support-bot` + `nightly-tagger`), verifying routing savings on frontier-locked chat, annual `12x` multiplication, and `high_savings` bucketing.
8. **`covers all 7 providers with flagship, mid, and smallest models in catalog`**
   Ensures OpenAI, Anthropic, Google, Mistral, DeepSeek, Groq, and Together AI each contain `flagship`, `mid`, and `smallest` models in `MODEL_CATALOG`.

### 2. LLM Intake Validation Suite — `src/lib/intake/__tests__/schema.test.ts` (4 tests)

9. **`accepts valid structured JSON and normalizes legacy model aliases while preserving inferredFields`**
   Verifies `validateAndNormalizeIntakeOutput` parses valid multi-line LLM JSON, maps aliases (`gpt-4` -> `gpt-4o`, `gpt-4o-mini` -> `gpt-5-mini`), and preserves `inferredFields`.
10. **`parses markdown-fenced JSON string and falls back unknown modelId to provider flagship marked as inferred`**
    Verifies markdown ```` ```json ```` fences are stripped cleanly and an unrecognized model ID falls back safely to the provider's flagship while appending `"modelId"` to `inferredFields`.
11. **`rejects malformed non-JSON text cleanly for manual fallback`**
    Verifies plain conversational prose from a failing LLM returns `{ success: false }` so the UI triggers manual fallback.
12. **`rejects JSON violating schema bounds (negative tokens, empty lines, invalid taskType)`**
    Verifies Zod rejects out-of-range numbers (`requestsPerMonth: -500`, `repeatedPrefixShare: 1.5`) and unknown task enums.
12b. **`normalizes provider-prefixed modelId and omitted optional share fields from LLM output`**
    Confirms `"openai:gpt-4o"` prefixes are stripped, omitted `batchableShare`/`repeatedPrefixShare` default safely to `0`, and unrecognized `inferredFields` strings are filtered without breaking extraction.

### 3. Prompt & LLM Fallback Suite — `src/lib/intake/__tests__/llmClient.test.ts` (3 tests)

13. **`embeds all 7 providers and allowed task/quality enums in system prompt`**
    Confirms `buildIntakeSystemPrompt()` grounds every provider (`openai`, `anthropic`, `google`, `mistral`, `deepseek`, `groq`, `together`) and `inferredFields` instructions.
14. **`returns clean NO_KEY fallback when AI is turned off (no keys configured)`**
    Verifies `extractWorkloadWithLlm()` returns `{ ok: false, code: "NO_KEY" }` cleanly without throwing when keys are absent.
15. **`enforces max description length of 2,500 chars on intake request payload`**
    Confirms `IntakeRequestSchema` rejects oversized input (`2,501` chars) before any LLM call runs.

### 4. Security Guardrails Suite — `src/lib/security/__tests__/guardrails.test.ts` (3 tests)

16. **`enforces per-IP sliding window rate limits and resets after window expires`**
    Verifies per-IP request throttling, IP isolation, and automatic window reset.
17. **`clamps configured daily spend cap to never exceed $5.00/day`**
    Confirms `getDailySpendCapUsd()` clamps misconfigured env caps above `$5.00` down to `$5.00`.
18. **`blocks LLM requests once the daily spend cap is reached`**
    Verifies `checkAndReserveInMemorySpend()` rejects calls past `$5.00/day` and resets cleanly on the next UTC date.

### 5. Reports, Lead Validation & PII Sanitization Suite — `src/lib/reports/__tests__/reports.test.ts` (4 tests)

19. **`strips email, companyName, role, and spendBand from public report objects`**
    Verifies `sanitizePublicReport` removes all private lead fields before serving `/r/[id]` or OG metadata.
20. **`rejects invalid emails, unknown models, and populated honeypot fields`**
    Confirms `SaveReportRequestSchema` blocks bad emails, forged model IDs, and bot honeypot fills.
21. **`saves and reads sanitized public reports cleanly without DATABASE_URL (in-memory fallback)`**
    Exercises full save-and-read flow and verifies private fields never appear in public output.
22. **`rejects malformed report IDs before querying storage`**
    Ensures invalid/traversal report IDs return `null` safely without hitting Postgres.
