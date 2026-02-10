"use client";

import Link from "next/link";

import { useWorkspaceState } from "@/lib/workspace/context";
import { STEP_META, STEP_ORDER, type WorkspaceStep } from "@/lib/workspace/types";

const FREE_ROW_LIMIT = 50_000;

function stepIndex(step: WorkspaceStep): number {
  return STEP_ORDER.indexOf(step);
}

function usageColor(pct: number): string {
  if (pct > 95) return "bg-accent-rose";
  if (pct > 80) return "bg-accent-warm";
  return "bg-accent";
}

export function WorkspaceHeader() {
  const { step, parsedDataset } = useWorkspaceState();
  const currentIdx = stepIndex(step);

  const rowCount = parsedDataset?.rowCount ?? 0;
  const usagePercent = Math.min((rowCount / FREE_ROW_LIMIT) * 100, 100);
  const showUsage = !!parsedDataset;

  return (
    <header className="glass-heavy sticky top-0 z-40 border-b border-[var(--border-subtle)]">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-3.5 md:px-8">
        {/* Logo + breadcrumb */}
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2.5 transition hover:opacity-80">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent/10">
              <div className="h-2 w-2 rounded-sm bg-accent" />
            </div>
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-txt-3">
              ForecastMe
            </span>
          </Link>
          <span className="text-txt-3">/</span>
          <span className="text-sm font-medium text-txt-1">Workspace</span>
        </div>

        {/* Step progress (desktop) */}
        <div className="hidden items-center gap-1 md:flex">
          {STEP_ORDER.map((s, i) => {
            const meta = STEP_META[s];
            const isActive = i === currentIdx;
            const isCompleted = i < currentIdx;

            return (
              <div key={s} className="flex items-center">
                {i > 0 && (
                  <div
                    className={`mx-1.5 h-px w-6 transition-colors ${
                      isCompleted ? "bg-accent/50" : "bg-[var(--border-subtle)]"
                    }`}
                  />
                )}
                <div className="flex items-center gap-2">
                  <div
                    className={`flex h-6 w-6 items-center justify-center rounded-full font-mono text-[10px] font-medium transition-all ${
                      isActive
                        ? "border border-accent/40 bg-accent/15 text-accent"
                        : isCompleted
                          ? "bg-accent/20 text-accent"
                          : "border border-[var(--border-subtle)] bg-surface-2 text-txt-3"
                    }`}
                  >
                    {isCompleted ? (
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="1.5,5.5 4,8 8.5,2.5" />
                      </svg>
                    ) : (
                      meta.num
                    )}
                  </div>
                  <span
                    className={`text-xs font-medium transition-colors ${
                      isActive ? "text-txt-1" : isCompleted ? "text-txt-2" : "text-txt-3"
                    }`}
                  >
                    {meta.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right side: usage bar (desktop) + mobile step indicator */}
        <div className="flex items-center gap-4">
          {/* Desktop usage bar */}
          {showUsage && (
            <div className="hidden items-center gap-2.5 md:flex">
              <span className="text-[11px] tabular-nums text-txt-3">
                {rowCount.toLocaleString()} / {FREE_ROW_LIMIT.toLocaleString()} rows
              </span>
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-3">
                <div
                  className={`h-full rounded-full transition-all ${usageColor(usagePercent)}`}
                  style={{ width: `${usagePercent}%` }}
                />
              </div>
            </div>
          )}

          {/* Mobile step indicator + compact usage bar */}
          <div className="flex items-center gap-2 md:hidden">
            <span className="font-mono text-xs font-medium text-accent">
              {STEP_META[step].num}
            </span>
            <span className="text-xs text-txt-2">{STEP_META[step].label}</span>
            {showUsage && (
              <div className="ml-1 h-1 w-12 overflow-hidden rounded-full bg-surface-3">
                <div
                  className={`h-full rounded-full transition-all ${usageColor(usagePercent)}`}
                  style={{ width: `${usagePercent}%` }}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
