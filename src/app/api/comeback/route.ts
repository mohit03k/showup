import { NextRequest, NextResponse } from "next/server";
import {
  buildGeminiPrompt,
  buildRuleBasedComeback,
  isRecommendationSafe,
} from "@/lib/ai-comeback";
import {
  comebackRecommendationSchema,
  comebackRequestSchema,
} from "@/lib/schemas";
import { isGeminiConfiguredServer } from "@/lib/supabase/config";
import type { ComebackResponse } from "@/lib/types";

interface GeminiApiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

function extractJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim();
  // Strip markdown code fences if a model wraps JSON output
  const unfenced = trimmed
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  return JSON.parse(unfenced);
}

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsedInput = comebackRequestSchema.safeParse(rawBody);
  if (!parsedInput.success) {
    return NextResponse.json(
      {
        error: "Please check your comeback check-in details.",
        issues: parsedInput.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const input = parsedInput.data;

  // Always be transparent when Gemini is not configured
  if (!isGeminiConfiguredServer()) {
    const fallback: ComebackResponse = {
      source: "fallback",
      notice:
        "Rule-based companion mode (GEMINI_API_KEY not configured on the server).",
      recommendation: buildRuleBasedComeback(input),
    };
    return NextResponse.json(fallback, { status: 200 });
  }

  const apiKey = process.env.GEMINI_API_KEY!.trim();
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: buildGeminiPrompt(input) }],
          },
        ],
        generationConfig: {
          temperature: 0.55,
          maxOutputTokens: 500,
          responseMimeType: "application/json",
        },
        safetySettings: [
          {
            category: "HARM_CATEGORY_DANGEROUS_CONTENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
        ],
      }),
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const fallback: ComebackResponse = {
        source: "fallback",
        notice:
          "Live AI is temporarily unavailable — showing a safe rule-based suggestion instead.",
        recommendation: buildRuleBasedComeback(input),
      };
      return NextResponse.json(fallback, { status: 200 });
    }

    const payload = (await response.json()) as GeminiApiResponse;
    const rawText =
      payload.candidates?.[0]?.content?.parts?.[0]?.text ?? "";

    if (!rawText) {
      throw new Error("Empty Gemini response");
    }

    const jsonOutput = extractJsonObject(rawText);
    const validated = comebackRecommendationSchema.safeParse(jsonOutput);

    if (!validated.success) {
      throw new Error("Structured validation failed");
    }

    const rec = validated.data;

    // Enforce hard time limit and safety guardrails server-side
    const boundedRec = {
      ...rec,
      duration_minutes: Math.min(
        Math.max(5, rec.duration_minutes),
        Math.min(25, input.available_minutes)
      ),
    };

    if (!isRecommendationSafe(boundedRec)) {
      const fallback: ComebackResponse = {
        source: "fallback",
        notice:
          "Filtered the AI reply for safety — showing a verified rule-based suggestion instead.",
        recommendation: buildRuleBasedComeback(input),
      };
      return NextResponse.json(fallback, { status: 200 });
    }

    const success: ComebackResponse = {
      source: "gemini",
      model,
      recommendation: boundedRec,
    };
    return NextResponse.json(success, { status: 200 });
  } catch {
    const fallback: ComebackResponse = {
      source: "fallback",
      notice:
        "Live AI didn't respond in time — showing a rule-based suggestion instead.",
      recommendation: buildRuleBasedComeback(input),
    };
    return NextResponse.json(fallback, { status: 200 });
  }
}
