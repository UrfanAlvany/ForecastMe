import type { CleanDataPoint, ColumnMapping, ParsedRow } from "@/lib/forecast/types";
import type {
  AnomalyPoint,
  DataQualityResult,
  DistributionResult,
  ItemBreakdown,
  MonthlySeasonalityResult,
  SeasonalityResult,
  TrendResult,
} from "@/lib/workspace/types";
import { linearTrendSlope, mean, median, percentile, standardDeviation } from "@/lib/forecast/stats";
import { toDateKey, toNumber } from "@/lib/forecast/parsers";

/* ═══ Data Quality ═══ */

export function computeDataQuality(
  rows: ParsedRow[],
  mapping: ColumnMapping,
): DataQualityResult {
  const dateCol = mapping.date.sourceColumn;
  const qtyCol = mapping.quantity.sourceColumn;

  let missingDates = 0;
  let negativesRemoved = 0;
  const validDates = new Set<string>();
  const dateOccurrences = new Map<string, number>();

  for (const row of rows) {
    const date = dateCol ? toDateKey(row[dateCol]) : null;
    if (!date) {
      missingDates++;
      continue;
    }
    validDates.add(date);
    dateOccurrences.set(date, (dateOccurrences.get(date) ?? 0) + 1);

    if (qtyCol) {
      const qty = toNumber(row[qtyCol]);
      if (qty !== null && qty < 0) negativesRemoved++;
    }
  }

  // Find date gaps
  const sortedDates = [...validDates].sort();
  const dateGaps: { from: string; to: string; days: number }[] = [];
  for (let i = 1; i < sortedDates.length; i++) {
    const prev = new Date(sortedDates[i - 1]);
    const curr = new Date(sortedDates[i]);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays > 1) {
      dateGaps.push({
        from: sortedDates[i - 1],
        to: sortedDates[i],
        days: diffDays - 1,
      });
    }
  }

  // Duplicate dates (more than one row per date)
  const duplicateDates = [...dateOccurrences.values()].filter((c) => c > 1).length;

  // Quality score: 100 = perfect, penalties for issues
  let qualityScore = 100;
  const missingPct = rows.length > 0 ? missingDates / rows.length : 0;
  qualityScore -= Math.min(30, Math.round(missingPct * 100));
  qualityScore -= Math.min(20, dateGaps.length * 2);
  qualityScore -= Math.min(15, Math.round((negativesRemoved / Math.max(1, rows.length)) * 100));
  qualityScore = Math.max(0, qualityScore);

  return {
    totalRows: rows.length,
    missingDates,
    dateGaps: dateGaps.slice(0, 20),
    negativesRemoved,
    duplicateDates,
    qualityScore,
  };
}

/* ═══ Distribution ═══ */

export function computeDistribution(points: CleanDataPoint[]): DistributionResult {
  const values = points.map((p) => p.quantity);
  const sorted = [...values].sort((a, b) => a - b);

  const min = sorted[0] ?? 0;
  const max = sorted[sorted.length - 1] ?? 0;
  const avg = mean(values);
  const med = median(sorted);
  const p25 = percentile(sorted, 25);
  const p75 = percentile(sorted, 75);
  const std = standardDeviation(values);

  // Build histogram (10 buckets)
  const bucketCount = Math.min(10, Math.max(3, Math.ceil(Math.sqrt(values.length))));
  const range = max - min || 1;
  const bucketSize = range / bucketCount;

  const buckets = Array.from({ length: bucketCount }, (_, i) => {
    const low = min + i * bucketSize;
    const high = low + bucketSize;
    return {
      bucket: `${Math.round(low)}-${Math.round(high)}`,
      count: 0,
    };
  });

  for (const v of values) {
    const idx = Math.min(bucketCount - 1, Math.floor((v - min) / bucketSize));
    buckets[idx].count++;
  }

  // Daily volume (the raw time series)
  const dailyVolume = points.map((p) => ({ date: p.date, quantity: p.quantity }));

  return {
    histogram: buckets,
    dailyVolume,
    min: Number(min.toFixed(2)),
    max: Number(max.toFixed(2)),
    mean: Number(avg.toFixed(2)),
    median: Number(med.toFixed(2)),
    p25: Number(p25.toFixed(2)),
    p75: Number(p75.toFixed(2)),
    std: Number(std.toFixed(2)),
  };
}

/* ═══ Anomaly Detection ═══ */

export function detectAnomalies(points: CleanDataPoint[]): AnomalyPoint[] {
  const values = points.map((p) => p.quantity);
  const avg = mean(values);
  const std = standardDeviation(values);

  if (std === 0) return [];

  return points
    .map((p) => ({
      date: p.date,
      quantity: p.quantity,
      zScore: Number(((p.quantity - avg) / std).toFixed(2)),
    }))
    .filter((a) => Math.abs(a.zScore) > 2.5);
}

/* ═══ Item Breakdown (with ABC Classification) ═══ */

export function computeItemBreakdown(
  rows: ParsedRow[],
  mapping: ColumnMapping,
): ItemBreakdown[] {
  const itemCol = mapping.itemId.sourceColumn;
  const qtyCol = mapping.quantity.sourceColumn;

  if (!itemCol || !qtyCol) return [];

  const totals = new Map<string, number>();
  for (const row of rows) {
    const item = String(row[itemCol] ?? "unknown").trim() || "unknown";
    const qty = toNumber(row[qtyCol]) ?? 0;
    if (qty > 0) {
      totals.set(item, (totals.get(item) ?? 0) + qty);
    }
  }

  const grandTotal = [...totals.values()].reduce((s, v) => s + v, 0);

  const sorted = [...totals.entries()]
    .map(([itemId, totalQty]) => ({
      itemId,
      totalQty: Number(totalQty.toFixed(2)),
      percentage: grandTotal > 0 ? Number(((totalQty / grandTotal) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.totalQty - a.totalQty);

  // Compute cumulative % and ABC class
  let cumulative = 0;
  return sorted.map((item) => {
    cumulative += item.percentage;
    const abcClass: "A" | "B" | "C" =
      cumulative <= 80 ? "A" : cumulative <= 95 ? "B" : "C";
    return {
      ...item,
      cumulativePercentage: Number(cumulative.toFixed(1)),
      abcClass,
    };
  });
}

/* ═══ Trend ═══ */

export function computeTrend(points: CleanDataPoint[]): TrendResult {
  const values = points.map((p) => p.quantity);
  const slope = linearTrendSlope(values);
  const avg = mean(values);

  // Normalized threshold: 2% daily change relative to mean
  const normalizedSlope = avg === 0 ? 0 : slope / avg;
  const direction = normalizedSlope > 0.02 ? "Rising" : normalizedSlope < -0.02 ? "Falling" : "Stable";

  // R-squared for confidence
  const xMean = (values.length - 1) / 2;
  const yMean = avg;
  let ssTot = 0;
  let ssRes = 0;
  values.forEach((v, i) => {
    const predicted = yMean + slope * (i - xMean);
    ssTot += (v - yMean) ** 2;
    ssRes += (v - predicted) ** 2;
  });
  const rSquared = ssTot === 0 ? 0 : Number(Math.max(0, 1 - ssRes / ssTot).toFixed(4));
  const confidence: "high" | "medium" | "low" =
    rSquared >= 0.5 ? "high" : rSquared >= 0.2 ? "medium" : "low";

  // Build trend line
  const trendLine = points.map((p, i) => ({
    date: p.date,
    value: Number((yMean + slope * (i - xMean)).toFixed(2)),
  }));

  return { slope: Number(slope.toFixed(4)), direction, trendLine, rSquared, confidence };
}

/* ═══ Weekday Seasonality ═══ */

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function computeSeasonality(points: CleanDataPoint[]): SeasonalityResult {
  const grouped: number[][] = [[], [], [], [], [], [], []];

  for (const p of points) {
    const weekday = new Date(p.date).getDay();
    grouped[weekday].push(p.quantity);
  }

  const globalMean = mean(points.map((p) => p.quantity));
  if (globalMean === 0) {
    return {
      factors: DAY_NAMES.map((day) => ({ day, factor: 1 })),
      strongestDay: "N/A",
      weakestDay: "N/A",
      strength: 0,
      confidence: "low" as const,
    };
  }

  const factors = grouped.map((values, i) => ({
    day: DAY_NAMES[i],
    factor: values.length
      ? Number(Math.min(1.6, Math.max(0.5, mean(values) / globalMean)).toFixed(3))
      : 1,
  }));

  const sorted = [...factors].sort((a, b) => b.factor - a.factor);
  const strongestDay = sorted[0]?.day ?? "N/A";
  const weakestDay = sorted[sorted.length - 1]?.day ?? "N/A";

  // Strength: variance of factors (higher = more seasonal)
  const factorValues = factors.map((f) => f.factor);
  const factorStd = standardDeviation(factorValues);
  const strength = Number(factorStd.toFixed(4));

  // Confidence based on data volume and factor spread
  const minSamplesPerDay = Math.min(...grouped.map((g) => g.length));
  const confidence: "high" | "medium" | "low" =
    minSamplesPerDay >= 4 && strength > 0.1
      ? "high"
      : minSamplesPerDay >= 2 && strength > 0.05
        ? "medium"
        : "low";

  return { factors, strongestDay, weakestDay, strength, confidence };
}

/* ═══ Monthly Seasonality ═══ */

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function computeMonthlySeasonality(points: CleanDataPoint[]): MonthlySeasonalityResult {
  const grouped: number[][] = Array.from({ length: 12 }, () => []);

  for (const p of points) {
    const month = new Date(p.date).getMonth();
    grouped[month].push(p.quantity);
  }

  const globalMean = mean(points.map((p) => p.quantity));
  if (globalMean === 0) {
    return {
      factors: MONTH_NAMES.map((month) => ({ month, factor: 1, sampleSize: 0 })),
    };
  }

  const factors = grouped.map((values, i) => ({
    month: MONTH_NAMES[i],
    factor: values.length
      ? Number((mean(values) / globalMean).toFixed(3))
      : 1,
    sampleSize: values.length,
  }));

  return { factors };
}

/* ═══ Full Analysis Pipeline ═══ */

export function runAnalysis(
  rows: ParsedRow[],
  headers: string[],
  mapping: ColumnMapping,
): {
  dataQuality: DataQualityResult;
  distribution: DistributionResult;
  trend: TrendResult;
  seasonality: SeasonalityResult;
  anomalies: AnomalyPoint[];
  itemBreakdown: ItemBreakdown[];
  monthlySeasonality: MonthlySeasonalityResult;
} {
  const dataQuality = computeDataQuality(rows, mapping);
  const itemBreakdown = computeItemBreakdown(rows, mapping);

  // Get cleaned data for the top item
  const dateCol = mapping.date.sourceColumn;
  const qtyCol = mapping.quantity.sourceColumn;
  const itemCol = mapping.itemId.sourceColumn;

  const topItem = itemBreakdown[0]?.itemId;

  // Aggregate daily for the top item (or all items if single-item dataset)
  const aggregated = new Map<string, number>();
  for (const row of rows) {
    if (itemCol && topItem) {
      const item = String(row[itemCol] ?? "unknown").trim() || "unknown";
      if (item !== topItem) continue;
    }
    const date = dateCol ? toDateKey(row[dateCol]) : null;
    const qty = qtyCol ? toNumber(row[qtyCol]) : null;
    if (!date || qty === null || qty < 0) continue;
    aggregated.set(date, (aggregated.get(date) ?? 0) + qty);
  }

  const cleanedPoints: CleanDataPoint[] = [...aggregated.entries()]
    .map(([date, quantity]) => ({ date, quantity: Number(quantity.toFixed(2)) }))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const distribution = computeDistribution(cleanedPoints);
  const trend = computeTrend(cleanedPoints);
  const seasonality = computeSeasonality(cleanedPoints);
  const anomalies = detectAnomalies(cleanedPoints);
  const monthlySeasonality = computeMonthlySeasonality(cleanedPoints);

  return { dataQuality, distribution, trend, seasonality, anomalies, itemBreakdown, monthlySeasonality };
}
