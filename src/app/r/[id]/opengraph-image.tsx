import { ImageResponse } from "next/og";
import { getPublicReportById } from "@/lib/reports/repository";

export const runtime = "nodejs";
export const alt = "TokenTrim LLM Cost Savings Report";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: amount < 10 && amount > 0 ? 2 : 0,
    maximumFractionDigits: amount < 10 && amount > 0 ? 2 : 0,
  }).format(amount);
}

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const record = await getPublicReportById(id);

  if (!record) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: "#0f172a",
            color: "#ffffff",
            fontFamily: "sans-serif",
          }}
        >
          <div style={{ fontSize: 48, fontWeight: 800 }}>
            TokenTrim by Meterline
          </div>
          <div style={{ fontSize: 24, color: "#94a3b8", marginTop: 12 }}>
            Deterministic LLM API Cost Optimizer
          </div>
        </div>
      ),
      { ...size }
    );
  }

  const { totals, lines, tierBucket } = record.report;
  const monthlySaved = formatUsd(totals.totalMonthlySavings);
  const annualSaved = formatUsd(totals.totalAnnualSavings);
  const currentCost = formatUsd(totals.currentMonthlyCost);
  const optimizedCost = formatUsd(totals.finalOptimizedMonthlyCost);
  const totalReq = record.workload.reduce(
    (sum, w) => sum + w.requestsPerMonth,
    0
  );
  const modelsSummary = Array.from(
    new Set(lines.map((l) => l.currentModel.name))
  )
    .slice(0, 3)
    .join(" · ");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0b1120",
          color: "#f8fafc",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top brand bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                backgroundColor: "#10b981",
                color: "#064e3b",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: 22,
              }}
            >
              TT
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 26, fontWeight: 800 }}>TokenTrim</span>
              <span style={{ fontSize: 16, color: "#34d399" }}>
                by Meterline
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              backgroundColor: "#1e293b",
              borderRadius: 999,
              padding: "10px 20px",
              fontSize: 18,
              color: "#cbd5e1",
            }}
          >
            {`${totalReq.toLocaleString()} req/mo · ${lines.length} ${
              lines.length === 1 ? "workload" : "workloads"
            }`}
          </div>
        </div>

        {/* Center hero savings figure */}
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div
            style={{
              display: "flex",
              fontSize: 22,
              fontWeight: 700,
              color: "#34d399",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
            }}
          >
            {tierBucket === "already_efficient"
              ? "Verified Lean LLM Stack"
              : "Potential LLM API Savings"}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: "24px",
            }}
          >
            <span
              style={{
                fontSize: 88,
                fontWeight: 900,
                color: "#ffffff",
                lineHeight: 1,
              }}
            >
              {`${monthlySaved}/mo`}
            </span>
            <span
              style={{
                fontSize: 34,
                fontWeight: 700,
                color: "#10b981",
              }}
            >
              {`(${totals.savingsPercent}% off)`}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              fontSize: 30,
              color: "#cbd5e1",
              fontWeight: 600,
            }}
          >
            {`${annualSaved}/year saved · ${modelsSummary}`}
          </div>
        </div>

        {/* Bottom before/after metrics */}
        <div
          style={{
            display: "flex",
            gap: "24px",
            borderTop: "1px solid #1e293b",
            paddingTop: "28px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              backgroundColor: "#111827",
              borderRadius: 16,
              padding: "18px 24px",
              border: "1px solid #1f2937",
            }}
          >
            <span style={{ fontSize: 16, color: "#94a3b8" }}>
              Current Monthly Spend
            </span>
            <span style={{ fontSize: 34, fontWeight: 800, marginTop: 6 }}>
              {currentCost}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              backgroundColor: "#064e3b",
              borderRadius: 16,
              padding: "18px 24px",
              border: "1px solid #059669",
            }}
          >
            <span style={{ fontSize: 16, color: "#a7f3d0" }}>
              Optimised Monthly Spend
            </span>
            <span
              style={{
                fontSize: 34,
                fontWeight: 800,
                marginTop: 6,
                color: "#ffffff",
              }}
            >
              {optimizedCost}
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
