import { MODEL_CATALOG, getModelById } from "@/lib/pricing/catalog";
import {
  LineOptimizationResult,
  ModelOptionSummary,
  ModelPricing,
  OptimizationReport,
  QualityRequirement,
  TaskCapabilityTier,
  TaskType,
  WorkloadLine,
} from "@/lib/pricing/types";

export const CACHE_HIT_RATE = 0.9;
export const ROUTING_EASY_SHARE = 0.35;
export const METERLINE_COMMITTED_DISCOUNT = 0.2;

export const HIGH_SAVINGS_THRESHOLD_USD = 1000;
export const LOW_SAVINGS_THRESHOLD_USD = 50;

const ACCEPTED_TIERS: Record<QualityRequirement, TaskCapabilityTier[]> = {
  must_stay_frontier: ["frontier"],
  good_enough: ["frontier", "strong_mid"],
  cheapest_that_works: ["frontier", "strong_mid", "efficient"],
};

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function roundUsd(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function computeBaseMonthlyCost(
  model: ModelPricing,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number
): number {
  const safeReq = Math.max(0, requestsPerMonth);
  const safeIn = Math.max(0, avgInputTokens);
  const safeOut = Math.max(0, avgOutputTokens);
  const inputCost = ((safeReq * safeIn) / 1_000_000) * model.inputPer1M;
  const outputCost = ((safeReq * safeOut) / 1_000_000) * model.outputPer1M;
  return inputCost + outputCost;
}

function computeCachingSavingsForModel(
  model: ModelPricing,
  line: WorkloadLine
): { savings: number; note: string } {
  const share = clamp01(line.repeatedPrefixShare);
  if (share <= 0) {
    return { savings: 0, note: "No repeated prefix configured." };
  }
  const prefixTokens = line.avgInputTokens * share;
  if (model.cacheReadPer1M === null) {
    return {
      savings: 0,
      note: `${model.name} does not offer discounted prompt caching on this provider.`,
    };
  }
  if (prefixTokens < model.minCachePrefixTokens) {
    return {
      savings: 0,
      note: `Repeated prefix (${Math.round(prefixTokens)} tokens) is below ${model.providerLabel}'s ${model.minCachePrefixTokens.toLocaleString()}-token minimum cache threshold.`,
    };
  }

  const totalPrefixTokensM = (line.requestsPerMonth * prefixTokens) / 1_000_000;
  const uncachedCost = totalPrefixTokensM * model.inputPer1M;
  const writeRate = model.cacheWritePer1M ?? model.inputPer1M;
  const blendedCachedRate =
    CACHE_HIT_RATE * model.cacheReadPer1M + (1 - CACHE_HIT_RATE) * writeRate;
  const cachedCost = totalPrefixTokensM * blendedCachedRate;
  const savings = Math.max(0, uncachedCost - cachedCost);

  return {
    savings,
    note: `Caches ${Math.round(prefixTokens).toLocaleString()} prefix tokens/req at 90% assumed hit rate ($${model.cacheReadPer1M}/1M read).`,
  };
}

function computePostCacheAndBatchCost(
  model: ModelPricing,
  line: WorkloadLine
): {
  baseCost: number;
  cachingSavings: number;
  cachingNote: string;
  postCachingCost: number;
  batchSavings: number;
  batchNote: string;
  postBatchCost: number;
} {
  const baseCost = computeBaseMonthlyCost(
    model,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );
  const { savings: cachingSavings, note: cachingNote } =
    computeCachingSavingsForModel(model, line);
  const postCachingCost = Math.max(0, baseCost - cachingSavings);

  const batchShare = clamp01(line.batchableShare);
  let batchSavings = 0;
  let batchNote = "All traffic requires synchronous real-time latency.";
  if (batchShare > 0) {
    if (model.batchDiscount > 0) {
      batchSavings = postCachingCost * batchShare * model.batchDiscount;
      batchNote = `Moves ${Math.round(batchShare * 100)}% of traffic to 24h Batch API (${Math.round(model.batchDiscount * 100)}% off).`;
    } else {
      batchNote = `${model.providerLabel} does not publish a separate Batch API discount for ${model.name}.`;
    }
  }

  const postBatchCost = Math.max(0, postCachingCost - batchSavings);

  return {
    baseCost,
    cachingSavings,
    cachingNote,
    postCachingCost,
    batchSavings,
    batchNote,
    postBatchCost,
  };
}

export function isModelEligibleForLine(
  model: ModelPricing,
  taskType: TaskType,
  qualityRequirement: QualityRequirement
): boolean {
  const tier = model.taskTiers[taskType];
  return ACCEPTED_TIERS[qualityRequirement].includes(tier);
}

function findBestSmallRouterTarget(
  line: WorkloadLine,
  primaryModel: ModelPricing
): { target: ModelPricing | null; routedLineCostOnTarget: number } {
  if (primaryModel.scale === "smallest") {
    return { target: null, routedLineCostOnTarget: 0 };
  }

  const smallCandidates = MODEL_CATALOG.filter(
    (m) =>
      m.scale === "smallest" &&
      m.taskTiers[line.taskType] !== "unsuitable" &&
      m.id !== primaryModel.id
  );

  if (smallCandidates.length === 0) {
    return { target: null, routedLineCostOnTarget: 0 };
  }

  let bestTarget: ModelPricing | null = null;
  let bestFullCost = Infinity;

  for (const candidate of smallCandidates) {
    const { postBatchCost } = computePostCacheAndBatchCost(candidate, line);
    if (postBatchCost < bestFullCost) {
      bestFullCost = postBatchCost;
      bestTarget = candidate;
    }
  }

  return {
    target: bestTarget,
    routedLineCostOnTarget: bestFullCost * ROUTING_EASY_SHARE,
  };
}

function buildDowngradeReason(
  currentModel: ModelPricing,
  recommendedModel: ModelPricing,
  line: WorkloadLine
): string {
  if (recommendedModel.id === currentModel.id) {
    return `${currentModel.name} is already the most cost-effective model that meets your "${line.qualityRequirement.replaceAll("_", " ")}" bar for ${line.taskType}.`;
  }
  const tierLabel = recommendedModel.taskTiers[line.taskType].replace("_", "-");
  return `Switching from ${currentModel.name} to ${recommendedModel.name} (${tierLabel} tier for ${line.taskType}) cuts token rates while meeting your quality target.`;
}

function formatTradeoff(
  candidate: ModelPricing,
  currentModel: ModelPricing,
  taskType: TaskType
): string {
  if (candidate.id === currentModel.id) {
    return "Your current baseline model; zero migration effort.";
  }
  const tierLabel = candidate.taskTiers[taskType].replace("_", "-");
  return `${tierLabel} tier for ${taskType}. ${candidate.benchmarkNote}`;
}

export function optimizeWorkloadLine(line: WorkloadLine): LineOptimizationResult {
  const currentModel = getModelById(line.modelId);
  if (!currentModel) {
    throw new Error(`Unknown model ID in workload line: ${line.modelId}`);
  }

  const currentMonthlyCost = computeBaseMonthlyCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  // Eligible models that satisfy the task + quality requirement
  const eligibleModels = MODEL_CATALOG.filter((m) =>
    isModelEligibleForLine(m, line.taskType, line.qualityRequirement)
  );

  // Score every eligible model by effective post-cache/post-batch monthly cost
  const scoredEligible = eligibleModels
    .map((model) => {
      const metrics = computePostCacheAndBatchCost(model, line);
      return { model, ...metrics };
    })
    .sort((a, b) => a.postBatchCost - b.postBatchCost);

  // Pick cheapest eligible model ONLY if its base cost is <= currentModel's base cost
  // (or if effective cost is lower when keeping same quality). Never recommend a more expensive downgrade.
  const cheapestEligible = scoredEligible[0];
  let recommendedModel = currentModel;
  if (
    cheapestEligible &&
    cheapestEligible.baseCost <= currentMonthlyCost + 1e-9
  ) {
    recommendedModel = cheapestEligible.model;
  }

  // Step 1: Model downgrade (strictly base token rate difference; no caching/batch yet)
  const postDowngradeCost = computeBaseMonthlyCost(
    recommendedModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );
  const downgradeSavings = Math.max(0, currentMonthlyCost - postDowngradeCost);

  // Step 2 & 3: Prompt caching & Batch pricing applied ONLY on recommendedModel
  const recommendedMetrics = computePostCacheAndBatchCost(
    recommendedModel,
    line
  );
  const cachingSavings = recommendedMetrics.cachingSavings;
  const batchSavings = recommendedMetrics.batchSavings;
  const postBatchCost = recommendedMetrics.postBatchCost;

  // Step 4: Smart routing (35% easy requests offloaded to best capable small model)
  let routedSmallModel: ModelPricing | null = null;
  let routingSavings = 0;
  let routingNote =
    "Already on an ultra-compact model tier; no additional routing split needed.";

  if (recommendedModel.scale !== "smallest") {
    const { target, routedLineCostOnTarget } = findBestSmallRouterTarget(
      line,
      recommendedModel
    );
    if (target) {
      const baselineRoutedSlice = postBatchCost * ROUTING_EASY_SHARE;
      const diff = baselineRoutedSlice - routedLineCostOnTarget;
      if (diff > 0) {
        routedSmallModel = target;
        routingSavings = diff;
        routingNote = `Routes an assumed 35% of simple requests to ${target.name} while keeping 65% on ${recommendedModel.name}.`;
      } else {
        routingNote = `${recommendedModel.name} is already cheaper than available small-tier alternatives for this task.`;
      }
    } else {
      routingNote = `No smaller model meets the capability floor for ${line.taskType} tasks.`;
    }
  }

  const apiOptimizedMonthlyCost = Math.max(0, postBatchCost - routingSavings);

  // Step 5: Meterline flat 20% committed-use capacity discount on top of remaining spend
  const committedCapacitySavings =
    apiOptimizedMonthlyCost * METERLINE_COMMITTED_DISCOUNT;
  const finalOptimizedMonthlyCost = Math.max(
    0,
    apiOptimizedMonthlyCost - committedCapacitySavings
  );
  const totalMonthlySavings = Math.max(
    0,
    currentMonthlyCost - finalOptimizedMonthlyCost
  );
  const savingsPercent =
    currentMonthlyCost > 0
      ? Math.round((totalMonthlySavings / currentMonthlyCost) * 1000) / 10
      : 0;

  // Top 3 model options for comparison table
  const topOptions: ModelOptionSummary[] = scoredEligible
    .slice(0, 3)
    .map(({ model, baseCost, postBatchCost: effectiveCost }) => ({
      modelId: model.id,
      provider: model.provider,
      providerLabel: model.providerLabel,
      name: model.name,
      tier: model.taskTiers[line.taskType],
      estimatedMonthlyCost: roundUsd(effectiveCost),
      listMonthlyCost: roundUsd(baseCost),
      monthlySavingsVsCurrent: roundUsd(Math.max(0, currentMonthlyCost - effectiveCost)),
      tradeoff: formatTradeoff(model, currentModel, line.taskType),
    }));

  return {
    lineId: line.id,
    label: line.label,
    currentModel,
    recommendedModel,
    routedSmallModel,
    currentMonthlyCost,
    levers: {
      downgradeSavings,
      cachingSavings,
      batchSavings,
      routingSavings,
      committedCapacitySavings,
    },
    apiOptimizedMonthlyCost,
    finalOptimizedMonthlyCost,
    totalMonthlySavings,
    savingsPercent,
    reason: buildDowngradeReason(currentModel, recommendedModel, line),
    cachingNote: recommendedMetrics.cachingNote,
    batchNote: recommendedMetrics.batchNote,
    routingNote,
    topOptions,
  };
}

export function optimizeWorkload(lines: WorkloadLine[]): OptimizationReport {
  const results = lines.map(optimizeWorkloadLine);

  const rawCurrent = results.reduce((sum, r) => sum + r.currentMonthlyCost, 0);
  const rawApiOpt = results.reduce(
    (sum, r) => sum + r.apiOptimizedMonthlyCost,
    0
  );
  const rawFinalOpt = results.reduce(
    (sum, r) => sum + r.finalOptimizedMonthlyCost,
    0
  );
  const rawDowngrade = results.reduce(
    (sum, r) => sum + r.levers.downgradeSavings,
    0
  );
  const rawCaching = results.reduce(
    (sum, r) => sum + r.levers.cachingSavings,
    0
  );
  const rawBatch = results.reduce((sum, r) => sum + r.levers.batchSavings, 0);
  const rawRouting = results.reduce(
    (sum, r) => sum + r.levers.routingSavings,
    0
  );
  const rawCommitted = results.reduce(
    (sum, r) => sum + r.levers.committedCapacitySavings,
    0
  );

  const totalMonthlySavings = Math.max(0, rawCurrent - rawFinalOpt);
  const savingsPercent =
    rawCurrent > 0
      ? Math.round((totalMonthlySavings / rawCurrent) * 1000) / 10
      : 0;

  let tierBucket: OptimizationReport["tierBucket"] = "moderate_savings";
  if (totalMonthlySavings >= HIGH_SAVINGS_THRESHOLD_USD) {
    tierBucket = "high_savings";
  } else if (totalMonthlySavings < LOW_SAVINGS_THRESHOLD_USD) {
    tierBucket = "already_efficient";
  }

  return {
    lines: results,
    totals: {
      currentMonthlyCost: rawCurrent,
      apiOptimizedMonthlyCost: rawApiOpt,
      finalOptimizedMonthlyCost: rawFinalOpt,
      totalMonthlySavings,
      totalAnnualSavings: totalMonthlySavings * 12,
      savingsPercent,
      levers: {
        downgradeSavings: rawDowngrade,
        cachingSavings: rawCaching,
        batchSavings: rawBatch,
        routingSavings: rawRouting,
        committedCapacitySavings: rawCommitted,
      },
    },
    tierBucket,
    assumptions: {
      cacheHitRate: CACHE_HIT_RATE,
      routingEasyShare: ROUTING_EASY_SHARE,
      meterlineCommittedDiscount: METERLINE_COMMITTED_DISCOUNT,
      leverOrder: [
        "1. Model Downgrade (meets task + quality tier)",
        "2. Prompt Caching (applied to post-downgrade model only)",
        "3. Batch Pricing (applied to post-cache spend on 24h-tolerant share)",
        "4. Smart Routing (35% easy queries to smallest capable model)",
        "5. Meterline Committed Capacity (flat 20% off remaining spend)",
      ],
    },
  };
}
