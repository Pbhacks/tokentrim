import { NextRequest, NextResponse } from "next/server";
import { sendReportEmail } from "@/lib/email/resend";
import { optimizeWorkload } from "@/lib/engine/costEngine";
import { saveReportRecord } from "@/lib/reports/repository";
import {
  SaveReportRequestSchema,
  toCleanWorkloadLines,
} from "@/lib/reports/schema";
import { checkRateLimit, extractClientIp } from "@/lib/security/guardrails";

const REPORTS_RATE_LIMIT = 5;
const REPORTS_RATE_WINDOW_MS = 15 * 60 * 1000;

function resolveAppOrigin(request: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured && configured.startsWith("http")) {
    return configured.replace(/\/+$/, "");
  }
  return request.nextUrl.origin;
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = SaveReportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid form submission.",
      },
      { status: 400 }
    );
  }

  const clientIp = extractClientIp(request.headers);
  const rate = await checkRateLimit(
    "reports",
    clientIp,
    REPORTS_RATE_LIMIT,
    REPORTS_RATE_WINDOW_MS
  );
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Too many report saves from this IP. Please wait a few minutes and try again.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(
            Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1000))
          ),
        },
      }
    );
  }

  // Always recalculate deterministically server-side so public /r/[id] & OG metrics cannot be forged
  const cleanLines = toCleanWorkloadLines(parsed.data.lines);
  const report = optimizeWorkload(cleanLines);

  let saved: { id: string; persistedToDb: boolean };
  try {
    saved = await saveReportRecord({
      email: parsed.data.email,
      companyName: parsed.data.companyName,
      role: parsed.data.role,
      spendBand: parsed.data.spendBand,
      priceDropAlerts: parsed.data.priceDropAlerts,
      workload: cleanLines,
      report,
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "Could not save report right now. Please try again shortly.",
      },
      { status: 500 }
    );
  }

  const publicPath = `/r/${saved.id}`;
  const shareUrl = `${resolveAppOrigin(request)}${publicPath}`;

  const emailRes = await sendReportEmail({
    toEmail: parsed.data.email,
    reportUrl: shareUrl,
    report,
    priceDropAlerts: parsed.data.priceDropAlerts,
  });

  return NextResponse.json(
    {
      ok: true,
      id: saved.id,
      publicPath,
      shareUrl,
      emailSent: emailRes.sent,
      emailNote: emailRes.note,
      persistedToDb: saved.persistedToDb,
    },
    { status: 201 }
  );
}
