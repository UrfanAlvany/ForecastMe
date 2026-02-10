<div align="center">

<br>

<img src="https://img.shields.io/badge/%E2%96%B2-FORECASTME-00e5a0?style=for-the-badge&labelColor=020408" alt="ForecastMe" height="40"/>

<br><br>

**A learning project: demand forecasting from CSV upload to interactive charts.**<br>
<sub>Built to explore end-to-end ML pipelines, not as a production SaaS.</sub>

<br>

<img src="https://img.shields.io/badge/Next.js_16-black?style=flat-square&logo=next.js" alt="Next.js"/>
<img src="https://img.shields.io/badge/React_19-black?style=flat-square&logo=react&logoColor=61DAFB" alt="React"/>
<img src="https://img.shields.io/badge/TypeScript-black?style=flat-square&logo=typescript&logoColor=3178C6" alt="TypeScript"/>
<img src="https://img.shields.io/badge/Tailwind_v4-black?style=flat-square&logo=tailwindcss&logoColor=06B6D4" alt="Tailwind"/>
<img src="https://img.shields.io/badge/Python-black?style=flat-square&logo=python&logoColor=FFD43B" alt="Python"/>
<img src="https://img.shields.io/badge/CatBoost-black?style=flat-square&logo=catboost" alt="CatBoost"/>
<img src="https://img.shields.io/badge/LightGBM-black?style=flat-square" alt="LightGBM"/>

<br>

</div>

---

## What Is This

A toy project / portfolio piece that takes a CSV file with sales data and produces demand forecasts. It covers the full pipeline: parsing, column detection, statistical analysis, forecasting, and backtesting — all in a browser-based wizard.

This is **not a product**. It's an exercise in building an end-to-end ML application with a proper frontend, API layer, and model serving.

## How It Works

```
CSV Upload  →  Column Detection  →  Statistical Analysis  →  Forecast + Backtest
```

Upload a CSV with dates, product IDs, and quantities. The system auto-detects column roles, date formats (ISO, US, European, Excel serial), delimiters (comma, semicolon, tab, pipe), and international number formats — then runs analysis and forecasting.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│  Browser                                                     │
│  ┌─────────────┐  ┌──────────┐  ┌───────────┐  ┌─────────┐ │
│  │   Upload     │→ │ Analysis │→ │ Configure │→ │Forecast │ │
│  │   Step       │  │ Notebook │  │   Step    │  │ + Chart │ │
│  └─────────────┘  └──────────┘  └───────────┘  └─────────┘ │
│  React 19  ·  Recharts  ·  Context + useReducer             │
└──────────────────────────┬──────────────────────────────────┘
                           │ REST
┌──────────────────────────┴──────────────────────────────────┐
│  Next.js API Routes                                          │
│                                                              │
│  POST /api/forecast          Parse CSV, map columns          │
│  POST /api/forecast/run      Execute forecast pipeline       │
│  POST /api/forecast/backtest Hold-out validation             │
│  POST /api/analysis          Quality + trend + seasonality   │
│  POST /api/ai/map-columns    Gemini column mapping           │
│  POST /api/ai/analyze        Gemini narrative insights       │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTP (optional)
┌──────────────────────────┴──────────────────────────────────┐
│  ML Worker (FastAPI · Python)                                │
│                                                              │
│  CatBoost    1000 estimators · lr 0.02 · depth 6            │
│  LightGBM    800 estimators  · lr 0.02 · 63 leaves          │
│                                                              │
│  Hand-crafted features:                                      │
│  · Lags (1–28d) · Rolling means (7/14/28d) · EWM spans      │
│  · Same-weekday lags · Lag ratios · Expanding mean           │
│  · 2nd-order differencing · Calendar cyclical encoding       │
└─────────────────────────────────────────────────────────────┘
```

## What I Learned Building This

- **CSV parsing is harder than it looks** — BOM stripping, delimiter detection, European number formats (`1.234,56`), ambiguous date formats (DD/MM vs MM/DD), Excel serial dates
- **Holt-Winters with grid search** — 128 parameter combinations with automatic multiplicative/additive mode selection works surprisingly well as a baseline
- **Hand-crafted features matter** — lag ratios, same-weekday lags, rolling EWM spans, and calendar encoding gave CatBoost/LightGBM a significant edge over raw features
- **AI integration should degrade gracefully** — Gemini-powered column mapping falls back to heuristics when no API key is set

## Features

<table>
<tr>
<td width="50%">

### Data Intelligence
- Auto-detect CSV delimiter, BOM, encoding
- International number parsing (`1.234,56` / `$1,234.56` / `(1234)`)
- Date format detection (DD/MM/YYYY vs MM/DD/YYYY sampling)
- ISO, European dot, text dates, Excel serial dates
- AI-powered column mapping via Gemini 2.0 Flash
- Heuristic fallback when AI is unavailable

</td>
<td width="50%">

### Forecasting Engine
- Holt-Winters Triple Exponential Smoothing
- Grid search over 128 parameter combinations
- Auto multiplicative / additive mode selection
- Trend, seasonality, confidence bands
- CatBoost & LightGBM gradient boosting (optional)
- 28-day holdout backtesting with RMSE/MAE/MAPE/bias

</td>
</tr>
<tr>
<td width="50%">

### Analysis Notebook
- Data quality scoring (completeness, consistency)
- Distribution analysis with histograms
- Trend decomposition and detection
- Seasonality patterns (weekly + monthly)
- Anomaly detection with flagging
- Item-level breakdown across SKUs

</td>
<td width="50%">

### Stack
- In-memory session store with 30-min TTL
- Clerk authentication + Upstash Redis sessions
- Server components by default, client where needed
- Recharts 3.7 interactive visualizations
- AI narrative insights (optional, graceful degradation)

</td>
</tr>
</table>

## Quickstart

```bash
git clone https://github.com/UrfanAlvany/ForecastMe.git
cd ForecastMe
npm install
npm run dev
```

Open **http://localhost:3000** — upload a CSV or try the built-in M5 sample data.

### Environment

Create `.env.local`:

```bash
# Required — Auth
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_...
CLERK_SECRET_KEY=sk_...

# Optional — AI features (free at aistudio.google.com/apikey)
GEMINI_API_KEY=...

# Optional — Advanced ML models
ENABLE_ADVANCED_MODELS=true
ML_WORKER_URL=http://localhost:8001
```

### ML Worker (optional)

```bash
cd ml-worker
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --host 0.0.0.0 --port 8001
```

> **macOS**: LightGBM requires `brew install libomp`

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── forecast/        # Parse, run, backtest, benchmark routes
│   │   ├── analysis/        # Statistical analysis pipeline
│   │   └── ai/              # Gemini map-columns & analyze
│   ├── workspace/           # 4-step wizard (Upload → Forecast)
│   └── page.tsx             # Landing page
├── components/
│   ├── workspace/           # Step components (upload, analysis, configure, forecast)
│   ├── notebook/            # Analysis cells (quality, trend, seasonality, anomalies)
│   └── *.tsx                # Charts, navbar, benchmarks
└── lib/
    ├── forecast/            # Core engine: parsers, model, stats, column-mapper
    ├── workspace/           # Context, types, session store
    └── ai/                  # Gemini client wrapper

ml-worker/
├── app.py                   # FastAPI — CatBoost + LightGBM with feature engineering
└── requirements.txt

benchmarks/
└── m5/                      # M5 competition benchmark data
```

## Benchmark Results

Evaluated on **M5 Kaggle Competition** data — 1,913 training days, 28-day holdout:

```
┌──────────────────────┬────────┬────────┬────────┬────────┐
│ Model                │  RMSE  │  MAE   │  MAPE  │  Bias  │
├──────────────────────┼────────┼────────┼────────┼────────┤
│ CatBoost             │  55.97 │  46.24 │  8.91% │  10.59 │
│ LightGBM             │  59.24 │  47.83 │  9.06% │  16.10 │
│ Statistical Ensemble │ 106.53 │  93.45 │ 17.93% │  20.49 │
└──────────────────────┴────────┴────────┴────────┴────────┘
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16.1 + React 19 |
| Language | TypeScript 5 + Python 3.13 |
| Styling | Tailwind CSS v4 |
| Charts | Recharts 3.7 |
| Auth | Clerk |
| AI | Google Gemini 2.0 Flash |
| ML | CatBoost + LightGBM + scikit-learn |
| Validation | Zod v4 |
| CSV Parsing | PapaParse |
| ML API | FastAPI + Uvicorn |

---

<div align="center">

Built by [**Urfan Alvani**](https://github.com/UrfanAlvany)

</div>
