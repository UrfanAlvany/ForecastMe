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

import { format, parseISO } from "date-fns";

import type { CleanDataPoint, ForecastPoint } from "@/lib/forecast/types";
import type { ForecastGranularity } from "@/lib/workspace/types";

type ChartPoint = {
  date: string;
  historical: number | null;
  predicted: number | null;
  lower: number | null;
  upper: number | null;
};

type ForecastChartProps = {
  historical: CleanDataPoint[];
  forecast: ForecastPoint[];
  granularity?: ForecastGranularity;
};

const toChartData = (historical: CleanDataPoint[], forecast: ForecastPoint[]): ChartPoint[] => {
  const history = historical.map((point) => ({
    date: point.date,
    historical: point.quantity,
    predicted: null,
    lower: null,
    upper: null,
  }));

  const future = forecast.map((point) => ({
    date: point.date,
    historical: null,
    predicted: point.predicted,
    lower: point.lower,
    upper: point.upper,
  }));

  return [...history, ...future];
};

function formatTick(dateStr: string, granularity: ForecastGranularity): string {
  try {
    const d = parseISO(dateStr);
    if (granularity === "monthly") return format(d, "MMM yyyy");
    return format(d, "MMM d");
  } catch {
    return dateStr;
  }
}

export function ForecastChart({ historical, forecast, granularity = "daily" }: ForecastChartProps) {
  const data = toChartData(historical, forecast);

  return (
    <div
      className="h-[260px] sm:h-[320px] md:h-[380px] w-full rounded-[20px] border border-[var(--border-subtle)] bg-surface-1 p-5"
      style={{ animation: "fade-up 0.5s ease-out both" }}
    >
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-base font-semibold text-txt-1">Demand Forecast</h3>
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-2">
            <div className="h-0.5 w-4 rounded-full bg-txt-1" />
            <span className="text-xs text-txt-3">Historical</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-0.5 w-4 rounded-full bg-accent" />
            <span className="text-xs text-txt-3">Forecast</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-2.5 w-4 rounded-sm bg-accent/15" />
            <span className="text-xs text-txt-3">Confidence</span>
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height="85%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="forecastBand" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#00e5a0" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#00e5a0" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 10, fill: "#4d566a" }}
            axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
            tickLine={false}
            minTickGap={granularity === "monthly" ? 60 : 30}
            tickFormatter={(v) => formatTick(v as string, granularity)}
          />
          <YAxis
            tick={{ fontSize: 10, fill: "#4d566a" }}
            axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
            tickLine={false}
            width={52}
          />
          <Tooltip
            contentStyle={{
              background: "rgba(11, 17, 32, 0.92)",
              backdropFilter: "blur(12px)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: "12px",
              color: "#e8ecf4",
              fontSize: "12px",
              padding: "10px 14px",
            }}
            itemStyle={{ color: "#8892a8" }}
            labelStyle={{ color: "#e8ecf4", fontWeight: 500, marginBottom: "4px" }}
            formatter={(value, name) => {
              if (value === null || value === undefined) {
                return ["-", name];
              }
              const numeric = Number(value);
              return [Number.isFinite(numeric) ? numeric.toFixed(1) : "-", name];
            }}
          />
          <Area
            type="monotone"
            dataKey="upper"
            stroke="none"
            fill="url(#forecastBand)"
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
            dataKey="historical"
            stroke="#e8ecf4"
            strokeWidth={2}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="predicted"
            stroke="#00e5a0"
            strokeWidth={2}
            dot={false}
            strokeDasharray="6 3"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
