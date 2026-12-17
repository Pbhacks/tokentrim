import { WorkloadBuilder } from "@/components/WorkloadBuilder";
import { MODEL_CATALOG, PROVIDER_META } from "@/lib/pricing/catalog";

export default function HomePage() {
  const providerCount = Object.keys(PROVIDER_META).length;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 font-mono text-sm font-bold text-emerald-400">
              TT
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              TokenTrim
            </span>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              by Meterline
            </span>
          </div>
          <div className="hidden items-center gap-4 text-xs font-medium text-slate-600 sm:flex">
            <span>{providerCount} Providers</span>
            <span aria-hidden="true">·</span>
            <span>{MODEL_CATALOG.length} Models</span>
            <span aria-hidden="true">·</span>
            <span>No Login Required</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <section className="mb-8 max-w-3xl">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Stop overpaying for frontier LLM tokens.
          </h1>
          <p className="mt-3 text-base text-slate-600 sm:text-lg">
            Audit your monthly API spend across {providerCount} providers in 30
            seconds. See exact savings from model downgrades, prompt caching,
            24-hour batching, and smart routing—backed by published pricing and
            benchmarks.
          </p>
        </section>

        <WorkloadBuilder />
      </main>
    </div>
  );
}
