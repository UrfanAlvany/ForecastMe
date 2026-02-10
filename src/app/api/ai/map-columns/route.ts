import { NextResponse } from "next/server";

import { getGenAI, isAIAvailable } from "@/lib/ai/client";
import { buildColumnProfiles, selectRepresentativeRows } from "@/lib/forecast/column-profiles";
import { validateMapping } from "@/lib/forecast/mapping";
import { buildColumnMappingUserPrompt, COLUMN_MAPPING_SYSTEM } from "@/lib/ai/prompts";
import { aiColumnMappingResponseSchema } from "@/lib/ai/schemas";
import { getSession, updateSessionMapping } from "@/lib/workspace/session-store";

/**
 * POST /api/ai/map-columns — AI-powered column mapping.
 *
 * Sends CSV headers + sample rows to Gemini for intelligent column detection.
 * Falls back gracefully if no API key is set.
 */
export async function POST(request: Request) {
  try {
    if (!isAIAvailable()) {
      return NextResponse.json({ mapping: null, reasoning: "AI not available — using heuristic mapper." }, { status: 200 });
    }

    const body = (await request.json()) as { sessionId: string };
    const { sessionId } = body;

    if (!sessionId) {
      return NextResponse.json({ error: "Missing sessionId." }, { status: 400 });
    }

    const session = await getSession(sessionId);
    if (!session) {
      return NextResponse.json({ error: "Session not found." }, { status: 400 });
    }

    const { headers, rows } = session;
    const sampleRows = selectRepresentativeRows(rows, 24);
    const profiles = buildColumnProfiles(headers, rows.slice(0, 400));

    const genAI = getGenAI();
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash",
      systemInstruction: COLUMN_MAPPING_SYSTEM,
    });

    const result = await model.generateContent(
      buildColumnMappingUserPrompt(headers, sampleRows, profiles),
    );

    const text = result.response.text();
    if (!text) {
      return NextResponse.json({ mapping: null, reasoning: "No text response from AI." }, { status: 200 });
    }

    // Strip markdown fencing if present
    const cleaned = text.replace(/^```(?:json)?\s*\n?/i, "").replace(/\n?```\s*$/i, "").trim();
    const parsed = JSON.parse(cleaned);
    const validated = aiColumnMappingResponseSchema.parse(parsed);
    const validation = validateMapping(validated.mapping, headers);
    if (!validation.ok) {
      return NextResponse.json(
        { mapping: null, reasoning: `AI mapping rejected: ${validation.error}` },
        { status: 200 },
      );
    }

    await updateSessionMapping(sessionId, validated.mapping);

    return NextResponse.json(validated, { status: 200 });
  } catch (error) {
    // Non-fatal — AI is optional
    console.error("AI column mapping error:", error);
    return NextResponse.json({ mapping: null, reasoning: "AI mapping failed — using heuristic fallback." }, { status: 200 });
  }
}
