/**
 * Generate a synthetic but realistic M5-style daily demand CSV.
 *
 * Output: benchmarks/m5/m5_sample.csv
 * ~1000 days of daily demand for FOODS_3_090 (2022-01-01 → 2024-09-30)
 *
 * Patterns baked in:
 *   - Base demand ~15 units/day
 *   - Weekly seasonality (weekday > weekend)
 *   - Monthly seasonality (month-of-year effect)
 *   - Slight upward trend (+0.003/day)
 *   - Holiday spikes (Thanksgiving, Christmas, July 4th, etc.)
 *   - Random Gaussian noise
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const ITEM_ID = "FOODS_3_090";
const START = new Date("2022-01-01");
const END = new Date("2024-09-30");
const BASE_DEMAND = 15;
const TREND_PER_DAY = 0.003;

// Seeded PRNG (simple mulberry32)
function mulberry32(seed: number) {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(42);

// Box-Muller for Gaussian noise
function gaussianNoise(mean: number, stddev: number): number {
  const u1 = rand();
  const u2 = rand();
  return mean + stddev * Math.sqrt(-2 * Math.log(u1 || 1e-10)) * Math.cos(2 * Math.PI * u2);
}

// Day-of-week multiplier (0=Sunday … 6=Saturday)
const DOW_FACTOR: Record<number, number> = {
  0: 0.75, // Sunday
  1: 1.05, // Monday
  2: 1.02, // Tuesday
  3: 1.0,  // Wednesday
  4: 1.08, // Thursday
  5: 1.15, // Friday
  6: 0.85, // Saturday
};

// Month-of-year seasonality (0=Jan … 11=Dec)
const MONTH_FACTOR: Record<number, number> = {
  0: 0.90,  // Jan — post-holiday dip
  1: 0.88,  // Feb
  2: 0.95,  // Mar
  3: 1.00,  // Apr
  4: 1.02,  // May
  5: 1.05,  // Jun
  6: 1.08,  // Jul — summer peak
  7: 1.06,  // Aug
  8: 1.00,  // Sep
  9: 1.05,  // Oct — pre-holiday ramp
  10: 1.15, // Nov — Thanksgiving
  11: 1.25, // Dec — Christmas
};

// Holiday spikes: [month (1-based), day] → multiplier
const HOLIDAYS: [number, number, number][] = [
  [1, 1, 1.3],    // New Year's Day
  [2, 14, 1.2],   // Valentine's Day
  [5, 28, 1.3],   // Memorial Day (approx)
  [7, 4, 1.5],    // July 4th
  [9, 4, 1.3],    // Labor Day (approx)
  [10, 31, 1.4],  // Halloween
  [11, 24, 1.6],  // Thanksgiving (approx)
  [11, 25, 1.8],  // Black Friday
  [11, 28, 1.4],  // Cyber Monday (approx)
  [12, 24, 1.7],  // Christmas Eve
  [12, 25, 1.5],  // Christmas Day
  [12, 31, 1.3],  // New Year's Eve
];

function isHoliday(month: number, day: number): number {
  for (const [hMonth, hDay, mult] of HOLIDAYS) {
    // Allow ±1 day tolerance for floating holidays
    if (month === hMonth && Math.abs(day - hDay) <= 1) {
      return mult;
    }
  }
  return 1.0;
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function formatDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function main() {
  const lines: string[] = ["date,item_id,quantity"];
  const current = new Date(START);
  let dayIndex = 0;

  while (current <= END) {
    const dow = current.getDay();
    const month = current.getMonth();
    const dayOfMonth = current.getDate();

    const trend = BASE_DEMAND + TREND_PER_DAY * dayIndex;
    const dowEffect = DOW_FACTOR[dow] ?? 1.0;
    const monthEffect = MONTH_FACTOR[month] ?? 1.0;
    const holidayEffect = isHoliday(month + 1, dayOfMonth);
    const noise = gaussianNoise(0, 2.5);

    const rawDemand = trend * dowEffect * monthEffect * holidayEffect + noise;
    const quantity = Math.max(0, Math.round(rawDemand));

    lines.push(`${formatDate(current)},${ITEM_ID},${quantity}`);

    current.setDate(current.getDate() + 1);
    dayIndex++;
  }

  const outPath = resolve("benchmarks/m5/m5_sample.csv");
  mkdirSync(resolve("benchmarks/m5"), { recursive: true });
  writeFileSync(outPath, lines.join("\n") + "\n", "utf8");

  console.log(`Generated ${dayIndex} rows → ${outPath}`);
}

main();
