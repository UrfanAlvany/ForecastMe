export type CanonicalColumn =
  | "date"
  | "itemId"
  | "quantity"
  | "price"
  | "promo"
  | "stock";

export type ForecastModelType = "baseline" | "lightgbm" | "catboost";

export type ColumnMappingItem = {
  sourceColumn: string | null;
  confidence: number;
  reason: string;
};

export type ColumnMapping = Record<CanonicalColumn, ColumnMappingItem>;

export type ParsedRow = Record<string, string | number | null>;

export type ColumnProfile = {
  column: string;
  nonNullRate: number;
  numericRate: number;
  dateRate: number;
  binaryRate: number;
  uniqueRate: number;
  sampleValues: string[];
};

export type CleanDataPoint = {
  date: string;
  quantity: number;
};

export type ForecastPoint = {
  date: string;
  predicted: number;
  lower: number;
  upper: number;
};

export type Insight = {
  label: string;
  value: string;
  detail: string;
};
