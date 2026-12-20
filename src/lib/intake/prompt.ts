import { MODEL_CATALOG } from "@/lib/pricing/catalog";

const CATALOG_SUMMARY = MODEL_CATALOG.map(
  (m) => `provider="${m.provider}" modelId="${m.id}" (${m.name})`
).join("; ");

export function buildIntakeSystemPrompt(): string {
  return [
    "You are a workload parser for an LLM API cost analyzer.",
    "Convert the user's plain-English workload description into structured JSON workload lines.",
    "Do NOT calculate prices, savings, or model recommendations. Only extract the user's CURRENT workload.",
    "",
    "Allowed provider and modelId values:",
    CATALOG_SUMMARY,
    "",
    "Allowed taskType values: chat, classification, summarisation, code, rag, agentic",
    "Allowed qualityRequirement values: must_stay_frontier, good_enough, cheapest_that_works",
    "",
    "Rules:",
    "1. Split distinct jobs (e.g. a chat bot plus a nightly batch tagger) into separate lines (1 to 10 lines).",
    "2. If a user names a legacy model (e.g. GPT-4, Claude 3.5 Sonnet), map to the closest catalog modelId (e.g. gpt-4o, claude-3-7-sonnet) and add \"modelId\" to inferredFields.",
    "3. Whenever a numeric value or setting is NOT explicitly given in the text, estimate a realistic default (e.g. long system prompt -> avgInputTokens 2200, repeatedPrefixShare 0.65; nightly job -> batchableShare 1.0; chat -> avgOutputTokens 350; tagging -> avgOutputTokens 50) AND list that field name in inferredFields.",
    "4. Valid inferredFields values: label, provider, modelId, requestsPerMonth, avgInputTokens, avgOutputTokens, taskType, qualityRequirement, repeatedPrefixShare, batchableShare.",
    "5. Output ONLY valid JSON matching this schema:",
    JSON.stringify({
      lines: [
        {
          label: "string (short descriptive name)",
          provider: "openai | anthropic | google | mistral | deepseek | groq | together",
          modelId: "string (must be from allowed list)",
          requestsPerMonth: 40000,
          avgInputTokens: 2200,
          avgOutputTokens: 350,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 0.65,
          batchableShare: 0.0,
          inferredFields: ["avgInputTokens", "avgOutputTokens", "qualityRequirement", "repeatedPrefixShare"],
        },
      ],
      notes: "Optional 1-sentence summary of assumptions made",
    }),
  ].join("\n");
}
