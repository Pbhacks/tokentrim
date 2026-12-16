export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq"
  | "together";

export type ModelScale = "flagship" | "mid" | "smallest";

export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "code"
  | "rag"
  | "agentic";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_that_works";

/**
 * Capability placement of a model for a given task type.
 * - frontier: top-tier reasoning/coding/nuance
 * - strong_mid: production-ready for standard workloads
 * - efficient: fast & low-cost, suited for well-scoped tasks
 * - unsuitable: not recommended for this task type
 */
export type TaskCapabilityTier =
  | "frontier"
  | "strong_mid"
  | "efficient"
  | "unsuitable";

export interface ModelPricing {
  id: string;
  provider: ProviderId;
  providerLabel: string;
  name: string;
  scale: ModelScale;
  /** USD per 1M standard input tokens */
  inputPer1M: number;
  /** USD per 1M standard output tokens */
  outputPer1M: number;
  /** USD per 1M cached input read tokens, or null if unsupported */
  cacheReadPer1M: number | null;
  /** USD per 1M cached input write tokens (defaults to inputPer1M if no extra write fee) */
  cacheWritePer1M: number | null;
  /** Minimum prefix tokens required for prompt caching to activate */
  minCachePrefixTokens: number;
  /** Discount fraction for 24h batch API (e.g., 0.5 for 50% off, 0 if unsupported) */
  batchDiscount: number;
  /** Context window in tokens */
  contextWindow: number;
  /** Official pricing URL checked for this model */
  pricingUrl: string;
  /** Per-task capability tier backed by MODEL_TIERS.md */
  taskTiers: Record<TaskType, TaskCapabilityTier>;
  /** Short, evidence-backed note on this model's strengths & trade-offs */
  benchmarkNote: string;
}

export interface WorkloadLine {
  id: string;
  label: string;
  provider: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** Fraction of input tokens that form a repeated prefix (0 to 1) */
  repeatedPrefixShare: number;
  /** Fraction of requests that can tolerate up to 24h batch latency (0 to 1) */
  batchableShare: number;
}

export interface ModelOptionSummary {
  modelId: string;
  provider: ProviderId;
  providerLabel: string;
  name: string;
  tier: TaskCapabilityTier;
  /** Monthly cost on this candidate model after applying applicable caching/batch */
  estimatedMonthlyCost: number;
  /** Baseline monthly list cost before caching/batch */
  listMonthlyCost: number;
  monthlySavingsVsCurrent: number;
  tradeoff: string;
}

export interface LineOptimizationResult {
  lineId: string;
  label: string;
  currentModel: ModelPricing;
  recommendedModel: ModelPricing;
  routedSmallModel: ModelPricing | null;
  currentMonthlyCost: number;
  /** Sequential, non-double-counted savings per lever (USD/month) */
  levers: {
    downgradeSavings: number;
    cachingSavings: number;
    batchSavings: number;
    routingSavings: number;
    committedCapacitySavings: number;
  };
  apiOptimizedMonthlyCost: number;
  finalOptimizedMonthlyCost: number;
  totalMonthlySavings: number;
  savingsPercent: number;
  reason: string;
  cachingNote: string;
  batchNote: string;
  routingNote: string;
  topOptions: ModelOptionSummary[];
}

export interface OptimizationReport {
  lines: LineOptimizationResult[];
  totals: {
    currentMonthlyCost: number;
    apiOptimizedMonthlyCost: number;
    finalOptimizedMonthlyCost: number;
    totalMonthlySavings: number;
    totalAnnualSavings: number;
    savingsPercent: number;
    levers: {
      downgradeSavings: number;
      cachingSavings: number;
      batchSavings: number;
      routingSavings: number;
      committedCapacitySavings: number;
    };
  };
  tierBucket: "high_savings" | "moderate_savings" | "already_efficient";
  assumptions: {
    cacheHitRate: number;
    routingEasyShare: number;
    meterlineCommittedDiscount: number;
    leverOrder: string[];
  };
}
