import { afterEach, describe, expect, it, vi } from "vitest";
import { extractWorkloadWithLlm } from "@/lib/intake/llmClient";
import { buildIntakeSystemPrompt } from "@/lib/intake/prompt";
import { IntakeRequestSchema } from "@/lib/intake/schema";

describe("Intake Prompt & LLM Client Fallback", () => {
  const originalGemini = process.env.GEMINI_API_KEY;
  const originalOpenAi = process.env.OPENAI_API_KEY;

  afterEach(() => {
    process.env.GEMINI_API_KEY = originalGemini;
    process.env.OPENAI_API_KEY = originalOpenAi;
    vi.restoreAllMocks();
  });

  it("embeds all 7 providers and allowed task/quality enums in system prompt", () => {
    const prompt = buildIntakeSystemPrompt();
    expect(prompt).toContain("openai:gpt-5");
    expect(prompt).toContain("anthropic:claude-opus-5-5");
    expect(prompt).toContain("google:gemini-3.1-pro");
    expect(prompt).toContain("mistral:mistral-large-4");
    expect(prompt).toContain("deepseek:deepseek-v4-pro");
    expect(prompt).toContain("groq:llama-3.3-70b-versatile");
    expect(prompt).toContain("together:together-llama-3.3-70b");
    expect(prompt).toContain("inferredFields");
  });

  it("returns clean NO_KEY fallback when AI is turned off (no keys configured)", async () => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.OPENAI_API_KEY;

    const result = await extractWorkloadWithLlm(
      "We run 50k chats/month on GPT-4o with a long system prompt."
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("NO_KEY");
    }
  });

  it("enforces max description length of 2,500 chars on intake request payload", () => {
    const tooLong = "a".repeat(2501);
    const parsed = IntakeRequestSchema.safeParse({ description: tooLong });
    expect(parsed.success).toBe(false);
  });
});
