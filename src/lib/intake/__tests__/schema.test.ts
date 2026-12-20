import { describe, expect, it } from "vitest";
import { validateAndNormalizeIntakeOutput } from "@/lib/intake/schema";

describe("Plain-English Intake LLM Output Validation", () => {
  it("accepts valid structured JSON and normalizes legacy model aliases while preserving inferredFields", () => {
    const llmResponse = {
      lines: [
        {
          label: "Customer Support Bot",
          provider: "openai",
          modelId: "gpt-4",
          requestsPerMonth: 40000,
          avgInputTokens: 2000,
          avgOutputTokens: 350,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 0.65,
          batchableShare: 0,
          inferredFields: ["avgInputTokens", "avgOutputTokens", "qualityRequirement"],
        },
        {
          label: "Nightly Ticket Tagger",
          provider: "openai",
          modelId: "gpt-4o-mini",
          requestsPerMonth: 200000,
          avgInputTokens: 600,
          avgOutputTokens: 50,
          taskType: "classification",
          qualityRequirement: "cheapest_that_works",
          repeatedPrefixShare: 0.3,
          batchableShare: 1.0,
          inferredFields: ["provider", "modelId", "avgInputTokens", "avgOutputTokens"],
        },
      ],
      notes: "Assumed nightly job can run asynchronously via Batch API.",
    };

    const validated = validateAndNormalizeIntakeOutput(llmResponse);
    expect(validated.success).toBe(true);
    if (validated.success) {
      expect(validated.lines).toHaveLength(2);
      expect(validated.lines[0].modelId).toBe("gpt-4o");
      expect(validated.lines[0].inferredFields).toContain("avgInputTokens");
      expect(validated.lines[1].modelId).toBe("gpt-5-mini");
      expect(validated.lines[1].batchableShare).toBe(1);
    }
  });

  it("parses markdown-fenced JSON string and falls back unknown modelId to provider flagship marked as inferred", () => {
    const fenced = [
      "```json",
      JSON.stringify({
        lines: [
          {
            label: "Code Assistant",
            provider: "anthropic",
            modelId: "claude-nonexistent-99",
            requestsPerMonth: 15000,
            avgInputTokens: 4000,
            avgOutputTokens: 800,
            taskType: "code",
            qualityRequirement: "must_stay_frontier",
            repeatedPrefixShare: 0.5,
            batchableShare: 0,
            inferredFields: ["avgOutputTokens"],
          },
        ],
      }),
      "```",
    ].join("\n");

    const validated = validateAndNormalizeIntakeOutput(fenced);
    expect(validated.success).toBe(true);
    if (validated.success) {
      expect(validated.lines[0].provider).toBe("anthropic");
      expect(validated.lines[0].modelId).toBe("claude-opus-5-5");
      expect(validated.lines[0].inferredFields).toContain("modelId");
    }
  });

  it("rejects malformed non-JSON text cleanly for manual fallback", () => {
    const result = validateAndNormalizeIntakeOutput(
      "Sorry, I cannot determine your token counts without more context."
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("valid JSON");
    }
  });

  it("rejects JSON violating schema bounds (negative tokens, empty lines, invalid taskType)", () => {
    const invalidPayload = {
      lines: [
        {
          label: "Broken Line",
          provider: "openai",
          modelId: "gpt-5",
          requestsPerMonth: -500,
          avgInputTokens: 1000,
          avgOutputTokens: 200,
          taskType: "magic_spell",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 1.5,
          batchableShare: 0,
          inferredFields: [],
        },
      ],
    };

    const result = validateAndNormalizeIntakeOutput(invalidPayload);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("schema validation");
    }
  });

  it("normalizes provider-prefixed modelId and omitted optional share fields from LLM output", () => {
    const geminiLikePayload = {
      lines: [
        {
          label: "Support Bot",
          provider: "OpenAI",
          modelId: "openai:gpt-4o",
          requestsPerMonth: 40000,
          avgInputTokens: 2200,
          avgOutputTokens: 350,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 0.65,
          inferredFields: ["modelId", "unknown_extra_tag"],
        },
        {
          label: "RAG Lookup",
          provider: "gemini",
          modelId: "google:gemini-3.1-pro",
          requestsPerMonth: 120000,
          avgInputTokens: 1000,
          avgOutputTokens: 150,
          taskType: "rag",
          qualityRequirement: "good_enough",
          inferredFields: ["avgInputTokens"],
        },
      ],
    };

    const result = validateAndNormalizeIntakeOutput(geminiLikePayload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.lines[0].modelId).toBe("gpt-4o");
      expect(result.lines[0].batchableShare).toBe(0);
      expect(result.lines[0].inferredFields).toEqual(["modelId"]);
      expect(result.lines[1].provider).toBe("google");
      expect(result.lines[1].modelId).toBe("gemini-3.1-pro");
      expect(result.lines[1].repeatedPrefixShare).toBe(0);
    }
  });
});
