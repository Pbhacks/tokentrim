"use client";

import React from "react";
import { ArrowRight, CheckCircle, Layers, TrendingDown } from "lucide-react";
import { OptimizationReport, WorkloadLine } from "@/lib/pricing/types";
import { LeadCaptureCard } from "./LeadCaptureCard";

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: amount < 10 && amount > 0 ? 2 : 0,
    maximumFractionDigits: amount < 10 && amount > 0 ? 2 : 0,
  }).format(amount);
}

interface ResultsSectionProps {
  report: OptimizationReport;
  lines?: WorkloadLine[];
  isPublicView?: boolean;
}

export function ResultsSection({
  report,
  lines,
  isPublicView = false,
}: ResultsSectionProps) {
  const { totals, lines: resultLines, tierBucket, assumptions } = report;

  const leverEntries = [
    {
      key: "downgrade",
      label: "1. Model Downgrade",
      detail: "Cheapest model meeting task quality tier",
      amount: totals.levers.downgradeSavings,
      barColor: "#0071e3",
      badgeClass: "bg-[#0071e3] dark:bg-sky-500",
    },
    {
      key: "caching",
      label: "2. Prompt Caching",
      detail: "Applied to post-downgrade model only",
      amount: totals.levers.cachingSavings,
      barColor: "#6366f1",
      badgeClass: "bg-indigo-500",
    },
    {
      key: "batch",
      label: "3. 24h Batch Pricing",
      detail: "Provider async batch discount on deferred share",
      amount: totals.levers.batchSavings,
      barColor: "#0d9488",
      badgeClass: "bg-teal-600 dark:bg-teal-500",
    },
    {
      key: "routing",
      label: "4. Smart Routing (35% split)",
      detail: "Easy turns offloaded to smallest capable model",
      amount: totals.levers.routingSavings,
      barColor: "#d97706",
      badgeClass: "bg-amber-600 dark:bg-amber-500",
    },
    {
      key: "committed",
      label: "5. Meterline Committed (20%)",
      detail: "Flat 20% off remaining list spend",
      amount: totals.levers.committedCapacitySavings,
      barColor: "#059669",
      badgeClass: "bg-emerald-600 dark:bg-emerald-500",
    },
  ];

  const maxSpend = Math.max(1, totals.currentMonthlyCost);
  const maxLever = Math.max(1, ...leverEntries.map((l) => l.amount));

  let running = totals.currentMonthlyCost;
  const waterfallSteps = leverEntries.map((lever) => {
    const start = running;
    const end = Math.max(0, running - lever.amount);
    running = end;
    return { ...lever, start, end };
  });

  return (
    <section
      aria-labelledby="results-heading"
      className="space-y-6 rounded-3xl border border-black/[0.06] bg-white p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#111116]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="results-heading"
          className="flex items-center gap-2 text-xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]"
        >
          <TrendingDown
            className="h-5 w-5 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          Optimization Breakdown
        </h2>
        <span className="rounded-full bg-[#f5f5f7] px-3 py-1 text-xs font-medium text-[#424245] dark:bg-white/10 dark:text-[#a1a1a6]">
          {isPublicView
            ? "Public Shareable Report (PII Stripped)"
            : "Sequential non-double-counted math"}
        </span>
      </div>

      {/* Headline KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-black/[0.05] bg-[#f5f5f7]/80 p-5 dark:border-white/10 dark:bg-white/[0.04]">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#6e6e73] dark:text-[#a1a1a6]">
            Current Monthly Spend
          </p>
          <p className="mt-2 font-mono text-3xl font-bold text-[#1d1d1f] tabular-nums dark:text-[#f5f5f7]">
            {formatUsd(totals.currentMonthlyCost)}
          </p>
          <p className="mt-1 text-xs text-[#6e6e73] dark:text-[#a1a1a6]">
            {formatUsd(totals.currentMonthlyCost * 12)}/yr at list rates
          </p>
        </div>

        <div className="rounded-2xl border border-black/[0.05] bg-[#f5f5f7]/80 p-5 dark:border-white/10 dark:bg-white/[0.04]">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#6e6e73] dark:text-[#a1a1a6]">
            Optimised Monthly Spend
          </p>
          <p className="mt-2 font-mono text-3xl font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
            {formatUsd(totals.finalOptimizedMonthlyCost)}
          </p>
          <p className="mt-1 text-xs text-[#6e6e73] dark:text-[#a1a1a6]">
            {formatUsd(totals.apiOptimizedMonthlyCost)}/mo before Meterline 20%
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-300/60 bg-emerald-50 p-5 dark:border-emerald-500/30 dark:bg-emerald-950/35">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-900 dark:text-emerald-300">
            Potential Annual Savings
          </p>
          <p className="mt-2 font-mono text-3xl font-bold text-emerald-950 tabular-nums dark:text-white">
            {formatUsd(totals.totalAnnualSavings)}
          </p>
          <p className="mt-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            {formatUsd(totals.totalMonthlySavings)}/mo ({totals.savingsPercent}%
            reduction)
          </p>
        </div>
      </div>

      {/* Tiered CTA Callouts */}
      {tierBucket === "high_savings" && (
        <div className="rounded-2xl border border-emerald-700/30 bg-[#0b1914] p-5 text-white dark:border-emerald-500/30 dark:bg-emerald-950/50">
          <p className="text-sm font-semibold text-emerald-300">
            High-Savings Opportunity ({formatUsd(totals.totalMonthlySavings)}/mo
            recoverable)
          </p>
          <p className="mt-1 text-sm text-slate-200">
            Meterline&apos;s committed-use API capacity and unified routing
            gateway add{" "}
            <strong className="text-white">
              {formatUsd(totals.levers.committedCapacitySavings)}/mo
            </strong>{" "}
            on top of architecture changes, with automatic failover and zero SDK
            rewrites.
          </p>
        </div>
      )}

      {tierBucket === "already_efficient" && (
        <div className="flex items-start gap-3 rounded-2xl border border-black/[0.06] bg-[#f5f5f7] p-5 dark:border-white/10 dark:bg-white/[0.04]">
          <CheckCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
              Your stack is already efficient (
              {formatUsd(totals.totalMonthlySavings)}/mo savings)
            </p>
            <p className="mt-1 text-xs text-[#6e6e73] dark:text-[#a1a1a6]">
              We will not invent fake savings. You are already using lean
              models for your volume. Use the alert signup below to get notified
              when providers drop token prices for your stack.
            </p>
          </div>
        </div>
      )}

      {/* Lever Contribution Chart (Waterfall + Proportional Bars) */}
      <div className="grid grid-cols-1 gap-6 rounded-2xl border border-black/[0.06] p-5 lg:grid-cols-2 dark:border-white/10">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
              <Layers
                className="h-4 w-4 text-[#0071e3] dark:text-sky-400"
                aria-hidden="true"
              />
              Monthly Spend Waterfall
            </h3>
            <span className="text-[11px] text-[#6e6e73] dark:text-[#a1a1a6]">
              Non-overlapping sequence
            </span>
          </div>

          <svg
            viewBox="0 0 420 220"
            role="img"
            aria-label="Waterfall chart showing monthly cost dropping from current spend across optimization levers to optimised spend"
            className="h-auto w-full rounded-xl bg-[#f5f5f7] p-2 dark:bg-white/[0.04]"
          >
            <text
              x="8"
              y="22"
              fontSize="10"
              fontWeight="600"
              className="fill-slate-700 dark:fill-slate-300"
            >
              Current
            </text>
            <rect
              x="120"
              y="12"
              width="220"
              height="14"
              rx="4"
              className="fill-slate-700 dark:fill-slate-400"
            />
            <text
              x="348"
              y="23"
              fontSize="10"
              fontWeight="700"
              className="fill-slate-900 dark:fill-slate-100"
            >
              {formatUsd(totals.currentMonthlyCost)}
            </text>

            {waterfallSteps.map((step, idx) => {
              const y = 42 + idx * 28;
              const startX = 120 + (step.end / maxSpend) * 220;
              const barW = Math.max(
                step.amount > 0 ? 4 : 1,
                ((step.start - step.end) / maxSpend) * 220
              );
              return (
                <g key={step.key}>
                  <text
                    x="8"
                    y={y + 11}
                    fontSize="10"
                    className="fill-slate-600 dark:fill-slate-300"
                  >
                    {step.label.replace(/^\d+\.\s*/, "")}
                  </text>
                  <rect
                    x={startX}
                    y={y}
                    width={barW}
                    height="14"
                    rx="3"
                    fill={step.barColor}
                    opacity={step.amount > 0 ? 1 : 0.25}
                  />
                  <text
                    x="348"
                    y={y + 11}
                    fontSize="10"
                    fontWeight="600"
                    className={
                      step.amount > 0
                        ? "fill-slate-900 dark:fill-slate-100"
                        : "fill-slate-500 dark:fill-slate-500"
                    }
                  >
                    -{formatUsd(step.amount)}
                  </text>
                </g>
              );
            })}

            <text
              x="8"
              y="196"
              fontSize="10"
              fontWeight="700"
              className="fill-emerald-800 dark:fill-emerald-400"
            >
              Optimised
            </text>
            <rect
              x="120"
              y="186"
              width={Math.max(
                4,
                (totals.finalOptimizedMonthlyCost / maxSpend) * 220
              )}
              height="16"
              rx="4"
              fill="#059669"
            />
            <text
              x="348"
              y="198"
              fontSize="10"
              fontWeight="700"
              className="fill-emerald-800 dark:fill-emerald-400"
            >
              {formatUsd(totals.finalOptimizedMonthlyCost)}
            </text>
          </svg>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
            Savings Contribution by Lever
          </h3>
          <div className="space-y-3">
            {leverEntries.map((lever) => {
              const pct = Math.min(100, (lever.amount / maxLever) * 100);
              const shareOfTotal =
                totals.totalMonthlySavings > 0
                  ? Math.round((lever.amount / totals.totalMonthlySavings) * 100)
                  : 0;
              return (
                <div key={lever.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                        {lever.label}
                      </span>
                      <span className="ml-2 hidden text-[11px] text-[#6e6e73] sm:inline dark:text-[#a1a1a6]">
                        {lever.detail}
                      </span>
                    </div>
                    <span className="font-mono font-semibold text-[#1d1d1f] tabular-nums dark:text-[#f5f5f7]">
                      {formatUsd(lever.amount)}/mo{" "}
                      <span className="text-[#6e6e73] dark:text-[#a1a1a6]">
                        ({shareOfTotal}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10">
                    <div
                      className={`h-full rounded-full ${lever.badgeClass}`}
                      style={{
                        width: `${lever.amount > 0 ? Math.max(pct, 3) : 0}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="pt-1 text-[11px] text-[#6e6e73] dark:text-[#a1a1a6]">
            Assumptions: {Math.round(assumptions.cacheHitRate * 100)}% cache hit
            rate on prefixes meeting provider minimum;{" "}
            {Math.round(assumptions.routingEasyShare * 100)}% routine-query
            routing split; flat{" "}
            {Math.round(assumptions.meterlineCommittedDiscount * 100)}%
            Meterline committed capacity discount applied last.
          </p>
        </div>
      </div>

      {/* Per-Line Breakdown + Top 3 Model Comparison */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
          Per-Line Recommendations &amp; Top 3 Model Options
        </h3>
        {resultLines.map((line) => (
          <div
            key={line.lineId}
            className="space-y-4 rounded-2xl border border-black/[0.06] p-5 dark:border-white/10 dark:bg-white/[0.02]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-base font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {line.label}
                </p>
                <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm text-[#6e6e73] dark:text-[#a1a1a6]">
                  <span>
                    {line.currentModel.name} ({formatUsd(line.currentMonthlyCost)}
                    /mo)
                  </span>
                  <ArrowRight
                    className="h-3.5 w-3.5 text-[#6e6e73] dark:text-[#a1a1a6]"
                    aria-hidden="true"
                  />
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {line.recommendedModel.name} (
                    {formatUsd(line.finalOptimizedMonthlyCost)}/mo)
                  </span>
                </p>
              </div>
              <span className="rounded-full bg-emerald-100 px-3.5 py-1 font-mono text-sm font-bold text-emerald-900 tabular-nums dark:bg-emerald-950/60 dark:text-emerald-300">
                Save {formatUsd(line.totalMonthlySavings)}/mo (
                {line.savingsPercent}%)
              </span>
            </div>

            <p className="text-sm text-[#424245] dark:text-slate-300">
              {line.reason}
            </p>

            <div className="grid grid-cols-1 gap-2 text-xs text-[#6e6e73] sm:grid-cols-3 dark:text-[#a1a1a6]">
              <div className="rounded-xl bg-[#f5f5f7] p-3 dark:bg-white/[0.04]">
                <strong className="text-[#1d1d1f] dark:text-[#f5f5f7]">
                  Caching:
                </strong>{" "}
                {line.cachingNote}
              </div>
              <div className="rounded-xl bg-[#f5f5f7] p-3 dark:bg-white/[0.04]">
                <strong className="text-[#1d1d1f] dark:text-[#f5f5f7]">
                  Batch:
                </strong>{" "}
                {line.batchNote}
              </div>
              <div className="rounded-xl bg-[#f5f5f7] p-3 dark:bg-white/[0.04]">
                <strong className="text-[#1d1d1f] dark:text-[#f5f5f7]">
                  Routing:
                </strong>{" "}
                {line.routingNote}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-black/[0.08] text-[#6e6e73] dark:border-white/10 dark:text-[#a1a1a6]">
                    <th className="py-2 pr-3 font-semibold">Option</th>
                    <th className="py-2 pr-3 font-semibold">Quality Tier</th>
                    <th className="py-2 pr-3 font-semibold">Est. API Cost</th>
                    <th className="py-2 font-semibold">Trade-off</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/10">
                  {line.topOptions.map((opt) => (
                    <tr key={opt.modelId}>
                      <td className="py-2.5 pr-3 font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                        {opt.name}{" "}
                        <span className="font-normal text-[#6e6e73] dark:text-[#a1a1a6]">
                          ({opt.providerLabel})
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 capitalize text-[#424245] dark:text-slate-300">
                        {opt.tier.replace("_", "-")}
                      </td>
                      <td className="py-2.5 pr-3 font-mono font-semibold text-[#1d1d1f] tabular-nums dark:text-[#f5f5f7]">
                        {formatUsd(opt.estimatedMonthlyCost)}/mo
                      </td>
                      <td className="py-2.5 text-[#6e6e73] dark:text-[#a1a1a6]">
                        {opt.tradeoff}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {!isPublicView && lines && (
        <LeadCaptureCard report={report} lines={lines} />
      )}
    </section>
  );
}
