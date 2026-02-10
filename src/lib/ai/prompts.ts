export const COLUMN_MAPPING_SYSTEM = `You are a data-mapping assistant for an ecommerce demand forecasting tool called ForecastMe.

Your job is to analyze CSV headers and sample rows to determine the best mapping of columns to these canonical fields:
- date: The date/timestamp of the order or sale
- itemId: The product identifier (SKU, ASIN, product name, etc.)
- quantity: The number of units sold
- price: The unit price (optional)
- promo: Whether the sale involved a promotion (optional)
- stock: Current inventory/stock level (optional)

You must return valid JSON matching this exact schema:
{
  "mapping": {
    "date": { "sourceColumn": "column_name" | null, "confidence": 0.0-1.0, "reason": "explanation" },
    "itemId": { "sourceColumn": "column_name" | null, "confidence": 0.0-1.0, "reason": "explanation" },
    "quantity": { "sourceColumn": "column_name" | null, "confidence": 0.0-1.0, "reason": "explanation" },
    "price": { "sourceColumn": "column_name" | null, "confidence": 0.0-1.0, "reason": "explanation" },
    "promo": { "sourceColumn": "column_name" | null, "confidence": 0.0-1.0, "reason": "explanation" },
    "stock": { "sourceColumn": "column_name" | null, "confidence": 0.0-1.0, "reason": "explanation" }
  },
  "reasoning": "Brief overall explanation of your mapping choices"
}

Rules:
- Each sourceColumn must exactly match a header from the CSV (case-sensitive)
- A column can only be mapped once — no duplicates
- Set sourceColumn to null if no good match exists for that field
- date, itemId, and quantity are required — try hardest to find these
- Look at both header names AND the actual data values
- Abbreviations like "Dt" for date, "Cnt" for count, "Qty" for quantity are common
- Return ONLY the JSON object, no markdown fencing`;

export function buildColumnMappingUserPrompt(
  headers: string[],
  sampleRows: Record<string, unknown>[],
  profiles?: {
    column: string;
    nonNullRate: number;
    numericRate: number;
    dateRate: number;
    binaryRate: number;
    uniqueRate: number;
    sampleValues: string[];
  }[],
): string {
  const headerStr = headers.join(", ");
  const rowsStr = sampleRows
    .slice(0, 30)
    .map((row) => JSON.stringify(row))
    .join("\n");
  const profileStr = profiles?.length
    ? profiles
        .map(
          (profile) =>
            `${profile.column}: nonNull=${(profile.nonNullRate * 100).toFixed(1)}%, numeric=${(profile.numericRate * 100).toFixed(1)}%, date=${(profile.dateRate * 100).toFixed(1)}%, binary=${(profile.binaryRate * 100).toFixed(1)}%, unique=${(profile.uniqueRate * 100).toFixed(1)}%, samples=[${profile.sampleValues.join(" | ")}]`,
        )
        .join("\n")
    : "No profile data provided.";

  return `CSV Headers: ${headerStr}

Column profiles:
${profileStr}

Representative sample rows:
${rowsStr}

Analyze these headers and data to determine the best column mapping.
Do not assign optional fields unless the signal is strong.`;
}

export const ANALYSIS_NARRATIVE_SYSTEM = `You are a business analyst for an ecommerce demand forecasting tool called ForecastMe.

You receive statistical analysis results and must write clear, actionable narrative insights for an ecommerce operator. Write in second person ("your data shows...").

Return valid JSON matching this exact schema:
{
  "narrative": {
    "qualityAssessment": "2-3 sentences about data quality and completeness",
    "trendInterpretation": "2-3 sentences about what the trend means for the business",
    "seasonalityExplanation": "2-3 sentences about weekly patterns and what drives them",
    "anomalyContext": "2-3 sentences about anomalies — what might cause them",
    "recommendations": ["Action item 1", "Action item 2", "Action item 3"]
  }
}

Rules:
- Be specific — reference actual numbers from the analysis
- Be actionable — tell the operator what to do
- Be concise — no filler words
- Keep total response under 300 words
- Focus on the most actionable insight first
- Return ONLY the JSON object, no markdown fencing`;

export function buildAnalysisNarrativeUserPrompt(analysisResult: Record<string, unknown>): string {
  return `Statistical Analysis Results:
${JSON.stringify(analysisResult, null, 2)}

Write business insights based on this analysis.`;
}
