import type { ColumnMapping, ParsedRow } from "@/lib/forecast/types";
import { toNumber } from "@/lib/forecast/parsers";

export function deriveAvailableItems(rows: ParsedRow[], mapping: ColumnMapping): { itemId: string; totalQty: number }[] {
  const itemCol = mapping.itemId.sourceColumn;
  const qtyCol = mapping.quantity.sourceColumn;

  if (!itemCol || !qtyCol) {
    return [];
  }

  const totals = new Map<string, number>();

  for (const row of rows) {
    const item = String(row[itemCol] ?? "unknown").trim() || "unknown";
    const qty = toNumber(row[qtyCol]) ?? 0;

    if (qty > 0) {
      totals.set(item, (totals.get(item) ?? 0) + qty);
    }
  }

  return [...totals.entries()]
    .map(([itemId, totalQty]) => ({ itemId, totalQty: Number(totalQty.toFixed(2)) }))
    .sort((a, b) => b.totalQty - a.totalQty);
}

export function deriveDateRange(
  rows: ParsedRow[],
  mapping: ColumnMapping,
): { min: string; max: string } | null {
  const dateCol = mapping.date.sourceColumn;
  if (!dateCol) {
    return null;
  }

  const dates: string[] = [];
  for (const row of rows) {
    const raw = row[dateCol];
    if (raw === null || raw === "") {
      continue;
    }

    const parsed = new Date(String(raw));
    if (!Number.isNaN(parsed.getTime())) {
      dates.push(parsed.toISOString().slice(0, 10));
    }
  }

  if (dates.length === 0) {
    return null;
  }

  dates.sort();
  return { min: dates[0], max: dates[dates.length - 1] };
}
