"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AreaChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";

/* ─── Demo Data Generation ─── */

const HISTORY_DAYS = 30;
const FORECAST_DAYS = 30;
const TOTAL_DAYS = HISTORY_DAYS + FORECAST_DAYS;
const BASE_DEMAND = 120;
const TREND_PER_DAY = 0.8;

// Weekday multipliers: Sun=0, Mon=1, ... Sat=6
const WEEKDAY_FACTOR = [0.75, 1.1, 1.1, 1.1, 1.1, 1.1, 0.85];

// Seeded pseudo-random for consistent SSR/client renders
function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807 + 0) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

type DemoPoint = {
  day: string;
  historical: number | null;
  predicted: number | null;
  actual: number | null;
  lower: number | null;
  upper: number | null;
};

function generateDemoData(): DemoPoint[] {
  const rand = seededRandom(42);
  const randActual = seededRandom(137); // separate seed for "actual" values
  const data: DemoPoint[] = [];

  for (let i = 0; i < TOTAL_DAYS; i++) {
    const weekday = i % 7;
    const trendValue = BASE_DEMAND + TREND_PER_DAY * i;
    const seasonal = trendValue * WEEKDAY_FACTOR[weekday];

    if (i < HISTORY_DAYS) {
      const noise = 1 + (rand() - 0.5) * 0.3;
      const spike = i === 18 ? 1.45 : 1;
      const value = Math.round(seasonal * noise * spike);

      data.push({
        day: `D${i + 1}`,
        historical: value,
        predicted: null,
        actual: null,
        lower: null,
        upper: null,
      });
    } else {
      const forecastIdx = i - HISTORY_DAYS;
      const bandPct = 0.08 + (0.17 * forecastIdx) / (FORECAST_DAYS - 1);
      const predicted = Math.round(seasonal);

      // "Actual" values — close to predicted but with realistic noise
      // Stays within confidence band most of the time, shows model accuracy
      const actualNoise = 1 + (randActual() - 0.5) * 0.18;
      const actualValue = Math.round(seasonal * actualNoise);

      data.push({
        day: `D${i + 1}`,
        historical: null,
        predicted,
        actual: actualValue,
        lower: Math.round(predicted * (1 - bandPct)),
        upper: Math.round(predicted * (1 + bandPct)),
      });
    }
  }

  return data;
}

const DEMO_DATA = generateDemoData();

/* ─── Animated Counter ─── */

function AnimatedCounter({
  target,
  suffix,
  duration,
  decimals = 0,
  started,
}: {
  target: number;
  suffix: string;
  duration: number;
  decimals?: number;
  started: boolean;
}) {
  const [value, setValue] = useState(0);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    if (!started) {
      cancelAnimationFrame(frameRef.current);
      return;
    }

    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(eased * target);

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(tick);
      }
    };

    frameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameRef.current);
  }, [started, target, duration]);

  const formatted =
    decimals > 0
      ? (started ? value : 0).toFixed(decimals)
      : (started ? value : 0) >= 1000
        ? Math.round(started ? value : 0).toLocaleString("en-US")
        : String(Math.round(started ? value : 0));

  return (
    <span>
      {formatted}
      {suffix}
    </span>
  );
}

/* ─── Hero Chart ─── */

export function HeroChart() {
  const [revealIndex, setRevealIndex] = useState(0);
  const [showActual, setShowActual] = useState(false);
  const [countersStarted, setCountersStarted] = useState(false);
  const [hoveredData, setHoveredData] = useState<DemoPoint | null>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const intervalRef = useRef<ReturnType<typeof setInterval>>(undefined);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    clearInterval(intervalRef.current);
  }, []);

  const addTimer = (fn: () => void, ms: number) => {
    timersRef.current.push(setTimeout(fn, ms));
  };

  const startAnimation = useCallback(() => {
    clearAllTimers();
    setRevealIndex(0);
    setShowActual(false);
    setCountersStarted(false);

    // Start counters
    addTimer(() => setCountersStarted(true), 300);

    // After 500ms, reveal forecast points one by one
    addTimer(() => {
      let idx = 0;
      intervalRef.current = setInterval(() => {
        idx++;
        setRevealIndex(idx);

        if (idx >= FORECAST_DAYS) {
          clearInterval(intervalRef.current);

          // After forecast fully drawn, pause 600ms then reveal "actual" line
          addTimer(() => setShowActual(true), 600);

          // After showing everything, pause 4s then loop
          addTimer(() => startAnimation(), 5000);
        }
      }, 80);
    }, 500);
  }, [clearAllTimers]);

  useEffect(() => {
    startAnimation();
    return clearAllTimers;
  }, [startAnimation, clearAllTimers]);

  // Build visible data: all historical + revealed forecast points
  // For forecast points, only include "actual" if showActual is true
  const visibleData = DEMO_DATA.slice(0, HISTORY_DAYS + revealIndex).map((point, i) => {
    if (i >= HISTORY_DAYS && !showActual) {
      return { ...point, actual: null };
    }
    return point;
  });

  const tickDays = ["D1", "D15", "D30", "D45", "D60"];

  // Custom dot for the leading edge of forecast
  const renderActiveDot = (props: { cx?: number; cy?: number; index?: number }) => {
    const { cx, cy, index } = props;
    // Only show on the last revealed forecast point
    const lastForecastIdx = HISTORY_DAYS + revealIndex - 1;
    if (index !== lastForecastIdx || revealIndex === 0) return null;

    return (
      <g>
        {/* Glow pulse */}
        <circle
          cx={cx}
          cy={cy}
          r={12}
          fill="#00e5a0"
          opacity={0.2}
          style={{
            animation: "pulse 1.5s ease-in-out infinite",
          }}
        />
        <circle
          cx={cx}
          cy={cy}
          r={6}
          fill="#00e5a0"
          opacity={0.4}
        />
        <circle
          cx={cx}
          cy={cy}
          r={3}
          fill="#00e5a0"
        />
      </g>
    );
  };

  return (
    <div>
      {/* Hover tooltip */}
      {hoveredData && (
        <div className="absolute -top-16 left-1/2 -translate-x-1/2 z-10 rounded-lg border border-accent/20 bg-surface-1/95 backdrop-blur-sm px-4 py-2 shadow-xl">
          <div className="flex items-center gap-4 text-xs">
            <span className="text-txt-3">{hoveredData.day}</span>
            {hoveredData.historical && (
              <span className="text-txt-1">Historical: <strong>{hoveredData.historical}</strong></span>
            )}
            {hoveredData.predicted && (
              <span className="text-accent">Forecast: <strong>{hoveredData.predicted}</strong></span>
            )}
            {hoveredData.actual && showActual && (
              <span className="text-accent-warm">Actual: <strong>{hoveredData.actual}</strong></span>
            )}
          </div>
        </div>
      )}

      <div className="h-[400px] w-full md:h-[460px] lg:h-[500px] relative">
        {/* Glow overlay for premium feel */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-transparent via-accent/[0.02] to-transparent" />

        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={visibleData}
            margin={{ top: 20, right: 12, left: -16, bottom: 0 }}
            onMouseMove={(state: unknown) => {
              const hoverState = state as { activePayload?: Array<{ payload?: DemoPoint }> } | null;
              if (hoverState?.activePayload?.[0]?.payload) {
                setHoveredData(hoverState.activePayload[0].payload);
              }
            }}
            onMouseLeave={() => setHoveredData(null)}
          >
            <defs>
              {/* Enhanced gradient for confidence band */}
              <linearGradient id="heroBand" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00e5a0" stopOpacity={0.25} />
                <stop offset="50%" stopColor="#00e5a0" stopOpacity={0.12} />
                <stop offset="100%" stopColor="#00e5a0" stopOpacity={0.02} />
              </linearGradient>

              {/* Glow filter for lines */}
              <filter id="glowGreen" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              <filter id="glowWhite" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              <filter id="glowAmber" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              {/* Historical line gradient */}
              <linearGradient id="historicalGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#9ca3af" stopOpacity={0.5} />
                <stop offset="50%" stopColor="#e8ecf4" stopOpacity={1} />
                <stop offset="100%" stopColor="#e8ecf4" stopOpacity={1} />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(255,255,255,0.04)"
              vertical={false}
            />
            <XAxis
              dataKey="day"
              tick={{ fontSize: 10, fill: "#4d566a" }}
              axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
              tickLine={false}
              ticks={tickDays}
            />
            <YAxis
              tick={{ fontSize: 10, fill: "#4d566a" }}
              axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
              tickLine={false}
              width={45}
              domain={[60, 210]}
            />

            {/* Confidence band - upper bound (subtle dashed line) */}
            <Line
              type="monotone"
              dataKey="upper"
              stroke="rgba(0, 229, 160, 0.3)"
              strokeWidth={1}
              strokeDasharray="4 4"
              dot={false}
              isAnimationActive={false}
              connectNulls={false}
            />
            {/* Confidence band - lower bound (subtle dashed line) */}
            <Line
              type="monotone"
              dataKey="lower"
              stroke="rgba(0, 229, 160, 0.3)"
              strokeWidth={1}
              strokeDasharray="4 4"
              dot={false}
              isAnimationActive={false}
              connectNulls={false}
            />

            {/* Historical line (white solid with subtle glow) */}
            <Line
              type="monotone"
              dataKey="historical"
              stroke="url(#historicalGradient)"
              strokeWidth={2.5}
              dot={false}
              isAnimationActive={false}
              connectNulls={false}
              filter="url(#glowWhite)"
            />

            {/* Predicted line (green dashed with glow) */}
            <Line
              type="monotone"
              dataKey="predicted"
              stroke="#00e5a0"
              strokeWidth={2.5}
              dot={renderActiveDot}
              strokeDasharray="6 3"
              isAnimationActive={false}
              connectNulls={false}
              filter="url(#glowGreen)"
            />

            {/* Actual line (warm amber, appears after forecast) */}
            <Line
              type="monotone"
              dataKey="actual"
              stroke="#fbbf24"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
              connectNulls={false}
              strokeOpacity={showActual ? 0.9 : 0}
              filter={showActual ? "url(#glowAmber)" : undefined}
            />
          </AreaChart>
        </ResponsiveContainer>

        {/* "NOW" divider line overlay */}
        <div
          className="absolute top-5 bottom-8 pointer-events-none"
          style={{ left: `calc(${(HISTORY_DAYS / TOTAL_DAYS) * 100}% + 29px)` }}
        >
          <div className="h-full w-px bg-gradient-to-b from-transparent via-white/20 to-transparent" />
          <div className="absolute -top-1 left-1/2 -translate-x-1/2 font-mono text-[9px] tracking-wider text-white/40 bg-void/80 px-1.5 py-0.5 rounded">
            NOW
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-4 md:gap-5">
        <div className="flex items-center gap-2">
          <div className="h-0.5 w-5 rounded-full bg-txt-1 shadow-[0_0_6px_rgba(232,236,244,0.5)]" />
          <span className="text-[11px] text-txt-3">Historical</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-0.5 w-5 rounded-full shadow-[0_0_8px_rgba(0,229,160,0.6)]" style={{ backgroundImage: "repeating-linear-gradient(90deg, #00e5a0 0 6px, transparent 6px 9px)" }} />
          <span className="text-[11px] text-txt-3">Forecast</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-0.5 w-5 rounded-full bg-accent-warm shadow-[0_0_6px_rgba(251,191,36,0.5)]" />
          <span className="text-[11px] text-txt-3">Actual</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-3 w-5 rounded-sm bg-gradient-to-b from-accent/25 to-accent/5" />
          <span className="text-[11px] text-txt-3">Confidence Band</span>
        </div>
      </div>

      {/* Animated counters - enhanced styling */}
      <div className="mt-5 grid grid-cols-3 gap-3">
        <div className="group rounded-xl border border-accent/20 bg-gradient-to-b from-surface-1/80 to-surface-1/40 px-3 py-3.5 text-center transition-all duration-300 hover:border-accent/40 hover:shadow-[0_0_20px_rgba(0,229,160,0.1)]">
          <p className="text-lg font-semibold text-accent md:text-xl">
            <AnimatedCounter target={14283} suffix=" rows" duration={1500} started={countersStarted} />
          </p>
          <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-txt-3">
            Parsed
          </p>
        </div>
        <div className="group rounded-xl border border-white/10 bg-gradient-to-b from-surface-1/80 to-surface-1/40 px-3 py-3.5 text-center transition-all duration-300 hover:border-white/20 hover:shadow-[0_0_20px_rgba(255,255,255,0.05)]">
          <p className="text-lg font-semibold text-txt-1 md:text-xl">
            <AnimatedCounter target={2.1} suffix="s" duration={800} decimals={1} started={countersStarted} />
          </p>
          <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-txt-3">
            Runtime
          </p>
        </div>
        <div className="group rounded-xl border border-accent/20 bg-gradient-to-b from-surface-1/80 to-surface-1/40 px-3 py-3.5 text-center transition-all duration-300 hover:border-accent/40 hover:shadow-[0_0_20px_rgba(0,229,160,0.1)]">
          <p className="text-lg font-semibold text-accent md:text-xl">
            <AnimatedCounter target={94} suffix="%" duration={1200} started={countersStarted} />
          </p>
          <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-txt-3">
            Accuracy
          </p>
        </div>
      </div>

      {/* Keyframe for pulse animation */}
      <style jsx>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.2; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(1.5); }
        }
      `}</style>
    </div>
  );
}
