"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { ForecastChart } from "@/components/forecast-chart";
import type { ForecastResult } from "@/lib/workspace/types";

const FREE_LIMITS = [
  "1 workspace",
  "CSV uploads up to 5 MB",
  "Up to 50,000 rows",
  "30-day forecast horizon",
  "4 runs per month",
];

export function UploadWorkbench() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ForecastResult | null>(null);

  const canRun = useMemo(() => !!file && !loading, [file, loading]);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!file) {
      setError("Choose a CSV file first.");
      return;
    }

    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/forecast", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as ForecastResult | { error: string };

      if (!response.ok || "error" in payload) {
        throw new Error("error" in payload ? payload.error : "Forecast run failed.");
      }

      setResult(payload);
    } catch (requestError) {
      setResult(null);
      setError(requestError instanceof Error ? requestError.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grain relative min-h-screen">
      {/* ── Top bar ── */}
      <header className="glass-heavy sticky top-0 z-40 border-b border-[var(--border-subtle)]">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-3.5 md:px-8">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2.5 transition hover:opacity-80">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent/10">
                <div className="h-2 w-2 rounded-sm bg-accent" />
              </div>
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-txt-3">
                ForecastMe
              </span>
            </Link>
            <span className="text-txt-3">/</span>
            <span className="text-sm font-medium text-txt-1">Workspace</span>
          </div>
          <Link
            href="/"
            className="text-sm text-txt-3 transition hover:text-txt-1"
          >
            &#8592; Back
          </Link>
        </div>
      </header>

      {/* ── Main content ── */}
      <section className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-5 pb-20 pt-8 md:px-8">
        <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
          {/* Upload form */}
          <form
            onSubmit={onSubmit}
            className="rounded-[20px] border border-[var(--border-subtle)] bg-surface-1 p-7"
          >
            <h1 className="font-serif text-2xl italic text-txt-1">Forecast Workbench</h1>
            <p className="mt-2 text-sm text-txt-2">
              Upload sales history and get instant demand forecast, mapping confidence, and risk signals.
            </p>

            <div
              className="mt-6 rounded-2xl border border-dashed bg-surface-2/50 p-6 transition-colors"
              style={{
                borderColor: file ? "rgba(0, 229, 160, 0.35)" : "var(--border-default)",
                animation: file && !loading ? "border-pulse 2s ease-in-out infinite" : "none",
              }}
            >
              <label htmlFor="csv-file" className="block font-mono text-xs font-medium uppercase tracking-[0.15em] text-txt-3">
                CSV File
              </label>
              <input
                id="csv-file"
                name="csv-file"
                type="file"
                accept=".csv,text/csv"
                className="mt-3 block w-full text-sm text-txt-2 file:mr-4 file:cursor-pointer file:rounded-lg file:border-0 file:bg-accent/15 file:px-4 file:py-2 file:text-sm file:font-medium file:text-accent file:transition hover:file:bg-accent/25"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
              <p className="mt-3 text-xs text-txt-3">
                Required columns: date, item_id (or sku), quantity_sold.
              </p>
            </div>

            <button
              type="submit"
              disabled={!canRun}
              className="btn-primary mt-6 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none disabled:hover:transform-none"
            >
              {loading ? (
                <>
                  <span
                    className="inline-block h-4 w-4 rounded-full border-2 border-void/30 border-t-void"
                    style={{ animation: "spin 0.6s linear infinite" }}
                  />
                  Analyzing...
                </>
              ) : (
                <>Run 30-Day Forecast</>
              )}
            </button>

            {error && (
              <p className="mt-4 rounded-lg border border-accent-rose/20 bg-accent-rose/5 px-4 py-2.5 text-sm text-accent-rose">
                {error}
              </p>
            )}
          </form>

          {/* Sidebar */}
          <aside className="flex flex-col gap-5">
            <div className="rounded-[20px] border border-[var(--border-subtle)] bg-surface-1 p-6">
              <h2 className="text-base font-semibold text-txt-1">Free Plan Limits</h2>
              <ul className="mt-4 space-y-2.5">
                {FREE_LIMITS.map((limit) => (
                  <li key={limit} className="flex items-start gap-2.5 text-sm text-txt-2">
                    <span className="mt-1.5 block h-1.5 w-1.5 shrink-0 rounded-full bg-accent/50" />
                    {limit}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[20px] border border-accent/15 bg-gradient-to-br from-surface-2 to-surface-1 p-6">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-accent">
                Upgrade Path
              </p>
              <p className="mt-3 text-sm leading-relaxed text-txt-2">
                Pro unlocks daily refresh, Shopify sync, multi-SKU optimization,
                and scenario analysis for serious forecasting teams.
              </p>
              <Link href="/#pricing" className="mt-4 inline-block text-sm font-semibold text-accent transition hover:text-accent-dim">
                View plans &#8594;
              </Link>
            </div>
          </aside>
        </div>

        {/* ── Results ── */}
        {result && (
          <div className="space-y-5" style={{ animation: "fade-up 0.6s ease-out both" }}>
            {/* Warnings */}
            {result.warnings.length > 0 && (
              <div className="rounded-2xl border border-accent-warm/20 bg-accent-warm/[0.04] p-4 text-sm text-accent-warm">
                {result.warnings.map((warning) => (
                  <p key={warning}>{warning}</p>
                ))}
              </div>
            )}

            {/* Metric cards */}
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
              <MetricCard label="Rows Uploaded" value={result.meta.rowCount.toLocaleString()} />
              <MetricCard label="Rows Processed" value={result.meta.processedRows.toLocaleString()} />
              <MetricCard label="Filtered Rows" value={result.meta.filteredRows.toLocaleString()} />
              <MetricCard label="Target SKU" value={result.meta.targetItem} accent />
            </div>

            {/* Chart */}
            <ForecastChart historical={result.historical} forecast={result.forecast} />

            {/* Details grid */}
            <div className="grid gap-5 lg:grid-cols-2">
              {/* Column Mapping */}
              <div className="rounded-[20px] border border-[var(--border-subtle)] bg-surface-1 p-6">
                <h3 className="text-base font-semibold text-txt-1">Column Mapping Confidence</h3>
                <p className="mt-1 text-xs text-txt-3">
                  Auto-detected mapping from your CSV headers to forecast fields
                </p>
                <div className="mt-4 space-y-2.5">
                  {Object.entries(result.mapping).map(([canonical, details]) => {
                    const pct = Math.round(details.confidence * 100);
                    return (
                      <div key={canonical} className="rounded-xl border border-[var(--border-subtle)] bg-surface-2/60 p-3.5">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-txt-1">{canonical}</p>
                          <span
                            className={`font-mono text-xs font-medium ${
                              pct >= 70 ? "text-accent" : pct >= 40 ? "text-accent-warm" : "text-accent-rose"
                            }`}
                          >
                            {pct}%
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-txt-3">
                          {details.sourceColumn ? (
                            <>
                              <span className="text-txt-2">{details.sourceColumn}</span>
                              {" "}
                              <span className="text-txt-3">&#183; {details.reason}</span>
                            </>
                          ) : (
                            "Not mapped"
                          )}
                        </p>
                        {/* Confidence bar */}
                        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-surface-3">
                          <div
                            className={`h-full rounded-full transition-all ${
                              pct >= 70 ? "bg-accent" : pct >= 40 ? "bg-accent-warm" : "bg-accent-rose"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Insights */}
              <div className="rounded-[20px] border border-[var(--border-subtle)] bg-surface-1 p-6">
                <h3 className="text-base font-semibold text-txt-1">Insight Panel</h3>
                <div className="mt-4 space-y-3">
                  {result.insights.map((insight) => (
                    <div
                      key={insight.label}
                      className="rounded-xl border border-[var(--border-subtle)] bg-surface-2/60 p-4"
                    >
                      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-txt-3">
                        {insight.label}
                      </p>
                      <p className="mt-1.5 text-xl font-semibold text-txt-1">{insight.value}</p>
                      <p className="mt-1 text-sm text-txt-2">{insight.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Model Transparency */}
            <div className="rounded-[20px] border border-[var(--border-subtle)] bg-surface-1 p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-indigo/10">
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="#818cf8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="9" cy="9" r="7.5" />
                    <path d="M9 5.5v4" />
                    <circle cx="9" cy="12.5" r="0.5" fill="#818cf8" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-base font-semibold text-txt-1">Model Details</h3>
                  <p className="text-xs text-txt-3">Statistical CPU-based forecasting &mdash; no GPU, no black box</p>
                </div>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <ModelStep
                  num="01"
                  title="Base Demand"
                  detail="Rolling 28-day mean of historical daily quantity for the target SKU."
                />
                <ModelStep
                  num="02"
                  title="Trend Extraction"
                  detail="Linear regression slope over the recent window detects rising or declining demand."
                />
                <ModelStep
                  num="03"
                  title="Weekday Seasonality"
                  detail="Day-of-week multipliers (0.5x-1.6x) adjust for weekly buying patterns in your data."
                />
                <ModelStep
                  num="04"
                  title="Confidence Bands"
                  detail="Coefficient of variation sets upper/lower bounds. Higher volatility = wider bands."
                />
              </div>

              <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-surface-2/40 p-4">
                <p className="text-xs leading-relaxed text-txt-3">
                  <span className="font-medium text-txt-2">How target SKU is selected:</span>{" "}
                  The pipeline identifies the item with the highest total quantity across all rows.
                  All other items are filtered out. Demand is then aggregated by calendar date to form the
                  daily time series used for forecasting. Rows with missing dates, negative quantities,
                  or unparseable values are excluded.
                </p>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

/* ─── Sub-components ─── */

type MetricCardProps = {
  label: string;
  value: string;
  accent?: boolean;
};

function MetricCard({ label, value, accent }: MetricCardProps) {
  return (
    <div className="rounded-[16px] border border-[var(--border-subtle)] bg-surface-1 p-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-txt-3">{label}</p>
      <p className={`mt-2 text-xl font-semibold ${accent ? "text-accent" : "text-txt-1"}`}>{value}</p>
    </div>
  );
}

type ModelStepProps = {
  num: string;
  title: string;
  detail: string;
};

function ModelStep({ num, title, detail }: ModelStepProps) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-surface-2/40 p-4">
      <span className="font-mono text-xs font-medium text-accent-indigo">{num}</span>
      <p className="mt-1 text-sm font-semibold text-txt-1">{title}</p>
      <p className="mt-1.5 text-xs leading-relaxed text-txt-3">{detail}</p>
    </div>
  );
}
