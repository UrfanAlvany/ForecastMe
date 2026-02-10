import benchmarkResults from "@/data/benchmark-results.json";
import type { ForecastModelType } from "@/lib/forecast/types";

type BenchmarkDatasetRow = {
  modelType: ForecastModelType;
  modelLabel: string;
  evaluatedWithRequestedModel: boolean;
  status: "evaluated" | "fallback";
  metrics: {
    rmse: number;
    mae: number;
    mape: number;
    bias: number;
  };
  warnings: string[];
};

type BenchmarkDataset = {
  id: string;
  label: string;
  description: string;
  targetItem: string;
  trainDays: number;
  holdoutDays: number;
  rows: BenchmarkDatasetRow[];
};

type BenchmarkReport = {
  generatedAt: string;
  notes: string[];
  datasets: BenchmarkDataset[];
};

const report = benchmarkResults as BenchmarkReport;

function qualityFromMape(mape: number): { label: string; className: string } {
  if (mape <= 20) {
    return { label: "Strong", className: "text-accent" };
  }
  if (mape <= 40) {
    return { label: "Good", className: "text-accent-indigo" };
  }
  if (mape <= 70) {
    return { label: "Fair", className: "text-accent-warm" };
  }
  return { label: "Needs tuning", className: "text-accent-rose" };
}

export function BenchmarkSection() {
  const generatedAt = new Date(report.generatedAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <section id="benchmarks" className="border-t border-[var(--border-subtle)] bg-surface-1/20">
      <div className="mx-auto max-w-[1100px] px-6 py-24 lg:px-10 lg:py-32">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-accent">
              Benchmarks
            </span>
            <h2 className="mt-4 font-[var(--font-sora)] text-[1.75rem] leading-[1.2] font-light tracking-[-0.025em] text-txt-1 md:text-[2.25rem]">
              Tested on real M5 competition data
            </h2>
            <p className="mt-3 max-w-xl text-base text-txt-2">
              Holdout evaluation on the official M5 demand dataset. You can run the same model
              comparison on your own uploaded data in workspace.
            </p>
          </div>
          <p className="text-sm text-txt-2">Generated {generatedAt}</p>
        </div>

        {report.notes.length > 0 ? (
          <div className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-surface-1/60 p-4 text-sm text-txt-2">
            {report.notes.map((note) => (
              <p key={note}>{note}</p>
            ))}
          </div>
        ) : null}

        {report.datasets.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-[var(--border-subtle)] bg-surface-1 p-6">
            <p className="text-base font-semibold text-txt-1">M5 benchmark is not loaded yet</p>
            <p className="mt-2 text-sm text-txt-2">
              Put either `benchmarks/m5/m5_sample.csv` or official M5 files (`calendar.csv` and
              `sales_train_validation.csv`) under `benchmarks/m5/`, then run `npm run benchmarks:generate`.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 lg:grid-cols-2">
            {report.datasets.map((dataset) => {
            const evaluatedRows = dataset.rows.filter((row) => row.evaluatedWithRequestedModel);
            const best = evaluatedRows[0] ?? null;
            const quality = best ? qualityFromMape(best.metrics.mape) : null;

            return (
              <article
                key={dataset.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-surface-1 p-5"
              >
                <p className="text-base font-semibold text-txt-1">{dataset.label}</p>
                <p className="mt-1 text-sm text-txt-2">{dataset.description}</p>
                <p className="mt-2 text-sm text-txt-2">
                  Target: {dataset.targetItem} • {dataset.trainDays} train / {dataset.holdoutDays} holdout days
                </p>
                {best ? (
                  <p className="mt-2 text-sm">
                    Best evaluated: <span className="font-medium text-txt-1">{best.modelLabel}</span> •{" "}
                    <span className={`font-semibold ${quality?.className}`}>{quality?.label}</span>
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-accent-warm">
                    Advanced models were not evaluated in this environment.
                  </p>
                )}

                <div className="mt-4 overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-left text-txt-2 font-medium">
                        <th className="px-2 py-2">Model</th>
                        <th className="px-2 py-2">MAPE</th>
                        <th className="px-2 py-2">RMSE</th>
                        <th className="px-2 py-2">MAE</th>
                        <th className="px-2 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dataset.rows.map((row) => (
                        <tr key={row.modelType} className="border-b border-[var(--border-subtle)]/40 text-txt-1">
                          <td className="px-2 py-2">{row.modelType}</td>
                          <td className="px-2 py-2">
                            {row.evaluatedWithRequestedModel ? `${row.metrics.mape}%` : "—"}
                          </td>
                          <td className="px-2 py-2">
                            {row.evaluatedWithRequestedModel ? row.metrics.rmse : "—"}
                          </td>
                          <td className="px-2 py-2">
                            {row.evaluatedWithRequestedModel ? row.metrics.mae : "—"}
                          </td>
                          <td className="px-2 py-2">
                            {row.evaluatedWithRequestedModel ? (
                              <span className="font-medium text-accent">Evaluated</span>
                            ) : (
                              <span className="text-accent-warm">Needs setup</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
