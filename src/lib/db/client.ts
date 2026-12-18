import { Pool } from "pg";

declare global {
  var __tokentrimPool: Pool | undefined;
  var __tokentrimSchemaReady: Promise<void> | undefined;
}

export function getDbPool(): Pool | null {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    return null;
  }

  if (!globalThis.__tokentrimPool) {
    globalThis.__tokentrimPool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 5_000,
      ssl: connectionString.includes("localhost")
        ? undefined
        : { rejectUnauthorized: false },
    });
  }

  return globalThis.__tokentrimPool;
}

export async function ensureDbSchema(): Promise<boolean> {
  const pool = getDbPool();
  if (!pool) return false;

  if (!globalThis.__tokentrimSchemaReady) {
    globalThis.__tokentrimSchemaReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS tokentrim_daily_spend (
          spend_date DATE PRIMARY KEY,
          spent_usd DOUBLE PRECISION NOT NULL DEFAULT 0,
          request_count INTEGER NOT NULL DEFAULT 0,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS tokentrim_rate_limits (
          bucket_key TEXT PRIMARY KEY,
          hit_count INTEGER NOT NULL DEFAULT 0,
          window_reset_at TIMESTAMPTZ NOT NULL
        );
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS tokentrim_reports (
          id TEXT PRIMARY KEY,
          email TEXT NOT NULL,
          company_name TEXT,
          role TEXT,
          spend_band TEXT,
          price_drop_alerts BOOLEAN NOT NULL DEFAULT FALSE,
          workload_json JSONB NOT NULL,
          report_json JSONB NOT NULL,
          total_monthly_savings DOUBLE PRECISION NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      await pool.query(`
        ALTER TABLE tokentrim_reports
        ADD COLUMN IF NOT EXISTS price_drop_alerts BOOLEAN NOT NULL DEFAULT FALSE;
      `);
    })().catch((err) => {
      globalThis.__tokentrimSchemaReady = undefined;
      throw err;
    });
  }

  await globalThis.__tokentrimSchemaReady;
  return true;
}
