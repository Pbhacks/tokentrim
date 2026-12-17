import { beforeEach, describe, expect, it } from "vitest";
import {
  HARD_MAX_DAILY_CAP_USD,
  checkAndReserveInMemorySpend,
  checkInMemoryRateLimit,
  getDailySpendCapUsd,
  resetInMemoryGuardrailsForTest,
} from "@/lib/security/guardrails";

describe("API Guardrails (Rate Limit & Hard $5/Day Spend Cap)", () => {
  beforeEach(() => {
    resetInMemoryGuardrailsForTest();
    delete process.env.LLM_DAILY_SPEND_CAP_USD;
  });

  it("enforces per-IP sliding window rate limits and resets after window expires", () => {
    const t0 = 1_700_000_000_000;
    const windowMs = 60_000;

    expect(checkInMemoryRateLimit("intake:1.2.3.4", 2, windowMs, t0).allowed).toBe(true);
    expect(checkInMemoryRateLimit("intake:1.2.3.4", 2, windowMs, t0 + 1000).allowed).toBe(true);
    const blocked = checkInMemoryRateLimit("intake:1.2.3.4", 2, windowMs, t0 + 2000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);

    // Different IP stays unaffected
    expect(checkInMemoryRateLimit("intake:5.6.7.8", 2, windowMs, t0 + 2000).allowed).toBe(true);

    // Original IP resets cleanly after windowMs
    expect(
      checkInMemoryRateLimit("intake:1.2.3.4", 2, windowMs, t0 + windowMs + 1).allowed
    ).toBe(true);
  });

  it("clamps configured daily spend cap to never exceed $5.00/day", () => {
    process.env.LLM_DAILY_SPEND_CAP_USD = "50.00";
    expect(getDailySpendCapUsd()).toBe(HARD_MAX_DAILY_CAP_USD);

    process.env.LLM_DAILY_SPEND_CAP_USD = "2.50";
    expect(getDailySpendCapUsd()).toBe(2.5);
  });

  it("blocks LLM requests once the daily spend cap is reached", () => {
    const day = "2026-12-17";
    expect(checkAndReserveInMemorySpend(3.0, 5.0, day).allowed).toBe(true);
    expect(checkAndReserveInMemorySpend(2.0, 5.0, day).allowed).toBe(true);

    const overCap = checkAndReserveInMemorySpend(0.01, 5.0, day);
    expect(overCap.allowed).toBe(false);
    expect(overCap.spentTodayUsd).toBe(5.0);
    expect(overCap.remainingUsd).toBe(0);

    // Next UTC day resets budget cleanly
    expect(checkAndReserveInMemorySpend(0.5, 5.0, "2026-12-18").allowed).toBe(true);
  });
});
