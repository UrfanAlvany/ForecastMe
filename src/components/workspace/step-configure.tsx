"use client";

import { useEffect, useState } from "react";

import { BacktestResults } from "@/components/backtest-results";
import type { ForecastModelType } from "@/lib/forecast/types";
import { useWorkspaceDispatch, useWorkspaceState } from "@/lib/workspace/context";
import {
  GRANULARITY_META,
  HORIZON_OPTIONS,
  type ForecastGranularity,
  type ModelBenchmarkResult,
  type BacktestResult,
  type ForecastConfig,
  type ForecastResult,
} from "@/lib/workspace/types";

export function StepConfigure() {
  const { parsedDataset, loading, backtestResult, analysisResult } = useWorkspaceState();
  const dispatch = useWorkspaceDispatch();

  const items = parsedDataset?.availableItems ?? [];
  const defaultItem = items[0]?.itemId ?? "";

  const [targetItem, setTargetItem] = useState(defaultItem);
  const [granularity, setGranularity] = useState<ForecastGranularity>("daily");
  const [horizonDays, setHorizonDays] = useState<number>(30);
  const [modelType, setModelType] = useState<ForecastModelType>("baseline");
  const [includeSeasonality, setIncludeSeasonality] = useState(true);
  const [includeTrend, setIncludeTrend] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Backtest state
  const [holdoutMode, setHoldoutMode] = useState<"last_n_days" | "date_range">("last_n_days");
  const [holdoutDays, setHoldoutDays] = useState(14);
  const [holdoutStart, setHoldoutStart] = useState("");
  const [holdoutEnd, setHoldoutEnd] = useState("");
  const [backtestLoading, setBacktestLoading] = useState(false);
  const [backtestError, setBacktestError] = useState<string | null>(null);
  const [modelBenchmark, setModelBenchmark] = useState<ModelBenchmarkResult | null>(null);
  const [modelBenchmarkLoading, setModelBenchmarkLoading] = useState(false);
  const [modelBenchmarkError, setModelBenchmarkError] = useState<string | null>(null);

  useEffect(() => {
    setTargetItem(defaultItem);
  }, [defaultItem]);

  if (!parsedDataset) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-lg text-txt-2">No data uploaded yet.</p>
        <button
          onClick={() => dispatch({ type: "SET_STEP", step: "upload" })}
          className="btn-primary mt-6"
        >
          Upload CSV
        </button>
      </div>
    );
  }

  const onRunForecast = async () => {
    dispatch({ type: "SET_LOADING", loading: true });
    setError(null);

    const config: ForecastConfig = {
      sessionId: parsedDataset.sessionId,
      targetItem,
      horizonDays,
      granularity,
      modelType,
      includeSeasonality,
      includeTrend,
    };

    try {
      const response = await fetch("/api/forecast/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });

      const payload = (await response.json()) as ForecastResult | { error: string };
      if (!response.ok || "error" in payload) {
        throw new Error("error" in payload ? payload.error : "Forecast failed.");
      }

      dispatch({ type: "SET_FORECAST_CONFIG", config });
      dispatch({ type: "SET_FORECAST_RESULT", result: payload });
      dispatch({ type: "SET_STEP", step: "forecast" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Forecast failed.");
    } finally {
      dispatch({ type: "SET_LOADING", loading: false });
    }
  };

  const onRunBacktest = async () => {
    setBacktestLoading(true);
    setBacktestError(null);

    try {
      const body: Record<string, unknown> = {
        sessionId: parsedDataset.sessionId,
        targetItem,
        granularity,
        modelType,
        holdoutMode,
        includeSeasonality,
        includeTrend,
      };

      if (holdoutMode === "last_n_days") {
        body.holdoutDays = holdoutDays;
      } else {
        body.holdoutStart = holdoutStart;
        body.holdoutEnd = holdoutEnd;
      }

      const response = await fetch("/api/forecast/backtest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const payload = (await response.json()) as BacktestResult | { error: string };
      if (!response.ok || "error" in payload) {
        throw new Error("error" in payload ? payload.error : "Backtest failed.");
      }

      dispatch({ type: "SET_BACKTEST_RESULT", result: payload });
    } catch (err) {
      setBacktestError(err instanceof Error ? err.message : "Backtest failed.");
    } finally {
      setBacktestLoading(false);
    }
  };

  const onRunModelBenchmark = async () => {
    setModelBenchmarkLoading(true);
    setModelBenchmarkError(null);

    try {
      const response = await fetch("/api/forecast/benchmark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: parsedDataset.sessionId,
          targetItem,
          holdoutDays,
          includeSeasonality,
          includeTrend,
        }),
      });

      const payload = (await response.json()) as ModelBenchmarkResult | { error: string };
      if (!response.ok || "error" in payload) {
        throw new Error("error" in payload ? payload.error : "Model benchmark failed.");
      }

      setModelBenchmark(payload);
    } catch (error) {
      setModelBenchmarkError(error instanceof Error ? error.message : "Model benchmark failed.");
    } finally {
      setModelBenchmarkLoading(false);
    }
  };

  const meanDemand = analysisResult?.distribution.mean ?? 0;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        {/* Main config panel */}
        <div className="space-y-6">
          <div>
            <h2 className="font-serif text-2xl italic text-txt-1">Configure Forecast</h2>
            <p className="mt-2 text-sm text-txt-2">
              Select your target product and horizon before running the forecast.
            </p>
          </div>

          {/* SKU Selection */}
          <div className="rounded-[20px] border border-[var(--border-subtle)] bg-surface-1 p-6">
            <label className="block font-mono text-xs font-medium uppercase tracking-[0.15em] text-txt-3">
              Target Product
            </label>
            <select
              value={targetItem}
              onChange={(e) => setTargetItem(e.target.value)}
              className="mt-3 w-full rounded-xl border border-[var(--border-default)] bg-surface-2 px-4 py-3 text-sm text-txt-1 outline-none transition focus:border-accent/40"
            >
              {items.map((item) => (
                <option key={item.itemId} value={item.itemId}>
                  {item.itemId} — {item.totalQty.toLocaleString()} units
                </option>
              ))}
            </select>
            <p className="mt-2 text-xs text-txt-3">
              {items.length} product{items.length !== 1 ? "s" : ""} detected in your dataset
            </p>
          </div>

          {/* Granularity Selection */}
          <div className="rounded-[20px] border border-[var(--border-subtle)] bg-surface-1 p-6">
            <label className="block font-mono text-xs font-medium uppercase tracking-[0.15em] text-txt-3">
              Forecast Granularity
            </label>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {(["daily", "weekly", "monthly"] as const).map((g) => {
                const isSelected = granularity === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setGranularity(g);
                      const firstUnlocked = HORIZON_OPTIONS[g].find((o) => !o.locked);
                      if (firstUnlocked) setHorizonDays(firstUnlocked.value);
                    }}
                    className={`rounded-xl border px-3 py-3 text-center text-sm font-medium transition ${
                      isSelected
                        ? "border-accent/40 bg-accent/10 text-accent"
                        : "border-[var(--border-subtle)] bg-surface-2 text-txt-2 hover:border-accent/20"
                    }`}
                  >
                    {GRANULARITY_META[g].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Horizon Selection */}
          <div className="rounded-[20px] border border-[var(--border-subtle)] bg-surface-1 p-6">
            <label className="block font-mono text-xs font-medium uppercase tracking-[0.15em] text-txt-3">
              Forecast Horizon
            </label>
            <div className={`mt-3 grid gap-2 ${HORIZON_OPTIONS[granularity].length === 4 ? "grid-cols-4" : "grid-cols-5"}`}>
              {HORIZON_OPTIONS[granularity].map((opt) => {
                const isSelected = horizonDays === opt.value;

                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={opt.locked}
                    onClick={() => setHorizonDays(opt.value)}
                    className={`relative rounded-xl border px-3 py-3 text-center text-sm font-medium transition ${
                      isSelected
                        ? "border-accent/40 bg-accent/10 text-accent"
                        : opt.locked
                          ? "cursor-not-allowed border-[var(--border-subtle)] bg-surface-2/50 text-txt-3 opacity-50"
                          : "border-[var(--border-subtle)] bg-surface-2 text-txt-2 hover:border-accent/20"
                    }`}
                  >
                    {opt.label}
                    {opt.locked && (
                      <span className="absolute -right-1 -top-1 rounded-full bg-accent-warm/20 px-1.5 py-0.5 text-[9px] font-bold text-accent-warm">
                        PRO
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Feature Toggles */}
          <div className="rounded-[20px] border border-[var(--border-subtle)] bg-surface-1 p-6">
            <label className="block font-mono text-xs font-medium uppercase tracking-[0.15em] text-txt-3">
              Model Type
            </label>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              <ModelTypeButton
                selected={modelType === "baseline"}
                label="Statistical"
                detail="Fast CPU baseline"
                onClick={() => setModelType("baseline")}
              />
              <ModelTypeButton
                selected={modelType === "lightgbm"}
                label="LightGBM"
                detail="Advanced boosting"
                onClick={() => setModelType("lightgbm")}
              />
              <ModelTypeButton
                selected={modelType === "catboost"}
                label="CatBoost"
                detail="Advanced boosting"
                onClick={() => setModelType("catboost")}
              />
            </div>
            <p className="mt-2 text-xs text-txt-3">
              Advanced models run via external worker. If unavailable, we automatically fallback to statistical baseline.
            </p>
          </div>

          {/* Feature Toggles */}
          <div className="rounded-[20px] border border-[var(--border-subtle)] bg-surface-1 p-6">
            <label className="block font-mono text-xs font-medium uppercase tracking-[0.15em] text-txt-3">
              Model Features
            </label>
            <div className="mt-4 space-y-3">
              <ToggleRow
                label="Weekday Seasonality"
                detail="Applies day-of-week demand patterns (Mon-Sun multipliers)"
                checked={includeSeasonality}
                onChange={setIncludeSeasonality}
              />
              <ToggleRow
                label="Trend Extraction"
                detail="Detects rising or declining demand over the recent window"
                checked={includeTrend}
                onChange={setIncludeTrend}
              />
            </div>
          </div>

          {/* Locked Premium Features */}
          <div className="rounded-[20px] border border-[var(--border-subtle)] bg-surface-2/30 p-6 opacity-50 transition hover:opacity-70">
            <label className="block font-mono text-xs font-medium uppercase tracking-[0.15em] text-txt-3">
              Coming Soon
            </label>
            <div className="mt-4 space-y-3">
              <LockedFeatureCard
                label="Shopify Sync"
                detail="Auto-import orders from your Shopify store"
              />
              <LockedFeatureCard
                label="Scenario Planning"
                detail="Model best/worst/expected demand scenarios"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-accent-rose/20 bg-accent-rose/5 px-4 py-2.5 text-sm text-accent-rose">
              {error}
            </p>
          )}

          {/* Run button */}
          <button
            onClick={onRunForecast}
            disabled={loading || !targetItem}
            className="btn-primary w-full justify-center disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
          >
            {loading ? (
              <>
                <span
                  className="inline-block h-4 w-4 rounded-full border-2 border-void/30 border-t-void"
                  style={{ animation: "spin 0.6s linear infinite" }}
                />
                Running Forecast...
              </>
            ) : (
              <>Run {HORIZON_OPTIONS[granularity].find((o) => o.value === horizonDays)?.label ?? horizonDays} Forecast &#8594;</>
            )}
          </button>
        </div>

        {/* Sidebar summary */}
        <aside className="flex flex-col gap-5">
          <div className="rounded-[20px] border border-[var(--border-subtle)] bg-surface-1 p-6">
            <h3 className="text-base font-semibold text-txt-1">Dataset Summary</h3>
            <div className="mt-4 space-y-3">
              <SummaryRow label="Total Rows" value={parsedDataset.rowCount.toLocaleString()} />
              <SummaryRow label="Products" value={String(items.length)} />
              <SummaryRow
                label="Date Range"
                value={
                  parsedDataset.dateRange
                    ? `${parsedDataset.dateRange.min} → ${parsedDataset.dateRange.max}`
                    : "N/A"
                }
              />
              <SummaryRow label="Headers" value={String(parsedDataset.headers.length)} />
            </div>
          </div>

          <div className="rounded-[20px] border border-[var(--border-subtle)] bg-surface-1 p-6">
            <h3 className="text-base font-semibold text-txt-1">Selected Config</h3>
            <div className="mt-4 space-y-3">
              <SummaryRow label="Target" value={targetItem || "—"} accent />
              <SummaryRow label="Model" value={modelType} />
              <SummaryRow label="Granularity" value={GRANULARITY_META[granularity].label} />
              <SummaryRow label="Horizon" value={`${horizonDays} ${GRANULARITY_META[granularity].unit}`} />
              <SummaryRow label="Seasonality" value={includeSeasonality ? "On" : "Off"} />
              <SummaryRow label="Trend" value={includeTrend ? "On" : "Off"} />
            </div>
          </div>
        </aside>
      </div>

      {/* Backtest Panel */}
      <div className="rounded-[20px] border border-accent-indigo/15 bg-surface-1 p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-indigo/10">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="#818cf8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1 9h16" />
              <path d="M9 1v16" />
              <path d="M4 4l10 10" />
            </svg>
          </div>
          <div>
            <h3 className="text-base font-semibold text-txt-1">Backtest Your Model</h3>
            <p className="text-xs text-txt-3">Hold out data, test predictions against actuals, prove accuracy</p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {/* Mode toggle */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setHoldoutMode("last_n_days")}
              className={`rounded-lg px-4 py-2 text-xs font-medium transition ${
                holdoutMode === "last_n_days"
                  ? "bg-accent-indigo/15 text-accent-indigo"
                  : "bg-surface-2/40 text-txt-3 hover:text-txt-2"
              }`}
            >
              Last N Days
            </button>
            <button
              type="button"
              onClick={() => setHoldoutMode("date_range")}
              className={`rounded-lg px-4 py-2 text-xs font-medium transition ${
                holdoutMode === "date_range"
                  ? "bg-accent-indigo/15 text-accent-indigo"
                  : "bg-surface-2/40 text-txt-3 hover:text-txt-2"
              }`}
            >
              Custom Range
            </button>
          </div>

          {holdoutMode === "last_n_days" ? (
            <div className="flex gap-2">
              {(granularity === "monthly"
                ? [1, 2, 3, 4]
                : granularity === "weekly"
                  ? [2, 4, 6, 8]
                  : [7, 14, 21, 30]
              ).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setHoldoutDays(d)}
                  className={`rounded-lg border px-4 py-2.5 text-sm font-medium transition ${
                    holdoutDays === d
                      ? "border-accent-indigo/30 bg-accent-indigo/10 text-accent-indigo"
                      : "border-[var(--border-subtle)] bg-surface-2/40 text-txt-2 hover:border-accent-indigo/15"
                  }`}
                >
                  {d} {GRANULARITY_META[granularity].unit}
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-medium uppercase tracking-[0.1em] text-txt-3">
                  Start Date
                </label>
                <input
                  type="date"
                  value={holdoutStart}
                  onChange={(e) => setHoldoutStart(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-default)] bg-surface-2 px-3 py-2 text-sm text-txt-1 outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-medium uppercase tracking-[0.1em] text-txt-3">
                  End Date
                </label>
                <input
                  type="date"
                  value={holdoutEnd}
                  onChange={(e) => setHoldoutEnd(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-default)] bg-surface-2 px-3 py-2 text-sm text-txt-1 outline-none"
                />
              </div>
            </div>
          )}

          {backtestError && (
            <p className="rounded-lg border border-accent-rose/20 bg-accent-rose/5 px-4 py-2 text-xs text-accent-rose">
              {backtestError}
            </p>
          )}

          <button
            onClick={onRunBacktest}
            disabled={backtestLoading || !targetItem}
            className="rounded-xl border border-accent-indigo/20 bg-accent-indigo/10 px-5 py-2.5 text-sm font-medium text-accent-indigo transition hover:bg-accent-indigo/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {backtestLoading ? (
              <span className="flex items-center gap-2">
                <span
                  className="inline-block h-3.5 w-3.5 rounded-full border-2 border-accent-indigo/30 border-t-accent-indigo"
                  style={{ animation: "spin 0.6s linear infinite" }}
                />
                Running Backtest...
              </span>
            ) : (
              "Run Backtest"
            )}
          </button>

          <button
            onClick={onRunModelBenchmark}
            disabled={modelBenchmarkLoading || !targetItem}
            className="rounded-xl border border-accent/20 bg-accent/10 px-5 py-2.5 text-sm font-medium text-accent transition hover:bg-accent/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {modelBenchmarkLoading ? "Benchmarking Models..." : "Compare All Models"}
          </button>

          {modelBenchmarkError && (
            <p className="rounded-lg border border-accent-rose/20 bg-accent-rose/5 px-4 py-2 text-xs text-accent-rose">
              {modelBenchmarkError}
            </p>
          )}
        </div>
      </div>

      {/* Backtest results */}
      {backtestResult && (
        <BacktestResults result={backtestResult} meanDemand={meanDemand} />
      )}

      {modelBenchmark && (
        <div className="rounded-[20px] border border-[var(--border-subtle)] bg-surface-1 p-6">
          <h3 className="text-base font-semibold text-txt-1">Model Benchmark</h3>
          <p className="mt-1 text-xs text-txt-3">
            {modelBenchmark.targetItem} • {modelBenchmark.trainingDays} train days • {modelBenchmark.holdoutDays} holdout days
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-left text-txt-3">
                  <th className="px-2 py-2">Model</th>
                  <th className="px-2 py-2">MAPE</th>
                  <th className="px-2 py-2">RMSE</th>
                  <th className="px-2 py-2">MAE</th>
                  <th className="px-2 py-2">Bias</th>
                  <th className="px-2 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {modelBenchmark.rows.map((row, index) => (
                  <tr key={row.modelType} className="border-b border-[var(--border-subtle)]/60 text-txt-2">
                    <td className="px-2 py-2">
                      <span className={index === 0 ? "font-semibold text-accent" : ""}>{row.modelLabel}</span>
                    </td>
                    <td className="px-2 py-2">
                      {row.evaluatedWithRequestedModel ? `${row.metrics.mape}%` : "—"}
                    </td>
                    <td className="px-2 py-2">{row.evaluatedWithRequestedModel ? row.metrics.rmse : "—"}</td>
                    <td className="px-2 py-2">{row.evaluatedWithRequestedModel ? row.metrics.mae : "—"}</td>
                    <td className="px-2 py-2">{row.evaluatedWithRequestedModel ? row.metrics.bias : "—"}</td>
                    <td className="px-2 py-2">
                      {row.evaluatedWithRequestedModel ? (
                        "OK"
                      ) : (
                        <span className="text-accent-warm">Fallback in this environment</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Sub-components ─── */

function ModelTypeButton({
  selected,
  label,
  detail,
  onClick,
}: {
  selected: boolean;
  label: string;
  detail: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border px-3 py-3 text-left transition ${
        selected
          ? "border-accent/35 bg-accent/10"
          : "border-[var(--border-subtle)] bg-surface-2/40 hover:border-accent/15"
      }`}
    >
      <p className={`text-sm font-medium ${selected ? "text-accent" : "text-txt-1"}`}>{label}</p>
      <p className="mt-0.5 text-xs text-txt-3">{detail}</p>
    </button>
  );
}

function ToggleRow({
  label,
  detail,
  checked,
  onChange,
}: {
  label: string;
  detail: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-surface-2/40 p-3.5 transition hover:border-accent/15">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
      />
      <div>
        <p className="text-sm font-medium text-txt-1">{label}</p>
        <p className="mt-0.5 text-xs text-txt-3">{detail}</p>
      </div>
    </label>
  );
}

function SummaryRow({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-txt-3">{label}</span>
      <span className={`text-sm font-medium ${accent ? "text-accent" : "text-txt-1"}`}>
        {value}
      </span>
    </div>
  );
}

function LockedFeatureCard({ label, detail }: { label: string; detail: string }) {
  const [showTip, setShowTip] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setShowTip((v) => !v)}
        className="flex w-full cursor-default items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-surface-2/40 p-3.5"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0 text-txt-3">
          <rect x="3.5" y="7" width="9" height="7" rx="1.5" />
          <path d="M5.5 7V5a2.5 2.5 0 015 0v2" />
        </svg>
        <div className="flex-1 text-left">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-txt-2">{label}</p>
            <span className="rounded-full bg-accent-warm/20 px-1.5 py-0.5 text-[9px] font-bold text-accent-warm">
              PRO
            </span>
          </div>
          <p className="mt-0.5 text-xs text-txt-3">{detail}</p>
        </div>
      </button>
      {showTip && (
        <div className="absolute -top-8 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-surface-3 px-3 py-1.5 text-xs font-medium text-txt-2 shadow-lg">
          Coming soon with ForecastMe Pro
        </div>
      )}
    </div>
  );
}
