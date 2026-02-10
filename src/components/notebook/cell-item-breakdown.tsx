"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { NotebookCell } from "@/components/notebook/notebook-cell";
import type { ItemBreakdown } from "@/lib/workspace/types";

type Props = {
  data: ItemBreakdown[];
};

const ABC_COLORS = {
  A: { bg: "bg-accent/15", text: "text-accent", border: "border-accent/20" },
  B: { bg: "bg-accent-warm/15", text: "text-accent-warm", border: "border-accent-warm/20" },
  C: { bg: "bg-surface-2/60", text: "text-txt-3", border: "border-[var(--border-subtle)]" },
};

export function CellItemBreakdown({ data }: Props) {
  const top10 = data.slice(0, 10);
  const totalQty = data.reduce((s, d) => s + d.totalQty, 0);

  const aCount = data.filter((d) => d.abcClass === "A").length;
  const bCount = data.filter((d) => d.abcClass === "B").length;
  const cCount = data.filter((d) => d.abcClass === "C").length;

  return (
    <NotebookCell
      number="06"
      title="Item Breakdown"
      subtitle={`${data.length} product${data.length !== 1 ? "s" : ""} · ${totalQty.toLocaleString()} total units`}
      icon={
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="1" y="1" width="6" height="6" rx="1" />
          <rect x="9" y="1" width="6" height="6" rx="1" />
          <rect x="1" y="9" width="6" height="6" rx="1" />
          <rect x="9" y="9" width="6" height="6" rx="1" />
        </svg>
      }
    >
      <div className="space-y-5">
        {data.length <= 1 ? (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-surface-2/40 p-4 text-center">
            <p className="text-sm text-txt-2">
              {data.length === 0
                ? "No items detected in the dataset."
                : `Single-item dataset: ${data[0].itemId}`}
            </p>
          </div>
        ) : (
          <>
            {/* ABC Summary */}
            <div className="flex items-center gap-3">
              <div className="rounded-lg border border-accent/20 bg-accent/10 px-3 py-1.5 text-xs font-medium text-accent">
                A: {aCount} item{aCount !== 1 ? "s" : ""} (≤80%)
              </div>
              <div className="rounded-lg border border-accent-warm/20 bg-accent-warm/10 px-3 py-1.5 text-xs font-medium text-accent-warm">
                B: {bCount} item{bCount !== 1 ? "s" : ""} (80-95%)
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-surface-2/60 px-3 py-1.5 text-xs font-medium text-txt-3">
                C: {cCount} item{cCount !== 1 ? "s" : ""} (95-100%)
              </div>
            </div>

            {aCount > 0 && (
              <p className="text-xs text-txt-2">
                <span className="font-medium text-accent">{aCount} A-class item{aCount !== 1 ? "s" : ""}</span>{" "}
                drive{aCount === 1 ? "s" : ""} 80% of demand
              </p>
            )}

            {/* Horizontal bar chart */}
            <div className="h-48 sm:h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={top10}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 4, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.04)"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 9, fill: "#4d566a" }}
                    axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="itemId"
                    tick={{ fontSize: 9, fill: "#8892a8" }}
                    axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
                    tickLine={false}
                    width={120}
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
                    formatter={(value) => [Number(value).toLocaleString(), "Units"]}
                  />
                  <Bar
                    dataKey="totalQty"
                    fill="#00e5a0"
                    fillOpacity={0.6}
                    radius={[0, 4, 4, 0]}
                    name="Total Qty"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Table with ABC badges */}
            <div className="max-h-48 overflow-y-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)]">
                    <th className="py-2 text-left font-mono uppercase tracking-[0.12em] text-txt-3">
                      Product
                    </th>
                    <th className="py-2 text-center font-mono uppercase tracking-[0.12em] text-txt-3">
                      Class
                    </th>
                    <th className="py-2 text-right font-mono uppercase tracking-[0.12em] text-txt-3">
                      Qty
                    </th>
                    <th className="py-2 text-right font-mono uppercase tracking-[0.12em] text-txt-3">
                      %
                    </th>
                    <th className="py-2 text-right font-mono uppercase tracking-[0.12em] text-txt-3">
                      Cum%
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((item) => {
                    const colors = ABC_COLORS[item.abcClass];
                    return (
                      <tr
                        key={item.itemId}
                        className="border-b border-[var(--border-subtle)] last:border-0"
                      >
                        <td className="py-2 text-txt-2">{item.itemId}</td>
                        <td className="py-2 text-center">
                          <span className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${colors.bg} ${colors.text} border ${colors.border}`}>
                            {item.abcClass}
                          </span>
                        </td>
                        <td className="py-2 text-right font-mono text-txt-1">
                          {item.totalQty.toLocaleString()}
                        </td>
                        <td className="py-2 text-right font-mono text-accent">
                          {item.percentage}%
                        </td>
                        <td className="py-2 text-right font-mono text-txt-3">
                          {item.cumulativePercentage}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </NotebookCell>
  );
}
