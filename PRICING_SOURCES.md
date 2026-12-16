# Pricing Sources

Every token rate, prompt-caching multiplier, and batch discount used in `src/lib/pricing/catalog.ts` is traced to the provider's official pricing documentation as checked on `2026-12-16`.

## OpenAI
- `gpt-5` (GPT-5): input $1.25 / output $10.00 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-16
- `gpt-4.1` (GPT-4.1): input $2.00 / output $8.00 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-16
- `gpt-4o` (GPT-4o): input $2.50 / output $10.00 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-16
- `gpt-5-mini` (GPT-5 Mini): input $0.25 / output $2.00 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-16
- `gpt-5-nano` (GPT-5 Nano): input $0.05 / output $0.40 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-16
- Prompt caching (`gpt-5` / `gpt-5-mini` / `gpt-5-nano` / `gpt-4.1` / `gpt-4o`): write $1.25/$0.25/$0.05/$2.00/$2.50 (standard input rate, no write surcharge for automatic 1,024+ token prefix) / read $0.125 / $0.025 / $0.005 / $0.50 / $1.25 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-16
- Batch API: 50% discount on standard input and output rates (24h turnaround) — https://openai.com/api/pricing — checked 2026-12-16

## Anthropic
- `claude-opus-5-5` (Claude Opus 5.5): input $4.00 / output $20.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-16
- `claude-sonnet-5-5` (Claude Sonnet 5.5): input $2.00 / output $10.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-16
- `claude-3-7-sonnet` (Claude 3.7 Sonnet): input $3.00 / output $15.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-16
- `claude-haiku-5-5` (Claude Haiku 5.5, <=100K tier): input $0.10 / output $0.50 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-16
- Prompt caching (`claude-opus-5-5`, 5m TTL): write $5.00 (`1.25x`) / read $0.20 (`0.05x`) per 1M tokens — https://docs.anthropic.com/en/docs/about-claude/pricing — checked 2026-12-16
- Prompt caching (`claude-sonnet-5-5`, 5m TTL): write $2.50 (`1.25x`) / read $0.10 (`0.05x`) per 1M tokens — https://docs.anthropic.com/en/docs/about-claude/pricing — checked 2026-12-16
- Prompt caching (`claude-3-7-sonnet`, 5m TTL): write $3.75 (`1.25x`) / read $0.30 (`0.10x`) per 1M tokens — https://docs.anthropic.com/en/docs/about-claude/pricing — checked 2026-12-16
- Prompt caching (`claude-haiku-5-5`, 5m TTL): write $0.125 (`1.25x`) / read $0.01 (`0.10x`) per 1M tokens (2,048-token minimum prefix) — https://docs.anthropic.com/en/docs/about-claude/pricing — checked 2026-12-16
- Message Batches API: 50% discount on standard rates; stacks with prompt caching — https://docs.anthropic.com/en/docs/about-claude/pricing — checked 2026-12-16

## Google (Gemini)
- `gemini-3.1-pro` (Gemini 3.1 Pro, <=200K context): input $2.00 / output $12.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- `gemini-3.8-flash` (Gemini 3.8 Flash, intro rate through Dec 31, 2026): input $0.75 / output $3.75 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- `gemini-2.5-flash-lite` (Gemini 2.5 Flash-Lite): input $0.10 / output $0.40 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Context caching: read $0.20 (`gemini-3.1-pro`) / $0.075 (`gemini-3.8-flash`) / $0.01 (`gemini-2.5-flash-lite`) per 1M tokens (hourly storage fee omitted from per-token baseline and noted in assumptions) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Batch API: 50% discount on standard input and output tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16

## Mistral
- `mistral-large-4` (Mistral Large 4): input $0.70 / output $2.10 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-16
- `mistral-small-4` (Mistral Small 4): input $0.15 / output $0.60 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-16
- `ministral-3-3b` (Ministral 3 3B): input $0.10 / output $0.10 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-16
- Prompt caching (`mistral-large-4`): write $0.70 / read $0.07 (`10%` of standard input) per 1M tokens — https://docs.mistral.ai/getting-started/models/models_overview/ — checked 2026-12-16
- Batch API: 50% discount on asynchronous batch jobs — https://mistral.ai/pricing — checked 2026-12-16

## DeepSeek
- `deepseek-v4-pro` (DeepSeek-V4 Pro, Peak UTC baseline): input $1.32 / output $3.96 per 1M tokens (Off-Peak: $0.66 / $1.98) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- `deepseek-flash` (DeepSeek-V4.1 Flash, Peak UTC baseline): input $0.30 / output $1.20 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- `deepseek-flash-offpeak` (DeepSeek-V4.1 Flash, Off-Peak window): input $0.15 / output $0.60 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- Context caching (automatic): `deepseek-v4-pro` read $0.044 peak ($0.022 off-peak); `deepseek-flash` read $0.006 peak ($0.003 off-peak) per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- Batch API: Not offered separately (modeled as 0% batch discount; off-peak window modeled explicitly as `deepseek-flash-offpeak`) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16

## Groq (Hosted Open-Weight)
- `llama-3.3-70b-versatile` (Llama 3.3 70B): input $0.59 / output $0.79 per 1M tokens — https://groq.com/pricing — checked 2026-12-16
- `llama-4-maverick` (Llama 4 Maverick 17B MoE): input $0.20 / output $0.60 per 1M tokens — https://groq.com/pricing — checked 2026-12-16
- `llama-3.1-8b-instant` (Llama 3.1 8B): input $0.05 / output $0.08 per 1M tokens — https://groq.com/pricing — checked 2026-12-16
- Batch API: 50% discount on eligible Llama models — https://console.groq.com/docs/batch — checked 2026-12-16
- Prompt caching: Excluded from Llama rows here until model-level availability is uniformly documented across all Llama SKUs — https://console.groq.com/docs/prompt-caching — checked 2026-12-16

## Together AI (Hosted Open-Weight)
- `together-llama-3.3-70b` (Llama 3.3 70B Instruct): input $0.88 / output $0.88 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-16
- `together-qwen3.8-flash` (Qwen 3.8 Flash): input $0.15 / output $0.47 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-16
- `together-llama-3.2-3b` (Llama 3.2 3B Instruct): input $0.06 / output $0.06 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-16
- Batch / Prompt caching: Modeled conservatively at 0% / none for serverless flat SKUs — https://www.together.ai/pricing — checked 2026-12-16
