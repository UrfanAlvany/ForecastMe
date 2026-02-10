import { NextResponse } from "next/server";
import { z } from "zod/v4";

import { aggregateByGranularity, minDataPointsForGranularity } from "@/lib/forecast/aggregate";
import { mapColumns } from "@/lib/forecast/column-mapper";
import { runBacktest } from "@/lib/forecast/backtest";
import { runForecastEngine } from "@/lib/forecast/engine";
import { createInsights } from "@/lib/forecast/model";
import { extractHistoricalForItem } from "@/lib/forecast/extract-historical";
import { getSession } from "@/lib/workspace/session-store";

const RunRequestSchema = z.object({
  sessionId: z.string().min(1),
  targetItem: z.string().min(1),
  horizonDays: z.number().int().min(1).max(90),
  granularity: z.enum(["daily", "weekly", "monthly"]).default("daily"),
  modelType: z.enum(["baseline", "lightgbm", "catboost"]).default("baseline"),
  includeSeasonality: z.boolean(),
  includeTrend: z.boolean(),
});

/**
 * POST /api/forecast/run — Executes forecast for a specific config.
 *
 * Expects JSON body with sessionId + forecast configuration.
 * Retrieves parsed rows from session store, cleans for the target item,
 * runs forecast model, and returns results.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = RunRequestSchema.parse(body);
    const { sessionId, targetItem, horizonDays, granularity, modelType, includeSeasonality, includeTrend } = parsed;

    const session = await getSession(sessionId);
    if (!session) {
      return NextResponse.json(
        { error: "Session expired or not found. Please re-upload your CSV." },
        { status: 400 },
      );
    }

    const { rows, headers } = session;
    const mapping = session.mapping ?? mapColumns(headers, rows.slice(0, 400));

    const { historical: rawHistorical, stockOnHand, processedRows } = extractHistoricalForItem(
      rows,
      headers,
      mapping,
      targetItem,
    );

    // Aggregate to requested granularity
    const historical = aggregateByGranularity(rawHistorical, granularity);
    const minPoints = minDataPointsForGranularity(granularity);

    if (historical.length < minPoints) {
      const unitLabel = granularity === "daily" ? "days" : granularity === "weekly" ? "weeks" : "months";
      return NextResponse.json(
        { error: `Not enough data for "${targetItem}". Need at least ${minPoints} ${unitLabel}, got ${historical.length}.` },
        { status: 400 },
      );
    }

    const clampedHorizon = Math.min(Math.max(horizonDays, 1), 90);

    const modelRun = await runForecastEngine({
      historical,
      horizonDays: clampedHorizon,
      modelType,
      includeSeasonality,
      includeTrend,
    });
    const forecast = modelRun.forecast;
    const insights = createInsights(historical, forecast, stockOnHand);

    let quickValidation: Awaited<ReturnType<typeof runBacktest>> | undefined;

    const minQuickValidation = granularity === "monthly" ? 8 : granularity === "weekly" ? 16 : 28;
    const minHoldout = granularity === "monthly" ? 2 : granularity === "weekly" ? 4 : 7;

    if (historical.length >= minQuickValidation) {
      try {
        const holdoutDays = Math.min(
          granularity === "monthly" ? 3 : granularity === "weekly" ? 6 : 14,
          Math.floor(historical.length / 3),
        );
        if (holdoutDays >= minHoldout) {
          const backtest = await runBacktest(historical, {
            holdoutMode: "last_n_days",
            holdoutDays,
            modelType,
            includeSeasonality,
            includeTrend,
          });
          quickValidation = backtest;
        }
      } catch {
        // Quick validation is best-effort and should not block forecasts.
      }
    }

    // Build warnings
    const warnings: string[] = [...modelRun.warnings];
    if (rows.length > 50_000) {
      warnings.push("Free plan supports up to 50,000 rows. Only the first 50,000 were processed.");
    }

    const lowConfidence = Object.entries(mapping)
      .filter(([, d]) => d.sourceColumn && d.confidence < 0.55)
      .map(([canonical]) => canonical);
    if (lowConfidence.length > 0) {
      warnings.push(`Low mapping confidence for: ${lowConfidence.join(", ")}.`);
    }

    return NextResponse.json(
      {
        meta: {
          rowCount: rows.length,
          processedRows,
          filteredRows: rows.length - processedRows,
          targetItem,
          horizonDays: clampedHorizon,
          granularity,
          modelType,
          modelLabel: modelRun.modelLabel,
        },
        mapping,
        historical,
        forecast,
        insights,
        warnings,
        quickValidation,
      },
      { status: 200 },
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: `Validation error: ${error.issues.map((i) => i.message).join(", ")}` }, { status: 400 });
    }
    const message = error instanceof Error ? error.message : "Unexpected processing error.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
