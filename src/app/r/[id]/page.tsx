import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { ResultsSection } from "@/components/ResultsSection";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getPublicReportById } from "@/lib/reports/repository";

export const dynamic = "force-dynamic";

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: amount < 10 && amount > 0 ? 2 : 0,
    maximumFractionDigits: amount < 10 && amount > 0 ? 2 : 0,
  }).format(amount);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const record = await getPublicReportById(id);

  if (!record) {
    return {
      title: "Report Not Found | TokenTrim by Meterline",
    };
  }

  const { totals, lines, tierBucket } = record.report;
  const monthlySaved = formatUsd(totals.totalMonthlySavings);
  const annualSaved = formatUsd(totals.totalAnnualSavings);
  const modelsUsed = Array.from(
    new Set(lines.map((l) => l.currentModel.name))
  ).join(", ");

  const title =
    tierBucket === "already_efficient"
      ? `LLM Spend Audit (${formatUsd(totals.currentMonthlyCost)}/mo lean stack) | TokenTrim`
      : `Saving ${monthlySaved}/mo (${annualSaved}/yr) on LLM APIs | TokenTrim`;

  const description = `Audited ${lines.length} LLM workload ${lines.length === 1 ? "line" : "lines"} (${modelsUsed}): ${formatUsd(totals.currentMonthlyCost)}/mo to ${formatUsd(totals.finalOptimizedMonthlyCost)}/mo (${totals.savingsPercent}% reduction).`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      url: `/r/${id}`,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function PublicReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const record = await getPublicReportById(id);

  if (!record) {
    notFound();
  }

  const totalRequests = record.workload.reduce(
    (sum, w) => sum + w.requestsPerMonth,
    0
  );

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f5f5f7] text-[#1d1d1f] transition-colors dark:bg-[#050507] dark:text-[#f5f5f7]">
      <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-[#050507]/80">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3.5 sm:px-6 sm:py-4">
          <Link href="/" className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#1d1d1f] font-mono text-xs font-bold text-sky-400 dark:bg-white/10 dark:text-sky-300">
              TT
            </div>
            <span className="text-base font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
              TokenTrim
            </span>
            <span className="hidden rounded-full bg-black/[0.05] px-2.5 py-0.5 text-[11px] font-medium text-[#424245] sm:inline-block dark:bg-white/10 dark:text-[#a1a1a6]">
              by Meterline
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#1d1d1f] px-3.5 py-2 text-xs font-semibold text-white hover:bg-black sm:px-4 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sm:hidden">Audit Stack</span>
              <span className="hidden sm:inline">Audit Your Own Stack</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-black/[0.06] bg-white px-5 py-4 shadow-xs dark:border-white/10 dark:bg-[#111116]">
          <div className="flex items-center gap-2 text-xs text-[#6e6e73] dark:text-[#a1a1a6]">
            <ShieldCheck
              className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span>
              Public snapshot <code className="font-mono">{record.id}</code> ·{" "}
              {totalRequests.toLocaleString()} monthly requests across{" "}
              {record.report.lines.length}{" "}
              {record.report.lines.length === 1 ? "line" : "lines"} (email &amp;
              company name omitted)
            </span>
          </div>
          <span className="text-xs text-[#6e6e73] dark:text-[#a1a1a6]">
            Generated {new Date(record.createdAt).toLocaleDateString("en-US")}
          </span>
        </div>

        <ResultsSection report={record.report} isPublicView />

        <div className="rounded-3xl border border-black/10 bg-[#1d1d1f] p-6 text-center text-white sm:p-8 dark:border-white/15 dark:bg-[#111116]">
          <h2 className="text-xl font-semibold">
            Want to know how much your LLM stack is overspending?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-300">
            Describe your workload in plain English or enter token volumes
            directly. Instant deterministic breakdown with no login required.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-sky-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-sky-400"
          >
            Run Your Free Audit →
          </Link>
        </div>
      </main>
    </div>
  );
}
