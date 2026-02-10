import { NextResponse } from "next/server";

import { runAnalysis } from "@/lib/forecast/analysis";
import { mapColumns } from "@/lib/forecast/column-mapper";
import { getSession } from "@/lib/workspace/session-store";

/**
 * POST /api/analysis — Runs statistical analysis on session data.
 *
 * Expects JSON body with { sessionId }.
 * Returns full AnalysisResult with data quality, distribution, trend,
 * seasonality, anomalies, and item breakdown.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { sessionId: string };
    const { sessionId } = body;

    if (!sessionId) {
      return NextResponse.json({ error: "Missing sessionId." }, { status: 400 });
    }

    const session = await getSession(sessionId);
    if (!session) {
      return NextResponse.json(
        { error: "Session expired or not found. Please re-upload your CSV." },
        { status: 400 },
      );
    }

    const { rows, headers } = session;
    const mapping = session.mapping ?? mapColumns(headers, rows.slice(0, 400));

    const result = runAnalysis(rows, headers, mapping);

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Analysis failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
