"use client";

import { NotebookCell } from "@/components/notebook/notebook-cell";
import type { DataQualityResult } from "@/lib/workspace/types";

type Props = {
  data: DataQualityResult;
};

export function CellDataQuality({ data }: Props) {
  const scoreColor =
    data.qualityScore >= 80
      ? "text-accent"
      : data.qualityScore >= 50
        ? "text-accent-warm"
        : "text-accent-rose";

  const scoreLabel =
    data.qualityScore >= 80
      ? "Good"
      : data.qualityScore >= 50
        ? "Fair"
        : "Poor";

  // Prescriptive recommendation
  const recommendation =
    data.qualityScore >= 80
      ? "Your data is clean enough to forecast."
      : data.missingDates > 0 && data.dateGaps.length > 3
        ? "Fill missing dates with zero-demand entries and check for data collection issues in gap periods."
        : data.missingDates > 0
          ? "Fill missing dates with zero-demand entries to improve accuracy."
          : data.dateGaps.length > 3
            ? "Large date gaps may affect seasonality detection. Consider adding zero-demand rows for gap periods."
            : "Review negative values and duplicate dates to improve data quality.";

  return (
    <NotebookCell
      number="01"
      title="Data Quality"
      subtitle={`${data.totalRows.toLocaleString()} rows analyzed`}
      icon={
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 1L2 4v4c0 3.5 2.5 6.5 6 7.5 3.5-1 6-4 6-7.5V4L8 1z" />
        </svg>
      }
    >
      <div className="space-y-5">
        {/* Quality score big number */}
        <div className="flex items-center gap-6">
          <div>
            <p className={`text-5xl font-bold ${scoreColor}`}>{data.qualityScore}</p>
            <p className="mt-1 text-xs text-txt-3">Quality Score</p>
          </div>
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-surface-2/50">
            <span className={`text-sm font-semibold ${scoreColor}`}>{scoreLabel}</span>
          </div>
        </div>

        {/* Metric cards */}
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          <QualityMetric
            label="Missing Dates"
            value={data.missingDates}
            total={data.totalRows}
            bad={data.missingDates > 0}
          />
          <QualityMetric
            label="Date Gaps"
            value={data.dateGaps.length}
            bad={data.dateGaps.length > 3}
          />
          <QualityMetric
            label="Negatives"
            value={data.negativesRemoved}
            bad={data.negativesRemoved > 0}
          />
          <QualityMetric
            label="Multi-Row Dates"
            value={data.duplicateDates}
          />
        </div>

        {/* Gap timeline */}
        {data.dateGaps.length > 0 && (
          <div>
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.15em] text-txt-3">
              Date Gaps
            </p>
            <div className="max-h-36 space-y-1 overflow-y-auto">
              {data.dateGaps.map((gap) => (
                <div
                  key={`${gap.from}-${gap.to}`}
                  className="flex items-center justify-between rounded-lg bg-surface-2/40 px-3 py-2 text-xs"
                >
                  <span className="text-txt-2">
                    {gap.from} → {gap.to}
                  </span>
                  <span className="font-mono text-accent-warm">
                    {gap.days} day{gap.days !== 1 ? "s" : ""}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Prescriptive recommendation */}
        <div className={`rounded-xl border p-3.5 ${
          data.qualityScore >= 80
            ? "border-accent/15 bg-accent/[0.04]"
            : "border-accent-warm/15 bg-accent-warm/[0.04]"
        }`}>
          <p className={`text-xs font-medium ${data.qualityScore >= 80 ? "text-accent" : "text-accent-warm"}`}>
            Recommendation
          </p>
          <p className="mt-1 text-xs text-txt-2">{recommendation}</p>
        </div>
      </div>
    </NotebookCell>
  );
}

function QualityMetric({
  label,
  value,
  total,
  bad,
}: {
  label: string;
  value: number;
  total?: number;
  bad?: boolean;
}) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-surface-2/40 p-3.5">
      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-txt-3">{label}</p>
      <p className={`mt-1.5 text-xl font-semibold ${bad ? "text-accent-rose" : "text-txt-1"}`}>
        {value.toLocaleString()}
      </p>
      {total !== undefined && total > 0 && (
        <p className="mt-0.5 text-[10px] text-txt-3">
          of {total.toLocaleString()} rows
        </p>
      )}
    </div>
  );
}
