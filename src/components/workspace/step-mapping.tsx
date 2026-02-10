"use client";

import { useEffect, useMemo, useState } from "react";

import { useWorkspaceDispatch, useWorkspaceState } from "@/lib/workspace/context";
import type { CanonicalColumn, ColumnMapping, ColumnProfile } from "@/lib/forecast/types";
import type { ParsedDataset } from "@/lib/workspace/types";

const CANONICAL_FIELDS: Array<{ key: CanonicalColumn; label: string; required: boolean }> = [
  { key: "date", label: "Date", required: true },
  { key: "itemId", label: "Item ID", required: true },
  { key: "quantity", label: "Quantity", required: true },
  { key: "price", label: "Price", required: false },
  { key: "promo", label: "Promo Flag", required: false },
  { key: "stock", label: "Stock On Hand", required: false },
];

type MappingUpdateResponse = {
  mapping: ColumnMapping;
  availableItems: { itemId: string; totalQty: number }[];
  dateRange: { min: string; max: string } | null;
  profiles: ColumnProfile[];
};

function updateDataset(dataset: ParsedDataset, patch: MappingUpdateResponse): ParsedDataset {
  return {
    ...dataset,
    mapping: patch.mapping,
    availableItems: patch.availableItems,
    dateRange: patch.dateRange,
    profiles: patch.profiles,
  };
}

export function StepMapping() {
  const { parsedDataset } = useWorkspaceState();
  const dispatch = useWorkspaceDispatch();

  const [draftMapping, setDraftMapping] = useState<ColumnMapping | null>(parsedDataset?.mapping ?? null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    if (parsedDataset) {
      setDraftMapping(parsedDataset.mapping);
      setError(null);
    }
  }, [parsedDataset]);

  const profileByColumn = useMemo(() => {
    const map = new Map<string, ColumnProfile>();
    parsedDataset?.profiles.forEach((profile) => map.set(profile.column, profile));
    return map;
  }, [parsedDataset]);

  if (!parsedDataset || !draftMapping) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-lg text-txt-2">No data uploaded yet.</p>
        <button
          onClick={() => dispatch({ type: "SET_STEP", step: "upload" })}
          className="btn-primary mt-6"
        >
          Upload CSV
        </button>
      </div>
    );
  }

  const usedByOther = (canonical: CanonicalColumn): Set<string> => {
    const used = new Set<string>();

    for (const field of CANONICAL_FIELDS) {
      if (field.key === canonical) {
        continue;
      }
      const selected = draftMapping[field.key].sourceColumn;
      if (selected) {
        used.add(selected);
      }
    }

    return used;
  };

  const setFieldColumn = (canonical: CanonicalColumn, sourceColumn: string | null) => {
    setDraftMapping((prev) => {
      if (!prev) {
        return prev;
      }

      return {
        ...prev,
        [canonical]: {
          ...prev[canonical],
          sourceColumn,
          confidence: sourceColumn ? prev[canonical].confidence : 0,
          reason: sourceColumn ? "User-selected mapping" : "Disabled by user",
        },
      };
    });
  };

  const onRunAiRemap = async () => {
    setAiLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/ai/map-columns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: parsedDataset.sessionId }),
      });

      const payload = (await response.json()) as { mapping: ColumnMapping | null; reasoning?: string; error?: string };

      if (!response.ok) {
        throw new Error(payload.error ?? "AI remap failed.");
      }

      if (payload.mapping) {
        setDraftMapping(payload.mapping);
      } else {
        setError(payload.reasoning ?? "AI remap was not available.");
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "AI remap failed.");
    } finally {
      setAiLoading(false);
    }
  };

  const onSaveAndContinue = async () => {
    setSaving(true);
    setError(null);

    try {
      const response = await fetch("/api/forecast/mapping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: parsedDataset.sessionId,
          mapping: draftMapping,
        }),
      });

      const payload = (await response.json()) as MappingUpdateResponse | { error: string };

      if (!response.ok || "error" in payload) {
        throw new Error("error" in payload ? payload.error : "Failed to save mapping.");
      }

      dispatch({ type: "SET_PARSED_DATASET", dataset: updateDataset(parsedDataset, payload) });
      dispatch({ type: "SET_STEP", step: "analysis" });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to save mapping.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl italic text-txt-1">Review Column Mapping</h2>
          <p className="mt-2 text-sm text-txt-2">
            Confirm auto-detected columns before analysis. You can include or remove optional fields.
          </p>
        </div>

        <button
          type="button"
          onClick={onRunAiRemap}
          disabled={aiLoading || saving}
          className="rounded-xl border border-accent-indigo/20 bg-accent-indigo/10 px-4 py-2 text-sm font-medium text-accent-indigo transition hover:bg-accent-indigo/20 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {aiLoading ? "Running AI..." : "AI Remap"}
        </button>
      </div>

      <p className="text-xs text-txt-3">
        AI remap needs `GEMINI_API_KEY`. Without it, the app uses heuristic mapping only.
      </p>

      <div className="rounded-[20px] border border-[var(--border-subtle)] bg-surface-1 p-6">
        <div className="space-y-3">
          {CANONICAL_FIELDS.map((field) => {
            const used = usedByOther(field.key);
            const current = draftMapping[field.key].sourceColumn;

            return (
              <div key={field.key} className="grid gap-2 rounded-xl border border-[var(--border-subtle)] bg-surface-2/40 p-3 md:grid-cols-[160px_1fr_1fr] md:items-center">
                <div>
                  <p className="text-sm font-medium text-txt-1">{field.label}</p>
                  <p className="text-xs text-txt-3">{field.required ? "Required" : "Optional"}</p>
                </div>

                <select
                  value={current ?? ""}
                  onChange={(event) => {
                    const value = event.target.value;
                    setFieldColumn(field.key, value ? value : null);
                  }}
                  className="w-full rounded-lg border border-[var(--border-default)] bg-surface-1 px-3 py-2 text-sm text-txt-1 outline-none"
                >
                  <option value="">{field.required ? "Select column..." : "Not used"}</option>
                  {parsedDataset.headers.map((header) => (
                    <option key={header} value={header} disabled={used.has(header) && header !== current}>
                      {header}
                    </option>
                  ))}
                </select>

                <p className="text-xs text-txt-3">
                  {current ? (
                    <>
                      {Math.round(draftMapping[field.key].confidence * 100)}% confidence
                      {profileByColumn.get(current)
                        ? ` • non-null ${(profileByColumn.get(current)!.nonNullRate * 100).toFixed(0)}%`
                        : ""}
                    </>
                  ) : (
                    "No column selected"
                  )}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-[20px] border border-[var(--border-subtle)] bg-surface-1 p-6">
        <h3 className="text-base font-semibold text-txt-1">Detected Column Profiles</h3>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {parsedDataset.profiles.map((profile) => (
            <div key={profile.column} className="rounded-lg border border-[var(--border-subtle)] bg-surface-2/30 p-3">
              <p className="text-sm font-medium text-txt-1">{profile.column}</p>
              <p className="mt-1 text-xs text-txt-3">
                Non-null {(profile.nonNullRate * 100).toFixed(0)}% • Numeric {(profile.numericRate * 100).toFixed(0)}% • Date {(profile.dateRate * 100).toFixed(0)}%
              </p>
              <p className="mt-1 text-xs text-txt-3">Samples: {profile.sampleValues.join(" | ") || "-"}</p>
            </div>
          ))}
        </div>
      </div>

      {error ? (
        <p className="rounded-lg border border-accent-rose/20 bg-accent-rose/5 px-4 py-2.5 text-sm text-accent-rose">
          {error}
        </p>
      ) : null}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onSaveAndContinue}
          disabled={saving}
          className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Mapping & Continue"}
        </button>
      </div>
    </div>
  );
}
