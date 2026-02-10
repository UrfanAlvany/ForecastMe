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
import type { SeasonalityResult } from "@/lib/workspace/types";

type Props = {
  data: SeasonalityResult;
};

export function CellSeasonality({ data }: Props) {
  const confidenceColor =
    data.confidence === "high"
      ? "bg-accent/15 text-accent"
      : data.confidence === "medium"
        ? "bg-accent-warm/15 text-accent-warm"
        : "bg-surface-2/60 text-txt-3";

  return (
    <NotebookCell
      number="04"
      title="Weekday Seasonality"
      subtitle={`Strongest: ${data.strongestDay} · Weakest: ${data.weakestDay}`}
      icon={
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="8" cy="8" r="6.5" />
          <path d="M8 3.5v4.5l3 2" />
        </svg>
      }
    >
      <div className="space-y-4">
        {/* Callouts + confidence badge */}
        <div className="flex items-center gap-3">
          <div className="grid flex-1 grid-cols-2 gap-3">
            <div className="rounded-xl border border-accent/15 bg-accent/[0.04] p-3.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-txt-3">Strongest Day</p>
              <p className="mt-1 text-xl font-bold text-accent">{data.strongestDay}</p>
              <p className="mt-0.5 text-xs text-txt-3">
                {data.factors.find((f) => f.day === data.strongestDay)?.factor.toFixed(2)}x multiplier
              </p>
            </div>
            <div className="rounded-xl border border-accent-rose/15 bg-accent-rose/[0.04] p-3.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-txt-3">Weakest Day</p>
              <p className="mt-1 text-xl font-bold text-accent-rose">{data.weakestDay}</p>
              <p className="mt-0.5 text-xs text-txt-3">
                {data.factors.find((f) => f.day === data.weakestDay)?.factor.toFixed(2)}x multiplier
              </p>
            </div>
          </div>
          <span className={`shrink-0 rounded-lg px-2.5 py-1 text-[10px] font-medium ${confidenceColor}`}>
            {data.confidence}
          </span>
        </div>

        {/* Bar chart */}
        <div className="h-36 sm:h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.factors} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 10, fill: "#8892a8" }}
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
                {data.factors.map((entry) => {
                  const intensity = Math.min(1, Math.max(0.3, entry.factor));
                  return (
                    <Cell
                      key={entry.day}
                      fill={entry.factor >= 1 ? `rgba(0, 229, 160, ${intensity * 0.7})` : `rgba(251, 113, 133, ${(1.1 - intensity) * 0.6})`}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <p className="text-xs text-txt-3">
          Factors above 1.0 indicate higher-than-average demand; below 1.0 indicates lower demand.
          Range is clamped between 0.5x and 1.6x.
        </p>

        {/* Prescriptive recommendation */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-surface-2/30 p-3.5">
          <p className="text-xs text-txt-2">
            Consider promotions on <span className="font-medium text-txt-1">{data.weakestDay}</span> to balance demand across the week.
            {data.strongestDay !== "N/A" && (
              <> Peak demand on <span className="font-medium text-txt-1">{data.strongestDay}</span> — ensure adequate stock for this day.</>
            )}
          </p>
        </div>
      </div>
    </NotebookCell>
  );
}
