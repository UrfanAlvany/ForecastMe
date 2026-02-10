import { NextResponse } from "next/server";
import Papa from "papaparse";

import { buildColumnProfiles } from "@/lib/forecast/column-profiles";
import { mapColumns } from "@/lib/forecast/column-mapper";
import { deriveAvailableItems, deriveDateRange } from "@/lib/forecast/dataset-meta";
import { detectDateFormat, detectDelimiter, setDateFormatHint, stripBOM } from "@/lib/forecast/parsers";
import type { ParsedRow } from "@/lib/forecast/types";
import { saveSession } from "@/lib/workspace/session-store";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const SAMPLE_LIMIT = 400;
const FREE_ROW_LIMIT = 50_000;

/**
 * POST /api/forecast — Parse-only endpoint.
 *
 * Accepts a CSV file upload, parses it, maps columns, discovers available items
 * and date range, stores full rows in the session store, and returns metadata.
 */
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please upload a CSV file." }, { status: 400 });
    }

    if (!file.name.toLowerCase().endsWith(".csv")) {
      return NextResponse.json({ error: "Only .csv files are supported in v1." }, { status: 400 });
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "File exceeds 5MB free-tier upload limit." },
        { status: 400 },
      );
    }

    // Read and sanitize the raw CSV text
    let rawCsv = await file.text();
    rawCsv = stripBOM(rawCsv);

    // Auto-detect delimiter (comma, semicolon, tab, pipe)
    const delimiter = detectDelimiter(rawCsv);

    // Parse CSV with detected delimiter
    const parsed = Papa.parse<ParsedRow>(rawCsv, {
      header: true,
      skipEmptyLines: true,
      delimiter,
      transformHeader: (header) => header.trim(),
    });

    if (parsed.errors.length > 0) {
      const first = parsed.errors[0];
      return NextResponse.json(
        { error: `CSV parse error on row ${first.row}: ${first.message}` },
        { status: 400 },
      );
    }

    if (!parsed.meta.fields?.length) {
      return NextResponse.json({ error: "No CSV headers found." }, { status: 400 });
    }

    const headers = parsed.meta.fields;
    const rows = parsed.data;

    if (rows.length < 14) {
      return NextResponse.json(
        { error: "At least 14 rows are required for forecasting." },
        { status: 400 },
      );
    }

    const limitedRows = rows.slice(0, FREE_ROW_LIMIT);
    const sampleRows = limitedRows.slice(0, SAMPLE_LIMIT);

    // Map columns (heuristic)
    const mapping = mapColumns(headers, sampleRows);

    // Detect date format from the mapped date column
    if (mapping.date.sourceColumn) {
      const dateSample = sampleRows
        .slice(0, 100)
        .map((row) => row[mapping.date.sourceColumn!] as string | null);
      const dateHint = detectDateFormat(dateSample);
      setDateFormatHint(dateHint);
    }

    const profiles = buildColumnProfiles(headers, sampleRows);
    const availableItems = deriveAvailableItems(limitedRows, mapping);
    const dateRange = deriveDateRange(limitedRows, mapping);

    // Generate session ID and store data
    const sessionId = crypto.randomUUID();
    await saveSession(sessionId, headers, limitedRows, mapping);

    // Build warnings for data quality feedback
    const warnings: string[] = [];

    if (delimiter !== ",") {
      warnings.push(`Auto-detected ${delimiter === ";" ? "semicolon" : delimiter === "\t" ? "tab" : "pipe"}-delimited format.`);
    }

    if (availableItems.length === 0) {
      warnings.push("No items detected. Check that item/SKU column is mapped correctly.");
    }

    if (!dateRange) {
      warnings.push("No valid dates found. Check that date column is mapped and contains parseable dates.");
    }

    return NextResponse.json(
      {
        sessionId,
        headers,
        sampleRows: sampleRows.slice(0, 15),
        mapping,
        profiles,
        availableItems,
        dateRange,
        rowCount: rows.length,
        warnings,
      },
      { status: 200 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected processing error.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
