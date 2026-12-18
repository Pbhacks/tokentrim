import { OptimizationReport } from "@/lib/pricing/types";

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: amount < 10 && amount > 0 ? 2 : 0,
    maximumFractionDigits: amount < 10 && amount > 0 ? 2 : 0,
  }).format(amount);
}

export interface EmailSendResult {
  sent: boolean;
  note?: string;
}

export async function sendReportEmail(input: {
  toEmail: string;
  reportUrl: string;
  report: OptimizationReport;
  priceDropAlerts: boolean;
}): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      sent: false,
      note: "Transactional email skipped (RESEND_API_KEY not configured).",
    };
  }

  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() || "onboarding@resend.dev";
  const { totals, tierBucket } = input.report;
  const monthlySaved = formatUsd(totals.totalMonthlySavings);
  const annualSaved = formatUsd(totals.totalAnnualSavings);
  const currentCost = formatUsd(totals.currentMonthlyCost);
  const optimizedCost = formatUsd(totals.finalOptimizedMonthlyCost);

  const subject =
    tierBucket === "already_efficient"
      ? `Your TokenTrim LLM Audit (${currentCost}/mo — already lean)`
      : `Your TokenTrim Audit: Save ${monthlySaved}/mo (${annualSaved}/yr)`;

  const meterlineNote =
    tierBucket === "high_savings"
      ? `<p style="margin:16px 0;padding:12px 16px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;color:#065f46;"><strong>High-Savings Workload:</strong> You can unlock up to ${formatUsd(totals.levers.committedCapacitySavings)}/mo extra via Meterline committed capacity &amp; routing. Reply to this email to book a 15-minute architecture review.</p>`
      : "";

  const alertNote = input.priceDropAlerts
    ? `<p style="color:#475569;font-size:13px;">Price-drop alerts enabled: we'll notify you when providers cut token prices for your stack.</p>`
    : "";

  const html = `
    <div style="font-family:Inter,system-ui,-apple-system,sans-serif;max-width:580px;margin:0 auto;padding:24px;color:#0f172a;">
      <p style="font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#059669;margin:0;">TokenTrim by Meterline</p>
      <h1 style="font-size:22px;margin:8px 0 16px;">Your LLM Cost Optimization Report</h1>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        <tr>
          <td style="padding:12px;border:1px solid #e2e8f0;border-radius:8px;">
            <div style="font-size:11px;color:#64748b;text-transform:uppercase;">Current Monthly</div>
            <div style="font-size:20px;font-weight:700;">${currentCost}</div>
          </td>
          <td style="padding:12px;border:1px solid #e2e8f0;">
            <div style="font-size:11px;color:#64748b;text-transform:uppercase;">Optimized Monthly</div>
            <div style="font-size:20px;font-weight:700;color:#059669;">${optimizedCost}</div>
          </td>
          <td style="padding:12px;border:1px solid #a7f3d0;background:#ecfdf5;">
            <div style="font-size:11px;color:#065f46;text-transform:uppercase;">Annual Savings</div>
            <div style="font-size:20px;font-weight:700;color:#064e3b;">${annualSaved}</div>
          </td>
        </tr>
      </table>
      ${meterlineNote}
      ${alertNote}
      <p style="margin:24px 0;">
        <a href="${input.reportUrl}" style="display:inline-block;background:#0f172a;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600;font-size:14px;">View &amp; Share Your Full Report &rarr;</a>
      </p>
      <p style="font-size:12px;color:#64748b;">Public share URL (your email and company name are stripped from the public page):<br /><a href="${input.reportUrl}" style="color:#4f46e5;">${input.reportUrl}</a></p>
    </div>
  `;

  const text = [
    "TokenTrim by Meterline — Your LLM Cost Optimization Report",
    `Current Monthly Spend: ${currentCost}`,
    `Optimized Monthly Spend: ${optimizedCost}`,
    `Potential Annual Savings: ${annualSaved} (${monthlySaved}/mo, ${totals.savingsPercent}% reduction)`,
    "",
    `View and share your public report (email/company stripped): ${input.reportUrl}`,
  ].join("\n");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6_000);

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        from: fromEmail,
        to: [input.toEmail],
        subject,
        html,
        text,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      const isSandbox = res.status === 403 && errBody.toLowerCase().includes("domain");
      return {
        sent: false,
        note: isSandbox
          ? "Report saved! Resend sandbox mode only sends to your verified account email until a custom domain is added."
          : `Report saved, but email delivery returned HTTP ${res.status}.`,
      };
    }

    return { sent: true };
  } catch {
    return {
      sent: false,
      note: "Report saved, but transactional email timed out.",
    };
  } finally {
    clearTimeout(timer);
  }
}
