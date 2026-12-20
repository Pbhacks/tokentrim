import { z } from "zod";
import { MODEL_CATALOG, getModelById } from "@/lib/pricing/catalog";
import {
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/lib/pricing/types";

export const PROVIDER_IDS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
  "together",
] as const;

export const TASK_TYPES = [
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
] as const;

export const QUALITY_REQUIREMENTS = [
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
] as const;

export const WORKLOAD_FIELD_NAMES = [
  "label",
  "provider",
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixShare",
  "batchableShare",
] as const;

export type WorkloadFieldName = (typeof WORKLOAD_FIELD_NAMES)[number];

const PROVIDER_ALIASES: Record<string, ProviderId> = {
  openai: "openai",
  gpt: "openai",
  anthropic: "anthropic",
  claude: "anthropic",
  google: "google",
  gemini: "google",
  mistral: "mistral",
  deepseek: "deepseek",
  groq: "groq",
  together: "together",
  "together ai": "together",
};

const WORKLOAD_FIELD_SET = new Set<string>(WORKLOAD_FIELD_NAMES);

export const ExtractedWorkloadLineSchema = z.object({
  label: z.string().trim().min(1).max(120),
  provider: z
    .string()
    .trim()
    .toLowerCase()
    .transform((v) => PROVIDER_ALIASES[v] ?? v)
    .pipe(z.enum(PROVIDER_IDS)),
  modelId: z.string().trim().min(1).max(80),
  requestsPerMonth: z.number().finite().min(1).max(1_000_000_000),
  avgInputTokens: z.number().finite().min(1).max(2_000_000),
  avgOutputTokens: z.number().finite().min(1).max(500_000),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  repeatedPrefixShare: z
    .number()
    .finite()
    .min(0)
    .max(1)
    .optional()
    .default(0),
  batchableShare: z
    .number()
    .finite()
    .min(0)
    .max(1)
    .optional()
    .default(0),
  inferredFields: z
    .array(z.string())
    .optional()
    .default([])
    .transform((arr) =>
      arr.filter((f): f is WorkloadFieldName => WORKLOAD_FIELD_SET.has(f))
    ),
});

export const IntakeExtractionResponseSchema = z.object({
  lines: z.array(ExtractedWorkloadLineSchema).min(1).max(10),
  notes: z.string().max(500).optional(),
});

export type ExtractedWorkloadLine = z.infer<typeof ExtractedWorkloadLineSchema>;
export type IntakeExtractionResponse = z.infer<
  typeof IntakeExtractionResponseSchema
>;

export const MAX_INTAKE_DESCRIPTION_LENGTH = 2500;

export const IntakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, "Please enter at least 10 characters describing your workload.")
    .max(
      MAX_INTAKE_DESCRIPTION_LENGTH,
      `Description must be under ${MAX_INTAKE_DESCRIPTION_LENGTH} characters.`
    ),
});

const MODEL_ALIASES: Record<string, string> = {
  "gpt-4": "gpt-4o",
  "gpt-4-class": "gpt-4o",
  "gpt-4.0": "gpt-4o",
  "gpt-4-o": "gpt-4o",
  "gpt-4-turbo": "gpt-4o",
  "gpt-4o-mini": "gpt-5-mini",
  "gpt-4.1-mini": "gpt-5-mini",
  "gpt-4.1-nano": "gpt-5-nano",
  "claude-3.5-sonnet": "claude-3-7-sonnet",
  "claude-3-5-sonnet": "claude-3-7-sonnet",
  "claude-3.5-haiku": "claude-haiku-5-5",
  "claude-sonnet": "claude-sonnet-5-5",
  "claude-opus": "claude-opus-5-5",
  "claude-haiku": "claude-haiku-5-5",
  "gemini-pro": "gemini-3.1-pro",
  "gemini-1.5-pro": "gemini-3.1-pro",
  "gemini-flash": "gemini-3.8-flash",
  "gemini-1.5-flash": "gemini-3.8-flash",
  "gemini-2.0-flash": "gemini-3.8-flash",
  "gemini-2.5-flash": "gemini-3.8-flash",
  "gemini-flash-lite": "gemini-2.5-flash-lite",
  "deepseek-chat": "deepseek-flash",
  "deepseek-reasoner": "deepseek-v4-pro",
  "deepseek-v3": "deepseek-flash",
  "mistral-large": "mistral-large-4",
  "mistral-small": "mistral-small-4",
  "llama-3.3-70b": "llama-3.3-70b-versatile",
  "llama-3.1-8b": "llama-3.1-8b-instant",
};

/**
 * Validates raw JSON (or parsed object) returned by the intake LLM,
 * normalizes legacy model aliases to current catalog IDs, and guarantees
 * every line points to an actual model in MODEL_CATALOG.
 */
export function validateAndNormalizeIntakeOutput(
  rawPayload: unknown
): {
  success: true;
  lines: Array<WorkloadLine & { inferredFields: WorkloadFieldName[] }>;
  notes?: string;
} | {
  success: false;
  error: string;
} {
  let candidate: unknown = rawPayload;
  if (typeof rawPayload === "string") {
    const cleaned = rawPayload
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "");
    try {
      candidate = JSON.parse(cleaned);
    } catch {
      return { success: false, error: "LLM output was not valid JSON." };
    }
  }

  const parsed = IntakeExtractionResponseSchema.safeParse(candidate);
  if (!parsed.success) {
    return {
      success: false,
      error: `LLM JSON failed schema validation: ${parsed.error.issues[0]?.message ?? "invalid fields"}`,
    };
  }

  const normalizedLines: Array<
    WorkloadLine & { inferredFields: WorkloadFieldName[] }
  > = [];

  for (let i = 0; i < parsed.data.lines.length; i++) {
    const line = parsed.data.lines[i];
    // Strip optional "provider:" prefix if the model copied "openai:gpt-4o" from the prompt
    const rawModelId = line.modelId.includes(":")
      ? line.modelId.split(":").slice(1).join(":")
      : line.modelId;
    const resolvedModelId =
      MODEL_ALIASES[rawModelId.toLowerCase()] ?? rawModelId;
    let catalogModel = getModelById(resolvedModelId);

    const inferredSet = new Set<WorkloadFieldName>(line.inferredFields);

    if (!catalogModel) {
      // Fall back to flagship model of the matched provider if modelId is slightly off
      const providerModels = MODEL_CATALOG.filter(
        (m) => m.provider === (line.provider as ProviderId)
      );
      catalogModel = providerModels[0];
      if (!catalogModel) {
        return {
          success: false,
          error: `Unrecognized model "${line.modelId}" and provider "${line.provider}".`,
        };
      }
      inferredSet.add("modelId");
    }

    normalizedLines.push({
      id: `line-${i + 1}`,
      label: line.label,
      provider: catalogModel.provider,
      modelId: catalogModel.id,
      requestsPerMonth: Math.round(line.requestsPerMonth),
      avgInputTokens: Math.round(line.avgInputTokens),
      avgOutputTokens: Math.round(line.avgOutputTokens),
      taskType: line.taskType as TaskType,
      qualityRequirement: line.qualityRequirement as QualityRequirement,
      repeatedPrefixShare: Number(line.repeatedPrefixShare.toFixed(2)),
      batchableShare: Number(line.batchableShare.toFixed(2)),
      inferredFields: Array.from(inferredSet),
    });
  }

  return {
    success: true,
    lines: normalizedLines,
    notes: parsed.data.notes,
  };
}
