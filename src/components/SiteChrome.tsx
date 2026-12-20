import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";

interface SiteHeaderProps {
  rightAction?: React.ReactNode;
}

export function SiteHeader({ rightAction }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-[#050507]/80">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-5">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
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

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-4 text-xs font-medium text-[#424245] md:flex dark:text-[#a1a1a6]"
          >
            <Link
              href="/"
              className="transition hover:text-[#1d1d1f] dark:hover:text-white"
            >
              Calculator
            </Link>
            <Link
              href="/pricing"
              className="transition hover:text-[#1d1d1f] dark:hover:text-white"
            >
              Pricing &amp; Models
            </Link>
            <Link
              href="/about"
              className="transition hover:text-[#1d1d1f] dark:hover:text-white"
            >
              About Meterline
            </Link>
            <Link
              href="/legal"
              className="transition hover:text-[#1d1d1f] dark:hover:text-white"
            >
              Legal &amp; Privacy
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          {rightAction}
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-8 border-t border-black/[0.06] bg-white/75 backdrop-blur-md dark:border-white/10 dark:bg-[#050507]/85">
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-8 text-xs text-[#6e6e73] sm:px-6 dark:text-[#a1a1a6]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 font-medium">
            <Link
              href="/"
              className="text-[#1d1d1f] hover:underline dark:text-[#f5f5f7]"
            >
              Cost Optimizer
            </Link>
            <Link
              href="/pricing"
              className="text-[#1d1d1f] hover:underline dark:text-[#f5f5f7]"
            >
              Pricing &amp; Methodology
            </Link>
            <Link
              href="/about"
              className="text-[#1d1d1f] hover:underline dark:text-[#f5f5f7]"
            >
              About Meterline
            </Link>
            <Link
              href="/legal"
              className="text-[#1d1d1f] hover:underline dark:text-[#f5f5f7]"
            >
              Copyright, Legal &amp; Privacy
            </Link>
          </div>
          <span>Rates verified 2026-12-16 across 7 providers</span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.05] pt-4 dark:border-white/10">
          <p>
            Copyright &copy; 2026 TokenTrim by Meterline. All rights reserved.
          </p>
          <p>
            Provider names and model trademarks belong to their respective
            owners.
          </p>
        </div>
      </div>
    </footer>
  );
}
