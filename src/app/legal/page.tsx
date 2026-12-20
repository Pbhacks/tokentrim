import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: "Copyright, Legal & Privacy | TokenTrim by Meterline",
  description:
    "Copyright notice, trademark attributions, privacy policy, and pricing estimation disclaimers for TokenTrim by Meterline.",
};

export default function LegalPage() {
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

      <main className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6">
        <section className="space-y-3">
          <span className="inline-flex items-center rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-semibold dark:border-white/15 dark:bg-white/[0.06]">
            Effective December 20, 2026
          </span>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
            Copyright, Legal &amp; Privacy
          </h1>
          <p className="text-base text-[#6e6e73] dark:text-[#a1a1a6]">
            Plain-language terms governing TokenTrim and public `/r/[id]`
            optimization snapshots.
          </p>
        </section>

        <div className="space-y-6 rounded-3xl border border-black/[0.06] bg-white p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#111116]">
          <section className="space-y-2">
            <h2 className="text-lg font-semibold">1. Copyright &amp; Ownership</h2>
            <p className="text-sm leading-relaxed text-[#424245] dark:text-[#a1a1a6]">
              Copyright &copy; 2026 TokenTrim by Meterline. All rights reserved.
              The TokenTrim interface, deterministic optimization engine, and
              associated documentation are proprietary or licensed under the
              repository terms published on GitHub (`Pbhacks/tokentrim`).
            </p>
          </section>

          <section className="space-y-2 border-t border-black/[0.06] pt-6 dark:border-white/10">
            <h2 className="text-lg font-semibold">2. Trademark Attributions</h2>
            <p className="text-sm leading-relaxed text-[#424245] dark:text-[#a1a1a6]">
              OpenAI, GPT-4o, GPT-4.1, GPT-5, Anthropic, Claude, Google,
              Gemini, Mistral, DeepSeek, Meta, Llama, Qwen, Groq, and Together
              AI are trademarks or registered trademarks of their respective
              owners. TokenTrim is an independent cost-estimation tool and is
              not affiliated with, endorsed by, or sponsored by those API
              providers.
            </p>
          </section>

          <section className="space-y-2 border-t border-black/[0.06] pt-6 dark:border-white/10">
            <h2 className="text-lg font-semibold">
              3. Privacy &amp; Data Handling
            </h2>
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#424245] dark:text-[#a1a1a6]">
              <li>
                <strong>Browser-only drafts:</strong> Calculator inputs and
                theme preferences are saved locally in your browser via{" "}
                <code>localStorage</code> and are never sent to our database
                until you submit the Save Report form.
              </li>
              <li>
                <strong>Plain-English intake:</strong> Text entered into the AI
                intake box is transmitted over HTTPS to our server-side{" "}
                <code>/api/intake</code> endpoint solely to extract structured
                workload JSON. Do not paste confidential secrets, API keys, or
                customer PII into workload descriptions.
              </li>
              <li>
                <strong>Saved reports &amp; PII stripping:</strong> When you
                enter an email address to save or receive a report link, your
                email, optional company name, role, and spend band are stored in
                PostgreSQL strictly for report delivery and optional price-drop
                alerts. Public <code>/r/[id]</code> URLs and Open Graph images
                never query or expose personal or company identifiers.
              </li>
              <li>
                <strong>Abuse protection:</strong> IP-based rate-limit buckets
                and daily aggregate spend counters are maintained temporarily to
                enforce the $5/day LLM budget ceiling and prevent spam.
              </li>
            </ul>
          </section>

          <section className="space-y-2 border-t border-black/[0.06] pt-6 dark:border-white/10">
            <h2 className="text-lg font-semibold">
              4. Pricing Disclaimer &amp; No Warranty
            </h2>
            <p className="text-sm leading-relaxed text-[#424245] dark:text-[#a1a1a6]">
              Token rates, prompt-caching multipliers, and batch discounts are
              sourced from public provider pricing pages verified on{" "}
              <code>2026-12-16</code> and may change without notice. Savings
              figures, routing splits (assumed 35%), cache hit rates (assumed
              90%), and Meterline committed-capacity estimates (assumed 20%) are
              illustrative projections provided &ldquo;as is&rdquo; without
              warranty. Always evaluate output quality on your own production
              evals before switching models.
            </p>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
