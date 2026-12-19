"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { optimizeWorkload } from "@/lib/engine/costEngine";
import {
  MAX_INTAKE_DESCRIPTION_LENGTH,
  WorkloadFieldName,
} from "@/lib/intake/schema";
import {
  MODEL_CATALOG,
  PROVIDER_META,
  TASK_LABELS,
  getModelById,
  getModelsByProvider,
} from "@/lib/pricing/catalog";
import {
  OptimizationReport,
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/lib/pricing/types";
import { ResultsSection } from "./ResultsSection";

const STORAGE_KEY = "tokentrim_draft_v1";

export interface EditableWorkloadLine extends WorkloadLine {
  inferredFields: WorkloadFieldName[];
}

const DEFAULT_LINES: EditableWorkloadLine[] = [
  {
    id: "line-1",
    label: "Customer Support Bot",
    provider: "openai",
    modelId: "gpt-4o",
    requestsPerMonth: 40_000,
    avgInputTokens: 2_200,
    avgOutputTokens: 350,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixShare: 0.65,
    batchableShare: 0,
    inferredFields: [],
  },
  {
    id: "line-2",
    label: "Nightly Ticket Tagger",
    provider: "anthropic",
    modelId: "claude-3-7-sonnet",
    requestsPerMonth: 200_000,
    avgInputTokens: 900,
    avgOutputTokens: 60,
    taskType: "classification",
    qualityRequirement: "cheapest_that_works",
    repeatedPrefixShare: 0.4,
    batchableShare: 1.0,
    inferredFields: [],
  },
];

const SAMPLE_PROMPTS = [
  {
    title: "Support Bot + Nightly Tagger",
    text: "We run a support bot on GPT-4-class models, about 40k chats a month with a long system prompt, and a nightly job that tags 200k support tickets on Claude Sonnet.",
  },
  {
    title: "Coding Copilot + Docs RAG",
    text: "15k code generation requests per month on Claude Opus 5.5 (4,000 input tokens, 700 output tokens, heavy repo context prefix) plus 120k RAG Q&A lookups on Gemini 3.1 Pro.",
  },
  {
    title: "Already Lean Indie App",
    text: "25k short classification calls a month on Llama 3.1 8B via Groq, ~400 input tokens and 40 output tokens, real-time only.",
  },
];

interface PersistedDraft {
  plainEnglish: string;
  aiEnabled: boolean;
  lines: EditableWorkloadLine[];
  pendingReview: boolean;
  intakeNotes?: string;
}

export function WorkloadBuilder() {
  const [hydrated, setHydrated] = useState(false);
  const [plainEnglish, setPlainEnglish] = useState(SAMPLE_PROMPTS[0].text);
  const [aiEnabled, setAiEnabled] = useState(true);
  const [lines, setLines] = useState<EditableWorkloadLine[]>(DEFAULT_LINES);
  const [pendingReview, setPendingReview] = useState(false);
  const [intakeNotes, setIntakeNotes] = useState<string | undefined>(undefined);
  const [isExtracting, setIsExtracting] = useState(false);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [report, setReport] = useState<OptimizationReport | null>(null);

  // Hydrate from localStorage safely after mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedDraft>;
        if (typeof parsed.plainEnglish === "string") {
          setPlainEnglish(parsed.plainEnglish);
        }
        if (typeof parsed.aiEnabled === "boolean") {
          setAiEnabled(parsed.aiEnabled);
        }
        if (Array.isArray(parsed.lines) && parsed.lines.length > 0) {
          const validLines = parsed.lines.filter((l) => getModelById(l.modelId));
          if (validLines.length > 0) {
            setLines(validLines);
          }
        }
        if (typeof parsed.pendingReview === "boolean") {
          setPendingReview(parsed.pendingReview);
        }
        if (typeof parsed.intakeNotes === "string") {
          setIntakeNotes(parsed.intakeNotes);
        }
      }
    } catch {
      // Ignore corrupt localStorage draft
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist form state across page reloads
  useEffect(() => {
    if (!hydrated) return;
    const draft: PersistedDraft = {
      plainEnglish,
      aiEnabled,
      lines,
      pendingReview,
      intakeNotes,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors
    }
  }, [hydrated, plainEnglish, aiEnabled, lines, pendingReview, intakeNotes]);

  async function handleExtract() {
    if (!aiEnabled) {
      setFallbackNotice(
        "AI intake is turned off. Edit your workload lines manually below and calculate directly."
      );
      return;
    }

    const trimmed = plainEnglish.trim();
    if (trimmed.length < 10) {
      setFallbackNotice(
        "Please enter at least 10 characters describing your LLM workload."
      );
      return;
    }

    setIsExtracting(true);
    setFallbackNotice(null);
    setReport(null);

    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: trimmed }),
      });

      const data = (await response.json()) as {
        ok: boolean;
        lines?: EditableWorkloadLine[];
        notes?: string;
        error?: string;
      };

      if (!response.ok || !data.ok || !data.lines?.length) {
        setFallbackNotice(
          data.error ??
            "Could not parse workload automatically. Please adjust the manual form below."
        );
        return;
      }

      setLines(data.lines);
      setIntakeNotes(data.notes);
      setPendingReview(true);
    } catch {
      setFallbackNotice(
        "Network error reaching AI intake. Switched cleanly to manual workload mode below."
      );
    } finally {
      setIsExtracting(false);
    }
  }

  function updateLine<K extends keyof EditableWorkloadLine>(
    index: number,
    field: K,
    value: EditableWorkloadLine[K]
  ) {
    setLines((prev) =>
      prev.map((line, idx) => {
        if (idx !== index) return line;
        const next: EditableWorkloadLine = {
          ...line,
          [field]: value,
          inferredFields: line.inferredFields.filter((f) => f !== field),
        };

        if (field === "provider") {
          const providerModels = getModelsByProvider(value as ProviderId);
          if (providerModels[0]) {
            next.modelId = providerModels[0].id;
            next.inferredFields = next.inferredFields.filter(
              (f) => f !== "modelId"
            );
          }
        }
        return next;
      })
    );
    setReport(null);
  }

  function addLine() {
    if (lines.length >= 10) return;
    const nextIdx = lines.length + 1;
    setLines((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}-${nextIdx}`,
        label: `Workload Line ${nextIdx}`,
        provider: "openai",
        modelId: "gpt-5",
        requestsPerMonth: 50_000,
        avgInputTokens: 1_500,
        avgOutputTokens: 250,
        taskType: "rag",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.4,
        batchableShare: 0.2,
        inferredFields: [],
      },
    ]);
    setReport(null);
  }

  function removeLine(index: number) {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, idx) => idx !== index));
    setReport(null);
  }

  function confirmAllInferred() {
    setLines((prev) => prev.map((l) => ({ ...l, inferredFields: [] })));
    setPendingReview(false);
  }

  function handleCalculate(e: React.FormEvent) {
    e.preventDefault();
    setPendingReview(false);
    const computed = optimizeWorkload(lines);
    setReport(computed);
  }

  const totalInferredCount = lines.reduce(
    (sum, l) => sum + l.inferredFields.length,
    0
  );

  return (
    <div className="space-y-8">
      {/* Plain-English Intake Panel */}
      <section
        aria-labelledby="intake-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="intake-heading"
              className="flex items-center gap-2 text-lg font-semibold text-slate-900"
            >
              <Sparkles className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              Describe your workload in plain English
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Skip estimating tokens by hand—our intake parser fills the form
              for you to review before any math runs.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={aiEnabled}
            onClick={() => {
              setAiEnabled((v) => !v);
              setFallbackNotice(null);
            }}
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              aiEnabled
                ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                : "border-slate-300 bg-slate-100 text-slate-700"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                aiEnabled ? "bg-indigo-600" : "bg-slate-400"
              }`}
            />
            {aiEnabled ? "AI Intake: On" : "AI Intake: Off (Manual Mode)"}
          </button>
        </div>

        {aiEnabled ? (
          <div className="mt-5 space-y-3">
            <label htmlFor="plain-english-input" className="sr-only">
              Plain-English LLM workload description
            </label>
            <textarea
              id="plain-english-input"
              rows={3}
              maxLength={MAX_INTAKE_DESCRIPTION_LENGTH}
              value={plainEnglish}
              onChange={(e) => setPlainEnglish(e.target.value)}
              placeholder='e.g. "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
              className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-600">
                  Try an example:
                </span>
                {SAMPLE_PROMPTS.map((sample) => (
                  <button
                    key={sample.title}
                    type="button"
                    onClick={() => {
                      setPlainEnglish(sample.text);
                      setFallbackNotice(null);
                    }}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-100"
                  >
                    {sample.title}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-slate-600">
                  {plainEnglish.length}/{MAX_INTAKE_DESCRIPTION_LENGTH}
                </span>
                <button
                  type="button"
                  disabled={isExtracting}
                  onClick={handleExtract}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Wand2 className="h-4 w-4" aria-hidden="true" />
                  {isExtracting ? "Extracting..." : "Extract Workload"}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
            AI intake is disabled. Enter or adjust your workload lines directly
            in the deterministic builder below.
          </div>
        )}

        {fallbackNotice && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <span>{fallbackNotice}</span>
          </div>
        )}
      </section>

      {/* Review-before-calculate banner when AI extracted lines */}
      {(pendingReview || totalInferredCount > 0) && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm text-amber-950"
        >
          <div className="space-y-0.5">
            <p className="font-semibold">
              Review extracted fields before calculating ({totalInferredCount}{" "}
              inferred {totalInferredCount === 1 ? "value" : "values"} marked)
            </p>
            <p className="text-xs text-amber-800">
              {intakeNotes
                ? intakeNotes
                : "Fields with an Inferred badge were estimated from your description. Edit any field or confirm below, then click Calculate Savings."}
            </p>
          </div>
          {totalInferredCount > 0 && (
            <button
              type="button"
              onClick={confirmAllInferred}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Mark All Reviewed
            </button>
          )}
        </div>
      )}

      {/* Multi-Line Manual Form */}
      <form onSubmit={handleCalculate} className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Workload Lines ({lines.length}/10)
            </h2>
            <p className="text-sm text-slate-600">
              Changes persist automatically across page reloads.
            </p>
          </div>
          <button
            type="button"
            disabled={lines.length >= 10}
            onClick={addLine}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Workload Line
          </button>
        </div>

        <div className="space-y-4">
          {lines.map((line, index) => {
            const providerModels = getModelsByProvider(line.provider);
            const activeModel =
              getModelById(line.modelId) ?? MODEL_CATALOG[0];
            const prefixTokens = Math.round(
              line.avgInputTokens * line.repeatedPrefixShare
            );
            const isInferred = (field: WorkloadFieldName) =>
              line.inferredFields.includes(field);

            return (
              <fieldset
                key={line.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex flex-1 items-center gap-3 min-w-[220px]">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 font-mono text-xs font-bold text-white">
                      {index + 1}
                    </span>
                    <div className="flex-1">
                      <label htmlFor={`label-${line.id}`} className="sr-only">
                        Workload line name
                      </label>
                      <input
                        id={`label-${line.id}`}
                        type="text"
                        required
                        maxLength={120}
                        value={line.label}
                        onChange={(e) =>
                          updateLine(index, "label", e.target.value)
                        }
                        className="w-full rounded-lg border border-transparent px-2 py-1 text-base font-semibold text-slate-900 hover:border-slate-200 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    {isInferred("label") && <InferredBadge />}
                  </div>

                  <button
                    type="button"
                    disabled={lines.length <= 1}
                    onClick={() => removeLine(index)}
                    aria-label={`Remove ${line.label}`}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {/* Provider */}
                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={`provider-${line.id}`}
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Current Provider
                      </label>
                      {isInferred("provider") && <InferredBadge />}
                    </div>
                    <select
                      id={`provider-${line.id}`}
                      value={line.provider}
                      onChange={(e) =>
                        updateLine(
                          index,
                          "provider",
                          e.target.value as ProviderId
                        )
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    >
                      {(Object.keys(PROVIDER_META) as ProviderId[]).map(
                        (pid) => (
                          <option key={pid} value={pid}>
                            {PROVIDER_META[pid].label}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  {/* Model */}
                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={`model-${line.id}`}
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Current Model
                      </label>
                      {isInferred("modelId") && <InferredBadge />}
                    </div>
                    <select
                      id={`model-${line.id}`}
                      value={line.modelId}
                      onChange={(e) =>
                        updateLine(index, "modelId", e.target.value)
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    >
                      {providerModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} (${m.inputPer1M}/${m.outputPer1M} per 1M)
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-[11px] text-slate-600">
                      ${activeModel.inputPer1M}/1M in · $
                      {activeModel.outputPer1M}/1M out
                      {activeModel.cacheReadPer1M !== null
                        ? ` · Cache $${activeModel.cacheReadPer1M}/1M`
                        : " · No cache"}
                    </p>
                  </div>

                  {/* Requests per month */}
                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={`requests-${line.id}`}
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Requests / Month
                      </label>
                      {isInferred("requestsPerMonth") && <InferredBadge />}
                    </div>
                    <input
                      id={`requests-${line.id}`}
                      type="number"
                      min={1}
                      max={1_000_000_000}
                      required
                      value={line.requestsPerMonth}
                      onChange={(e) =>
                        updateLine(
                          index,
                          "requestsPerMonth",
                          Math.max(1, Number(e.target.value) || 0)
                        )
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  {/* Avg input tokens */}
                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={`in-tok-${line.id}`}
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Avg Input Tokens / Req
                      </label>
                      {isInferred("avgInputTokens") && <InferredBadge />}
                    </div>
                    <input
                      id={`in-tok-${line.id}`}
                      type="number"
                      min={1}
                      max={2_000_000}
                      required
                      value={line.avgInputTokens}
                      onChange={(e) =>
                        updateLine(
                          index,
                          "avgInputTokens",
                          Math.max(1, Number(e.target.value) || 0)
                        )
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  {/* Avg output tokens */}
                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={`out-tok-${line.id}`}
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Avg Output Tokens / Req
                      </label>
                      {isInferred("avgOutputTokens") && <InferredBadge />}
                    </div>
                    <input
                      id={`out-tok-${line.id}`}
                      type="number"
                      min={1}
                      max={500_000}
                      required
                      value={line.avgOutputTokens}
                      onChange={(e) =>
                        updateLine(
                          index,
                          "avgOutputTokens",
                          Math.max(1, Number(e.target.value) || 0)
                        )
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  {/* Task type */}
                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={`task-${line.id}`}
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Task Type
                      </label>
                      {isInferred("taskType") && <InferredBadge />}
                    </div>
                    <select
                      id={`task-${line.id}`}
                      value={line.taskType}
                      onChange={(e) =>
                        updateLine(
                          index,
                          "taskType",
                          e.target.value as TaskType
                        )
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    >
                      {(Object.keys(TASK_LABELS) as TaskType[]).map((t) => (
                        <option key={t} value={t}>
                          {TASK_LABELS[t]}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Quality requirement */}
                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={`quality-${line.id}`}
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Quality Requirement
                      </label>
                      {isInferred("qualityRequirement") && <InferredBadge />}
                    </div>
                    <select
                      id={`quality-${line.id}`}
                      value={line.qualityRequirement}
                      onChange={(e) =>
                        updateLine(
                          index,
                          "qualityRequirement",
                          e.target.value as QualityRequirement
                        )
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="must_stay_frontier">
                        Must stay frontier
                      </option>
                      <option value="good_enough">Good enough is fine</option>
                      <option value="cheapest_that_works">
                        Cheapest that works
                      </option>
                    </select>
                  </div>

                  {/* Repeated prefix share */}
                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={`prefix-${line.id}`}
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Repeated Prefix Share:{" "}
                        <span className="font-mono">
                          {Math.round(line.repeatedPrefixShare * 100)}%
                        </span>
                      </label>
                      {isInferred("repeatedPrefixShare") && <InferredBadge />}
                    </div>
                    <input
                      id={`prefix-${line.id}`}
                      type="range"
                      min={0}
                      max={95}
                      step={5}
                      value={Math.round(line.repeatedPrefixShare * 100)}
                      onChange={(e) =>
                        updateLine(
                          index,
                          "repeatedPrefixShare",
                          Number(e.target.value) / 100
                        )
                      }
                      className="mt-3 w-full accent-indigo-600"
                    />
                    <p className="mt-1 text-[11px] text-slate-600">
                      ~{prefixTokens.toLocaleString()} static tokens/req (system
                      prompt / context)
                    </p>
                  </div>

                  {/* Batchable share */}
                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={`batch-${line.id}`}
                        className="block text-xs font-semibold text-slate-700"
                      >
                        24h Batch-Tolerant:{" "}
                        <span className="font-mono">
                          {Math.round(line.batchableShare * 100)}%
                        </span>
                      </label>
                      {isInferred("batchableShare") && <InferredBadge />}
                    </div>
                    <input
                      id={`batch-${line.id}`}
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={Math.round(line.batchableShare * 100)}
                      onChange={(e) =>
                        updateLine(
                          index,
                          "batchableShare",
                          Number(e.target.value) / 100
                        )
                      }
                      className="mt-3 w-full accent-emerald-600"
                    />
                    <p className="mt-1 text-[11px] text-slate-600">
                      Traffic that can wait up to 24h for Batch API pricing
                    </p>
                  </div>
                </div>
              </fieldset>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
          <p className="text-xs text-slate-600">
            100% deterministic TypeScript calculation. No AI touches pricing or
            savings math.
          </p>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
          >
            Calculate Savings →
          </button>
        </div>
      </form>

      {report && <ResultsSection report={report} lines={lines} />}
    </div>
  );
}

function InferredBadge() {
  return (
    <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-900">
      Inferred
    </span>
  );
}
