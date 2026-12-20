import { NextRequest, NextResponse } from "next/server";
import { extractWorkloadWithLlm } from "@/lib/intake/llmClient";
import {
  IntakeRequestSchema,
  validateAndNormalizeIntakeOutput,
} from "@/lib/intake/schema";
import {
  checkRateLimit,
  extractClientIp,
  reserveDailyLlmBudget,
} from "@/lib/security/guardrails";

const INTAKE_RATE_LIMIT = 10;
const INTAKE_RATE_WINDOW_MS = 15 * 60 * 1000;

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: true,
        code: "INVALID_REQUEST",
        error: "Invalid JSON request body.",
      },
      { status: 400 }
    );
  }

  const parsedReq = IntakeRequestSchema.safeParse(body);
  if (!parsedReq.success) {
    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: false,
        code: "VALIDATION_ERROR",
        error: parsedReq.error.issues[0]?.message ?? "Invalid description.",
      },
      { status: 400 }
    );
  }

  const clientIp = extractClientIp(request.headers);
  const rate = await checkRateLimit(
    "intake",
    clientIp,
    INTAKE_RATE_LIMIT,
    INTAKE_RATE_WINDOW_MS
  );
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: true,
        code: "RATE_LIMITED",
        error:
          "Too many AI intake requests from your IP. Please review or edit the manual form below—all calculations work offline without AI.",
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

  if (
    !process.env.GEMINI_API_KEY?.trim() &&
    !process.env.OPENAI_API_KEY?.trim()
  ) {
    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: true,
        code: "NO_KEY",
        error:
          "AI intake is currently turned off (no server LLM key configured). Switched to manual workload mode.",
      },
      { status: 503 }
    );
  }

  const budget = await reserveDailyLlmBudget();
  if (!budget.allowed) {
    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: true,
        code: "DAILY_CAP_REACHED",
        error: `Daily AI intake safety cap ($${budget.capUsd.toFixed(2)}/day) reached. Switched to manual workload mode.`,
      },
      { status: 429 }
    );
  }

  const llmResult = await extractWorkloadWithLlm(parsedReq.data.description);
  if (!llmResult.ok) {
    const status =
      llmResult.code === "TIMEOUT"
        ? 504
        : llmResult.code === "NO_KEY"
          ? 503
          : 502;
    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: true,
        code: llmResult.code,
        error: `${llmResult.error} Switched to manual workload mode.`,
      },
      { status }
    );
  }

  const validated = validateAndNormalizeIntakeOutput(llmResult.rawText);
  if (!validated.success) {
    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: true,
        code: "INVALID_LLM_OUTPUT",
        error:
          "AI returned an incomplete workload structure. Switched to manual workload mode.",
      },
      { status: 422 }
    );
  }

  return NextResponse.json({
    ok: true,
    lines: validated.lines,
    notes: validated.notes,
    providerUsed: llmResult.providerUsed,
  });
}
