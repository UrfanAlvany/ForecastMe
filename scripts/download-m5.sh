#!/usr/bin/env bash
# Download real M5 competition data from Kaggle.
#
# Prerequisites:
#   1. pip install kaggle
#   2. Place API key at ~/.kaggle/kaggle.json
#      (Download from https://www.kaggle.com/settings → "Create New Token")
#   3. Accept competition rules at:
#      https://www.kaggle.com/c/m5-forecasting-accuracy/rules
#
# Usage:
#   bash scripts/download-m5.sh

set -euo pipefail

DEST="benchmarks/m5"
ZIP_FILE="$DEST/m5-forecasting-accuracy.zip"

echo "==> Downloading M5 competition data from Kaggle..."

# Ensure destination exists
mkdir -p "$DEST"

# Download
kaggle competitions download -c m5-forecasting-accuracy -p "$DEST"

# Unzip only the files we need
echo "==> Extracting calendar.csv and sales_train_evaluation.csv..."
unzip -o "$ZIP_FILE" "calendar.csv" "sales_train_evaluation.csv" "sell_prices.csv" -d "$DEST"

# Clean up zip
rm -f "$ZIP_FILE"

echo ""
echo "==> Done! Files placed in $DEST/:"
ls -lh "$DEST"/*.csv
echo ""
echo "Next steps:"
echo "  1. Start ml-worker:  cd ml-worker && pip install -r requirements.txt && uvicorn app:app --port 8001"
echo "  2. Set env vars:     ENABLE_ADVANCED_MODELS=true ML_WORKER_URL=http://localhost:8001"
echo "  3. Generate benchmarks:  npm run benchmarks:generate"
