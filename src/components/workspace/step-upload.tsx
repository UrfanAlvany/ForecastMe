"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { useWorkspaceDispatch, useWorkspaceState } from "@/lib/workspace/context";
import type { ParsedDataset } from "@/lib/workspace/types";

const FREE_LIMITS = [
  "1 workspace",
  "CSV uploads up to 5 MB",
  "Up to 50,000 rows",
  "30-day forecast horizon",
  "4 runs per month",
];

export function StepUpload() {
  const dispatch = useWorkspaceDispatch();
  const { loading } = useWorkspaceState();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canRun = useMemo(() => !!file && !loading, [file, loading]);
  const [loadingSample, setLoadingSample] = useState(false);

  const submitFile = async (fileToSubmit: File) => {
    dispatch({ type: "SET_LOADING", loading: true });
    setError(null);

    const formData = new FormData();
    formData.append("file", fileToSubmit);

    try {
      const response = await fetch("/api/forecast", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as ParsedDataset | { error: string };

      if (!response.ok || "error" in payload) {
        throw new Error("error" in payload ? payload.error : "Parse failed.");
      }

      dispatch({ type: "SET_PARSED_DATASET", dataset: payload });

      // Try AI column mapping (non-blocking)
      try {
        const aiResponse = await fetch("/api/ai/map-columns", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId: payload.sessionId }),
        });
        if (aiResponse.ok) {
          const aiResult = await aiResponse.json();
          if (aiResult.mapping) {
            dispatch({
              type: "SET_PARSED_DATASET",
              dataset: { ...payload, mapping: aiResult.mapping },
            });
          }
        }
      } catch {
        // AI mapping is optional — ignore failures
      }

      dispatch({ type: "SET_STEP", step: "mapping" });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unknown error");
    } finally {
      dispatch({ type: "SET_LOADING", loading: false });
    }
  };

  const loadSampleData = async () => {
    setLoadingSample(true);
    setError(null);
    try {
      const response = await fetch("/sample-data/m5_sample.csv");
      if (!response.ok) throw new Error("Failed to fetch sample data.");
      const blob = await response.blob();
      const sampleFile = new File([blob], "m5_sample.csv", { type: "text/csv" });
      setFile(sampleFile);
      await submitFile(sampleFile);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to load sample data.");
    } finally {
      setLoadingSample(false);
    }
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file) {
      setError("Choose a CSV file first.");
      return;
    }

    await submitFile(file);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
      {/* Upload form */}
      <form
        onSubmit={onSubmit}
        className="rounded-[20px] border border-[var(--border-subtle)] bg-surface-1 p-7"
      >
        <h1 className="font-serif text-2xl italic text-txt-1">Upload Sales Data</h1>
        <p className="mt-2 text-sm text-txt-2">
          Upload your CSV with historical sales data. We&apos;ll auto-detect columns and guide you through analysis.
        </p>

        <div
          className="mt-6 rounded-2xl border border-dashed bg-surface-2/50 p-6 transition-colors"
          style={{
            borderColor: file ? "rgba(0, 229, 160, 0.35)" : "var(--border-default)",
            animation: file && !loading ? "border-pulse 2s ease-in-out infinite" : "none",
          }}
        >
          <label
            htmlFor="csv-file"
            className="block font-mono text-xs font-medium uppercase tracking-[0.15em] text-txt-3"
          >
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
            Required columns: date, item_id (or sku), quantity_sold. We&apos;ll handle messy formats.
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
              Parsing &amp; Mapping...
            </>
          ) : (
            <>Upload &amp; Analyze</>
          )}
        </button>

        {error && (
          <p className="mt-4 rounded-lg border border-accent-rose/20 bg-accent-rose/5 px-4 py-2.5 text-sm text-accent-rose">
            {error}
          </p>
        )}

        <div className="mt-5 flex items-center gap-2 text-sm text-txt-3">
          <span>No data yet?</span>
          <button
            type="button"
            onClick={loadSampleData}
            disabled={loading || loadingSample}
            className="font-medium text-accent transition hover:text-accent-dim disabled:opacity-40"
          >
            {loadingSample ? "Loading M5 data..." : "Try with M5 competition data"}
          </button>
        </div>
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
            Pro unlocks AI-powered insights, 90-day horizons, Shopify sync,
            and multi-SKU analysis for serious forecasting teams.
          </p>
          <Link
            href="/#pricing"
            className="mt-4 inline-block text-sm font-semibold text-accent transition hover:text-accent-dim"
          >
            View plans &#8594;
          </Link>
        </div>
      </aside>
    </div>
  );
}
