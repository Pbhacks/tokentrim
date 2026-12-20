import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Cpu, Lock, Zap } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: "About Meterline & TokenTrim | Free LLM Cost Optimizer",
  description:
    "How TokenTrim audits LLM workloads deterministically and how Meterline helps engineering teams unlock committed-use API capacity and smart routing.",
};

export default function AboutPage() {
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

      <main className="mx-auto max-w-4xl space-y-10 px-4 py-12 sm:px-6">
        <section className="space-y-4">
          <span className="inline-flex items-center rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-semibold dark:border-white/15 dark:bg-white/[0.06]">
            About TokenTrim &amp; Meterline
          </span>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
            Built for teams that shipped on launch defaults and{" "}
            <span className="apple-intel-gradient">never looked back.</span>
          </h1>
          <p className="text-base leading-relaxed text-[#6e6e73] dark:text-[#a1a1a6]">
            Most software teams pick a flagship model during week one, wire up
            every classification, RAG, and chat endpoint to it, and watch their
            monthly API invoice double as traffic grows. TokenTrim gives any
            engineering lead a rigorous, no-login cost breakdown in 30 seconds.
          </p>
        </section>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-3xl border border-black/[0.06] bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#111116]">
            <Cpu
              className="h-6 w-6 text-[#0071e3] dark:text-sky-400"
              aria-hidden="true"
            />
            <h2 className="mt-4 text-base font-semibold">
              AI strictly for intake
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#6e6e73] dark:text-[#a1a1a6]">
              Only the optional plain-English description parser calls an LLM,
              validated against a strict Zod schema with a human review step.
              Every dollar calculation runs in deterministic TypeScript.
            </p>
          </div>

          <div className="rounded-3xl border border-black/[0.06] bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#111116]">
            <Zap
              className="h-6 w-6 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <h2 className="mt-4 text-base font-semibold">
              Meterline Routing &amp; Capacity
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#6e6e73] dark:text-[#a1a1a6]">
              Meterline pools committed-use capacity across providers for a flat
              20% list-price discount and runs an automatic routing gateway that
              offloads simple requests without sacrificing quality.
            </p>
          </div>

          <div className="rounded-3xl border border-black/[0.06] bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#111116]">
            <Lock
              className="h-6 w-6 text-indigo-600 dark:text-indigo-400"
              aria-hidden="true"
            />
            <h2 className="mt-4 text-base font-semibold">
              Zero dark-pattern gating
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#6e6e73] dark:text-[#a1a1a6]">
              No login is required to calculate savings. Email is only asked
              after you view your numbers if you want to save, email, or share a
              PII-stripped public report link.
            </p>
          </div>
        </section>

        <section className="rounded-3xl border border-black/10 bg-[#1d1d1f] p-8 text-white dark:border-white/15 dark:bg-[#111116]">
          <h2 className="text-xl font-semibold">
            Ready to inspect your current stack?
          </h2>
          <p className="mt-2 max-w-xl text-sm text-slate-300">
            Run a multi-line audit in under a minute and compare the top three
            model alternatives for every workload.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/"
              className="rounded-full bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400"
            >
              Open Cost Optimizer →
            </Link>
            <Link
              href="/pricing"
              className="rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
            >
              Inspect 24 Model Rates
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
