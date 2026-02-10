import type { CleanDataPoint, ForecastModelType, ForecastPoint } from "@/lib/forecast/types";
import { createForecast } from "@/lib/forecast/model";

const ADVANCED_MODELS: ForecastModelType[] = ["lightgbm", "catboost"];

type AdvancedWorkerResponse = {
  forecast: ForecastPoint[];
  modelLabel?: string;
};

type ForecastEngineInput = {
  historical: CleanDataPoint[];
  horizonDays: number;
  modelType: ForecastModelType;
  includeSeasonality: boolean;
  includeTrend: boolean;
};

type ForecastEngineResult = {
  forecast: ForecastPoint[];
  modelLabel: string;
  warnings: string[];
};

function fallbackForecast(input: ForecastEngineInput): ForecastPoint[] {
  return createForecast(input.historical, input.horizonDays, {
    includeSeasonality: input.includeSeasonality,
    includeTrend: input.includeTrend,
  });
}

function modelLabel(modelType: ForecastModelType): string {
  if (modelType === "lightgbm") {
    return "LightGBM";
  }

  if (modelType === "catboost") {
    return "CatBoost";
  }

  return "Statistical Ensemble";
}

async function runAdvancedModel(input: ForecastEngineInput): Promise<AdvancedWorkerResponse> {
  const workerUrl = process.env.ML_WORKER_URL;
  const advancedEnabled = process.env.ENABLE_ADVANCED_MODELS === "true";

  if (!advancedEnabled) {
    throw new Error("Advanced models are disabled for this environment.");
  }

  if (!workerUrl) {
    throw new Error("ML_WORKER_URL is not configured.");
  }

  if (input.historical.length > 3_000) {
    throw new Error("Advanced model limit exceeded (max 3,000 historical days).");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120_000);

  try {
    const response = await fetch(`${workerUrl.replace(/\/$/, "")}/forecast`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model_type: input.modelType,
        horizon_days: input.horizonDays,
        include_seasonality: input.includeSeasonality,
        include_trend: input.includeTrend,
        series: input.historical.map((point) => ({ date: point.date, y: point.quantity })),
      }),
      signal: controller.signal,
    });

    const payload = (await response.json()) as
      | AdvancedWorkerResponse
      | { error: string }
      | { detail: string };

    if (!response.ok || "error" in payload || "detail" in payload) {
      const message =
        "error" in payload ? payload.error :
        "detail" in payload ? payload.detail :
        "Advanced model failed.";
      throw new Error(message);
    }

    return payload;
  } finally {
    clearTimeout(timeout);
  }
}

export async function runForecastEngine(input: ForecastEngineInput): Promise<ForecastEngineResult> {
  if (!ADVANCED_MODELS.includes(input.modelType)) {
    return {
      forecast: fallbackForecast(input),
      modelLabel: modelLabel(input.modelType),
      warnings: [],
    };
  }

  try {
    const advanced = await runAdvancedModel(input);
    return {
      forecast: advanced.forecast,
      modelLabel: advanced.modelLabel ?? modelLabel(input.modelType),
      warnings: [],
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Advanced model failed.";

    return {
      forecast: fallbackForecast(input),
      modelLabel: `${modelLabel(input.modelType)} (fallback to Statistical Ensemble)`,
      warnings: [message],
    };
  }
}
