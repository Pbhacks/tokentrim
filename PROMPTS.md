# Plain-English Intake Prompts & Output Schema

TokenTrim uses an LLM in **exactly one place**: `POST /api/intake`, converting a visitor's plain-English workload description into structured `WorkloadLine[]` entries for human review. No LLM is ever called for pricing math, model tiering, or recommendations.

## System Prompt (`src/lib/intake/prompt.ts`)

```text
You are a workload parser for an LLM API cost analyzer.
Convert the user's plain-English workload description into structured JSON workload lines.
Do NOT calculate prices, savings, or model recommendations. Only extract the user's CURRENT workload.

Allowed provider:modelId values:
openai:gpt-5 (GPT-5), openai:gpt-4.1 (GPT-4.1), openai:gpt-4o (GPT-4o), openai:gpt-5-mini (GPT-5 Mini), openai:gpt-5-nano (GPT-5 Nano), anthropic:claude-opus-5-5 (Claude Opus 5.5), anthropic:claude-sonnet-5-5 (Claude Sonnet 5.5), anthropic:claude-3-7-sonnet (Claude 3.7 Sonnet (Legacy)), anthropic:claude-haiku-5-5 (Claude Haiku 5.5), google:gemini-3.1-pro (Gemini 3.1 Pro), google:gemini-3.8-flash (Gemini 3.8 Flash), google:gemini-2.5-flash-lite (Gemini 2.5 Flash-Lite), mistral:mistral-large-4 (Mistral Large 4), mistral:mistral-small-4 (Mistral Small 4), mistral:ministral-3-3b (Ministral 3 (3B)), deepseek:deepseek-v4-pro (DeepSeek-V4 Pro (Peak Baseline)), deepseek:deepseek-flash (DeepSeek-V4.1 Flash (Peak Baseline)), deepseek:deepseek-flash-offpeak (DeepSeek-V4.1 Flash (Off-Peak Window)), groq:llama-3.3-70b-versatile (Llama 3.3 70B Versatile (Groq)), groq:llama-4-maverick (Llama 4 Maverick 17B MoE (Groq)), groq:llama-3.1-8b-instant (Llama 3.1 8B Instant (Groq)), together:together-llama-3.3-70b (Llama 3.3 70B Instruct (Together)), together:together-qwen3.8-flash (Qwen 3.8 Flash (Together)), together:together-llama-3.2-3b (Llama 3.2 3B Instruct (Together))

Allowed taskType values: chat, classification, summarisation, code, rag, agentic
Allowed qualityRequirement values: must_stay_frontier, good_enough, cheapest_that_works

Rules:
1. Split distinct jobs (e.g. a chat bot plus a nightly batch tagger) into separate lines (1 to 10 lines).
2. If a user names a legacy model (e.g. GPT-4, Claude 3.5 Sonnet), map to the closest catalog modelId (e.g. gpt-4o, claude-3-7-sonnet) and add "modelId" to inferredFields.
3. Whenever a numeric value or setting is NOT explicitly given in the text, estimate a realistic default (e.g. long system prompt -> avgInputTokens 2200, repeatedPrefixShare 0.65; nightly job -> batchableShare 1.0; chat -> avgOutputTokens 350; tagging -> avgOutputTokens 50) AND list that field name in inferredFields.
4. Valid inferredFields values: label, provider, modelId, requestsPerMonth, avgInputTokens, avgOutputTokens, taskType, qualityRequirement, repeatedPrefixShare, batchableShare.
5. Output ONLY valid JSON matching this schema:
{"lines":[{"label":"string (short descriptive name)","provider":"openai | anthropic | google | mistral | deepseek | groq | together","modelId":"string (must be from allowed list)","requestsPerMonth":40000,"avgInputTokens":2200,"avgOutputTokens":350,"taskType":"chat","qualityRequirement":"good_enough","repeatedPrefixShare":0.65,"batchableShare":0.0,"inferredFields":["avgInputTokens","avgOutputTokens","qualityRequirement","repeatedPrefixShare"]}],"notes":"Optional 1-sentence summary of assumptions made"}
```

## Output Schema (`src/lib/intake/schema.ts`)

Validated via Zod (`IntakeExtractionResponseSchema`):

- `lines` (1–10 items):
  - `label`: `string` (1–120 chars)
  - `provider`: enum `openai | anthropic | google | mistral | deepseek | groq | together`
  - `modelId`: `string` (normalized via `MODEL_ALIASES` and verified against `MODEL_CATALOG`)
  - `requestsPerMonth`: finite number (`1` to `1,000,000,000`)
  - `avgInputTokens`: finite number (`1` to `2,000,000`)
  - `avgOutputTokens`: finite number (`1` to `500,000`)
  - `taskType`: enum `chat | classification | summarisation | code | rag | agentic`
  - `qualityRequirement`: enum `must_stay_frontier | good_enough | cheapest_that_works`
  - `repeatedPrefixShare`: finite number (`0` to `1`)
  - `batchableShare`: finite number (`0` to `1`)
  - `inferredFields`: array of field-name enums (`WorkloadFieldName[]`)
- `notes`: optional `string` (max 500 chars)

## Why It Was Written This Way

1. **Ground the model list inline**: Passing the exact `provider:modelId` pairs inside the system prompt cuts down hallucinated SKUs (like `"gpt-4-turbo-preview"` or `"claude-3-sonnet-20240229"`).
2. **Separate extraction from math**: Explicitly forbidding price/recommendation calculations keeps the LLM focused on parsing user intent and ensures all cost logic stays deterministic and testable in TypeScript.
3. **First-class `inferredFields` array**: Because users rarely know their exact input/output token counts, forcing the parser to declare which fields it guessed powers the `"Inferred"` badges in the review step so users verify assumptions before running numbers.
4. **Deterministic alias map + catalog fallback**: `validateAndNormalizeIntakeOutput` still runs a deterministic alias pass (`gpt-4` -> `gpt-4o`, `deepseek-chat` -> `deepseek-flash`, etc.) and flags `"modelId"` as inferred if a fallback to the provider's flagship was needed.

## What We Tried That Didn't Work

1. **Early prompt without `MODEL_ALIASES` or strict `provider:modelId` list**: When users wrote *"GPT-4-class models"* or *"Claude 3.5 Sonnet"*, the model returned uncatalogued strings (`"gpt-4-0613"`, `"claude-3-5-sonnet-latest"`) which failed strict catalog lookup. Adding the explicit allowed catalog list in the prompt *plus* deterministic alias normalization in code resolved this cleanly.
2. **Asking for `"confidence": "high|low"` per line**: A line-level confidence flag didn't tell the user *which* fields were guessed vs. explicitly stated (e.g., `40,000 requests/mo` was explicit while `2,200 input tokens` was inferred). Switching to `inferredFields: WorkloadFieldName[]` made field-level UI badges exact.
3. **Omitting output token heuristics**: On inputs like *"nightly job that tags 200k tickets"*, early runs defaulted `avgOutputTokens` to `500` (same as chat), inflating projected output cost by 10x for short classification tags. Adding task-specific anchor examples (`chat -> 350`, `tagging -> 50`) fixed the skew.
