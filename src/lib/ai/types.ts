import type { ColumnMapping } from "@/lib/forecast/types";

export type AIColumnMappingResult = {
  mapping: ColumnMapping;
  reasoning: string;
};

export type AINarrative = {
  qualityAssessment: string;
  trendInterpretation: string;
  seasonalityExplanation: string;
  anomalyContext: string;
  recommendations: string[];
};

export type AIAvailabilityResponse = {
  available: boolean;
};
