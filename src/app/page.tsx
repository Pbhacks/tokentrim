import { WorkloadBuilder } from "@/components/WorkloadBuilder";
import { MODEL_CATALOG, PROVIDER_META } from "@/lib/pricing/catalog";

const MOCKED_QUOTES = [
  {
    quote:
      "We were sending 180k support tags a month to GPT-4o just because it was our launch default. TokenTrim spotted $3,420/mo in immediate downgrade + batch savings.",
    author: "Maya Lin, VP Engineering at SupportLoop (Seed) — Sample Placeholder",
  },
  {
    quote:
      "Loved that it actually warned us our 400-token prefix wouldn't cache instead of inflating savings.",
    author: "Dev Patel, Staff Engineer at LedgerFlow (Series A) — Sample Placeholder",
  },
  {
    quote:
      "Shared the /r/ link in Slack and got finance sign-off for routing + Meterline capacity the same afternoon.",
    author: "Hannah Brooks, CTO at DocuPulse (Series A) — Sample Placeholder",
  },
];

const FAQ_ITEMS = [
  {
    q: "Is my data stored?",
    a: "No workload descriptions or calculations are stored while you use the calculator—form drafts live solely in your browser's localStorage. Only if you choose to enter your email after seeing results do we save a snapshot in Postgres for your /r/[id] share link, and your email and company name are always stripped from the public page.",
  },
  {
    q: "How accurate is this?",
    a: "Every dollar is computed deterministically from published per-1M-token rates, real cache write/read multipliers, and documented batch discounts verified on 2026-12-16. Levers apply sequentially (downgrade -> caching on the new model -> batching -> 35% routine-query routing -> Meterline 20% committed capacity) so savings are never double-counted.",
  },
  {
    q: "Why don't you recommend the cheapest 3B/8B model for everything?",
    a: "Compact models look cheap per token on paper, but fail silently on multi-file coding and multi-step agentic tool loops, triggering retries that raise spend. Every recommendation is gated by task-specific quality tiers backed by SWE-bench Verified, Terminal-Bench 4.1, LiveBench, and GPQA Diamond.",
  },
  {
    q: "What happens if I turn off AI or the plain-English parser fails?",
    a: "Only the optional plain-English text parser uses an LLM—and you can toggle AI off anytime. If the LLM times out, hits its $5/day safety cap, or returns invalid JSON, TokenTrim automatically switches to the manual multi-line form with zero loss of functionality.",
  },
  {
    q: "Where does Meterline's extra 20% discount come from?",
    a: "Meterline pools committed-use API capacity across providers and passes a flat 20% discount off list price to customers through a drop-in routing gateway—applied strictly on top of your post-optimization spend so you see both DIY API savings and Meterline upside separately.",
  },
];

export default function HomePage() {
  const providerCount = Object.keys(PROVIDER_META).length;

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 font-mono text-sm font-bold text-emerald-400">
              TT
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              TokenTrim
            </span>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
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

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6">
        <section className="max-w-3xl">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Cut your LLM API bill without losing quality.
          </h1>
          <p className="mt-3 text-base text-slate-600 sm:text-lg">
            Describe your AI workload in plain English and get an exact,
            benchmark-backed savings plan across {providerCount} providers in
            under 30 seconds.
          </p>
        </section>

        <WorkloadBuilder />

        {/* Clearly labeled mocked social proof */}
        <section
          aria-labelledby="social-proof-heading"
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="social-proof-heading"
              className="text-base font-bold text-slate-900"
            >
              Built for engineering teams scaling LLM features
            </h2>
            <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
              Mocked Illustrative Testimonials
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {MOCKED_QUOTES.map((item) => (
              <blockquote
                key={item.author}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700"
              >
                <p>&ldquo;{item.quote}&rdquo;</p>
                <footer className="mt-3 text-xs font-medium text-slate-600">
                  {item.author}
                </footer>
              </blockquote>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section
          aria-labelledby="faq-heading"
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
          <h2 id="faq-heading" className="text-xl font-bold text-slate-900">
            Frequently Asked Questions
          </h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {FAQ_ITEMS.map((item) => (
              <div
                key={item.q}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <h3 className="text-sm font-semibold text-slate-900">
                  {item.q}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs text-slate-600 sm:px-6">
          <span>
            TokenTrim by Meterline — Deterministic pricing verified 2026-12-16
          </span>
          <span>
            OpenAI · Anthropic · Google Gemini · Mistral · DeepSeek · Groq ·
            Together AI
          </span>
        </div>
      </footer>
    </div>
  );
}
