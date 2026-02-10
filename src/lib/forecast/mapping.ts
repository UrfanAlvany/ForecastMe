import { z } from "zod/v4";

import { getRequiredColumns } from "@/lib/forecast/column-mapper";
import type { CanonicalColumn, ColumnMapping } from "@/lib/forecast/types";

const mappingItemSchema = z.object({
  sourceColumn: z.union([z.string().min(1), z.null()]),
  confidence: z.number().min(0).max(1),
  reason: z.string().min(1),
});

export const mappingSchema = z.object({
  date: mappingItemSchema,
  itemId: mappingItemSchema,
  quantity: mappingItemSchema,
  price: mappingItemSchema,
  promo: mappingItemSchema,
  stock: mappingItemSchema,
});

export function validateMapping(mapping: ColumnMapping, headers: string[]): { ok: true } | { ok: false; error: string } {
  const required = getRequiredColumns();

  for (const field of required) {
    if (!mapping[field].sourceColumn) {
      return { ok: false, error: `Required field \"${field}\" is not mapped.` };
    }
  }

  const used = new Set<string>();
  for (const canonical of Object.keys(mapping) as CanonicalColumn[]) {
    const source = mapping[canonical].sourceColumn;
    if (!source) {
      continue;
    }

    if (!headers.includes(source)) {
      return { ok: false, error: `Mapped column \"${source}\" for \"${canonical}\" does not exist in headers.` };
    }

    if (used.has(source)) {
      return { ok: false, error: `Column \"${source}\" is assigned more than once.` };
    }

    used.add(source);
  }

  return { ok: true };
}
