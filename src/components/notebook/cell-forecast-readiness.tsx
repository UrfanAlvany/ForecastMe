"use client";

import { NotebookCell } from "@/components/notebook/notebook-cell";
import type { AnalysisResult } from "@/lib/workspace/types";

type Props = {
  analysis: AnalysisResult;
};

type Check = {
  label: string;
  status: "pass" | "warn" | "fail";
  detail: string;
};

export function CellForecastReadiness({ analysis }: Props) {
  const { dataQuality, distribution, anomalies } = analysis;

  const totalDays = distribution.dailyVolume.length;

  const checks: Check[] = [
    {
      label: "Data quality score",
      status: dataQuality.qualityScore >= 80 ? "pass" : dataQuality.qualityScore >= 60 ? "warn" : "fail",
      detail:
        dataQuality.qualityScore >= 80
          ? `Score: ${dataQuality.qualityScore}/100 — Good quality`
          : dataQuality.qualityScore >= 60
            ? `Score: ${dataQuality.qualityScore}/100 — Some issues detected`
            : `Score: ${dataQuality.qualityScore}/100 — Significant data issues`,
    },
    {
      label: "Minimum 14 days of data",
      status: totalDays >= 14 ? "pass" : "fail",
      detail:
        totalDays >= 14
          ? `${totalDays} days available`
          : `Only ${totalDays} days — need at least 14`,
    },
    {
      label: "Fewer than 5 date gaps",
      status:
        dataQuality.dateGaps.length < 5
          ? "pass"
          : dataQuality.dateGaps.length < 10
            ? "warn"
            : "fail",
      detail:
        dataQuality.dateGaps.length === 0
          ? "No gaps detected"
          : `${dataQuality.dateGaps.length} gap${dataQuality.dateGaps.length !== 1 ? "s" : ""} found`,
    },
    {
      label: "Anomaly count < 10% of data",
      status:
        anomalies.length / Math.max(1, totalDays) < 0.1
          ? "pass"
          : anomalies.length / Math.max(1, totalDays) < 0.2
            ? "warn"
            : "fail",
      detail: `${anomalies.length} anomal${anomalies.length === 1 ? "y" : "ies"} out of ${totalDays} days (${((anomalies.length / Math.max(1, totalDays)) * 100).toFixed(1)}%)`,
    },
    {
      label: "28+ days for reliable seasonality",
      status: totalDays >= 28 ? "pass" : totalDays >= 14 ? "warn" : "fail",
      detail:
        totalDays >= 28
          ? `${totalDays} days — full weekly cycles captured`
          : `${totalDays} days — seasonality estimates may be rough`,
    },
  ];

  const passCount = checks.filter((c) => c.status === "pass").length;
  const failCount = checks.filter((c) => c.status === "fail").length;
  const allPass = failCount === 0;

  return (
    <NotebookCell
      number="08"
      title="Forecast Readiness"
      subtitle={allPass ? "Ready to forecast" : `${failCount} issue${failCount !== 1 ? "s" : ""} to review`}
      icon={
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 8.5l3.5 3L13 5" />
        </svg>
      }
    >
      <div className="space-y-4">
        {/* Summary banner */}
        <div
          className={`rounded-xl border p-4 text-center ${
            allPass
              ? "border-accent/15 bg-accent/[0.04]"
              : "border-accent-warm/15 bg-accent-warm/[0.04]"
          }`}
        >
          <p className={`text-sm font-semibold ${allPass ? "text-accent" : "text-accent-warm"}`}>
            {allPass
              ? "Your data is ready to forecast"
              : "Review the items below before forecasting"}
          </p>
          <p className="mt-1 text-xs text-txt-3">
            {passCount} of {checks.length} checks passed
          </p>
        </div>

        {/* Checklist */}
        <div className="space-y-2">
          {checks.map((check) => (
            <div
              key={check.label}
              className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-surface-2/40 p-3.5"
            >
              <div className="mt-0.5 shrink-0">
                {check.status === "pass" && (
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-accent/15">
                    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="#00e5a0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M2 6.5l2.5 2.5L10 3" />
                    </svg>
                  </div>
                )}
                {check.status === "warn" && (
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-warm/15">
                    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M6 3v3" />
                      <circle cx="6" cy="8.5" r="0.5" fill="#f59e0b" />
                    </svg>
                  </div>
                )}
                {check.status === "fail" && (
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-rose/15">
                    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="#fb7185" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 3l6 6M9 3l-6 6" />
                    </svg>
                  </div>
                )}
              </div>
              <div>
                <p className="text-sm font-medium text-txt-1">{check.label}</p>
                <p className="mt-0.5 text-xs text-txt-3">{check.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </NotebookCell>
  );
}
