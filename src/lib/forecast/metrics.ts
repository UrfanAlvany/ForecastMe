export type ForecastErrorMetrics = {
  rmse: number;
  mae: number;
  mape: number;
  bias: number;
};

export function computeForecastErrorMetrics(actual: number[], predicted: number[]): ForecastErrorMetrics {
  if (actual.length === 0 || predicted.length === 0) {
    return { rmse: 0, mae: 0, mape: 0, bias: 0 };
  }

  const n = Math.min(actual.length, predicted.length);
  const errors: number[] = [];

  for (let i = 0; i < n; i++) {
    errors.push(predicted[i] - actual[i]);
  }

  const absErrors = errors.map((error) => Math.abs(error));
  const squaredErrors = errors.map((error) => error ** 2);

  const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

  const rmse = Math.sqrt(mean(squaredErrors));
  const mae = mean(absErrors);
  const bias = mean(errors);

  const pctErrors = errors
    .map((error, index) => {
      const base = actual[index];
      if (base <= 0) {
        return null;
      }
      return Math.abs(error) / base;
    })
    .filter((value): value is number => value !== null);

  const mape = pctErrors.length ? mean(pctErrors) * 100 : 0;

  return {
    rmse: Number(rmse.toFixed(2)),
    mae: Number(mae.toFixed(2)),
    mape: Number(mape.toFixed(2)),
    bias: Number(bias.toFixed(2)),
  };
}
