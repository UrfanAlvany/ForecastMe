from __future__ import annotations

from datetime import date, timedelta
from math import pi, sqrt
from typing import Literal

import numpy as np
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="ForecastMe ML Worker", version="0.3.0")

ModelType = Literal["lightgbm", "catboost"]
BASE_LAGS = [1, 2, 3, 7, 14, 21, 28]
BASE_WINDOWS = [7, 14, 28]
EWM_SPANS = [7, 14, 28]


class SeriesPoint(BaseModel):
    date: date
    y: float


class ForecastRequest(BaseModel):
    model_type: ModelType
    horizon_days: int = Field(ge=1, le=90)
    include_seasonality: bool = True
    include_trend: bool = True
    series: list[SeriesPoint]


class ForecastPoint(BaseModel):
    date: date
    predicted: float
    lower: float
    upper: float


class ForecastResponse(BaseModel):
    modelLabel: str
    forecast: list[ForecastPoint]


def _active_lags(series_len: int) -> list[int]:
    max_lag = max(4, min(28, series_len // 2))
    lags = [lag for lag in BASE_LAGS if lag <= max_lag]

    if len(lags) < 3:
        lags = list(range(1, min(5, max_lag) + 1))

    return lags


def _active_windows(max_lag: int) -> list[int]:
    windows = [window for window in BASE_WINDOWS if window <= max_lag]
    if not windows:
        windows = [max(3, max_lag)]
    return windows


def _linear_slope(values: np.ndarray) -> float:
    n = len(values)
    if n < 2:
        return 0.0

    x = np.arange(n, dtype=float)
    x_mean = float(np.mean(x))
    y_mean = float(np.mean(values))

    numerator = float(np.sum((x - x_mean) * (values - y_mean)))
    denominator = float(np.sum((x - x_mean) ** 2))

    if denominator == 0:
        return 0.0

    return numerator / denominator


def _ewm_mean(values: np.ndarray, span: int) -> float:
    """Compute exponentially weighted mean (last value of EWM series)."""
    alpha = 2.0 / (span + 1.0)
    result = float(values[0])
    for i in range(1, len(values)):
        result = alpha * float(values[i]) + (1.0 - alpha) * result
    return result


def _calendar_features(target_date: date) -> list[float]:
    dow = float(target_date.weekday())
    day = float(target_date.day)
    month = float(target_date.month)
    week_of_year = float(target_date.isocalendar()[1])

    return [
        dow,
        1.0 if dow >= 5 else 0.0,
        np.sin(2 * pi * dow / 7),
        np.cos(2 * pi * dow / 7),
        np.sin(2 * pi * day / 31),
        np.cos(2 * pi * day / 31),
        np.sin(2 * pi * month / 12),
        np.cos(2 * pi * month / 12),
        # Week-of-year cyclical encoding (captures annual seasonality better)
        np.sin(2 * pi * week_of_year / 52),
        np.cos(2 * pi * week_of_year / 52),
        # Quarter encoding
        float((target_date.month - 1) // 3),
        # Day-of-year progress (0..1)
        float(target_date.timetuple().tm_yday) / 366.0,
    ]


def _build_feature_row(
    history_values: np.ndarray,
    target_date: date,
    time_index: int,
    lags: list[int],
    windows: list[int],
    include_seasonality: bool,
    include_trend: bool,
) -> list[float]:
    row: list[float] = []
    n = len(history_values)

    # ── Autoregressive lags ──
    for lag in lags:
        row.append(float(history_values[-lag]))

    # ── Lag ratios (lag_t / lag_t-7) — captures week-over-week change at each lag ──
    for lag in lags:
        if lag + 7 <= n:
            denom = float(history_values[-(lag + 7)])
            row.append(float(history_values[-lag]) / denom if abs(denom) > 1e-6 else 1.0)
        else:
            row.append(1.0)

    # ── Rolling window features ──
    for window in windows:
        window_values = history_values[-window:]
        mean_value = float(np.mean(window_values))
        std_value = float(np.std(window_values))
        last_value = float(history_values[-1])

        row.extend(
            [
                mean_value,
                std_value,
                float(np.min(window_values)),
                float(np.max(window_values)),
                last_value - mean_value,
                # Coefficient of variation for this window
                std_value / mean_value if abs(mean_value) > 1e-6 else 0.0,
            ]
        )

    # ── Exponential weighted moving averages ──
    for span in EWM_SPANS:
        window_size = min(span * 3, n)
        if window_size >= 2:
            row.append(_ewm_mean(history_values[-window_size:], span))
        else:
            row.append(float(history_values[-1]))

    # ── Expanding mean (cumulative mean of all history) ──
    row.append(float(np.mean(history_values)))

    # ── Momentum features ──
    last = float(history_values[-1])
    prev = float(history_values[-2]) if n >= 2 else last
    row.append(last - prev)  # day-over-day change

    weekly_lag = 7 if 7 in lags else lags[-1]
    row.append(last - float(history_values[-weekly_lag]))  # weekly change

    long_mean = float(np.mean(history_values[-windows[-1]:]))
    denom = long_mean if abs(long_mean) > 1e-6 else 1.0
    row.append(last / denom)  # normalized last value

    # ── Diff features (rate of change) ──
    if n >= 3:
        row.append(float(history_values[-1]) - 2 * float(history_values[-2]) + float(history_values[-3]))
    else:
        row.append(0.0)

    # ── Same-weekday lags (lag 7, 14, 21 specifically — key for retail weekly patterns) ──
    for weekly_mult in [1, 2, 3]:
        same_dow_lag = 7 * weekly_mult
        if same_dow_lag <= n:
            row.append(float(history_values[-same_dow_lag]))
        else:
            row.append(float(history_values[-1]))

    # ── Rolling mean of same weekday (mean of last 4 same-DOW values) ──
    same_dow_vals = []
    for k in range(1, 5):
        idx = 7 * k
        if idx <= n:
            same_dow_vals.append(float(history_values[-idx]))
    if same_dow_vals:
        row.append(float(np.mean(same_dow_vals)))
    else:
        row.append(float(history_values[-1]))

    # ── Trend features ──
    if include_trend:
        short_window = history_values[-min(7, n):]
        long_window = history_values[-min(28, n):]

        row.extend(
            [
                _linear_slope(short_window),
                _linear_slope(long_window),
                float(time_index),
                np.log1p(float(time_index)),
            ]
        )

    # ── Calendar / seasonality features ──
    if include_seasonality:
        row.extend(_calendar_features(target_date))

    return row


def _build_supervised_features(
    values: np.ndarray,
    dates: list[date],
    include_seasonality: bool,
    include_trend: bool,
):
    lags = _active_lags(len(values))
    max_lag = max(lags)
    windows = _active_windows(max_lag)

    if len(values) <= max_lag + 1:
        raise ValueError(f"Need at least {max_lag + 2} daily points for boosting models.")

    x_rows = []
    y_rows = []

    for target_idx in range(max_lag, len(values)):
        history = values[:target_idx]
        row = _build_feature_row(
            history_values=history,
            target_date=dates[target_idx],
            time_index=target_idx,
            lags=lags,
            windows=windows,
            include_seasonality=include_seasonality,
            include_trend=include_trend,
        )
        x_rows.append(row)
        y_rows.append(values[target_idx])

    if len(x_rows) < 6:
        raise ValueError("Need more history for advanced models (at least 6 train samples after lagging).")

    return np.array(x_rows, dtype=float), np.array(y_rows, dtype=float), lags, windows


def _fit_model(model_type: ModelType, x_train: np.ndarray, y_train: np.ndarray):
    if model_type == "lightgbm":
        try:
            from lightgbm import LGBMRegressor
        except ImportError as exc:  # pragma: no cover
            raise RuntimeError("lightgbm is not installed in worker environment.") from exc

        model = LGBMRegressor(
            n_estimators=800,
            learning_rate=0.02,
            num_leaves=63,
            max_depth=-1,
            min_child_samples=8,
            subsample=0.8,
            colsample_bytree=0.8,
            reg_alpha=0.1,
            reg_lambda=0.3,
            random_state=42,
            verbosity=-1,
        )
        model.fit(x_train, y_train)
        return model, "LightGBM"

    try:
        from catboost import CatBoostRegressor
    except ImportError as exc:  # pragma: no cover
        raise RuntimeError("catboost is not installed in worker environment.") from exc

    model = CatBoostRegressor(
        iterations=1000,
        learning_rate=0.02,
        depth=8,
        loss_function="RMSE",
        l2_leaf_reg=5.0,
        random_seed=42,
        verbose=False,
    )
    model.fit(x_train, y_train)
    return model, "CatBoost"


def _forecast_recursive(
    model,
    values: np.ndarray,
    dates: list[date],
    horizon_days: int,
    lags: list[int],
    windows: list[int],
    include_seasonality: bool,
    include_trend: bool,
):
    history_values = values.astype(float).tolist()
    history_dates = list(dates)
    predictions: list[float] = []

    for _ in range(horizon_days):
        next_date = history_dates[-1] + timedelta(days=1)

        feature_row = _build_feature_row(
            history_values=np.array(history_values, dtype=float),
            target_date=next_date,
            time_index=len(history_values),
            lags=lags,
            windows=windows,
            include_seasonality=include_seasonality,
            include_trend=include_trend,
        )

        pred = float(model.predict(np.array([feature_row], dtype=float))[0])
        pred = max(0.0, pred)

        predictions.append(pred)
        history_values.append(pred)
        history_dates.append(next_date)

    return np.array(predictions, dtype=float)


@app.post("/forecast", response_model=ForecastResponse)
def forecast(request: ForecastRequest):
    if len(request.series) < 20:
        raise HTTPException(status_code=400, detail="Need at least 20 daily points for advanced models.")

    ordered = sorted(request.series, key=lambda point: point.date)
    values = np.array([point.y for point in ordered], dtype=float)
    dates = [point.date for point in ordered]

    try:
        x_train, y_train, lags, windows = _build_supervised_features(
            values,
            dates,
            request.include_seasonality,
            request.include_trend,
        )
        model, model_label = _fit_model(request.model_type, x_train, y_train)

        in_sample_pred = np.array(model.predict(x_train), dtype=float)
        residuals = y_train - in_sample_pred

        residual_std = float(np.std(residuals))
        safety_floor = max(0.5, float(np.mean(np.abs(y_train))) * 0.08)
        residual_std = max(residual_std, safety_floor)

        preds = _forecast_recursive(
            model,
            values,
            dates,
            request.horizon_days,
            lags,
            windows,
            request.include_seasonality,
            request.include_trend,
        )

        last_date = dates[-1]
        points: list[ForecastPoint] = []

        for step, prediction in enumerate(preds, start=1):
            margin = 1.96 * residual_std * sqrt(step)
            future_date = last_date + timedelta(days=step)
            points.append(
                ForecastPoint(
                    date=future_date,
                    predicted=round(float(prediction), 2),
                    lower=round(max(0.0, float(prediction - margin)), 2),
                    upper=round(float(prediction + margin), 2),
                )
            )

        return ForecastResponse(modelLabel=model_label, forecast=points)
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
