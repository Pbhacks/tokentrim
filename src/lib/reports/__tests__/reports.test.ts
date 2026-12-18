import { describe, expect, it } from "vitest";
import { optimizeWorkload } from "@/lib/engine/costEngine";
import {
  getPublicReportById,
  sanitizePublicReport,
  saveReportRecord,
} from "@/lib/reports/repository";
import {
  SaveReportRequestSchema,
  toCleanWorkloadLines,
} from "@/lib/reports/schema";

describe("Reports Storage, PII Sanitization & Lead Validation", () => {
  it("strips email, companyName, role, and spendBand from public report objects", () => {
    const workload = toCleanWorkloadLines([
      {
        id: "line-1",
        label: "Support Chat",
        provider: "openai",
        modelId: "gpt-4o",
        requestsPerMonth: 40_000,
        avgInputTokens: 2_000,
        avgOutputTokens: 300,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.6,
        batchableShare: 0,
      },
    ]);
    const report = optimizeWorkload(workload);

    const publicView = sanitizePublicReport({
      id: "abc12345_xy",
      email: "founder@secretstartup.io",
      companyName: "Secret Startup Inc.",
      role: "CTO",
      spendBand: "10k_to_50k",
      priceDropAlerts: true,
      workload,
      report,
      createdAt: "2026-12-18T00:00:00.000Z",
    });

    const serialized = JSON.stringify(publicView);
    expect(serialized).not.toContain("founder@secretstartup.io");
    expect(serialized).not.toContain("Secret Startup Inc.");
    expect(serialized).not.toContain("10k_to_50k");
    expect(publicView.id).toBe("abc12345_xy");
    expect(publicView.report.totals.totalMonthlySavings).toBeGreaterThan(0);
  });

  it("rejects invalid emails, unknown models, and populated honeypot fields", () => {
    const baseLine = {
      id: "l1",
      label: "Test",
      provider: "openai" as const,
      modelId: "gpt-5",
      requestsPerMonth: 1000,
      avgInputTokens: 500,
      avgOutputTokens: 100,
      taskType: "chat" as const,
      qualityRequirement: "good_enough" as const,
      repeatedPrefixShare: 0,
      batchableShare: 0,
    };

    expect(
      SaveReportRequestSchema.safeParse({
        email: "not-an-email",
        lines: [baseLine],
      }).success
    ).toBe(false);

    expect(
      SaveReportRequestSchema.safeParse({
        email: "valid@example.com",
        website: "https://spam-bot.biz",
        lines: [baseLine],
      }).success
    ).toBe(false);

    expect(
      SaveReportRequestSchema.safeParse({
        email: "valid@example.com",
        lines: [{ ...baseLine, modelId: "made-up-model" }],
      }).success
    ).toBe(false);
  });

  it("saves and reads sanitized public reports cleanly without DATABASE_URL (in-memory fallback)", async () => {
    const prevDb = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;

    try {
      const workload = toCleanWorkloadLines([
        {
          id: "line-1",
          label: "Tagging",
          provider: "anthropic",
          modelId: "claude-opus-5-5",
          requestsPerMonth: 100_000,
          avgInputTokens: 1_200,
          avgOutputTokens: 60,
          taskType: "classification",
          qualityRequirement: "cheapest_that_works",
          repeatedPrefixShare: 0.5,
          batchableShare: 1.0,
        },
      ]);
      const report = optimizeWorkload(workload);

      const saved = await saveReportRecord({
        email: "lead@acme.dev",
        companyName: "Acme Private",
        workload,
        report,
      });
      expect(saved.persistedToDb).toBe(false);

      const fetched = await getPublicReportById(saved.id);
      expect(fetched).not.toBeNull();
      expect(JSON.stringify(fetched)).not.toContain("lead@acme.dev");
      expect(JSON.stringify(fetched)).not.toContain("Acme Private");
      expect(fetched?.report.totals.totalMonthlySavings).toBeCloseTo(
        report.totals.totalMonthlySavings,
        6
      );
    } finally {
      process.env.DATABASE_URL = prevDb;
    }
  });

  it("rejects malformed report IDs before querying storage", async () => {
    expect(await getPublicReportById("bad id!")).toBeNull();
    expect(await getPublicReportById("../etc/passwd")).toBeNull();
  });
});
