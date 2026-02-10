import { addDays, formatISO } from "date-fns";

import type { CleanDataPoint, ForecastPoint, Insight } from "@/lib/forecast/types";
import { coefficientOfVariation, linearTrendSlope, mean, standardDeviation } from "@/lib/forecast/stats";

/* ─── Weekday Factors ─── */

const buildWeekdayFactors = (historical: CleanDataPoint[]): number[] => {
  const grouped: number[][] = [[], [], [], [], [], [], []];

  historical.forEach((point) => {
    const weekday = new Date(point.date).getDay();
    grouped[weekday].push(point.quantity);
  });

  const globalMean = mean(historical.map((point) => point.quantity));
  if (globalMean === 0) {
    return [1, 1, 1, 1, 1, 1, 1];
  }

  return grouped.map((values) => {
    if (!values.length) return 1;
    return Math.min(1.6, Math.max(0.5, mean(values) / globalMean));
  });
};

/* ─── Holt-Winters Triple Exponential Smoothing ─── */

const PERIOD = 7;

type HWMode = "additive" | "multiplicative";

type HWParams = {
  alpha: number;
  beta: number;
  gamma: number;
  mode: HWMode;
};

type HWFitResult = {
  mse: number;
  L: number;
  T: number;
  S: number[];
  residualStd: number;
  valuesLength: number;
};

function hwFit(values: number[], period: number, params: HWParams): HWFitResult | null {
  if (values.length < period * 2) return null;

  const { alpha, beta, gamma, mode } = params;
  const firstCycle = values.slice(0, period);
  const secondCycle = values.slice(period, period * 2);

  let L = mean(firstCycle);
  let T = (mean(secondCycle) - mean(firstCycle)) / period;

  // Prevent division by zero in multiplicative mode
  if (mode === "multiplicative" && L === 0) return null;

  const S = firstCycle.map((v) =>
    mode === "additive" ? v - L : L === 0 ? 1 : v / L,
  );

  const residuals: number[] = [];
  let sumSquaredError = 0;

  for (let t = period; t < values.length; t++) {
    const y = values[t];
    const sIdx = t % period;

    const oneStepForecast =
      mode === "additive"
        ? L + T + S[sIdx]
        : (L + T) * S[sIdx];

    const error = y - oneStepForecast;
    residuals.push(error);
    sumSquaredError += error ** 2;

    const prevL = L;

    if (mode === "additive") {
      L = alpha * (y - S[sIdx]) + (1 - alpha) * (prevL + T);
      T = beta * (L - prevL) + (1 - beta) * T;
      S[sIdx] = gamma * (y - L) + (1 - gamma) * S[sIdx];
    } else {
      const sSafe = S[sIdx] === 0 ? 1 : S[sIdx];
      L = alpha * (y / sSafe) + (1 - alpha) * (prevL + T);
      T = beta * (L - prevL) + (1 - beta) * T;
      S[sIdx] = gamma * (y / L) + (1 - gamma) * S[sIdx];
    }
  }

  const n = values.length - period;
  const mse = n > 0 ? sumSquaredError / n : Infinity;

  return {
    mse,
    L,
    T,
    S,
    residualStd: standardDeviation(residuals),
    valuesLength: values.length,
  };
}

function optimizeHWParams(values: number[], period: number): { params: HWParams; fit: HWFitResult } {
  const alphas = [0.1, 0.2, 0.3, 0.5];
  const betas = [0.01, 0.05, 0.1, 0.2];
  const gammas = [0.05, 0.1, 0.15, 0.3];

  // Auto-detect mode: if CV > 0.3, use multiplicative; otherwise additive
  const cv = coefficientOfVariation(values);
  const modes: HWMode[] = cv > 0.3 ? ["multiplicative", "additive"] : ["additive", "multiplicative"];

  let bestParams: HWParams = { alpha: 0.3, beta: 0.1, gamma: 0.15, mode: "additive" };
  let bestFit: HWFitResult | null = null;

  // Use last 14 days as internal holdout for parameter selection
  const holdout = Math.min(14, Math.floor(values.length * 0.2));
  const trainValues = holdout > 0 && values.length > period * 2 + holdout
    ? values.slice(0, values.length - holdout)
    : values;

  for (const mode of modes) {
    for (const alpha of alphas) {
      for (const beta of betas) {
        for (const gamma of gammas) {
          const params: HWParams = { alpha, beta, gamma, mode };
          const fit = hwFit(trainValues, period, params);
          if (fit && (!bestFit || fit.mse < bestFit.mse)) {
            bestFit = fit;
            bestParams = params;
          }
        }
      }
    }
  }

  // Re-fit on full data with best params
  const finalFit = hwFit(values, period, bestParams);
  if (finalFit) {
    return { params: bestParams, fit: finalFit };
  }

  // Fallback: return best fit from training
  return { params: bestParams, fit: bestFit! };
}

const holtWintersForecast = (
  values: number[],
  horizonDays: number,
  lastDate: Date,
  options?: { includeSeasonality?: boolean; includeTrend?: boolean },
): ForecastPoint[] | null => {
  if (values.length < PERIOD * 2) return null;

  const { params, fit } = optimizeHWParams(values, PERIOD);
  const { L, residualStd, valuesLength } = fit;
  let { T, S } = fit;

  // Apply config flags
  if (options?.includeTrend === false) {
    T = 0;
  }
  if (options?.includeSeasonality === false) {
    S = S.map(() => (params.mode === "additive" ? 0 : 1));
  }

  return Array.from({ length: horizonDays }, (_, i) => {
    const h = i + 1;
    const futureDate = addDays(lastDate, h);
    const sIdx = (valuesLength + h) % PERIOD;

    const predicted =
      params.mode === "additive"
        ? L + h * T + S[sIdx]
        : (L + h * T) * S[sIdx];

    const margin = 1.96 * residualStd * Math.sqrt(h);

    return {
      date: formatISO(futureDate, { representation: "date" }),
      predicted: Number(Math.max(0, predicted).toFixed(2)),
      lower: Number(Math.max(0, predicted - margin).toFixed(2)),
      upper: Number((predicted + margin).toFixed(2)),
    };
  });
};

/* ─── Baseline rolling forecast (original logic) ─── */

const baselineRollingForecast = (
  historical: CleanDataPoint[],
  horizonDays: number,
  lastDate: Date,
  options?: { includeSeasonality?: boolean; includeTrend?: boolean },
): ForecastPoint[] => {
  const values = historical.map((point) => point.quantity);
  const recentWindow = values.slice(-Math.min(28, values.length));
  const baseDemand = mean(recentWindow);
  const trend = options?.includeTrend === false ? 0 : linearTrendSlope(recentWindow);
  const weekdayFactors = options?.includeSeasonality === false
    ? [1, 1, 1, 1, 1, 1, 1]
    : buildWeekdayFactors(historical);
  const volatility = baseDemand === 0 ? 0.2 : Math.min(0.45, standardDeviation(recentWindow) / baseDemand);

  return Array.from({ length: horizonDays }, (_, index) => {
    const futureDate = addDays(lastDate, index + 1);
    const weekday = futureDate.getDay();
    const trendBoost = trend * (index + 1);
    const rawPrediction = Math.max(0, (baseDemand + trendBoost) * weekdayFactors[weekday]);

    const lower = Math.max(0, rawPrediction * (1 - volatility * 1.2));
    const upper = rawPrediction * (1 + volatility * 1.4);

    return {
      date: formatISO(futureDate, { representation: "date" }),
      predicted: Number(rawPrediction.toFixed(2)),
      lower: Number(lower.toFixed(2)),
      upper: Number(upper.toFixed(2)),
    };
  });
};

/* ─── Ensemble: average of baseline + Holt-Winters ─── */

export type ForecastOptions = {
  includeSeasonality?: boolean;
  includeTrend?: boolean;
};

export const createForecast = (
  historical: CleanDataPoint[],
  horizonDays: number,
  options?: ForecastOptions,
): ForecastPoint[] => {
  if (!historical.length || horizonDays < 1) return [];

  const lastDate = new Date(historical[historical.length - 1].date);
  const baseline = baselineRollingForecast(historical, horizonDays, lastDate, options);
  const values = historical.map((point) => point.quantity);
  const hw = holtWintersForecast(values, horizonDays, lastDate, options);

  if (!hw) return baseline;

  return baseline.map((bp, i) => ({
    date: bp.date,
    predicted: Number(((bp.predicted + hw[i].predicted) / 2).toFixed(2)),
    lower: Number(Math.min(bp.lower, hw[i].lower).toFixed(2)),
    upper: Number(Math.max(bp.upper, hw[i].upper).toFixed(2)),
  }));
};

const countAnomalies = (historical: CleanDataPoint[]): number => {
  const values = historical.map((point) => point.quantity);
  const avg = mean(values);
  const std = standardDeviation(values);

  if (std === 0) return 0;

  return values.filter((value) => Math.abs((value - avg) / std) > 2.5).length;
};

export const createInsights = (
  historical: CleanDataPoint[],
  forecast: ForecastPoint[],
  stockOnHand: number | null,
): Insight[] => {
  if (!historical.length) return [];

  const recent = historical.slice(-Math.min(30, historical.length)).map((point) => point.quantity);
  const slope = linearTrendSlope(recent);
  const avg = mean(recent);
  const cv = avg === 0 ? 0 : standardDeviation(recent) / avg;
  const anomalies = countAnomalies(historical);

  // Normalized threshold: 2% daily change relative to mean
  const normalizedSlope = avg === 0 ? 0 : slope / avg;
  const trendText = normalizedSlope > 0.02 ? "Rising" : normalizedSlope < -0.02 ? "Declining" : "Stable";
  const volatilityText = cv > 0.45 ? "High" : cv > 0.25 ? "Medium" : "Low";

  const forecastTotal = forecast.reduce((sum, point) => sum + point.predicted, 0);
  const forecastAvg = forecast.length ? forecastTotal / forecast.length : 0;

  const insights: Insight[] = [
    {
      label: "Demand Trend",
      value: trendText,
      detail: `Recent slope is ${slope.toFixed(2)} units/day from the last ${recent.length} days.`,
    },
    {
      label: "Volatility",
      value: volatilityText,
      detail: `Coefficient of variation is ${(cv * 100).toFixed(1)}%.`,
    },
    {
      label: "Anomaly Days",
      value: String(anomalies),
      detail: "Detected as values above 2.5 standard deviations from the baseline.",
    },
    {
      label: "30-Day Projection",
      value: `${forecastTotal.toFixed(0)} units`,
      detail: `Average projected demand is ${forecastAvg.toFixed(1)} units/day.`,
    },
  ];

  if (stockOnHand !== null && forecastAvg > 0) {
    const coverageDays = stockOnHand / forecastAvg;
    insights.push({
      label: "Estimated Stock Cover",
      value: `${coverageDays.toFixed(1)} days`,
      detail:
        coverageDays < 14
          ? "Stockout risk is elevated under current demand conditions."
          : "Current inventory appears sufficient for near-term demand.",
    });
  }

  return insights;
};
