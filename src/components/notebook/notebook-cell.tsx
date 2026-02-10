"use client";

import { Component, useState, type ReactNode } from "react";

type NotebookCellProps = {
  number: string;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  children: ReactNode;
  defaultExpanded?: boolean;
};

export function NotebookCell({
  number,
  title,
  subtitle,
  icon,
  children,
  defaultExpanded = true,
}: NotebookCellProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <div className="rounded-[20px] border border-[var(--border-subtle)] bg-surface-1 transition-all">
      {/* Header — always visible */}
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center gap-3 p-5 text-left transition hover:bg-surface-2/30"
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent/10 font-mono text-[10px] font-medium text-accent">
          {number}
        </span>
        {icon && (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center text-txt-3">
            {icon}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-txt-1">{title}</h3>
          {subtitle && <p className="mt-0.5 truncate text-xs text-txt-3">{subtitle}</p>}
        </div>
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`shrink-0 text-txt-3 transition-transform ${expanded ? "rotate-180" : ""}`}
        >
          <polyline points="4,6 8,10 12,6" />
        </svg>
      </button>

      {/* Content — collapsible */}
      {expanded && (
        <div className="border-t border-[var(--border-subtle)] px-5 pb-5 pt-4">
          {children}
        </div>
      )}
    </div>
  );
}

/* ─── Error boundary wrapper for individual cells ─── */

type ErrorBoundaryProps = {
  children: ReactNode;
  fallback?: string;
};

type ErrorBoundaryState = {
  hasError: boolean;
  error: Error | null;
};

export class CellErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-[20px] border border-accent-rose/20 bg-accent-rose/[0.04] p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-rose/10">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#fb7185" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 1L1 14h14L8 1z" />
                <path d="M8 6v3" />
                <circle cx="8" cy="11.5" r="0.5" fill="#fb7185" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-accent-rose">
                {this.props.fallback ?? "This cell encountered an error"}
              </p>
              <p className="mt-1 truncate text-xs text-txt-3">
                {this.state.error?.message ?? "Unknown error"}
              </p>
            </div>
          </div>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="mt-4 rounded-lg border border-accent-rose/20 bg-accent-rose/10 px-4 py-2 text-xs font-medium text-accent-rose transition hover:bg-accent-rose/20"
          >
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
