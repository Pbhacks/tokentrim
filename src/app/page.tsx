import Link from "next/link";
import { MODEL_CATALOG, PROVIDER_META } from "@/lib/pricing/catalog";

export default function HomePage() {
  const providerCount = Object.keys(PROVIDER_META).length;

  return (
    <main className="mx-auto max-w-5xl px-6 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          TokenTrim by Meterline
        </span>
        <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900">
          Cut your LLM bill without guessing on quality.
        </h1>
        <p className="mt-3 max-w-2xl text-lg text-slate-600">
          Deterministic cost optimization across {providerCount} providers and{" "}
          {MODEL_CATALOG.length} models — covering model downgrades, prompt
          caching, 24h batching, and smart request routing.
        </p>
        <div className="mt-6 flex flex-wrap gap-3 text-sm text-slate-500">
          <span className="rounded-lg bg-slate-100 px-3 py-1.5 font-medium text-slate-700">
            Day 1 Build: Core Pricing Catalog &amp; Deterministic Cost Engine
          </span>
          <Link
            href="#catalog-preview"
            className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
          >
            View {MODEL_CATALOG.length} Indexed Models
          </Link>
        </div>
      </div>
    </main>
  );
}
