import { NextResponse } from "next/server";

import { getGenAI, isAIAvailable } from "@/lib/ai/client";
import { ANALYSIS_NARRATIVE_SYSTEM, buildAnalysisNarrativeUserPrompt } from "@/lib/ai/prompts";
import { aiNarrativeResponseSchema } from "@/lib/ai/schemas";

/**
 * POST /api/ai/analyze — AI-powered analysis narrative.
 *
 * Sends statistical analysis results to Gemini for natural language interpretation.
 * Falls back gracefully if no API key is set.
 */
export async function POST(request: Request) {
  try {
    if (!isAIAvailable()) {
      return NextResponse.json({ narrative: null }, { status: 200 });
    }

    const body = (await request.json()) as { sessionId: string; analysisResult: Record<string, unknown> };
    const { analysisResult } = body;

    if (!analysisResult) {
      return NextResponse.json({ error: "Missing analysisResult." }, { status: 400 });
    }

    const genAI = getGenAI();
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash",
      systemInstruction: ANALYSIS_NARRATIVE_SYSTEM,
    });

    const result = await model.generateContent(
      buildAnalysisNarrativeUserPrompt(analysisResult),
    );

    const text = result.response.text();
    if (!text) {
      return NextResponse.json({ narrative: null }, { status: 200 });
    }

    // Strip markdown fencing if present
    const cleaned = text.replace(/^```(?:json)?\s*\n?/i, "").replace(/\n?```\s*$/i, "").trim();
    const parsed = JSON.parse(cleaned);
    const validated = aiNarrativeResponseSchema.parse(parsed);

    return NextResponse.json(validated, { status: 200 });
  } catch (error) {
    console.error("AI analysis narrative error:", error);
    return NextResponse.json({ narrative: null }, { status: 200 });
  }
}
