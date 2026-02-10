import { z } from "zod/v4";

const columnMappingItemSchema = z.object({
  sourceColumn: z.union([z.string(), z.null()]),
  confidence: z.number().min(0).max(1),
  reason: z.string(),
});

export const aiColumnMappingResponseSchema = z.object({
  mapping: z.object({
    date: columnMappingItemSchema,
    itemId: columnMappingItemSchema,
    quantity: columnMappingItemSchema,
    price: columnMappingItemSchema,
    promo: columnMappingItemSchema,
    stock: columnMappingItemSchema,
  }),
  reasoning: z.string(),
});

export const aiNarrativeResponseSchema = z.object({
  narrative: z.object({
    qualityAssessment: z.string(),
    trendInterpretation: z.string(),
    seasonalityExplanation: z.string(),
    anomalyContext: z.string(),
    recommendations: z.array(z.string()),
  }),
});
