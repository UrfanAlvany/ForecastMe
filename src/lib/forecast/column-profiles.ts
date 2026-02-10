import { toDateKey, toNumber } from "@/lib/forecast/parsers";
import type { ColumnProfile, ParsedRow } from "@/lib/forecast/types";

const MAX_PROFILE_ROWS = 2_000;

function normalize(value: string | number | null): string {
  if (value === null) {
    return "";
  }
  return String(value).trim();
}

const BINARY_VALUES = new Set(["0", "1", "true", "false", "yes", "no", "y", "n", "on", "off", "active", "inactive"]);

function isBinary(value: string): boolean {
  return BINARY_VALUES.has(value.toLowerCase());
}

export function buildColumnProfiles(headers: string[], rows: ParsedRow[]): ColumnProfile[] {
  const sampleRows = rows.slice(0, MAX_PROFILE_ROWS);

  return headers.map((header) => {
    const normalizedValues = sampleRows.map((row) => normalize(row[header] ?? null));
    const nonNullValues = normalizedValues.filter((v) => v.length > 0);
    const sampleValues = Array.from(new Set(nonNullValues)).slice(0, 5);

    if (sampleRows.length === 0) {
      return {
        column: header,
        nonNullRate: 0,
        numericRate: 0,
        dateRate: 0,
        binaryRate: 0,
        uniqueRate: 0,
        sampleValues,
      };
    }

    const nonNullRate = nonNullValues.length / sampleRows.length;
    const numericRate = nonNullValues.length
      ? nonNullValues.filter((v) => toNumber(v) !== null).length / nonNullValues.length
      : 0;
    const dateRate = nonNullValues.length
      ? nonNullValues.filter((v) => toDateKey(v) !== null).length / nonNullValues.length
      : 0;
    const binaryRate = nonNullValues.length
      ? nonNullValues.filter((v) => isBinary(v)).length / nonNullValues.length
      : 0;
    const uniqueRate = nonNullValues.length ? new Set(nonNullValues).size / nonNullValues.length : 0;

    return {
      column: header,
      nonNullRate: Number(nonNullRate.toFixed(3)),
      numericRate: Number(numericRate.toFixed(3)),
      dateRate: Number(dateRate.toFixed(3)),
      binaryRate: Number(binaryRate.toFixed(3)),
      uniqueRate: Number(uniqueRate.toFixed(3)),
      sampleValues,
    };
  });
}

export function selectRepresentativeRows(rows: ParsedRow[], limit = 24): Record<string, unknown>[] {
  if (rows.length <= limit) {
    return rows as Record<string, unknown>[];
  }

  const third = Math.max(1, Math.floor(limit / 3));
  const start = rows.slice(0, third);
  const middleStart = Math.max(0, Math.floor(rows.length / 2) - Math.floor(third / 2));
  const middle = rows.slice(middleStart, middleStart + third);
  const end = rows.slice(-third);

  const combined = [...start, ...middle, ...end];

  return combined.slice(0, limit) as Record<string, unknown>[];
}
