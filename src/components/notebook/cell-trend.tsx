"use client";

import {
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { NotebookCell } from "@/components/notebook/notebook-cell";
import type { DistributionResult, TrendResult } from "@/lib/workspace/types";

type Props = {
  trend: TrendResult;
  distribution: DistributionResult;
};

export function CellTrend({ trend, distribution }: Props) {
  // Merge daily volume with trend line
  const chartData = distribution.dailyVolume.map((d) => {
    const trendPoint = trend.trendLine.find((t) => t.date === d.date);
    return {
      date: d.date,
      actual: d.quantity,
      trend: trendPoint?.value ?? null,
    };
  });

  const directionColor =
    trend.direction === "Rising"
      ? "text-accent"
      : trend.direction === "Falling"
        ? "text-accent-rose"
        : "text-accent-warm";

  const confidenceColor =
    trend.confidence === "high"
      ? "bg-accent/15 text-accent"
      : trend.confidence === "medium"
        ? "bg-accent-warm/15 text-accent-warm"
        : "bg-surface-2/60 text-txt-3";

  // Prescriptive recommendation
  const recommendation =
    trend.direction === "Rising"
      ? "Rising trend detected — forecast will project increasing demand. Consider increasing safety stock."
      : trend.direction === "Falling"
        ? "Declining trend detected — forecast will project decreasing demand. Review for seasonal effects vs. true decline."
        : "Demand is stable — no significant upward or downward trend in the recent window.";

  return (
    <NotebookCell
      number="03"
      title="Trend Analysis"
      subtitle={`${trend.direction} · slope ${trend.slope} units/day`}
      icon={
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="2,12 6,7 10,9 14,3" />
          <polyline points="10,3 14,3 14,7" />
        </svg>
      }
    >
      <div className="space-y-4">
        {/* Direction indicator + confidence badge */}
        <div className="flex items-center gap-4">
          <div
            className={`rounded-xl border border-[var(--border-subtle)] bg-surface-2/50 px-4 py-2.5 ${directionColor}`}
          >
            <span className="text-2xl font-bold">{trend.direction}</span>
          </div>
          <div className="text-sm text-txt-2">
            Slope: <span className="font-mono font-medium text-txt-1">{trend.slope}</span> units/day
          </div>
          <span className={`rounded-lg px-2.5 py-1 text-[10px] font-medium ${confidenceColor}`}>
            R²={trend.rSquared} · {trend.confidence} confidence
          </span>
        </div>

        {/* Composed chart */}
        <div className="h-40 sm:h-56">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 9, fill: "#4d566a" }}
                axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
                tickLine={false}
                minTickGap={30}
              />
              <YAxis
                tick={{ fontSize: 9, fill: "#4d566a" }}
                axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: "rgba(11, 17, 32, 0.92)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: "10px",
                  color: "#e8ecf4",
                  fontSize: "11px",
                  padding: "8px 12px",
                }}
              />
              <Line
                type="monotone"
                dataKey="actual"
                stroke="#e8ecf4"
                strokeWidth={1.5}
                dot={false}
                name="Actual"
              />
              <Line
                type="monotone"
                dataKey="trend"
                stroke="#00e5a0"
                strokeWidth={2}
                strokeDasharray="6 3"
                dot={false}
                name="Trend"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-2">
            <div className="h-0.5 w-4 rounded-full bg-txt-1" />
            <span className="text-xs text-txt-3">Actual</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-0.5 w-4 rounded-full bg-accent" style={{ borderTop: "2px dashed #00e5a0" }} />
            <span className="text-xs text-txt-3">Trend line</span>
          </div>
        </div>

        {/* Prescriptive recommendation */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-surface-2/30 p-3.5">
          <p className="text-xs text-txt-2">{recommendation}</p>
          {trend.confidence === "low" && (
            <p className="mt-1 text-[10px] text-txt-3">
              Low R² ({trend.rSquared}) — trend may not be statistically significant.
            </p>
          )}
        </div>
      </div>
    </NotebookCell>
  );
}
