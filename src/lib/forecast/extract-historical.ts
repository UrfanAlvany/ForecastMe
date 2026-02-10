import type { CleanDataPoint, ColumnMapping, ParsedRow } from "@/lib/forecast/types";
import { toDateKey, toNumber } from "@/lib/forecast/parsers";

export type ExtractionStats = {
  totalRows: number;
  matchedItem: number;
  skippedDate: number;
  skippedQty: number;
  skippedNegative: number;
  usedRows: number;
};

export function extractHistoricalForItem(
  rows: ParsedRow[],
  headers: string[],
  mapping: ColumnMapping,
  targetItem: string,
): { historical: CleanDataPoint[]; stockOnHand: number | null; processedRows: number; stats: ExtractionStats } {
  const dateCol = mapping.date.sourceColumn;
  const qtyCol = mapping.quantity.sourceColumn;
  const itemCol = mapping.itemId.sourceColumn;
  const stockCol = mapping.stock.sourceColumn;

  const stats: ExtractionStats = {
    totalRows: rows.length,
    matchedItem: 0,
    skippedDate: 0,
    skippedQty: 0,
    skippedNegative: 0,
    usedRows: 0,
  };

  if (!dateCol || !qtyCol) {
    return { historical: [], stockOnHand: null, processedRows: 0, stats };
  }

  const aggregated = new Map<string, number>();
  let processedRows = 0;
  let latestStock: { date: Date; stock: number } | null = null;

  for (const row of rows) {
    // Filter to target item
    if (itemCol) {
      const item = String(row[itemCol] ?? "unknown").trim() || "unknown";
      if (item !== targetItem) continue;
    }

    stats.matchedItem += 1;

    const date = toDateKey(row[dateCol]);
    if (!date) {
      stats.skippedDate += 1;
      continue;
    }

    const qty = toNumber(row[qtyCol]);
    if (qty === null) {
      stats.skippedQty += 1;
      continue;
    }

    if (qty < 0) {
      stats.skippedNegative += 1;
      continue;
    }

    stats.usedRows += 1;
    processedRows += 1;
    aggregated.set(date, (aggregated.get(date) ?? 0) + qty);

    if (stockCol) {
      const stock = toNumber(row[stockCol]);
      if (stock !== null) {
        const parsedDate = new Date(date);
        if (!latestStock || parsedDate > latestStock.date) {
          latestStock = { date: parsedDate, stock };
        }
      }
    }
  }

  const historical = [...aggregated.entries()]
    .map(([date, quantity]) => ({ date, quantity: Number(quantity.toFixed(2)) }))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return {
    historical,
    stockOnHand: latestStock?.stock ?? null,
    processedRows,
    stats,
  };
}
