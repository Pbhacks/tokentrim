"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Bell,
  CalendarCheck,
  Check,
  Copy,
  ExternalLink,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { SPEND_BANDS, SPEND_BAND_LABELS } from "@/lib/reports/schema";
import { OptimizationReport, WorkloadLine } from "@/lib/pricing/types";

interface LeadCaptureCardProps {
  report: OptimizationReport;
  lines: WorkloadLine[];
}

export function LeadCaptureCard({ report, lines }: LeadCaptureCardProps) {
  const isHighSavings = report.tierBucket === "high_savings";
  const isAlreadyEfficient = report.tierBucket === "already_efficient";

  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState<string>("");
  const [priceDropAlerts, setPriceDropAlerts] = useState(isAlreadyEfficient);
  const [website, setWebsite] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedResult, setSavedResult] = useState<{
    publicPath: string;
    shareUrl: string;
    emailSent: boolean;
    emailNote?: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          companyName,
          role,
          spendBand: spendBand || undefined,
          priceDropAlerts,
          website,
          lines,
        }),
      });

      const data = (await response.json()) as {
        ok: boolean;
        publicPath?: string;
        shareUrl?: string;
        emailSent?: boolean;
        emailNote?: string;
        error?: string;
      };

      if (!response.ok || !data.ok || !data.publicPath || !data.shareUrl) {
        setError(data.error ?? "Failed to save report. Please check your email.");
        return;
      }

      setSavedResult({
        publicPath: data.publicPath,
        shareUrl: data.shareUrl,
        emailSent: Boolean(data.emailSent),
        emailNote: data.emailNote,
      });
    } catch {
      setError("Network error saving your report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopy() {
    if (!savedResult) return;
    try {
      await navigator.clipboard.writeText(savedResult.shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  }

  if (savedResult) {
    return (
      <div className="space-y-4 rounded-3xl border border-emerald-300 bg-emerald-50/80 p-6 dark:border-emerald-500/30 dark:bg-emerald-950/30">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-800 text-white">
            <Check className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
              Report saved &amp; shareable link ready
            </h3>
            <p className="mt-1 text-sm text-[#424245] dark:text-slate-300">
              {savedResult.emailSent
                ? `We emailed your report link to ${email}.`
                : savedResult.emailNote ??
                  "Your public report link is active below."}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-[#424245] dark:text-[#a1a1a6]">
              <ShieldCheck
                className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400"
                aria-hidden="true"
              />
              Your email and company name are stripped from the public URL.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-emerald-200 bg-white p-2.5 dark:border-white/10 dark:bg-[#111116]">
          <input
            type="text"
            readOnly
            aria-label="Shareable public report URL"
            value={savedResult.shareUrl}
            className="min-w-[200px] flex-1 bg-transparent px-2 font-mono text-xs text-[#1d1d1f] focus:outline-none dark:text-[#f5f5f7]"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-[#f5f5f7] px-3.5 py-1.5 text-xs font-semibold text-[#1d1d1f] hover:bg-black/5 dark:border-white/15 dark:bg-white/10 dark:text-[#f5f5f7]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy URL
              </>
            )}
          </button>
          <Link
            href={savedResult.publicPath}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 py-1.5 text-xs font-semibold text-white hover:bg-black dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            Open Public Report
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-black/10 bg-[#1d1d1f] p-6 text-white sm:p-7 dark:border-white/15 dark:bg-[#16161d]"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/20 px-3 py-1 text-xs font-semibold text-sky-300">
            {isHighSavings ? (
              <>
                <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Priority Meterline Savings Review ($1,000+/mo eligible)
              </>
            ) : isAlreadyEfficient ? (
              <>
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                Price-Drop Stack Alerts
              </>
            ) : (
              <>
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                Save &amp; Share This Report
              </>
            )}
          </div>
          <h3 className="mt-3 text-lg font-semibold text-white">
            {isHighSavings
              ? "Save your report & book a 15-min Meterline capacity review"
              : isAlreadyEfficient
                ? "Tell me when prices drop for my stack"
                : "Email yourself this report & unlock a public share link"}
          </h3>
          <p className="mt-1 text-sm text-slate-300">
            {isHighSavings
              ? "Get a shareable link for your engineering team (email and company name stripped) plus priority onboarding for Meterline's 20% committed capacity discount."
              : "Receive a clean public link with a dynamic Open Graph preview card for Slack, X, or internal docs. Your email and company stay private."}
          </p>
        </div>
      </div>

      {/* Honeypot anti-bot field */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="lead-website">Website</label>
        <input
          id="lead-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="lead-email"
            className="block text-xs font-semibold text-slate-200"
          >
            Work Email *
          </label>
          <input
            id="lead-email"
            type="email"
            required
            maxLength={160}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="mt-1.5 w-full rounded-2xl border border-white/15 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="lead-company"
            className="block text-xs font-semibold text-slate-200"
          >
            Company Name (optional)
          </label>
          <input
            id="lead-company"
            type="text"
            maxLength={120}
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Acme AI"
            className="mt-1.5 w-full rounded-2xl border border-white/15 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="lead-role"
            className="block text-xs font-semibold text-slate-200"
          >
            Role (optional)
          </label>
          <input
            id="lead-role"
            type="text"
            maxLength={80}
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="CTO / Staff Engineer"
            className="mt-1.5 w-full rounded-2xl border border-white/15 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="lead-spend-band"
            className="block text-xs font-semibold text-slate-200"
          >
            Monthly LLM Spend (optional)
          </label>
          <select
            id="lead-spend-band"
            value={spendBand}
            onChange={(e) => setSpendBand(e.target.value)}
            className="mt-1.5 w-full rounded-2xl border border-white/15 bg-[#111116] px-3 py-2 text-sm text-white focus:border-sky-400 focus:bg-[#111116] focus:outline-none"
          >
            <option value="" className="bg-[#111116] text-white">
              Select band...
            </option>
            {SPEND_BANDS.map((band) => (
              <option key={band} value={band} className="bg-[#111116] text-white">
                {SPEND_BAND_LABELS[band]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={priceDropAlerts}
            onChange={(e) => setPriceDropAlerts(e.target.checked)}
            className="h-4 w-4 rounded border-slate-600 bg-slate-800 accent-sky-400"
          />
          Notify me when providers drop token prices for my stack
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-full bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting
            ? "Saving..."
            : isHighSavings
              ? "Save Report & Request Meterline Call →"
              : isAlreadyEfficient
                ? "Save Report & Subscribe to Price Alerts →"
                : "Save & Get Shareable Report →"}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-xs font-medium text-rose-300">
          {error}
        </p>
      )}
    </form>
  );
}
