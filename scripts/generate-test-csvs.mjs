/**
 * Generates 3 messy, realistic CSV files for testing the ForecastMe pipeline.
 * Each simulates a different level of data quality / user sophistication.
 */

import { writeFileSync, mkdirSync } from "fs";

const OUT = "test-data";
mkdirSync(OUT, { recursive: true });

// ── Helpers ──

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const maybe = (pct, val, fallback = "") => Math.random() < pct ? val : fallback;

// Weekday multiplier: Mon-Fri busier, Sat-Sun slower
const weekdayFactor = (date) => {
  const day = date.getDay();
  return [0.4, 1.0, 1.1, 0.95, 1.15, 1.2, 0.55][day]; // Sun=0.4 .. Sat=0.55
};

// ═══════════════════════════════════════════════════
// FILE 1: Shopify-style messy export
// ═══════════════════════════════════════════════════
function generateShopifyExport() {
  const headers = [
    "Created at",          // no direct synonym — maps via type score only
    "Lineitem name",       // descriptive, not a synonym
    "Lineitem sku",        // contains "sku" ✓
    "Lineitem quantity",   // contains "quantity" ✓
    "Lineitem price",      // contains "price" ✓
    "Discount Amount",     // contains "discount" → promo synonym
    "Financial Status",
    "Fulfillment Status",
    "Notes",
  ];

  const products = [
    { name: "Classic Black Tee - Medium", sku: "TEE-BLK-M", price: 29.99, baseQty: 9 },
    { name: "Classic Black Tee - Large", sku: "TEE-BLK-L", price: 29.99, baseQty: 6 },
    { name: "Oversized Hoodie - Grey / Small", sku: "HOODIE-GRY-S", price: 64.50, baseQty: 4 },
    { name: "Snapback Cap - Navy", sku: "CAP-NVY", price: 22.00, baseQty: 2 },
    { name: "Gift Card", sku: "", price: 25.00, baseQty: 1 },  // no SKU — should get filtered
  ];

  const rows = [];
  const start = new Date("2024-12-01");
  const end = new Date("2025-01-20");

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const factor = weekdayFactor(d);

    for (const product of products) {
      // Not every product sells every day
      if (Math.random() > 0.7 + factor * 0.2) continue;

      const qty = Math.max(0, Math.round(product.baseQty * factor + rand(-3, 4)));
      if (qty === 0 && Math.random() > 0.15) continue;

      // Messy date formats — Shopify exports vary
      let dateStr;
      const r = Math.random();
      if (r < 0.4) {
        // "12/01/2024 09:23"
        dateStr = `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}/${d.getFullYear()} ${String(rand(6, 22)).padStart(2, "0")}:${String(rand(0, 59)).padStart(2, "0")}`;
      } else if (r < 0.7) {
        // "2024-12-01 09:23:15 -0500"
        dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(rand(6, 22)).padStart(2, "0")}:${String(rand(0, 59)).padStart(2, "0")}:${String(rand(0, 59)).padStart(2, "0")} -0500`;
      } else {
        // "Dec 1, 2024"
        const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
        dateStr = `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
      }

      const discount = maybe(0.15, rand(3, 15).toFixed(2), "0.00");
      const status = maybe(0.03, "refunded", "paid");
      const fulfillment = status === "refunded" ? "returned" : maybe(0.95, "fulfilled", "unfulfilled");
      const finalQty = status === "refunded" ? -qty : qty;
      const notes = maybe(0.05, pick(["customer requested expedited", "damaged in transit", "wrong size exchange", ""]), "");

      rows.push([
        dateStr,
        product.name,
        product.sku,
        finalQty,
        product.price.toFixed(2),
        discount,
        status,
        fulfillment,
        notes,
      ]);
    }
  }

  // Sprinkle in some truly garbage rows
  rows.push(["", "Mystery Item", "", "", "", "", "", "", "found in warehouse"]);
  rows.push(["not a date", "Test Product", "TEST-001", "abc", "19.99", "", "paid", "fulfilled", ""]);
  rows.push(["2025-01-05", "", "UNKNOWN", "5", "", "", "pending", "", ""]);

  // Shuffle slightly (real exports aren't always perfectly sorted)
  for (let i = rows.length - 1; i > 0; i--) {
    if (Math.random() < 0.05) {
      const j = Math.max(0, i - rand(1, 5));
      [rows[i], rows[j]] = [rows[j], rows[i]];
    }
  }

  const csv = [headers.join(","), ...rows.map(r => r.map(v => `"${v}"`).join(","))].join("\n");
  writeFileSync(`${OUT}/shopify_messy_export.csv`, csv);
  console.log(`✓ shopify_messy_export.csv — ${rows.length} rows, ${products.length} products`);
}

// ═══════════════════════════════════════════════════
// FILE 2: Amazon Seller Central-style report
// ═══════════════════════════════════════════════════
function generateAmazonReport() {
  const headers = [
    "date/time",           // contains "date" and "time" ✓
    "settlement-id",
    "type",                // "Order", "Refund", "Transfer", etc.
    "order-id",
    "sku",                 // direct match ✓
    "description",
    "quantity",            // direct match ✓
    "marketplace",
    "your-price",          // contains "price" ✓
    "promotion-ids",       // contains "promotion" → promo synonym
    "fulfillment-center",
  ];

  const products = [
    { sku: "WL-BOTTLE-32OZ", asin: "B0CX7K2M1N", desc: "Water Bottle 32oz Insulated - Ocean Blue", price: 34.99, baseQty: 12 },
    { sku: "WL-BOTTLE-16OZ", asin: "B0CX7K3P2Q", desc: "Water Bottle 16oz Insulated - Ocean Blue", price: 24.99, baseQty: 7 },
    { sku: "WL-CAP-SPORT", asin: "B0CX7K4R3S", desc: "Sport Cap Replacement - Universal", price: 9.99, baseQty: 4 },
    { sku: "WL-SLEEVE-32", asin: "B0CX7K5T4U", desc: "Neoprene Bottle Sleeve 32oz", price: 12.99, baseQty: 3 },
  ];

  const marketplaces = ["amazon.com", "amazon.ca"];
  const fulfillmentCenters = ["PHX7", "ONT8", "SBD1", "YYZ4"];

  const rows = [];
  const start = new Date("2024-11-15");
  const end = new Date("2025-01-10");

  let settlementId = 1729384756;
  let orderId = 112000000;

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const factor = weekdayFactor(d);
    settlementId += rand(1, 5);

    for (const product of products) {
      if (Math.random() > 0.75 + factor * 0.15) continue;

      const qty = Math.max(1, Math.round(product.baseQty * factor + rand(-4, 5)));
      orderId += rand(1, 20);

      // ISO timestamp with time
      const timeStr = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}T${String(rand(0,23)).padStart(2,"0")}:${String(rand(0,59)).padStart(2,"0")}:${String(rand(0,59)).padStart(2,"0")}+00:00`;

      const promo = maybe(0.12, pick(["SUMMER10", "LIGHTNING", "SUBSCRIBE5"]), "");
      const mp = pick(marketplaces);
      const fc = pick(fulfillmentCenters);

      rows.push([
        timeStr,
        settlementId,
        "Order",
        `${orderId}-${rand(1000, 9999)}`,
        product.sku,
        product.desc,
        qty,
        mp,
        product.price.toFixed(2),
        promo,
        fc,
      ]);

      // Occasional refund row
      if (Math.random() < 0.06) {
        rows.push([
          timeStr,
          settlementId,
          "Refund",
          `${orderId}-${rand(1000, 9999)}`,
          product.sku,
          product.desc,
          -Math.min(qty, rand(1, 3)),
          mp,
          product.price.toFixed(2),
          "",
          fc,
        ]);
      }
    }

    // Occasional "Transfer" or "Other" type rows that are noise
    if (Math.random() < 0.08) {
      rows.push([
        `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}T00:00:00+00:00`,
        settlementId,
        pick(["Transfer", "FBA Inventory Fee", "Service Fee"]),
        "",
        "",
        pick(["FBA storage fee", "FBA pick & pack", "Referral fee adjustment"]),
        0,
        "amazon.com",
        "",
        "",
        "",
      ]);
    }
  }

  const csv = [headers.join(","), ...rows.map(r => r.map(v => `"${v}"`).join(","))].join("\n");
  writeFileSync(`${OUT}/amazon_seller_report.csv`, csv);
  console.log(`✓ amazon_seller_report.csv — ${rows.length} rows, ${products.length} products`);
}

// ═══════════════════════════════════════════════════
// FILE 3: Handmade spreadsheet — worst case scenario
//
// Column names don't match any synonyms well.
// Data is inconsistent: mixed date formats, commas in numbers,
// empty cells, random text in numeric columns.
// ═══════════════════════════════════════════════════
function generateHandmadeTracker() {
  const headers = [
    "Dt",              // abbreviated — NO name match for date, relies on type only
    "Item",            // matches "item" synonym ✓
    "Cnt",             // NO name match for quantity, relies on type only
    "Price ($)",       // contains "price" ✓
    "On Hand",         // matches "on_hand" stock synonym ✓
    "Channel",         // noise column
    "Comment",         // noise column
  ];

  const products = [
    { name: "Candle - Lavender", price: 18.50, baseQty: 8, stock: 340 },
    { name: "Candle - Vanilla", price: 18.50, baseQty: 5, stock: 210 },
    { name: "Diffuser - Eucalyptus", price: 32.00, baseQty: 3, stock: 85 },
  ];

  const channels = ["Etsy", "Website", "Market", "Instagram"];
  const comments = [
    "", "", "", "", "", "", "", "",  // mostly empty
    "bulk order", "repeat customer", "gift wrap", "damaged", "exchange",
    "promo code used", "??", "check inventory", "n/a",
  ];

  const rows = [];
  const start = new Date("2025-01-02");
  const end = new Date("2025-02-05");
  let runningStock = {};
  products.forEach(p => { runningStock[p.name] = p.stock; });

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const factor = weekdayFactor(d);

    for (const product of products) {
      if (Math.random() > 0.65 + factor * 0.2) continue;

      let qty = Math.max(0, Math.round(product.baseQty * factor + rand(-3, 5)));
      if (qty === 0 && Math.random() > 0.3) continue;

      runningStock[product.name] = Math.max(0, runningStock[product.name] - qty);

      // Messy date formats — the user types them by hand
      let dateStr;
      const r = Math.random();
      if (r < 0.35) {
        // "1/2/2025" (no leading zeros)
        dateStr = `${d.getMonth()+1}/${d.getDate()}/${d.getFullYear()}`;
      } else if (r < 0.6) {
        // "2025-01-02"
        dateStr = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
      } else if (r < 0.8) {
        // "Jan 2 2025"
        const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
        dateStr = `${months[d.getMonth()]} ${d.getDate()} ${d.getFullYear()}`;
      } else {
        // "02-Jan-2025"
        const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
        dateStr = `${String(d.getDate()).padStart(2,"0")}-${months[d.getMonth()]}-${d.getFullYear()}`;
      }

      // Sometimes put commas in larger numbers
      let qtyStr = String(qty);

      // Price sometimes has $ sign, sometimes comma
      let priceStr;
      const pr = Math.random();
      if (pr < 0.3) priceStr = `$${product.price.toFixed(2)}`;
      else if (pr < 0.5) priceStr = product.price.toFixed(2);
      else priceStr = String(product.price);

      const stockStr = maybe(0.7, String(runningStock[product.name]), "");  // sometimes missing

      rows.push([
        dateStr,
        product.name,
        qtyStr,
        priceStr,
        stockStr,
        pick(channels),
        pick(comments),
      ]);
    }
  }

  // Add some truly messy rows
  rows.push(["", "Candle - Lavender", "", "", "", "", "no sale today"]);
  rows.push(["2025-01-15", "", "3", "18.50", "", "Etsy", "who bought this?"]);
  rows.push(["yesterday", "Candle - Vanilla", "2", "18.50", "", "Website", ""]);
  rows.push(["2025-01-20", "Candle - Lavender", "idk", "18.50", "200", "Market", "number unclear"]);
  rows.push(["2025-02-01", "Candle - Lavender", "-1", "18.50", "", "", "return"]);

  const csv = [headers.join(","), ...rows.map(r => r.map(v => `"${v}"`).join(","))].join("\n");
  writeFileSync(`${OUT}/handmade_sales_tracker.csv`, csv);
  console.log(`✓ handmade_sales_tracker.csv — ${rows.length} rows, ${products.length} products`);
}

// ═══════════════════════════════════════════════════
// Run all generators
// ═══════════════════════════════════════════════════
console.log("Generating test CSV files...\n");
generateShopifyExport();
generateAmazonReport();
generateHandmadeTracker();
console.log("\nDone! Files saved to ./test-data/");
