"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { NotebookCell } from "@/components/notebook/notebook-cell";
import type { DistributionResult } from "@/lib/workspace/types";

type Props = {
  data: DistributionResult;
};

export function CellDistribution({ data }: Props) {
  return (
    <NotebookCell
      number="02"
      title="Distribution"
      subtitle={`min ${data.min} · max ${data.max} · mean ${data.mean}`}
      icon={
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="1" y="8" width="3" height="6" rx="0.5" />
          <rect x="5" y="4" width="3" height="10" rx="0.5" />
          <rect x="9" y="6" width="3" height="8" rx="0.5" />
          <rect x="13" y="10" width="2" height="4" rx="0.5" />
        </svg>
      }
    >
      <div className="space-y-6">
        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatBox label="Mean" value={data.mean.toFixed(1)} />
          <StatBox label="Median" value={data.median.toFixed(1)} />
          <StatBox label="Std Dev" value={data.std.toFixed(1)} />
          <StatBox label="IQR" value={`${data.p25.toFixed(0)}-${data.p75.toFixed(0)}`} />
        </div>

        {/* Histogram */}
        <div>
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.15em] text-txt-3">
            Quantity Distribution
          </p>
          <div className="h-36 sm:h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.histogram} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis
                  dataKey="bucket"
                  tick={{ fontSize: 9, fill: "#4d566a" }}
                  axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
                  tickLine={false}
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
                <Bar dataKey="count" fill="#00e5a0" radius={[4, 4, 0, 0]} fillOpacity={0.7} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Daily volume area chart */}
        <div>
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.15em] text-txt-3">
            Daily Volume
          </p>
          <div className="h-32 sm:h-40">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.dailyVolume} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="volumeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#818cf8" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#818cf8" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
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
                <Area
                  type="monotone"
                  dataKey="quantity"
                  stroke="#818cf8"
                  strokeWidth={1.5}
                  fill="url(#volumeGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </NotebookCell>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-surface-2/40 p-3">
      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-txt-3">{label}</p>
      <p className="mt-1 text-lg font-semibold text-txt-1">{value}</p>
    </div>
  );
}
