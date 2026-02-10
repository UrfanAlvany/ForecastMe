"use client";

import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { NotebookCell } from "@/components/notebook/notebook-cell";
import type { AnomalyPoint, DistributionResult } from "@/lib/workspace/types";

type Props = {
  anomalies: AnomalyPoint[];
  distribution: DistributionResult;
};

export function CellAnomalies({ anomalies, distribution }: Props) {
  // Merge anomaly flag onto daily volume data
  const anomalyDates = new Set(anomalies.map((a) => a.date));
  const threshold = distribution.mean + 2.5 * distribution.std;

  const chartData = distribution.dailyVolume.map((d) => ({
    date: d.date,
    quantity: d.quantity,
    anomaly: anomalyDates.has(d.date) ? d.quantity : null,
  }));

  return (
    <NotebookCell
      number="05"
      title="Anomaly Detection"
      subtitle={`${anomalies.length} anomal${anomalies.length === 1 ? "y" : "ies"} detected (>2.5σ)`}
      icon={
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 1L1 14h14L8 1z" />
          <path d="M8 6v3" />
          <circle cx="8" cy="11.5" r="0.5" fill="currentColor" />
        </svg>
      }
    >
      <div className="space-y-4">
        {anomalies.length === 0 ? (
          <div className="rounded-xl border border-accent/15 bg-accent/[0.04] p-4 text-center">
            <p className="text-sm text-accent">No anomalies detected</p>
            <p className="mt-1 text-xs text-txt-3">
              All data points fall within 2.5 standard deviations of the mean.
            </p>
          </div>
        ) : (
          <>
            {/* Chart */}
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
                  <ReferenceLine
                    y={threshold}
                    stroke="#fb7185"
                    strokeDasharray="4 3"
                    strokeOpacity={0.6}
                    label={{
                      value: "2.5σ",
                      position: "right",
                      fill: "#fb7185",
                      fontSize: 10,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="quantity"
                    stroke="#8892a8"
                    strokeWidth={1.5}
                    dot={false}
                    name="Daily Qty"
                  />
                  <Scatter
                    dataKey="anomaly"
                    fill="#fb7185"
                    name="Anomaly"
                    r={4}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {/* Anomaly table */}
            <div>
              <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.15em] text-txt-3">
                Anomaly Points
              </p>
              <div className="max-h-36 space-y-1 overflow-y-auto">
                {anomalies.map((a) => (
                  <div
                    key={a.date}
                    className="flex items-center justify-between rounded-lg bg-surface-2/40 px-3 py-2 text-xs"
                  >
                    <span className="text-txt-2">{a.date}</span>
                    <span className="font-medium text-txt-1">{a.quantity} units</span>
                    <span className="font-mono text-accent-rose">{a.zScore > 0 ? "+" : ""}{a.zScore}σ</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Prescriptive recommendation */}
            <div className="rounded-xl border border-accent-warm/15 bg-accent-warm/[0.04] p-3.5">
              <p className="text-xs text-txt-2">
                These {anomalies.length} outlier day{anomalies.length !== 1 ? "s" : ""} may skew your forecast — verify if they represent real events (promotions, stockouts) or data errors.
                {anomalies.length > 5 && " High anomaly count suggests volatile demand or data quality issues."}
              </p>
            </div>
          </>
        )}
      </div>
    </NotebookCell>
  );
}
