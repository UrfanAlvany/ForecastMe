"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { NotebookCell } from "@/components/notebook/notebook-cell";
import type { MonthlySeasonalityResult } from "@/lib/workspace/types";

type Props = {
  data: MonthlySeasonalityResult;
};

export function CellMonthlySeasonality({ data }: Props) {
  const hasData = data.factors.some((f) => f.sampleSize > 0);
  const monthsWithData = data.factors.filter((f) => f.sampleSize > 0).length;

  if (!hasData) {
    return (
      <NotebookCell
        number="04b"
        title="Monthly Seasonality"
        subtitle="Not enough data"
        icon={
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="2" width="12" height="12" rx="2" />
            <path d="M2 6h12" />
            <path d="M6 2v4" />
            <path d="M10 2v4" />
          </svg>
        }
      >
        <p className="text-sm text-txt-3">Not enough monthly data to compute seasonality.</p>
      </NotebookCell>
    );
  }

  const strongest = [...data.factors].filter((f) => f.sampleSize > 0).sort((a, b) => b.factor - a.factor)[0];

  return (
    <NotebookCell
      number="04b"
      title="Monthly Seasonality"
      subtitle={`${monthsWithData} months with data · Peak: ${strongest?.month}`}
      icon={
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="2" width="12" height="12" rx="2" />
          <path d="M2 6h12" />
          <path d="M6 2v4" />
          <path d="M10 2v4" />
        </svg>
      }
    >
      <div className="space-y-4">
        {/* Bar chart */}
        <div className="h-36 sm:h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.factors} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 9, fill: "#8892a8" }}
                axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 9, fill: "#4d566a" }}
                axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
                tickLine={false}
                domain={[0, "auto"]}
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
                formatter={(value) => [Number(value).toFixed(3), "Factor"]}
              />
              <Bar dataKey="factor" radius={[4, 4, 0, 0]}>
                {data.factors.map((entry) => (
                  <Cell
                    key={entry.month}
                    fill={
                      entry.sampleSize === 0
                        ? "rgba(100,100,120,0.2)"
                        : entry.factor >= 1
                          ? `rgba(0, 229, 160, ${Math.min(1, entry.factor * 0.5)})`
                          : `rgba(251, 113, 133, ${Math.min(1, (1.1 - entry.factor) * 0.6)})`
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <p className="text-xs text-txt-3">
          Factors above 1.0 indicate months with higher-than-average demand.
          {monthsWithData < 12 && ` Only ${monthsWithData} of 12 months have data.`}
        </p>
      </div>
    </NotebookCell>
  );
}
