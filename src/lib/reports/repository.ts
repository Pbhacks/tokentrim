import crypto from "node:crypto";
import { ensureDbSchema, getDbPool } from "@/lib/db/client";
import { OptimizationReport, WorkloadLine } from "@/lib/pricing/types";

export interface StoredReportRecord {
  id: string;
  email: string;
  companyName: string | null;
  role: string | null;
  spendBand: string | null;
  priceDropAlerts: boolean;
  workload: WorkloadLine[];
  report: OptimizationReport;
  createdAt: string;
}

export interface PublicReportView {
  id: string;
  report: OptimizationReport;
  workload: WorkloadLine[];
  createdAt: string;
}

declare global {
  var __tokentrimMemoryReports: Map<string, StoredReportRecord> | undefined;
}

function getMemoryReportStore(): Map<string, StoredReportRecord> {
  if (!globalThis.__tokentrimMemoryReports) {
    globalThis.__tokentrimMemoryReports = new Map();
  }
  return globalThis.__tokentrimMemoryReports;
}

export function generateReportId(): string {
  return crypto.randomBytes(8).toString("base64url");
}

/**
 * Strips all personal & lead metadata (email, companyName, role, spendBand)
 * before exposing a saved report to a public URL or Open Graph renderer.
 */
export function sanitizePublicReport(
  record: StoredReportRecord
): PublicReportView {
  return {
    id: record.id,
    report: record.report,
    workload: record.workload,
    createdAt: record.createdAt,
  };
}

export async function saveReportRecord(input: {
  email: string;
  companyName?: string;
  role?: string;
  spendBand?: string;
  priceDropAlerts?: boolean;
  workload: WorkloadLine[];
  report: OptimizationReport;
}): Promise<{ id: string; persistedToDb: boolean }> {
  const id = generateReportId();
  const createdAt = new Date().toISOString();
  const pool = getDbPool();

  if (!pool) {
    getMemoryReportStore().set(id, {
      id,
      email: input.email,
      companyName: input.companyName || null,
      role: input.role || null,
      spendBand: input.spendBand || null,
      priceDropAlerts: Boolean(input.priceDropAlerts),
      workload: input.workload,
      report: input.report,
      createdAt,
    });
    return { id, persistedToDb: false };
  }

  await ensureDbSchema();
  await pool.query(
    `
    INSERT INTO tokentrim_reports (
      id, email, company_name, role, spend_band, price_drop_alerts,
      workload_json, report_json, total_monthly_savings, created_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9, $10::timestamptz);
    `,
    [
      id,
      input.email,
      input.companyName || null,
      input.role || null,
      input.spendBand || null,
      Boolean(input.priceDropAlerts),
      JSON.stringify(input.workload),
      JSON.stringify(input.report),
      input.report.totals.totalMonthlySavings,
      createdAt,
    ]
  );

  return { id, persistedToDb: true };
}

export async function getPublicReportById(
  id: string
): Promise<PublicReportView | null> {
  if (!/^[A-Za-z0-9_-]{8,24}$/.test(id)) {
    return null;
  }

  const pool = getDbPool();
  if (!pool) {
    const found = getMemoryReportStore().get(id);
    return found ? sanitizePublicReport(found) : null;
  }

  await ensureDbSchema();
  // Explicitly omit PII columns (email, company_name, role, spend_band) in public query
  const res = await pool.query<{
    id: string;
    workload_json: WorkloadLine[];
    report_json: OptimizationReport;
    created_at: Date;
  }>(
    `
    SELECT id, workload_json, report_json, created_at
    FROM tokentrim_reports
    WHERE id = $1
    LIMIT 1;
    `,
    [id]
  );

  const row = res.rows[0];
  if (!row) return null;

  return {
    id: row.id,
    workload: row.workload_json,
    report: row.report_json,
    createdAt: new Date(row.created_at).toISOString(),
  };
}
