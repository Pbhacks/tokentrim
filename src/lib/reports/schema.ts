import { z } from "zod";
import { MODEL_CATALOG, getModelById } from "@/lib/pricing/catalog";
import {
  PROVIDER_IDS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
} from "@/lib/intake/schema";
import { WorkloadLine } from "@/lib/pricing/types";

export const SPEND_BANDS = [
  "under_500",
  "500_to_2k",
  "2k_to_10k",
  "10k_to_50k",
  "over_50k",
] as const;

export const SPEND_BAND_LABELS: Record<(typeof SPEND_BANDS)[number], string> = {
  under_500: "Under $500 / month",
  "500_to_2k": "$500 – $2,000 / month",
  "2k_to_10k": "$2,000 – $10,000 / month",
  "10k_to_50k": "$10,000 – $50,000 / month",
  over_50k: "$50,000+ / month",
};

export const ReportWorkloadLineSchema = z.object({
  id: z.string().trim().min(1).max(80),
  label: z.string().trim().min(1).max(120),
  provider: z.enum(PROVIDER_IDS),
  modelId: z.string().trim().min(1).max(80).refine(
    (val) => Boolean(getModelById(val)),
    { message: "Unknown modelId in workload line." }
  ),
  requestsPerMonth: z.number().finite().min(1).max(1_000_000_000),
  avgInputTokens: z.number().finite().min(1).max(2_000_000),
  avgOutputTokens: z.number().finite().min(1).max(500_000),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  repeatedPrefixShare: z.number().finite().min(0).max(1),
  batchableShare: z.number().finite().min(0).max(1),
});

export const SaveReportRequestSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").max(160),
  companyName: z.string().trim().max(120).optional().default(""),
  role: z.string().trim().max(80).optional().default(""),
  spendBand: z.enum(SPEND_BANDS).optional(),
  priceDropAlerts: z.boolean().optional().default(false),
  /** Honeypot anti-bot field; must stay empty */
  website: z.string().max(0, "Invalid submission.").optional().default(""),
  lines: z.array(ReportWorkloadLineSchema).min(1).max(10),
});

export type SaveReportRequest = z.infer<typeof SaveReportRequestSchema>;

export function toCleanWorkloadLines(
  lines: SaveReportRequest["lines"]
): WorkloadLine[] {
  return lines.map((line) => {
    const model = getModelById(line.modelId) ?? MODEL_CATALOG[0];
    return {
      id: line.id,
      label: line.label,
      provider: model.provider,
      modelId: model.id,
      requestsPerMonth: Math.round(line.requestsPerMonth),
      avgInputTokens: Math.round(line.avgInputTokens),
      avgOutputTokens: Math.round(line.avgOutputTokens),
      taskType: line.taskType,
      qualityRequirement: line.qualityRequirement,
      repeatedPrefixShare: Number(line.repeatedPrefixShare.toFixed(4)),
      batchableShare: Number(line.batchableShare.toFixed(4)),
    };
  });
}
