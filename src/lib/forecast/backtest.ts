import type { CleanDataPoint } from "@/lib/forecast/types";
import type { BacktestConfig, BacktestMetrics, BacktestPoint, BacktestResult } from "@/lib/workspace/types";
import { runForecastEngine } from "@/lib/forecast/engine";
import { mean } from "@/lib/forecast/stats";

export async function runBacktest(
  historical: CleanDataPoint[],
  config: BacktestConfig,
): Promise<BacktestResult> {
  // Determine holdout boundary
  let holdoutStartIdx: number;

  if (config.holdoutMode === "last_n_days") {
    const holdoutDays = config.holdoutDays ?? 14;
    holdoutStartIdx = historical.length - holdoutDays;
  } else {
    // date_range mode
    const startDate = config.holdoutStart!;
    holdoutStartIdx = historical.findIndex((p) => p.date >= startDate);
    if (holdoutStartIdx === -1) {
      throw new Error("Holdout start date not found in dataset.");
    }
  }

  // Validate enough training data
  if (holdoutStartIdx < 14) {
    throw new Error(
      `Not enough training data. Need at least 14 days, but holdout leaves only ${holdoutStartIdx} training days.`,
    );
  }

  const training = historical.slice(0, holdoutStartIdx);
  const holdout = historical.slice(holdoutStartIdx);

  if (holdout.length === 0) {
    throw new Error("Holdout period contains no data points.");
  }

  // If date_range mode with end date, trim holdout
  let trimmedHoldout = holdout;
  if (config.holdoutMode === "date_range" && config.holdoutEnd) {
    trimmedHoldout = holdout.filter((p) => p.date <= config.holdoutEnd!);
    if (trimmedHoldout.length === 0) {
      throw new Error("No data points in the specified holdout range.");
    }
  }

  // Run forecast on training data
  const modelRun = await runForecastEngine({
    historical: training,
    horizonDays: trimmedHoldout.length,
    modelType: config.modelType,
    includeSeasonality: config.includeSeasonality,
    includeTrend: config.includeTrend,
  });
  const forecast = modelRun.forecast;

  // Align predictions with actuals by date
  const points: BacktestPoint[] = [];
  const forecastByDate = new Map(forecast.map((f) => [f.date, f]));

  for (const actual of trimmedHoldout) {
    const pred = forecastByDate.get(actual.date);
    if (pred) {
      points.push({
        date: actual.date,
        actual: actual.quantity,
        predicted: pred.predicted,
        lower: pred.lower,
        upper: pred.upper,
        error: pred.predicted - actual.quantity,
      });
    }
  }

  if (points.length === 0) {
    throw new Error("No overlapping dates between forecast and holdout period.");
  }

  // Compute metrics
  const errors = points.map((p) => p.error);
  const absErrors = errors.map((e) => Math.abs(e));
  const squaredErrors = errors.map((e) => e ** 2);

  const rmse = Math.sqrt(mean(squaredErrors));
  const mae = mean(absErrors);
  const bias = mean(errors);

  // MAPE: skip zero-actual days to avoid division by zero
  const pctErrors = points
    .filter((p) => p.actual > 0)
    .map((p) => Math.abs(p.error) / p.actual);
  const mape = pctErrors.length > 0 ? mean(pctErrors) * 100 : 0;

  const overCount = errors.filter((e) => e > 0).length;
  const underCount = errors.filter((e) => e < 0).length;

  const metrics: BacktestMetrics = {
    rmse: Number(rmse.toFixed(2)),
    mae: Number(mae.toFixed(2)),
    mape: Number(mape.toFixed(1)),
    bias: Number(bias.toFixed(2)),
    overPredictionRate: Number(((overCount / points.length) * 100).toFixed(1)),
    underPredictionRate: Number(((underCount / points.length) * 100).toFixed(1)),
    holdoutDays: points.length,
    trainingDays: training.length,
  };

  return {
    metrics,
    points,
    trainingRange: {
      start: training[0].date,
      end: training[training.length - 1].date,
    },
    holdoutRange: {
      start: trimmedHoldout[0].date,
      end: trimmedHoldout[trimmedHoldout.length - 1].date,
    },
  };
}
