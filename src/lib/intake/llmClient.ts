import { buildIntakeSystemPrompt } from "./prompt";

export const INTAKE_TIMEOUT_MS = 8_000;

export type LlmCallResult =
  | { ok: true; rawText: string; providerUsed: string }
  | { ok: false; error: string; code: "NO_KEY" | "TIMEOUT" | "UPSTREAM_ERROR" };

async function callGeminiEndpoint(
  apiKey: string,
  description: string,
  signal: AbortSignal
): Promise<LlmCallResult> {
  const useVertexExpress = process.env.GEMINI_USE_VERTEX_EXPRESS === "true";
  const modelId = "gemini-2.5-flash-lite";
  const url = useVertexExpress
    ? `https://aiplatform.googleapis.com/v1/publishers/google/models/${modelId}:generateContent`
    : `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (useVertexExpress) {
    headers["x-goog-api-key"] = apiKey;
  }

  const response = await fetch(url, {
    method: "POST",
    headers,
    signal,
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: buildIntakeSystemPrompt() }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: description }],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 1000,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    return {
      ok: false,
      code: "UPSTREAM_ERROR",
      error: `LLM intake service returned HTTP ${response.status}.`,
    };
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    return {
      ok: false,
      code: "UPSTREAM_ERROR",
      error: "LLM response did not include extracted text.",
    };
  }

  return {
    ok: true,
    rawText,
    providerUsed: useVertexExpress ? "gemini-vertex-express" : "gemini-2.5-flash-lite",
  };
}

async function callOpenAiEndpoint(
  apiKey: string,
  description: string,
  signal: AbortSignal
): Promise<LlmCallResult> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    signal,
    body: JSON.stringify({
      model: "gpt-4.1-mini",
      temperature: 0.1,
      max_tokens: 1000,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: buildIntakeSystemPrompt() },
        { role: "user", content: description },
      ],
    }),
  });

  if (!response.ok) {
    return {
      ok: false,
      code: "UPSTREAM_ERROR",
      error: `OpenAI intake service returned HTTP ${response.status}.`,
    };
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const rawText = data.choices?.[0]?.message?.content;
  if (!rawText) {
    return {
      ok: false,
      code: "UPSTREAM_ERROR",
      error: "LLM response did not include extracted content.",
    };
  }

  return { ok: true, rawText, providerUsed: "openai" };
}

export async function extractWorkloadWithLlm(
  description: string
): Promise<LlmCallResult> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openAiKey = process.env.OPENAI_API_KEY?.trim();

  if (!geminiKey && !openAiKey) {
    return {
      ok: false,
      code: "NO_KEY",
      error: "AI intake is currently turned off (no server LLM key configured).",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), INTAKE_TIMEOUT_MS);

  try {
    if (geminiKey) {
      return await callGeminiEndpoint(geminiKey, description, controller.signal);
    }
    return await callOpenAiEndpoint(openAiKey!, description, controller.signal);
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return {
        ok: false,
        code: "TIMEOUT",
        error: "AI intake timed out after 8 seconds.",
      };
    }
    return {
      ok: false,
      code: "UPSTREAM_ERROR",
      error: "AI intake failed to reach the model provider.",
    };
  } finally {
    clearTimeout(timer);
  }
}
