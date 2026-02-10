import { NextResponse } from "next/server";
import { z } from "zod/v4";

import { mapColumns } from "@/lib/forecast/column-mapper";
import { runForecastEngine } from "@/lib/forecast/engine";
import { extractHistoricalForItem } from "@/lib/forecast/extract-historical";
import { computeForecastErrorMetrics } from "@/lib/forecast/metrics";
import type { ForecastModelType } from "@/lib/forecast/types";
import { getSession } from "@/lib/workspace/session-store";

const BenchmarkRequestSchema = z.object({
  sessionId: z.string().min(1),
  targetItem: z.string().min(1),
  holdoutDays: z.number().int().min(7).max(30).optional(),
  includeSeasonality: z.boolean().default(true),
  includeTrend: z.boolean().default(true),
});

const MODELS: ForecastModelType[] = ["baseline", "lightgbm", "catboost"];

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = BenchmarkRequestSchema.parse(body);

    const session = await getSession(parsed.sessionId);
    if (!session) {
      return NextResponse.json(
        { error: "Session expired or not found. Please re-upload your CSV." },
        { status: 400 },
      );
    }

    const mapping = session.mapping ?? mapColumns(session.headers, session.rows.slice(0, 400));

    const { historical } = extractHistoricalForItem(
      session.rows,
      session.headers,
      mapping,
      parsed.targetItem,
    );

    if (historical.length < 28) {
      return NextResponse.json(
        { error: "Need at least 28 valid daily points for model benchmark." },
        { status: 400 },
      );
    }

    const holdoutDays = Math.min(parsed.holdoutDays ?? 14, Math.max(7, Math.floor(historical.length / 3)));
    const splitIndex = historical.length - holdoutDays;

    if (splitIndex < 14) {
      return NextResponse.json(
        { error: "Not enough training history after holdout split." },
        { status: 400 },
      );
    }

    const training = historical.slice(0, splitIndex);
    const holdout = historical.slice(splitIndex);

    const rows = await Promise.all(
      MODELS.map(async (modelType) => {
        const run = await runForecastEngine({
          historical: training,
          horizonDays: holdout.length,
          modelType,
          includeSeasonality: parsed.includeSeasonality,
          includeTrend: parsed.includeTrend,
        });

        const metrics = computeForecastErrorMetrics(
          holdout.map((point) => point.quantity),
          run.forecast.map((point) => point.predicted),
        );

        return {
          modelType,
          modelLabel: run.modelLabel,
          evaluatedWithRequestedModel: run.warnings.length === 0,
          status: run.warnings.length === 0 ? "evaluated" : "fallback",
          metrics,
          warnings: run.warnings,
        };
      }),
    );

    rows.sort((a, b) => {
      if (a.evaluatedWithRequestedModel !== b.evaluatedWithRequestedModel) {
        return a.evaluatedWithRequestedModel ? -1 : 1;
      }
      return a.metrics.mape - b.metrics.mape;
    });

    return NextResponse.json(
      {
        targetItem: parsed.targetItem,
        holdoutDays,
        trainingDays: training.length,
        rows,
      },
      { status: 200 },
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: `Validation error: ${error.issues.map((issue) => issue.message).join(", ")}` },
        { status: 400 },
      );
    }

    const message = error instanceof Error ? error.message : "Benchmark failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
