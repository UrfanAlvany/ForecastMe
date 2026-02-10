import { toDateKey, toNumber } from "@/lib/forecast/parsers";
import type { CanonicalColumn, ColumnMapping, ParsedRow } from "@/lib/forecast/types";

const NAME_SYNONYMS: Record<CanonicalColumn, string[]> = {
  date: ["date", "day", "timestamp", "order_date", "sold_at", "time", "created", "purchased", "ordered_at"],
  itemId: ["item", "sku", "product", "product_id", "item_id", "variant", "asin", "item_name", "product_name"],
  quantity: ["qty", "quantity", "units", "demand", "sold", "sales", "order_qty", "count", "cnt", "num"],
  price: ["price", "unit_price", "sell_price", "amount", "revenue_per_unit", "cost"],
  promo: ["promo", "promotion", "discount", "campaign", "is_promo"],
  stock: ["stock", "inventory", "on_hand", "available", "soh"],
};

const REQUIRED_COLUMNS: CanonicalColumn[] = ["date", "itemId", "quantity"];

// Optional columns (price, promo, stock) must have a header keyword match to map.
// Without this, any leftover numeric column (like settlement-id) gets falsely grabbed.
const OPTIONAL_COLUMNS: Set<CanonicalColumn> = new Set(["price", "promo", "stock"]);

/**
 * Match a keyword against a normalized header using word boundaries.
 *
 * "lineitem_sku"  + "sku"  → true  ("_sku" at word boundary)
 * "lineitem_sku"  + "item" → false ("item" buried inside "lineitem")
 * "created_at"    + "created" → true ("created_" at start boundary)
 * "item"          + "item" → true  (exact match)
 */
const matchesAtBoundary = (normalized: string, keyword: string): boolean => {
  if (normalized === keyword) return true;

  // Keyword must appear at a word boundary: start of string or after "_",
  // and end at a word boundary: end of string or before "_".
  const pattern = new RegExp(`(^|_)${keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|_)`);
  return pattern.test(normalized);
};

const inferTypeScore = (
  column: string,
  rows: ParsedRow[],
  canonical: CanonicalColumn,
): { score: number; reason: string } => {
  const values = rows
    .map((row) => row[column])
    .filter((value): value is string | number => value !== null && value !== "");

  if (!values.length) {
    return { score: 0, reason: "No usable values in sample" };
  }

  const asStrings = values.map((value) => String(value).trim());

  const numericRatio =
    asStrings.filter((value) => toNumber(value) !== null).length / asStrings.length;

  const dateRatio =
    asStrings.filter((value) => toDateKey(value) !== null).length / asStrings.length;

  const binaryValues = new Set(["0", "1", "true", "false", "yes", "no", "y", "n", "on", "off", "active", "inactive"]);
  const binaryRatio =
    asStrings.filter((value) => binaryValues.has(value.toLowerCase()))
      .length / asStrings.length;

  if (canonical === "date") {
    return {
      score: dateRatio,
      reason: `Date parse success ${(dateRatio * 100).toFixed(0)}%`,
    };
  }

  if (canonical === "itemId") {
    const uniqueRatio = new Set(asStrings).size / asStrings.length;

    // Prefer non-numeric values — real identifiers (SKUs, ASINs) are strings, not numbers.
    // A column of "3, 7, 1, 5" is quantity data, not item IDs.
    const nonNumericRatio =
      asStrings.filter((v) => toNumber(v) === null).length / asStrings.length;

    // Moderate uniqueness is expected for IDs (many orders for few products).
    const uniqueScore = Math.min(1, uniqueRatio + 0.2);

    // Blend: non-numeric signal is strong for distinguishing IDs from numeric columns.
    const score = uniqueScore * 0.4 + nonNumericRatio * 0.6;

    return {
      score,
      reason: `Identifier: ${(uniqueRatio * 100).toFixed(0)}% unique, ${(nonNumericRatio * 100).toFixed(0)}% non-numeric`,
    };
  }

  if (canonical === "promo") {
    return {
      score: binaryRatio,
      reason: `Binary value confidence ${(binaryRatio * 100).toFixed(0)}%`,
    };
  }

  // quantity, price, stock — prefer numeric columns
  return {
    score: numericRatio,
    reason: `Numeric parse success ${(numericRatio * 100).toFixed(0)}%`,
  };
};

const inferNameScore = (column: string, canonical: CanonicalColumn): { score: number; reason: string } => {
  const normalized = column.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  const synonyms = NAME_SYNONYMS[canonical];

  // Check for word-boundary matches (not naive substring)
  const boundaryHit = synonyms.find((keyword) => matchesAtBoundary(normalized, keyword));
  if (boundaryHit) {
    return {
      score: 1,
      reason: `Header matches "${boundaryHit}"`,
    };
  }

  return { score: 0, reason: "No header keyword match" };
};

const buildDefaultMapping = (): ColumnMapping => {
  return {
    date: { sourceColumn: null, confidence: 0, reason: "Not mapped" },
    itemId: { sourceColumn: null, confidence: 0, reason: "Not mapped" },
    quantity: { sourceColumn: null, confidence: 0, reason: "Not mapped" },
    price: { sourceColumn: null, confidence: 0, reason: "Not mapped" },
    promo: { sourceColumn: null, confidence: 0, reason: "Not mapped" },
    stock: { sourceColumn: null, confidence: 0, reason: "Not mapped" },
  };
};

export const getRequiredColumns = (): CanonicalColumn[] => REQUIRED_COLUMNS;

export const mapColumns = (headers: string[], rows: ParsedRow[]): ColumnMapping => {
  const mapping = buildDefaultMapping();
  const usedColumns = new Set<string>();

  for (const canonical of Object.keys(mapping) as CanonicalColumn[]) {
    let bestCandidate: { header: string; score: number; reason: string } | null = null;

    for (const header of headers) {
      if (usedColumns.has(header)) {
        continue;
      }

      const nameSignal = inferNameScore(header, canonical);
      const typeSignal = inferTypeScore(header, rows, canonical);
      const combinedScore = nameSignal.score * 0.6 + typeSignal.score * 0.4;
      const reason = `${nameSignal.reason}; ${typeSignal.reason}`;

      if (!bestCandidate || combinedScore > bestCandidate.score) {
        bestCandidate = {
          header,
          score: combinedScore,
          reason,
        };
      }
    }

    // Optional columns require a header keyword match — pure type-score fallback
    // causes false mappings (e.g. settlement-id → stock).
    const threshold = 0.25;
    const needsNameMatch = OPTIONAL_COLUMNS.has(canonical);

    if (bestCandidate && bestCandidate.score > threshold) {
      // For optional columns, reject if score came purely from type detection
      // (nameScore=0 gives max combined of 0.4, nameScore>0 gives at least 0.6)
      if (needsNameMatch && bestCandidate.score < 0.55) {
        // No confident name match — skip mapping this optional field
        continue;
      }

      mapping[canonical] = {
        sourceColumn: bestCandidate.header,
        confidence: Number(bestCandidate.score.toFixed(2)),
        reason: bestCandidate.reason,
      };
      usedColumns.add(bestCandidate.header);
    }
  }

  return mapping;
};
