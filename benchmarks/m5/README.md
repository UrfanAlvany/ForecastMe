# M5 Benchmark Input (Real Dataset)

This project now benchmarks **only M5** for the landing page cards.

Use one of these options:

1. Drop a ready long-format file at `benchmarks/m5/m5_sample.csv`:

```csv
date,item_id,quantity
2011-01-29,FOODS_1_001,14
...
```

2. Or drop official M5 files under `benchmarks/m5/`:
- `calendar.csv`
- `sales_train_validation.csv` (or `sales_train_evaluation.csv`)

The benchmark generator will auto-create `m5_sample.csv` from those official files
(using the top-selling `item_id`, aggregated across stores).

Then run:

```bash
npm run benchmarks:generate
```

Output is written to `src/data/benchmark-results.json`.
