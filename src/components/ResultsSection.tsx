"use client";

import React from "react";
import { ArrowRight, CheckCircle, TrendingDown } from "lucide-react";
import { OptimizationReport } from "@/lib/pricing/types";

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: amount < 10 && amount > 0 ? 2 : 0,
    maximumFractionDigits: amount < 10 && amount > 0 ? 2 : 0,
  }).format(amount);
}

export function ResultsSection({ report }: { report: OptimizationReport }) {
  const { totals, lines, tierBucket } = report;

  const leverEntries = [
    {
      label: "Model Downgrade",
      amount: totals.levers.downgradeSavings,
      color: "bg-indigo-600",
    },
    {
      label: "Prompt Caching",
      amount: totals.levers.cachingSavings,
      color: "bg-sky-500",
    },
    {
      label: "24h Batch Pricing",
      amount: totals.levers.batchSavings,
      color: "bg-teal-500",
    },
    {
      label: "Smart Routing (35% split)",
      amount: totals.levers.routingSavings,
      color: "bg-amber-500",
    },
    {
      label: "Meterline Committed (20%)",
      amount: totals.levers.committedCapacitySavings,
      color: "bg-emerald-600",
    },
  ];

  const maxLever = Math.max(1, ...leverEntries.map((l) => l.amount));

  return (
    <section
      aria-labelledby="results-heading"
      className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="results-heading"
          className="flex items-center gap-2 text-xl font-bold text-slate-900"
        >
          <TrendingDown className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          Optimization Breakdown
        </h2>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          Sequential non-double-counted math
        </span>
      </div>

      {/* Headline KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Current Monthly Spend
          </p>
          <p className="mt-2 font-mono text-3xl font-bold text-slate-900 tabular-nums">
            {formatUsd(totals.currentMonthlyCost)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Optimised Monthly Spend
          </p>
          <p className="mt-2 font-mono text-3xl font-bold text-emerald-700 tabular-nums">
            {formatUsd(totals.finalOptimizedMonthlyCost)}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {formatUsd(totals.apiOptimizedMonthlyCost)}/mo before Meterline 20%
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
            Potential Annual Savings
          </p>
          <p className="mt-2 font-mono text-3xl font-bold text-emerald-900 tabular-nums">
            {formatUsd(totals.totalAnnualSavings)}
          </p>
          <p className="mt-1 text-xs font-semibold text-emerald-800">
            {formatUsd(totals.totalMonthlySavings)}/mo ({totals.savingsPercent}%
            reduction)
          </p>
        </div>
      </div>

      {/* Tiered CTA callout */}
      {tierBucket === "high_savings" && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-950 p-5 text-white">
          <p className="text-sm font-semibold text-emerald-300">
            High-Impact Workload ({formatUsd(totals.totalMonthlySavings)}/mo
            recoverable)
          </p>
          <p className="mt-1 text-sm text-slate-200">
            Meterline&apos;s committed-use API capacity and automatic routing
            gateway unlock{" "}
            <strong className="text-white">
              {formatUsd(totals.levers.committedCapacitySavings)}/mo
            </strong>{" "}
            on top of architecture changes—with zero code rewrites across
            providers.
          </p>
        </div>
      )}

      {tierBucket === "already_efficient" && (
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-5">
          <CheckCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Your stack is already lean ({formatUsd(totals.totalMonthlySavings)}
              /mo savings)
            </p>
            <p className="mt-1 text-xs text-slate-600">
              We won&apos;t invent artificial savings—you&apos;re already using
              cost-effective models for your volume. (Save-and-alert signup for
              future price drops ships on Day 3.)
            </p>
          </div>
        </div>
      )}

      {/* Lever Contribution Bars */}
      <div className="space-y-3 rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900">
          Savings by Optimization Lever (Monthly)
        </h3>
        <div className="space-y-3">
          {leverEntries.map((lever) => {
            const pct = Math.min(100, (lever.amount / maxLever) * 100);
            return (
              <div key={lever.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">
                    {lever.label}
                  </span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatUsd(lever.amount)}/mo
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${lever.color}`}
                    style={{ width: `${lever.amount > 0 ? Math.max(pct, 3) : 0}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Per-Line Breakdown + Top 3 Model Comparison */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-900">
          Per-Line Recommendations &amp; Top 3 Model Options
        </h3>
        {lines.map((line) => (
          <div
            key={line.lineId}
            className="rounded-xl border border-slate-200 p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-base font-semibold text-slate-900">
                  {line.label}
                </p>
                <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm text-slate-600">
                  <span>
                    {line.currentModel.name} ({formatUsd(line.currentMonthlyCost)}
                    /mo)
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span className="font-semibold text-emerald-700">
                    {line.recommendedModel.name} (
                    {formatUsd(line.finalOptimizedMonthlyCost)}/mo)
                  </span>
                </p>
              </div>
              <span className="rounded-lg bg-emerald-100 px-3 py-1 font-mono text-sm font-bold text-emerald-900 tabular-nums">
                Save {formatUsd(line.totalMonthlySavings)}/mo (
                {line.savingsPercent}%)
              </span>
            </div>

            <p className="text-sm text-slate-700">{line.reason}</p>

            <div className="grid grid-cols-1 gap-2 text-xs text-slate-600 sm:grid-cols-3">
              <div className="rounded-lg bg-slate-50 p-2.5">
                <strong className="text-slate-800">Caching:</strong>{" "}
                {line.cachingNote}
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5">
                <strong className="text-slate-800">Batch:</strong>{" "}
                {line.batchNote}
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5">
                <strong className="text-slate-800">Routing:</strong>{" "}
                {line.routingNote}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-semibold">Option</th>
                    <th className="py-2 pr-3 font-semibold">Quality Tier</th>
                    <th className="py-2 pr-3 font-semibold">Est. API Cost</th>
                    <th className="py-2 font-semibold">Trade-off</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {line.topOptions.map((opt) => (
                    <tr key={opt.modelId}>
                      <td className="py-2 pr-3 font-semibold text-slate-900">
                        {opt.name}{" "}
                        <span className="font-normal text-slate-500">
                          ({opt.providerLabel})
                        </span>
                      </td>
                      <td className="py-2 pr-3 capitalize text-slate-700">
                        {opt.tier.replace("_", "-")}
                      </td>
                      <td className="py-2 pr-3 font-mono font-semibold text-slate-900 tabular-nums">
                        {formatUsd(opt.estimatedMonthlyCost)}/mo
                      </td>
                      <td className="py-2 text-slate-600">{opt.tradeoff}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
