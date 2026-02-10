# ForecastMe ML Worker

CPU-based advanced forecasting worker for LightGBM and CatBoost.

## Run locally

```bash
cd ml-worker
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --host 0.0.0.0 --port 8001
```

## App configuration

Set these in the Next.js app environment:

```bash
ENABLE_ADVANCED_MODELS=true
ML_WORKER_URL=http://localhost:8001
```

When disabled or unavailable, the app automatically falls back to the statistical baseline model.
