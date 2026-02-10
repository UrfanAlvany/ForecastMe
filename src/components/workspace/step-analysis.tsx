"use client";

import { useCallback, useEffect, useState } from "react";

import { CellAnomalies } from "@/components/notebook/cell-anomalies";
import { CellDataQuality } from "@/components/notebook/cell-data-quality";
import { CellDistribution } from "@/components/notebook/cell-distribution";
import { CellForecastReadiness } from "@/components/notebook/cell-forecast-readiness";
import { CellItemBreakdown } from "@/components/notebook/cell-item-breakdown";
import { CellMonthlySeasonality } from "@/components/notebook/cell-monthly-seasonality";
import { CellSeasonality } from "@/components/notebook/cell-seasonality";
import { CellTrend } from "@/components/notebook/cell-trend";
import { CellAINarrative } from "@/components/notebook/cell-ai-narrative";
import { CellErrorBoundary } from "@/components/notebook/notebook-cell";
import { useWorkspaceDispatch, useWorkspaceState } from "@/lib/workspace/context";
import type { AnalysisResult } from "@/lib/workspace/types";

export function StepAnalysis() {
  const { parsedDataset, analysisResult, aiNarrative } = useWorkspaceState();
  const dispatch = useWorkspaceDispatch();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalysis = useCallback(async () => {
    if (!parsedDataset || analysisResult) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: parsedDataset.sessionId }),
      });

      const payload = (await response.json()) as AnalysisResult | { error: string };
      if (!response.ok || "error" in payload) {
        throw new Error("error" in payload ? payload.error : "Analysis failed.");
      }

      dispatch({ type: "SET_ANALYSIS_RESULT", result: payload });

      // Try AI narrative (non-blocking)
      try {
        const aiResponse = await fetch("/api/ai/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: parsedDataset.sessionId,
            analysisResult: payload,
          }),
        });
        if (aiResponse.ok) {
          const aiResult = await aiResponse.json();
          if (aiResult.narrative) {
            dispatch({ type: "SET_AI_NARRATIVE", narrative: aiResult.narrative });
          }
        }
      } catch {
        // AI narrative is optional
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed.");
    } finally {
      setLoading(false);
    }
  }, [parsedDataset, analysisResult, dispatch]);

  useEffect(() => {
    fetchAnalysis();
  }, [fetchAnalysis]);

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

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <h2 className="font-serif text-2xl italic text-txt-1">Data Analysis</h2>
          <span
            className="inline-block h-4 w-4 rounded-full border-2 border-accent/30 border-t-accent"
            style={{ animation: "spin 0.6s linear infinite" }}
          />
        </div>
        <p className="text-sm text-txt-2">Running statistical analysis on your dataset...</p>
        {/* Skeleton cells */}
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="relative h-48 overflow-hidden rounded-[20px] border border-[var(--border-subtle)] bg-surface-1"
          >
            <div
              className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.03] to-transparent"
              style={{ animation: "shimmer 1.5s ease-in-out infinite" }}
            />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-sm text-accent-rose">{error}</p>
        <button onClick={fetchAnalysis} className="btn-primary mt-6">
          Retry Analysis
        </button>
      </div>
    );
  }

  if (!analysisResult) return null;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-2xl italic text-txt-1">Data Analysis</h2>
          <p className="mt-1 text-sm text-txt-2">
            {parsedDataset.rowCount.toLocaleString()} rows &middot;{" "}
            {parsedDataset.availableItems.length} item{parsedDataset.availableItems.length !== 1 ? "s" : ""} &middot;{" "}
            {parsedDataset.dateRange
              ? `${parsedDataset.dateRange.min} to ${parsedDataset.dateRange.max}`
              : "Date range unknown"}
          </p>
        </div>
        <button
          onClick={() => dispatch({ type: "SET_STEP", step: "configure" })}
          className="btn-primary"
        >
          Continue to Configure &#8594;
        </button>
      </div>

      {/* Notebook cells wrapped in error boundaries */}
      <CellErrorBoundary fallback="Data quality cell encountered an error">
        <CellDataQuality data={analysisResult.dataQuality} />
      </CellErrorBoundary>

      <CellErrorBoundary fallback="Distribution cell encountered an error">
        <CellDistribution data={analysisResult.distribution} />
      </CellErrorBoundary>

      <CellErrorBoundary fallback="Trend cell encountered an error">
        <CellTrend trend={analysisResult.trend} distribution={analysisResult.distribution} />
      </CellErrorBoundary>

      <CellErrorBoundary fallback="Seasonality cell encountered an error">
        <CellSeasonality data={analysisResult.seasonality} />
      </CellErrorBoundary>

      <CellErrorBoundary fallback="Monthly seasonality cell encountered an error">
        <CellMonthlySeasonality data={analysisResult.monthlySeasonality} />
      </CellErrorBoundary>

      <CellErrorBoundary fallback="Anomaly detection cell encountered an error">
        <CellAnomalies anomalies={analysisResult.anomalies} distribution={analysisResult.distribution} />
      </CellErrorBoundary>

      <CellErrorBoundary fallback="Item breakdown cell encountered an error">
        <CellItemBreakdown data={analysisResult.itemBreakdown} />
      </CellErrorBoundary>

      {/* AI Narrative cell */}
      <CellErrorBoundary fallback="AI narrative cell encountered an error">
        <CellAINarrative narrative={aiNarrative} />
      </CellErrorBoundary>

      {/* Forecast Readiness */}
      <CellErrorBoundary fallback="Readiness check encountered an error">
        <CellForecastReadiness analysis={analysisResult} />
      </CellErrorBoundary>

      {/* Bottom action */}
      <div className="flex justify-end pt-2">
        <button
          onClick={() => dispatch({ type: "SET_STEP", step: "configure" })}
          className="btn-primary"
        >
          Configure Forecast &#8594;
        </button>
      </div>
    </div>
  );
}
