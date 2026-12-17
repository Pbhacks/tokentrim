import { ensureDbSchema, getDbPool } from "@/lib/db/client";

export const HARD_MAX_DAILY_CAP_USD = 5.0;
/** Worst-case single intake call cost estimate (at ~1,500 in + 1,000 out on flash-lite/mini) */
export const INTAKE_WORST_CASE_COST_USD = 0.0025;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

export interface SpendCapResult {
  allowed: boolean;
  spentTodayUsd: number;
  capUsd: number;
  remainingUsd: number;
}

interface MemoryRateBucket {
  count: number;
  resetAt: number;
}

const memoryRateStore = new Map<string, MemoryRateBucket>();
const memorySpendStore = new Map<string, number>();

export function getDailySpendCapUsd(): number {
  const configured = Number(process.env.LLM_DAILY_SPEND_CAP_USD);
  if (!Number.isFinite(configured) || configured <= 0) {
    return HARD_MAX_DAILY_CAP_USD;
  }
  return Math.min(HARD_MAX_DAILY_CAP_USD, configured);
}

export function getUtcDateKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

export function checkInMemoryRateLimit(
  bucketKey: string,
  limit: number,
  windowMs: number,
  nowMs = Date.now()
): RateLimitResult {
  const existing = memoryRateStore.get(bucketKey);
  if (!existing || nowMs >= existing.resetAt) {
    const resetAt = nowMs + windowMs;
    memoryRateStore.set(bucketKey, { count: 1, resetAt });
    return { allowed: true, remaining: Math.max(0, limit - 1), resetAt };
  }

  if (existing.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
  };
}

export async function checkRateLimit(
  bucketPrefix: string,
  clientIp: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const bucketKey = `${bucketPrefix}:${clientIp}`;
  const nowMs = Date.now();
  const pool = getDbPool();

  if (!pool) {
    return checkInMemoryRateLimit(bucketKey, limit, windowMs, nowMs);
  }

  try {
    await ensureDbSchema();
    const nextReset = new Date(nowMs + windowMs).toISOString();
    const res = await pool.query<{ hit_count: number; reset_ms: number }>(
      `
      INSERT INTO tokentrim_rate_limits (bucket_key, hit_count, window_reset_at)
      VALUES ($1, 1, $2::timestamptz)
      ON CONFLICT (bucket_key) DO UPDATE SET
        hit_count = CASE
          WHEN tokentrim_rate_limits.window_reset_at <= NOW() THEN 1
          ELSE tokentrim_rate_limits.hit_count + 1
        END,
        window_reset_at = CASE
          WHEN tokentrim_rate_limits.window_reset_at <= NOW() THEN $2::timestamptz
          ELSE tokentrim_rate_limits.window_reset_at
        END
      RETURNING hit_count, EXTRACT(EPOCH FROM window_reset_at) * 1000 AS reset_ms;
      `,
      [bucketKey, nextReset]
    );

    const row = res.rows[0];
    const allowed = row.hit_count <= limit;
    return {
      allowed,
      remaining: Math.max(0, limit - row.hit_count),
      resetAt: Math.round(Number(row.reset_ms)),
    };
  } catch {
    return checkInMemoryRateLimit(bucketKey, limit, windowMs, nowMs);
  }
}

export function checkAndReserveInMemorySpend(
  estimatedCostUsd: number,
  capUsd: number,
  dateKey = getUtcDateKey()
): SpendCapResult {
  const current = memorySpendStore.get(dateKey) ?? 0;
  if (current + estimatedCostUsd > capUsd + 1e-9) {
    return {
      allowed: false,
      spentTodayUsd: current,
      capUsd,
      remainingUsd: Math.max(0, capUsd - current),
    };
  }

  const next = current + estimatedCostUsd;
  memorySpendStore.set(dateKey, next);
  return {
    allowed: true,
    spentTodayUsd: next,
    capUsd,
    remainingUsd: Math.max(0, capUsd - next),
  };
}

export async function reserveDailyLlmBudget(
  estimatedCostUsd = INTAKE_WORST_CASE_COST_USD
): Promise<SpendCapResult> {
  const capUsd = getDailySpendCapUsd();
  const dateKey = getUtcDateKey();
  const pool = getDbPool();

  if (!pool) {
    return checkAndReserveInMemorySpend(estimatedCostUsd, capUsd, dateKey);
  }

  try {
    await ensureDbSchema();
    // Ensure today's row exists
    await pool.query(
      `
      INSERT INTO tokentrim_daily_spend (spend_date, spent_usd, request_count)
      VALUES ($1::date, 0, 0)
      ON CONFLICT (spend_date) DO NOTHING;
      `,
      [dateKey]
    );

    // Atomic conditional increment so concurrent bursts cannot breach capUsd
    const updated = await pool.query<{ spent_usd: number }>(
      `
      UPDATE tokentrim_daily_spend
      SET spent_usd = spent_usd + $2,
          request_count = request_count + 1,
          updated_at = NOW()
      WHERE spend_date = $1::date
        AND spent_usd + $2 <= $3
      RETURNING spent_usd;
      `,
      [dateKey, estimatedCostUsd, capUsd]
    );

    if (updated.rowCount && updated.rows[0]) {
      const spent = Number(updated.rows[0].spent_usd);
      return {
        allowed: true,
        spentTodayUsd: spent,
        capUsd,
        remainingUsd: Math.max(0, capUsd - spent),
      };
    }

    const currentRes = await pool.query<{ spent_usd: number }>(
      `SELECT spent_usd FROM tokentrim_daily_spend WHERE spend_date = $1::date;`,
      [dateKey]
    );
    const spent = Number(currentRes.rows[0]?.spent_usd ?? capUsd);
    return {
      allowed: false,
      spentTodayUsd: spent,
      capUsd,
      remainingUsd: Math.max(0, capUsd - spent),
    };
  } catch {
    return checkAndReserveInMemorySpend(estimatedCostUsd, capUsd, dateKey);
  }
}

export function resetInMemoryGuardrailsForTest(): void {
  memoryRateStore.clear();
  memorySpendStore.clear();
}
