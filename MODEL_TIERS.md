# Model Quality Tiers

Recommendations in TokenTrim are deterministic and gated by task-specific quality tiers. Each model is assigned a capability tier per task (`frontier`, `strong_mid`, `efficient`, or `unsuitable`), and the engine only recommends models whose tier meets the user's selected quality bar:

- **`must_stay_frontier`**: allows `frontier` only
- **`good_enough`**: allows `frontier`, `strong_mid`
- **`cheapest_that_works`**: allows `frontier`, `strong_mid`, `efficient` (never `unsuitable`)

## Evidence Sources

- **SWE-bench Verified & GPQA Diamond**: OpenAI GPT-5 evaluations — https://openai.com/index/introducing-gpt-5/
- **Terminal-Bench 4.0 / 4.1**: Anthropic Claude 5.5 model evaluations — https://www.anthropic.com/news
- **LiveBench Reasoning & Coding**: Mistral Large 4 / Small 4 evaluations — https://mistral.ai/news/
- **LMSYS / Arena AI Elo & Artificial Analysis Intelligence Index**: Cross-provider speed, quality, and coding comparisons — https://artificialanalysis.ai and https://lmarena.ai
- **Llama 4 & Llama 3.x Model Cards**: Meta / Groq benchmarks — https://console.groq.com/docs/models

## Per-Task Capability Matrix

| Model | Chat | Classification / Extraction | Summarisation | Code Gen | RAG / Q&A | Agentic / Multi-Step | Primary Placement Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `gpt-5` | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier | 74.9% SWE-bench Verified, 88.4% GPQA Diamond (OpenAI) |
| `gpt-4.1` | Frontier | Frontier | Frontier | Frontier | Frontier | Strong Mid | OpenAI API 1M instruction-following specs |
| `gpt-4o` | Strong Mid | Strong Mid | Strong Mid | Strong Mid | Strong Mid | Strong Mid | Arena AI / Artificial Analysis (superseded by GPT-5) |
| `gpt-5-mini` | Strong Mid | Frontier | Strong Mid | Strong Mid | Strong Mid | Strong Mid | OpenAI GPT-5 family evals |
| `gpt-5-nano` | Efficient | Efficient | Efficient | Unsuitable | Efficient | Unsuitable | OpenAI nano tier guidance |
| `claude-opus-5-5` | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier | 65.8% Terminal-Bench 4.1 (Anthropic) |
| `claude-sonnet-5-5` | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier | 63.9% Terminal-Bench 4.1, 70.6% on 4.0 (Anthropic) |
| `claude-3-7-sonnet` | Strong Mid | Strong Mid | Strong Mid | Strong Mid | Strong Mid | Strong Mid | Legacy Anthropic generation |
| `claude-haiku-5-5` | Strong Mid | Frontier | Strong Mid | Efficient | Strong Mid | Efficient | 40.0% Terminal-Bench 4.1 (Anthropic) |
| `gemini-3.1-pro` | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier | Google Gemini 3.1 Pro long-context evals |
| `gemini-3.8-flash` | Strong Mid | Frontier | Frontier | Strong Mid | Frontier | Strong Mid | Google Flash tier benchmarks (1M RAG) |
| `gemini-2.5-flash-lite` | Efficient | Efficient | Efficient | Unsuitable | Efficient | Unsuitable | Google Flash-Lite high-volume docs |
| `mistral-large-4` | Strong Mid | Frontier | Frontier | Strong Mid | Strong Mid | Strong Mid | 83.9% LiveBench Reasoning, 24.75% Terminal-Bench 4.1 |
| `mistral-small-4` | Strong Mid | Strong Mid | Strong Mid | Efficient | Strong Mid | Efficient | Mistral hybrid instruct/reasoning docs |
| `ministral-3-3b` | Efficient | Efficient | Efficient | Unsuitable | Unsuitable | Unsuitable | Mistral compact edge model specs |
| `deepseek-v4-pro` | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier | DeepSeek V4 Pro reasoning & coding evals |
| `deepseek-flash` | Strong Mid | Frontier | Strong Mid | Strong Mid | Strong Mid | Strong Mid | DeepSeek V4.1 Flash benchmarks |
| `deepseek-flash-offpeak` | Strong Mid | Frontier | Strong Mid | Strong Mid | Strong Mid | Efficient | Same V4.1 Flash checkpoint, async off-peak SLA |
| `llama-3.3-70b-versatile` | Strong Mid | Frontier | Strong Mid | Strong Mid | Strong Mid | Efficient | Groq / Meta Llama 3.3 70B benchmarks |
| `llama-4-maverick` | Strong Mid | Strong Mid | Strong Mid | Efficient | Strong Mid | Efficient | 69.8% GPQA Diamond (Meta Llama 4 card) |
| `llama-3.1-8b-instant` | Efficient | Efficient | Efficient | Unsuitable | Efficient | Unsuitable | Groq Llama 8B throughput/eval specs |
| `together-llama-3.3-70b` | Strong Mid | Frontier | Strong Mid | Strong Mid | Strong Mid | Efficient | Meta Llama 3.3 70B card |
| `together-qwen3.8-flash` | Strong Mid | Strong Mid | Strong Mid | Efficient | Strong Mid | Efficient | Together AI serverless Qwen specs |
| `together-llama-3.2-3b` | Efficient | Efficient | Efficient | Unsuitable | Unsuitable | Unsuitable | Meta Llama 3.2 3B lightweight specs |

## Where Engineering Judgment Was Applied

1. **Legacy flagships (`gpt-4o`, `claude-3-7-sonnet`) placed in `strong_mid` rather than `frontier`**: Even though teams originally adopted them as frontier models, 2026 benchmarks show current mid-tier models (`claude-sonnet-5-5`, `gpt-5-mini`, `gemini-3.8-flash`) match or exceed them at a fraction of the price. Placing them in `strong_mid` lets `"must stay frontier"` workloads upgrade to `gpt-5` or `claude-sonnet-5-5` at lower cost rather than locking teams onto overpriced legacy SKUs.
2. **`unsuitable` guardrails on compact models (`gpt-5-nano`, `gemini-2.5-flash-lite`, `llama-3.1-8b-instant`, `ministral-3-3b`)**: Even when a user selects `"cheapest that works"`, recommending a 3B–8B model for multi-file `code` generation or `agentic` tool-calling loops leads to silent quality failures and retry loops that actually *increase* token spend. We explicitly block those models from `code` and `agentic` recommendations.
3. **Classification/Extraction promotion**: Mid-tier models like `gpt-5-mini`, `claude-haiku-5-5`, `gemini-3.8-flash`, and `mistral-large-4` saturate standard JSON extraction and ticket-tagging benchmarks, so they are placed at `frontier` specifically for `classification` — preventing unnecessary spend on reasoning-heavy flagships like `claude-opus-5-5` even when `"must stay frontier"` is selected.
