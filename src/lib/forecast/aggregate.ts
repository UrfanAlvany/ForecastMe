import { startOfISOWeek, format } from "date-fns";

import type { CleanDataPoint } from "@/lib/forecast/types";
import type { ForecastGranularity } from "@/lib/workspace/types";

/**
 * Group daily data by ISO week (Mon-Sun), sum quantities.
 * Key = Monday date of each week.
 */
export function aggregateWeekly(daily: CleanDataPoint[]): CleanDataPoint[] {
  const buckets = new Map<string, number>();

  for (const point of daily) {
    const monday = format(startOfISOWeek(new Date(point.date)), "yyyy-MM-dd");
    buckets.set(monday, (buckets.get(monday) ?? 0) + point.quantity);
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, quantity]) => ({ date, quantity }));
}

/**
 * Group daily data by month (YYYY-MM), sum quantities.
 * Key = 1st of each month.
 */
export function aggregateMonthly(daily: CleanDataPoint[]): CleanDataPoint[] {
  const buckets = new Map<string, number>();

  for (const point of daily) {
    const key = point.date.slice(0, 7) + "-01"; // YYYY-MM-01
    buckets.set(key, (buckets.get(key) ?? 0) + point.quantity);
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, quantity]) => ({ date, quantity }));
}

/**
 * Dispatcher: aggregate daily data to the requested granularity.
 * Returns daily data unchanged for "daily".
 */
export function aggregateByGranularity(
  daily: CleanDataPoint[],
  granularity: ForecastGranularity,
): CleanDataPoint[] {
  switch (granularity) {
    case "weekly":
      return aggregateWeekly(daily);
    case "monthly":
      return aggregateMonthly(daily);
    default:
      return daily;
  }
}

/**
 * Minimum data points required for reliable forecasting per granularity.
 */
export function minDataPointsForGranularity(granularity: ForecastGranularity): number {
  switch (granularity) {
    case "weekly":
      return 8;
    case "monthly":
      return 4;
    default:
      return 14;
  }
}
