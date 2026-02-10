import { createReadStream, existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createInterface } from "node:readline";

import Papa from "papaparse";

import { mapColumns } from "../../src/lib/forecast/column-mapper";
import { deriveAvailableItems } from "../../src/lib/forecast/dataset-meta";
import { runForecastEngine } from "../../src/lib/forecast/engine";
import { extractHistoricalForItem } from "../../src/lib/forecast/extract-historical";
import { computeForecastErrorMetrics } from "../../src/lib/forecast/metrics";
import type { ForecastModelType, ParsedRow } from "../../src/lib/forecast/types";

type DatasetSpec = {
  id: string;
  label: string;
  description: string;
  filePath: string;
  type: "m5";
};

type ModelBenchmarkRow = {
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
};

type DatasetBenchmark = {
  id: string;
  label: string;
  description: string;
  type: DatasetSpec["type"];
  targetItem: string;
  rowCount: number;
  trainDays: number;
  holdoutDays: number;
  rows: ModelBenchmarkRow[];
};

type BenchmarkReport = {
  generatedAt: string;
  notes: string[];
  datasets: DatasetBenchmark[];
};

const MODELS: ForecastModelType[] = ["baseline", "lightgbm", "catboost"];
const HOLDOUT_DAYS = 28;

const M5_SAMPLE_PATH = resolve("benchmarks/m5/m5_sample.csv");
const M5_CALENDAR_PATH = resolve("benchmarks/m5/calendar.csv");
const M5_SALES_VALIDATION_PATH = resolve("benchmarks/m5/sales_train_validation.csv");
const M5_SALES_EVALUATION_PATH = resolve("benchmarks/m5/sales_train_evaluation.csv");

function parseCsv(filePath: string): { headers: string[]; rows: ParsedRow[] } {
  const content = readFileSync(resolve(filePath), "utf8");
  const parsed = Papa.parse<ParsedRow>(content, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim(),
  });

  if (parsed.errors.length) {
    throw new Error(`CSV parse failed for ${filePath}: ${parsed.errors[0].message}`);
  }

  if (!parsed.meta.fields?.length) {
    throw new Error(`CSV has no headers: ${filePath}`);
  }

  return { headers: parsed.meta.fields, rows: parsed.data };
}

function parseCsvLine(line: string): string[] {
  const values: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === "," && !inQuotes) {
      values.push(current);
      current = "";
      continue;
    }

    current += char;
  }

  values.push(current);
  return values;
}

function toNumber(value: string): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function loadM5CalendarMap(): Map<string, string> {
  const parsed = Papa.parse<Record<string, string>>(readFileSync(M5_CALENDAR_PATH, "utf8"), {
    header: true,
    skipEmptyLines: true,
  });

  if (parsed.errors.length > 0) {
    throw new Error(`Failed to parse M5 calendar.csv: ${parsed.errors[0].message}`);
  }

  const map = new Map<string, string>();

  // The real M5 calendar.csv may or may not have a "d" column.
  // If it does, use it directly. Otherwise, assign d_1, d_2, ... by row order.
  const hasD = parsed.meta.fields?.includes("d");

  for (let i = 0; i < parsed.data.length; i++) {
    const row = parsed.data[i];
    if (!row?.date) {
      continue;
    }
    const dKey = hasD && row.d ? row.d : `d_${i + 1}`;
    map.set(dKey, row.date);
  }

  if (map.size === 0) {
    throw new Error("M5 calendar.csv has no usable d->date mapping.");
  }

  return map;
}

async function findTopM5ItemId(salesPath: string, dayIndexes: number[], itemIdIndex: number): Promise<string> {
  const totalsByItem = new Map<string, number>();
  const rl = createInterface({ input: createReadStream(salesPath), crlfDelay: Infinity });

  let isHeader = true;
  for await (const line of rl) {
    if (!line.trim()) {
      continue;
    }

    if (isHeader) {
      isHeader = false;
      continue;
    }

    const cols = parseCsvLine(line);
    const itemId = cols[itemIdIndex];
    if (!itemId) {
      continue;
    }

    let sum = 0;
    for (const idx of dayIndexes) {
      sum += toNumber(cols[idx] ?? "0");
    }

    totalsByItem.set(itemId, (totalsByItem.get(itemId) ?? 0) + sum);
  }

  let bestItem = "";
  let bestTotal = -1;

  for (const [itemId, total] of totalsByItem.entries()) {
    if (total > bestTotal) {
      bestTotal = total;
      bestItem = itemId;
    }
  }

  if (!bestItem) {
    throw new Error("Could not determine top-selling M5 item_id from sales file.");
  }

  return bestItem;
}

async function aggregateM5ItemSeries(
  salesPath: string,
  dayIndexes: number[],
  itemIdIndex: number,
  targetItemId: string,
): Promise<number[]> {
  const totals = Array.from({ length: dayIndexes.length }, () => 0);
  const rl = createInterface({ input: createReadStream(salesPath), crlfDelay: Infinity });

  let isHeader = true;
  for await (const line of rl) {
    if (!line.trim()) {
      continue;
    }

    if (isHeader) {
      isHeader = false;
      continue;
    }

    const cols = parseCsvLine(line);
    const itemId = cols[itemIdIndex];

    if (itemId !== targetItemId) {
      continue;
    }

    for (let j = 0; j < dayIndexes.length; j += 1) {
      totals[j] += toNumber(cols[dayIndexes[j]] ?? "0");
    }
  }

  return totals;
}

async function createM5SampleFromOfficialFiles(notes: string[]): Promise<string | null> {
  if (existsSync(M5_SAMPLE_PATH)) {
    return M5_SAMPLE_PATH;
  }

  const salesPath = existsSync(M5_SALES_VALIDATION_PATH)
    ? M5_SALES_VALIDATION_PATH
    : existsSync(M5_SALES_EVALUATION_PATH)
      ? M5_SALES_EVALUATION_PATH
      : null;

  if (!salesPath || !existsSync(M5_CALENDAR_PATH)) {
    return null;
  }

  const calendarMap = loadM5CalendarMap();
  const firstLine = readFileSync(salesPath, "utf8").split(/\r?\n/, 1)[0];
  const headers = parseCsvLine(firstLine);

  const itemIdIndex = headers.indexOf("item_id");
  const dayIndexes = headers
    .map((name, idx) => ({ name, idx }))
    .filter((entry) => /^d_\d+$/.test(entry.name))
    .map((entry) => entry.idx);

  if (itemIdIndex < 0 || dayIndexes.length === 0) {
    throw new Error("M5 sales file does not have expected columns (item_id, d_1..d_n).");
  }

  const dayColumns = dayIndexes.map((idx) => headers[idx]);

  const targetItemId = await findTopM5ItemId(salesPath, dayIndexes, itemIdIndex);
  const totals = await aggregateM5ItemSeries(salesPath, dayIndexes, itemIdIndex, targetItemId);

  const lines = ["date,item_id,quantity"];

  for (let i = 0; i < dayColumns.length; i += 1) {
    const dayKey = dayColumns[i];
    const date = calendarMap.get(dayKey);

    if (!date) {
      continue;
    }

    lines.push(`${date},${targetItemId},${totals[i]}`);
  }

  if (lines.length <= 30) {
    throw new Error("Generated M5 sample is too small; check calendar/sales files.");
  }

  writeFileSync(M5_SAMPLE_PATH, `${lines.join("\n")}\n`, "utf8");
  notes.push(
    `Generated benchmarks/m5/m5_sample.csv from official M5 files using top-selling item_id ${targetItemId}.`,
  );

  return M5_SAMPLE_PATH;
}

async function buildM5Specs(notes: string[]): Promise<DatasetSpec[]> {
  const specs: DatasetSpec[] = [];
  const samplePath = await createM5SampleFromOfficialFiles(notes);

  if (!samplePath) {
    return specs;
  }

  specs.push({
    id: "m5-competition",
    label: "M5 Competition",
    description: "Official M5 daily unit sales benchmark (top-selling item_id aggregated across stores).",
    filePath: samplePath,
    type: "m5",
  });

  return specs;
}

async function benchmarkDataset(spec: DatasetSpec): Promise<DatasetBenchmark> {
  const { headers, rows } = parseCsv(spec.filePath);
  const sampleRows = rows.slice(0, 400);
  const mapping = mapColumns(headers, sampleRows);
  const items = deriveAvailableItems(rows, mapping);

  if (items.length === 0) {
    throw new Error(`No item candidates detected for ${spec.id}`);
  }

  let targetItem = items[0].itemId;
  let historical = extractHistoricalForItem(rows, headers, mapping, targetItem).historical;

  for (const item of items) {
    const candidate = extractHistoricalForItem(rows, headers, mapping, item.itemId).historical;
    if (candidate.length > historical.length) {
      targetItem = item.itemId;
      historical = candidate;
    }
  }

  if (historical.length < 60) {
    throw new Error(`Not enough clean history for ${spec.id}. Need at least 60 days.`);
  }

  const holdoutDays = Math.min(HOLDOUT_DAYS, Math.max(14, Math.floor(historical.length / 4)));
  const trainDays = historical.length - holdoutDays;

  if (trainDays < 30) {
    throw new Error(`Training period too short for ${spec.id}.`);
  }

  const training = historical.slice(0, trainDays);
  const holdout = historical.slice(trainDays);

  const modelRows = await Promise.all(
    MODELS.map(async (modelType) => {
      const run = await runForecastEngine({
        historical: training,
        horizonDays: holdout.length,
        modelType,
        includeSeasonality: true,
        includeTrend: true,
      });

      const metrics = computeForecastErrorMetrics(
        holdout.map((point) => point.quantity),
        run.forecast.map((point) => point.predicted),
      );

      const evaluatedWithRequestedModel = run.warnings.length === 0;
      const status: ModelBenchmarkRow["status"] = evaluatedWithRequestedModel
        ? "evaluated"
        : "fallback";

      return {
        modelType,
        modelLabel: run.modelLabel,
        evaluatedWithRequestedModel,
        status,
        metrics,
        warnings: run.warnings,
      };
    }),
  );

  modelRows.sort((a, b) => {
    if (a.evaluatedWithRequestedModel !== b.evaluatedWithRequestedModel) {
      return a.evaluatedWithRequestedModel ? -1 : 1;
    }
    return a.metrics.mape - b.metrics.mape;
  });

  return {
    id: spec.id,
    label: spec.label,
    description: spec.description,
    type: spec.type,
    targetItem,
    rowCount: rows.length,
    trainDays,
    holdoutDays,
    rows: modelRows,
  };
}

async function main() {
  const notes: string[] = [];
  const datasets: DatasetBenchmark[] = [];
  const datasetSpecs = await buildM5Specs(notes);

  for (const spec of datasetSpecs) {
    try {
      const result = await benchmarkDataset(spec);
      datasets.push(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      notes.push(`Skipped ${spec.id}: ${message}`);
    }
  }

  if (datasetSpecs.length === 0) {
    notes.push(
      "M5 benchmark not found. Add benchmarks/m5/m5_sample.csv OR official M5 files (calendar.csv + sales_train_validation.csv) under benchmarks/m5/.",
    );
  }

  const report: BenchmarkReport = {
    generatedAt: new Date().toISOString(),
    notes,
    datasets,
  };

  writeFileSync(resolve("src/data/benchmark-results.json"), JSON.stringify(report, null, 2));
  console.log(`Benchmark report generated with ${datasets.length} dataset(s).`);
  if (notes.length) {
    notes.forEach((note) => console.log(`- ${note}`));
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
