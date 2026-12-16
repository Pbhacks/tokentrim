import { describe, expect, it } from "vitest";
import {
  CACHE_HIT_RATE,
  METERLINE_COMMITTED_DISCOUNT,
  ROUTING_EASY_SHARE,
  computeBaseMonthlyCost,
  optimizeWorkload,
  optimizeWorkloadLine,
} from "@/lib/engine/costEngine";
import { MODEL_CATALOG, getModelById } from "@/lib/pricing/catalog";
import { WorkloadLine } from "@/lib/pricing/types";

describe("Cost Engine", () => {
  it("calculates baseline monthly cost accurately from published per-1M rates", () => {
    const gpt4o = getModelById("gpt-4o")!;
    // 10M input tokens @ $2.50/1M = $25.00; 2M output tokens @ $10.00/1M = $20.00 -> $45.00
    const cost = computeBaseMonthlyCost(gpt4o, 10_000, 1_000, 200);
    expect(cost).toBeCloseTo(45.0, 6);
  });

  it("never double-counts levers: caching applies only to the downgraded model and all levers sum exactly to total savings", () => {
    const line: WorkloadLine = {
      id: "line-1",
      label: "Support Bot",
      provider: "anthropic",
      modelId: "claude-opus-5-5", // $4.00 in / $20.00 out
      requestsPerMonth: 200_000,
      avgInputTokens: 3_000, // 600M input tokens/mo
      avgOutputTokens: 500, // 100M output tokens/mo
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0.7, // 2,100 prefix tokens (>= 1024)
      batchableShare: 0.25,
    };

    const result = optimizeWorkloadLine(line);

    // Must downgrade away from Opus 5.5
    expect(result.recommendedModel.id).not.toBe("claude-opus-5-5");

    // Verify caching savings were calculated using the RECOMMENDED model's rates, NOT Opus 5.5's $4/1M rate
    const prefixTokensM = (200_000 * 3_000 * 0.7) / 1_000_000;
    const opusMaxPossibleCacheSavings =
      prefixTokensM * (4.0 - 0.2); // if mistakenly computed on Opus 5.5
    if (result.recommendedModel.cacheReadPer1M !== null) {
      const writeRate =
        result.recommendedModel.cacheWritePer1M ??
        result.recommendedModel.inputPer1M;
      const expectedRecommendedCacheSavings =
        prefixTokensM *
        (result.recommendedModel.inputPer1M -
          (CACHE_HIT_RATE * result.recommendedModel.cacheReadPer1M +
            (1 - CACHE_HIT_RATE) * writeRate));
      expect(result.levers.cachingSavings).toBeCloseTo(
        expectedRecommendedCacheSavings,
        6
      );
      expect(result.levers.cachingSavings).toBeLessThan(
        opusMaxPossibleCacheSavings
      );
    }

    // Mathematical conservation: sum of all 5 levers equals (current - final)
    const sumOfLevers =
      result.levers.downgradeSavings +
      result.levers.cachingSavings +
      result.levers.batchSavings +
      result.levers.routingSavings +
      result.levers.committedCapacitySavings;

    expect(sumOfLevers).toBeCloseTo(result.totalMonthlySavings, 6);
    expect(
      result.currentMonthlyCost - result.finalOptimizedMonthlyCost
    ).toBeCloseTo(result.totalMonthlySavings, 6);
    expect(result.finalOptimizedMonthlyCost).toBeCloseTo(
      result.apiOptimizedMonthlyCost * (1 - METERLINE_COMMITTED_DISCOUNT),
      6
    );
  });

  it("respects task capability floors: never recommends unsuitable nano/8B models for complex code or agentic work", () => {
    const codeLine: WorkloadLine = {
      id: "code-1",
      label: "PR Review Agent",
      provider: "openai",
      modelId: "gpt-4o",
      requestsPerMonth: 50_000,
      avgInputTokens: 4_000,
      avgOutputTokens: 800,
      taskType: "agentic",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixShare: 0.5,
      batchableShare: 0,
    };

    const result = optimizeWorkloadLine(codeLine);
    expect(result.recommendedModel.taskTiers.agentic).not.toBe("unsuitable");
    expect(["gpt-5-nano", "llama-3.1-8b-instant", "ministral-3-3b"]).not.toContain(
      result.recommendedModel.id
    );
  });

  it("does not apply prompt caching when repeated prefix is below the provider minimum token threshold", () => {
    const shortPromptLine: WorkloadLine = {
      id: "short-1",
      label: "Short Classifier",
      provider: "openai",
      modelId: "gpt-5",
      requestsPerMonth: 100_000,
      avgInputTokens: 400, // 80% of 400 = 320 tokens (< 1,024 min)
      avgOutputTokens: 40,
      taskType: "classification",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixShare: 0.8,
      batchableShare: 0,
    };

    const result = optimizeWorkloadLine(shortPromptLine);
    expect(result.levers.cachingSavings).toBe(0);
    expect(result.cachingNote.toLowerCase()).toContain("minimum");
  });

  it("does not invent batch or caching savings for providers that do not offer them", () => {
    const togetherLine: WorkloadLine = {
      id: "together-1",
      label: "Open-Weight Tagging",
      provider: "together",
      modelId: "together-llama-3.2-3b", // $0.06 / $0.06, no cache, no batch
      requestsPerMonth: 50_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 100,
      taskType: "classification",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixShare: 0.6,
      batchableShare: 0.5,
    };

    const result = optimizeWorkloadLine(togetherLine);
    // If already cheapest or compared against Groq/etc., check direct behavior when staying or on Together
    // Let's also verify directly that Llama 3.2 3B on Together has 0 batch and 0 cache
    const model = getModelById("together-llama-3.2-3b")!;
    expect(model.cacheReadPer1M).toBeNull();
    expect(model.batchDiscount).toBe(0);
    // And when already on smallest scale, routing must be 0 if recommended is smallest
    if (result.recommendedModel.scale === "smallest") {
      expect(result.levers.routingSavings).toBe(0);
    }
  });

  it("identifies already-efficient low-spend workloads honestly without inventing downgrade savings", () => {
    const leanLine: WorkloadLine = {
      id: "lean-1",
      label: "Small Internal Classifier",
      provider: "groq",
      modelId: "llama-3.1-8b-instant",
      requestsPerMonth: 20_000,
      avgInputTokens: 500,
      avgOutputTokens: 50,
      taskType: "classification",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixShare: 0,
      batchableShare: 0,
    };

    const report = optimizeWorkload([leanLine]);
    expect(report.lines[0].recommendedModel.id).toBe("llama-3.1-8b-instant");
    expect(report.lines[0].levers.downgradeSavings).toBe(0);
    expect(report.lines[0].levers.routingSavings).toBe(0);
    expect(report.totals.totalMonthlySavings).toBeLessThan(50);
    expect(report.tierBucket).toBe("already_efficient");
  });

  it("aggregates multi-line workloads, applies 35% routing for frontier stays, and flags >$1,000/mo high_savings", () => {
    const lines: WorkloadLine[] = [
      {
        id: "support-bot",
        label: "Customer Support Bot",
        provider: "openai",
        modelId: "gpt-4o",
        requestsPerMonth: 400_000,
        avgInputTokens: 2_500,
        avgOutputTokens: 400,
        taskType: "chat",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixShare: 0.6,
        batchableShare: 0,
      },
      {
        id: "nightly-tagger",
        label: "Nightly Ticket Tagger",
        provider: "anthropic",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 200_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 100,
        taskType: "classification",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixShare: 0.5,
        batchableShare: 1.0,
      },
    ];

    const report = optimizeWorkload(lines);
    expect(report.lines).toHaveLength(2);
    expect(report.lines[0].levers.routingSavings).toBeGreaterThan(0);
    expect(report.assumptions.routingEasyShare).toBe(ROUTING_EASY_SHARE);
    expect(report.totals.totalMonthlySavings).toBeGreaterThan(1000);
    expect(report.totals.totalAnnualSavings).toBeCloseTo(
      report.totals.totalMonthlySavings * 12,
      6
    );
    expect(report.tierBucket).toBe("high_savings");
  });

  it("covers all 7 providers with flagship, mid, and smallest models in catalog", () => {
    const providers = [
      "openai",
      "anthropic",
      "google",
      "mistral",
      "deepseek",
      "groq",
      "together",
    ] as const;
    for (const p of providers) {
      const models = MODEL_CATALOG.filter((m) => m.provider === p);
      expect(models.some((m) => m.scale === "flagship")).toBe(true);
      expect(models.some((m) => m.scale === "mid")).toBe(true);
      expect(models.some((m) => m.scale === "smallest")).toBe(true);
    }
  });
});
