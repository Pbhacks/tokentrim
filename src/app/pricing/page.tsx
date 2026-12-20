import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import {
  MODEL_CATALOG,
  PRICING_LAST_VERIFIED,
  PROVIDER_META,
} from "@/lib/pricing/catalog";

export const metadata: Metadata = {
  title: "Pricing & Methodology | TokenTrim by Meterline",
  description:
    "Published per-1M-token rates, prompt caching multipliers, batch discounts, and sequential optimization math across 7 LLM providers.",
};

export default function PricingPage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f5f5f7] text-[#1d1d1f] transition-colors dark:bg-[#050507] dark:text-[#f5f5f7]">
      <SiteHeader
        rightAction={
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-black dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Calculator
          </Link>
        }
      />

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6">
        <section className="max-w-3xl space-y-3">
          <span className="inline-flex items-center rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-semibold dark:border-white/15 dark:bg-white/[0.06]">
            Verified {PRICING_LAST_VERIFIED}
          </span>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
            Transparent pricing &amp;{" "}
            <span className="apple-intel-gradient">optimization math.</span>
          </h1>
          <p className="text-base text-[#6e6e73] dark:text-[#a1a1a6]">
            Every calculation in TokenTrim runs deterministically against the 24
            models below. No hidden multipliers, no double-counted discounts.
          </p>
        </section>

        {/* Sequential Order of Levers */}
        <section className="rounded-3xl border border-black/[0.06] bg-white p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#111116]">
          <h2 className="text-lg font-semibold tracking-tight">
            Why lever order matters (zero double-counting)
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              {
                step: "1. Downgrade",
                desc: "Selects the cheapest model whose benchmark tier meets your task and quality bar.",
              },
              {
                step: "2. Prompt Caching",
                desc: "Applied strictly to the post-downgrade model at 90% hit / 10% write when prefix meets minimum tokens.",
              },
              {
                step: "3. Batch API",
                desc: "Applies the provider's real 24h async discount (50% or 0%) to post-cache spend.",
              },
              {
                step: "4. Smart Routing",
                desc: "Routes an assumed 35% of simple turns to the cheapest capable compact model.",
              },
              {
                step: "5. Meterline 20%",
                desc: "Applies Meterline's flat 20% committed-capacity discount last on remaining API spend.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-black/[0.05] bg-[#f5f5f7]/70 p-4 dark:border-white/10 dark:bg-white/[0.04]"
              >
                <p className="text-xs font-semibold text-[#0066cc] dark:text-sky-400">
                  {item.step}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#424245] dark:text-[#a1a1a6]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Full Model Catalog Table */}
        <section className="space-y-4 rounded-3xl border border-black/[0.06] bg-white p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#111116]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold tracking-tight">
              Indexed Model Catalog ({MODEL_CATALOG.length} models across 7
              providers)
            </h2>
            <span className="text-xs text-[#6e6e73] dark:text-[#a1a1a6]">
              Prices in USD per 1M tokens
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-black/[0.08] text-[#6e6e73] dark:border-white/10 dark:text-[#a1a1a6]">
                  <th className="py-2.5 pr-3 font-semibold">Provider</th>
                  <th className="py-2.5 pr-3 font-semibold">Model</th>
                  <th className="py-2.5 pr-3 font-semibold">Scale</th>
                  <th className="py-2.5 pr-3 font-semibold">Input / 1M</th>
                  <th className="py-2.5 pr-3 font-semibold">Output / 1M</th>
                  <th className="py-2.5 pr-3 font-semibold">Cache Read</th>
                  <th className="py-2.5 pr-3 font-semibold">Batch</th>
                  <th className="py-2.5 font-semibold">Official Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/10">
                {MODEL_CATALOG.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2.5 pr-3 font-medium text-[#424245] dark:text-slate-300">
                      {m.providerLabel}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                      {m.name}
                    </td>
                    <td className="py-2.5 pr-3 capitalize text-[#6e6e73] dark:text-[#a1a1a6]">
                      {m.scale}
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums">
                      ${m.inputPer1M.toFixed(2)}
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums">
                      ${m.outputPer1M.toFixed(2)}
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-[#6e6e73] dark:text-[#a1a1a6]">
                      {m.cacheReadPer1M !== null
                        ? `$${m.cacheReadPer1M}`
                        : "None"}
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-[#6e6e73] dark:text-[#a1a1a6]">
                      {m.batchDiscount > 0
                        ? `${Math.round(m.batchDiscount * 100)}% off`
                        : "None"}
                    </td>
                    <td className="py-2.5">
                      <a
                        href={PROVIDER_META[m.provider].pricingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#0066cc] hover:underline dark:text-sky-400"
                      >
                        Docs
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
