import type {
  CleanDataPoint,
  ColumnMapping,
  ColumnProfile,
  ForecastModelType,
  ForecastPoint,
  Insight,
  ParsedRow,
} from "@/lib/forecast/types";

/* ═══ Step Navigation ═══ */

export type WorkspaceStep = "upload" | "mapping" | "analysis" | "configure" | "forecast";

export const STEP_ORDER: WorkspaceStep[] = ["upload", "mapping", "analysis", "configure", "forecast"];

export const STEP_META: Record<WorkspaceStep, { num: string; label: string }> = {
  upload: { num: "01", label: "Upload" },
  mapping: { num: "02", label: "Mapping" },
  analysis: { num: "03", label: "Analysis" },
  configure: { num: "04", label: "Configure" },
  forecast: { num: "05", label: "Results" },
};

/* ═══ Parsed Dataset (from parse-only API) ═══ */

export type ParsedDataset = {
  sessionId: string;
  headers: string[];
  sampleRows: ParsedRow[];
  mapping: ColumnMapping;
  profiles: ColumnProfile[];
  availableItems: { itemId: string; totalQty: number }[];
  dateRange: { min: string; max: string } | null;
  rowCount: number;
};

/* ═══ Forecast Config (user selections in step 3) ═══ */

export type HorizonDays = 7 | 14 | 30 | 60 | 90;

export const FREE_HORIZONS: HorizonDays[] = [7, 14, 30];
export const PRO_HORIZONS: HorizonDays[] = [60, 90];

/* ═══ Forecast Granularity ═══ */

export type ForecastGranularity = "daily" | "weekly" | "monthly";

export type HorizonOption = { value: number; label: string; locked: boolean };

export const HORIZON_OPTIONS: Record<ForecastGranularity, HorizonOption[]> = {
  daily: [
    { value: 7, label: "7d", locked: false },
    { value: 14, label: "14d", locked: false },
    { value: 30, label: "30d", locked: false },
    { value: 60, label: "60d", locked: true },
    { value: 90, label: "90d", locked: true },
  ],
  weekly: [
    { value: 4, label: "4w", locked: false },
    { value: 8, label: "8w", locked: false },
    { value: 12, label: "12w", locked: false },
    { value: 16, label: "16w", locked: true },
    { value: 26, label: "26w", locked: true },
  ],
  monthly: [
    { value: 3, label: "3mo", locked: false },
    { value: 6, label: "6mo", locked: false },
    { value: 9, label: "9mo", locked: true },
    { value: 12, label: "12mo", locked: true },
  ],
};

export const GRANULARITY_META: Record<ForecastGranularity, { label: string; unit: string }> = {
  daily: { label: "Daily", unit: "days" },
  weekly: { label: "Weekly", unit: "weeks" },
  monthly: { label: "Monthly", unit: "months" },
};

export type ForecastConfig = {
  sessionId: string;
  targetItem: string;
  horizonDays: number;
  granularity: ForecastGranularity;
  modelType: ForecastModelType;
  includeSeasonality: boolean;
  includeTrend: boolean;
};

/* ═══ Analysis Result ═══ */

export type DataQualityResult = {
  totalRows: number;
  missingDates: number;
  dateGaps: { from: string; to: string; days: number }[];
  negativesRemoved: number;
  duplicateDates: number;
  qualityScore: number; // 0-100
};

export type DistributionResult = {
  histogram: { bucket: string; count: number }[];
  dailyVolume: { date: string; quantity: number }[];
  min: number;
  max: number;
  mean: number;
  median: number;
  p25: number;
  p75: number;
  std: number;
};

export type AnomalyPoint = {
  date: string;
  quantity: number;
  zScore: number;
};

export type ItemBreakdown = {
  itemId: string;
  totalQty: number;
  percentage: number;
  cumulativePercentage: number;
  abcClass: "A" | "B" | "C";
};

export type TrendResult = {
  slope: number;
  direction: "Rising" | "Falling" | "Stable";
  trendLine: { date: string; value: number }[];
  rSquared: number;
  confidence: "high" | "medium" | "low";
};

export type SeasonalityResult = {
  factors: { day: string; factor: number }[];
  strongestDay: string;
  weakestDay: string;
  strength: number;
  confidence: "high" | "medium" | "low";
};

export type MonthlySeasonalityResult = {
  factors: { month: string; factor: number; sampleSize: number }[];
};

export type AnalysisResult = {
  dataQuality: DataQualityResult;
  distribution: DistributionResult;
  trend: TrendResult;
  seasonality: SeasonalityResult;
  anomalies: AnomalyPoint[];
  itemBreakdown: ItemBreakdown[];
  monthlySeasonality: MonthlySeasonalityResult;
};

/* ═══ Pipeline Result (from forecast run) ═══ */

export type ForecastResult = {
  meta: {
    rowCount: number;
    processedRows: number;
    filteredRows: number;
    targetItem: string;
    horizonDays: number;
    granularity: ForecastGranularity;
    modelType: ForecastModelType;
    modelLabel: string;
  };
  mapping: ColumnMapping;
  historical: CleanDataPoint[];
  forecast: ForecastPoint[];
  insights: Insight[];
  warnings: string[];
  quickValidation?: BacktestResult;
};

/* ═══ Backtest Types ═══ */

export type BacktestConfig = {
  holdoutMode: "last_n_days" | "date_range";
  holdoutDays?: number;
  holdoutStart?: string;
  holdoutEnd?: string;
  modelType: ForecastModelType;
  includeSeasonality: boolean;
  includeTrend: boolean;
};

export type BacktestMetrics = {
  rmse: number;
  mae: number;
  mape: number;
  bias: number;
  overPredictionRate: number;
  underPredictionRate: number;
  holdoutDays: number;
  trainingDays: number;
};

export type BacktestPoint = {
  date: string;
  actual: number;
  predicted: number;
  lower: number;
  upper: number;
  error: number;
};

export type BacktestResult = {
  metrics: BacktestMetrics;
  points: BacktestPoint[];
  trainingRange: { start: string; end: string };
  holdoutRange: { start: string; end: string };
};

/* ═══ AI Types ═══ */

export type AINarrative = {
  qualityAssessment: string;
  trendInterpretation: string;
  seasonalityExplanation: string;
  anomalyContext: string;
  recommendations: string[];
} | null;

export type ModelBenchmarkResult = {
  targetItem: string;
  holdoutDays: number;
  trainingDays: number;
  rows: Array<{
    modelType: ForecastModelType;
    modelLabel: string;
    evaluatedWithRequestedModel: boolean;
    status: "evaluated" | "fallback";
    metrics: {
      rmse: number;
      mae: number;
      mape: number;
      bias: number;
    };
    warnings: string[];
  }>;
};

/* ═══ Workspace State ═══ */

export type WorkspaceState = {
  step: WorkspaceStep;
  parsedDataset: ParsedDataset | null;
  analysisResult: AnalysisResult | null;
  aiNarrative: AINarrative;
  forecastConfig: ForecastConfig | null;
  forecastResult: ForecastResult | null;
  backtestResult: BacktestResult | null;
  loading: boolean;
  error: string | null;
};

/* ═══ Actions ═══ */

export type WorkspaceAction =
  | { type: "SET_STEP"; step: WorkspaceStep }
  | { type: "SET_PARSED_DATASET"; dataset: ParsedDataset }
  | { type: "SET_ANALYSIS_RESULT"; result: AnalysisResult }
  | { type: "SET_AI_NARRATIVE"; narrative: AINarrative }
  | { type: "SET_FORECAST_CONFIG"; config: ForecastConfig }
  | { type: "SET_FORECAST_RESULT"; result: ForecastResult }
  | { type: "SET_BACKTEST_RESULT"; result: BacktestResult | null }
  | { type: "SET_LOADING"; loading: boolean }
  | { type: "SET_ERROR"; error: string | null }
  | { type: "RESET" };
