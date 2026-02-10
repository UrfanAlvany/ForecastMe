import { NextResponse } from "next/server";
import { z } from "zod/v4";

import { aggregateByGranularity, minDataPointsForGranularity } from "@/lib/forecast/aggregate";
import { runBacktest } from "@/lib/forecast/backtest";
import { mapColumns } from "@/lib/forecast/column-mapper";
import { extractHistoricalForItem } from "@/lib/forecast/extract-historical";
import { getSession } from "@/lib/workspace/session-store";

const BacktestRequestSchema = z.object({
  sessionId: z.string().min(1),
  targetItem: z.string().min(1),
  granularity: z.enum(["daily", "weekly", "monthly"]).default("daily"),
  modelType: z.enum(["baseline", "lightgbm", "catboost"]).default("baseline"),
  holdoutMode: z.enum(["last_n_days", "date_range"]),
  holdoutDays: z.number().int().min(1).optional(),
  holdoutStart: z.string().optional(),
  holdoutEnd: z.string().optional(),
  includeSeasonality: z.boolean(),
  includeTrend: z.boolean(),
});

/**
 * POST /api/forecast/backtest — Runs backtest for model validation.
 *
 * Holds out a portion of data, trains on the rest, and compares predictions
 * to actuals to compute accuracy metrics (RMSE, MAE, MAPE, bias).
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = BacktestRequestSchema.parse(body);

    const session = await getSession(parsed.sessionId);
    if (!session) {
      return NextResponse.json(
        { error: "Session expired or not found. Please re-upload your CSV." },
        { status: 400 },
      );
    }

    const { rows, headers } = session;
    const mapping = session.mapping ?? mapColumns(headers, rows.slice(0, 400));

    const { historical: rawHistorical } = extractHistoricalForItem(
      rows,
      headers,
      mapping,
      parsed.targetItem,
    );

    // Aggregate to requested granularity
    const historical = aggregateByGranularity(rawHistorical, parsed.granularity);
    const minPoints = minDataPointsForGranularity(parsed.granularity);

    if (historical.length < minPoints) {
      const unitLabel = parsed.granularity === "daily" ? "days" : parsed.granularity === "weekly" ? "weeks" : "months";
      return NextResponse.json(
        { error: `Not enough data for "${parsed.targetItem}". Need at least ${minPoints} ${unitLabel}, got ${historical.length}.` },
        { status: 400 },
      );
    }

    const result = await runBacktest(historical, {
      holdoutMode: parsed.holdoutMode,
      holdoutDays: parsed.holdoutDays,
      holdoutStart: parsed.holdoutStart,
      holdoutEnd: parsed.holdoutEnd,
      modelType: parsed.modelType,
      includeSeasonality: parsed.includeSeasonality,
      includeTrend: parsed.includeTrend,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: `Validation error: ${error.issues.map((i) => i.message).join(", ")}` },
        { status: 400 },
      );
    }
    const message = error instanceof Error ? error.message : "Backtest failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
