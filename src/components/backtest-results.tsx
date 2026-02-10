"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { BacktestResult } from "@/lib/workspace/types";

type Props = {
  result: BacktestResult;
  meanDemand: number;
};

export function BacktestResults({ result, meanDemand }: Props) {
  const { metrics, points, trainingRange, holdoutRange } = result;

  // Interpretation based on relative RMSE vs mean
  const relativeRmse = meanDemand > 0 ? metrics.rmse / meanDemand : 1;
  const quality =
    relativeRmse < 0.15
      ? { label: "Excellent", color: "text-accent", bg: "bg-accent/10 border-accent/20" }
      : relativeRmse < 0.3
        ? { label: "Good", color: "text-accent", bg: "bg-accent/10 border-accent/20" }
        : relativeRmse < 0.5
          ? { label: "Fair", color: "text-accent-warm", bg: "bg-accent-warm/10 border-accent-warm/20" }
          : { label: "Weak", color: "text-accent-rose", bg: "bg-accent-rose/10 border-accent-rose/20" };

  // Build chart data from holdout actual/predicted points
  const chartData = points.map((p) => ({
    date: p.date,
    actual: p.actual,
    predicted: p.predicted,
    lower: p.lower,
    upper: p.upper,
  }));

  return (
    <div className="space-y-5" style={{ animation: "fade-up 0.5s ease-out both" }}>
      {/* Quality badge */}
      <div className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 ${quality.bg}`}>
        <div className={`h-2 w-2 rounded-full ${quality.color === "text-accent" ? "bg-accent" : quality.color === "text-accent-warm" ? "bg-accent-warm" : "bg-accent-rose"}`} />
        <span className={`text-sm font-semibold ${quality.color}`}>{quality.label} Model Fit</span>
        <span className="text-xs text-txt-3">
          ({metrics.trainingDays} training days, {metrics.holdoutDays} holdout days)
        </span>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <MetricCard
          label="RMSE"
          value={metrics.rmse.toFixed(1)}
          detail="Root Mean Squared Error"
          quality={relativeRmse < 0.3 ? "good" : relativeRmse < 0.5 ? "fair" : "bad"}
        />
        <MetricCard
          label="MAE"
          value={metrics.mae.toFixed(1)}
          detail="Mean Absolute Error"
          quality={metrics.mae / Math.max(1, meanDemand) < 0.25 ? "good" : "fair"}
        />
        <MetricCard
          label="MAPE"
          value={`${metrics.mape.toFixed(1)}%`}
          detail="Mean Abs % Error"
          quality={metrics.mape < 20 ? "good" : metrics.mape < 40 ? "fair" : "bad"}
        />
        <MetricCard
          label="Bias"
          value={metrics.bias > 0 ? `+${metrics.bias.toFixed(1)}` : metrics.bias.toFixed(1)}
          detail={metrics.bias > 0 ? "Over-predicting" : metrics.bias < 0 ? "Under-predicting" : "Balanced"}
          quality={Math.abs(metrics.bias) / Math.max(1, meanDemand) < 0.1 ? "good" : "fair"}
        />
        <MetricCard
          label="Over %"
          value={`${metrics.overPredictionRate}%`}
          detail="Days over-predicted"
          quality="neutral"
        />
        <MetricCard
          label="Under %"
          value={`${metrics.underPredictionRate}%`}
          detail="Days under-predicted"
          quality="neutral"
        />
      </div>

      {/* Overlay chart */}
      <div className="rounded-[20px] border border-[var(--border-subtle)] bg-surface-1 p-5">
        <div className="mb-3 flex items-center justify-between">
          <h4 className="text-sm font-semibold text-txt-1">Backtest Overlay</h4>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <div className="h-0.5 w-3 bg-txt-1" />
              <span className="text-[10px] text-txt-3">Actual</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-0.5 w-3 bg-accent" style={{ borderTop: "2px dashed #00e5a0" }} />
              <span className="text-[10px] text-txt-3">Predicted</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-2 w-3 rounded-sm bg-accent/15" />
              <span className="text-[10px] text-txt-3">Confidence</span>
            </div>
          </div>
        </div>
        <div className="h-[260px] sm:h-[320px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="backtestBand" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00e5a0" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#00e5a0" stopOpacity={0.02} />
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
                formatter={(value) => {
                  if (value === null || value === undefined) return ["-", ""];
                  return [Number(value).toFixed(1), ""];
                }}
              />
              <Area
                type="monotone"
                dataKey="upper"
                stroke="none"
                fill="url(#backtestBand)"
                fillOpacity={1}
                activeDot={false}
              />
              <Area
                type="monotone"
                dataKey="lower"
                stroke="none"
                fill="var(--color-void, #04060c)"
                fillOpacity={1}
                activeDot={false}
              />
              <Line
                type="monotone"
                dataKey="actual"
                stroke="#e8ecf4"
                strokeWidth={2}
                dot={false}
                name="Actual"
              />
              <Line
                type="monotone"
                dataKey="predicted"
                stroke="#00e5a0"
                strokeWidth={2}
                strokeDasharray="6 3"
                dot={false}
                name="Predicted"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Interpretation */}
      <div className={`rounded-xl border p-4 ${quality.bg}`}>
        <p className={`text-sm font-medium ${quality.color}`}>
          {quality.label} fit
          {quality.label === "Excellent" && " — The model closely tracks actual demand. Safe to forecast."}
          {quality.label === "Good" && " — The model captures the general pattern well. Forecast should be reliable."}
          {quality.label === "Fair" && " — The model captures broad trends but misses some variation. Consider adjusting parameters."}
          {quality.label === "Weak" && " — The model struggles with this data. Consider toggling seasonality/trend or checking data quality."}
        </p>
        <p className="mt-1 text-xs text-txt-3">
          Holdout: {holdoutRange.start} to {holdoutRange.end} &middot; Training: {trainingRange.start} to {trainingRange.end}
        </p>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  detail,
  quality,
}: {
  label: string;
  value: string;
  detail: string;
  quality: "good" | "fair" | "bad" | "neutral";
}) {
  const color =
    quality === "good"
      ? "text-accent"
      : quality === "fair"
        ? "text-accent-warm"
        : quality === "bad"
          ? "text-accent-rose"
          : "text-txt-1";

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-surface-2/40 p-3">
      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-txt-3">{label}</p>
      <p className={`mt-1 text-lg font-semibold ${color}`}>{value}</p>
      <p className="mt-0.5 text-[10px] text-txt-3">{detail}</p>
    </div>
  );
}
