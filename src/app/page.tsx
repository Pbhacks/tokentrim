import { ThemeToggle } from "@/components/ThemeToggle";
import { WorkloadBuilder } from "@/components/WorkloadBuilder";
import { MODEL_CATALOG, PROVIDER_META } from "@/lib/pricing/catalog";

const BENCHMARK_EXAMPLES = [
  {
    title: "Customer Support Chat",
    volume: "40k chats/mo · 65% shared system prompt",
    shift: "GPT-4o to DeepSeek V4.1 / GPT-5 Mini + Caching",
    impact: "Up to 90%+ input cost cut",
  },
  {
    title: "Nightly Ticket Tagging",
    volume: "200k classifications/mo · 24h async tolerant",
    shift: "Claude 3.7 Sonnet to Haiku / Flash-Lite + Batch API",
    impact: "50% batch discount on compact tier",
  },
  {
    title: "Engineering Coding Agent",
    volume: "15k sessions/mo · heavy repo context prefix",
    shift: "Claude Opus 5.5 to Sonnet 5.5 + 35% Routing",
    impact: "Frontier coding parity at half price",
  },
];

const FAQ_ITEMS = [
  {
    q: "Is my data stored?",
    a: "No workload descriptions or calculations are stored while you use the calculator. Form drafts stay strictly in your browser localStorage. Only if you choose to enter your email after seeing results do we save a snapshot in Postgres for your /r/[id] share link, and your email and company name are always stripped from the public page.",
  },
  {
    q: "How accurate is this?",
    a: "Every dollar is computed deterministically from published per-1M-token rates, real cache write/read multipliers, and documented batch discounts verified on 2026-12-16. Levers apply sequentially (downgrade, then caching on the new model, then batching, then 35% routine-query routing, then Meterline 20% committed capacity) so savings are never double-counted.",
  },
  {
    q: "Why not recommend the cheapest 3B or 8B model for everything?",
    a: "Compact models look cheap per token on paper, but fail silently on multi-file coding and multi-step agentic tool loops, triggering retries that raise spend. Every recommendation is gated by task-specific quality tiers backed by SWE-bench Verified, Terminal-Bench 4.1, LiveBench, and GPQA Diamond.",
  },
  {
    q: "What happens if I turn off AI or the parser fails?",
    a: "Only the optional plain-English text parser uses an LLM, and you can toggle it off anytime. If the LLM times out, hits its $5/day safety cap, or returns invalid JSON, TokenTrim automatically switches to the manual multi-line form with zero loss of functionality.",
  },
  {
    q: "Where does Meterline's extra 20% discount come from?",
    a: "Meterline pools committed-use API capacity across providers and passes a flat 20% discount off list price to customers through a drop-in routing gateway, applied strictly on top of your post-optimization spend so you see both DIY API savings and Meterline upside separately.",
  },
];

export default function HomePage() {
  const providerCount = Object.keys(PROVIDER_META).length;

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f5f5f7] text-[#1d1d1f] transition-colors dark:bg-[#050507] dark:text-[#f5f5f7]">
      <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-[#050507]/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1d1d1f] font-mono text-xs font-bold text-sky-400 dark:bg-white/10 dark:text-sky-300">
              TT
            </div>
            <span className="text-base font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
              TokenTrim
            </span>
            <span className="hidden rounded-full bg-black/[0.05] px-2.5 py-0.5 text-[11px] font-medium text-[#424245] sm:inline-block dark:bg-white/10 dark:text-[#a1a1a6]">
              by Meterline
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-3 text-xs font-medium text-[#6e6e73] md:flex dark:text-[#a1a1a6]">
              <span>{providerCount} Providers</span>
              <span aria-hidden="true">·</span>
              <span>{MODEL_CATALOG.length} Models</span>
              <span aria-hidden="true">·</span>
              <span>No Login Required</span>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-12 sm:px-6 sm:py-16">
        <section className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center rounded-full border border-black/10 bg-white/80 px-3.5 py-1 text-xs font-semibold text-[#1d1d1f] shadow-xs dark:border-white/15 dark:bg-white/[0.06] dark:text-[#f5f5f7]">
            Deterministic LLM Spend Intelligence
          </div>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight text-[#1d1d1f] sm:text-6xl sm:leading-[1.06] dark:text-[#f5f5f7]">
            Cut your LLM API bill{" "}
            <span className="apple-intel-gradient">without losing quality.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#6e6e73] sm:text-xl dark:text-[#a1a1a6]">
            Describe your AI workload in plain English and get an exact,
            benchmark-backed savings plan across {providerCount} providers in
            under 30 seconds.
          </p>
        </section>

        <WorkloadBuilder />

        {/* Verified Deterministic Workload Snapshots */}
        <section
          aria-labelledby="benchmarks-heading"
          className="space-y-5 rounded-3xl border border-black/[0.06] bg-white p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#111116]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="benchmarks-heading"
              className="text-lg font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]"
            >
              Common optimization patterns across production stacks
            </h2>
            <span className="rounded-full bg-[#f5f5f7] px-3 py-1 text-xs font-medium text-[#424245] dark:bg-white/10 dark:text-[#a1a1a6]">
              Verified 2026-12-16 pricing
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {BENCHMARK_EXAMPLES.map((item) => (
              <div
                key={item.title}
                className="flex flex-col justify-between rounded-2xl border border-black/[0.05] bg-[#f5f5f7]/80 p-5 dark:border-white/10 dark:bg-white/[0.04]"
              >
                <div>
                  <h3 className="text-sm font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#6e6e73] dark:text-[#a1a1a6]">
                    {item.volume}
                  </p>
                  <p className="mt-3 text-xs font-medium text-[#1d1d1f] dark:text-slate-200">
                    {item.shift}
                  </p>
                </div>
                <p className="mt-4 text-xs font-semibold text-[#0066cc] dark:text-sky-400">
                  {item.impact}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section
          aria-labelledby="faq-heading"
          className="space-y-5 rounded-3xl border border-black/[0.06] bg-white p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#111116]"
        >
          <h2
            id="faq-heading"
            className="text-xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]"
          >
            Frequently Asked Questions
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {FAQ_ITEMS.map((item) => (
              <div
                key={item.q}
                className="rounded-2xl border border-black/[0.05] bg-[#f5f5f7]/70 p-5 dark:border-white/10 dark:bg-white/[0.04]"
              >
                <h3 className="text-sm font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {item.q}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#6e6e73] dark:text-[#a1a1a6]">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="mt-8 border-t border-black/[0.06] bg-white/70 backdrop-blur-md dark:border-white/10 dark:bg-[#050507]/80">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs text-[#6e6e73] sm:px-6 dark:text-[#a1a1a6]">
          <span>
            TokenTrim by Meterline. Deterministic pricing verified 2026-12-16.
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
