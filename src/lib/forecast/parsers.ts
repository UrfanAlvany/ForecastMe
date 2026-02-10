/**
 * Robust number and date parsers for international CSV formats.
 */

// ── Number Parsing ──────────────────────────────────────────────────

// Strips all common currency symbols, whitespace, and trailing unit text.
const CURRENCY_SYMBOLS = /[\$€£¥₹₽₩₺฿₫₣₦₱₲₴₵¢\s]/g;
// Accounting-style negatives: (1234.56)
const ACCOUNTING_NEG = /^\(([\d.,]+)\)$/;

/**
 * Detect if the string uses European number format (dot = thousands, comma = decimal).
 * e.g. "1.234,56" → true, "1,234.56" → false
 */
function isEuropeanNumericFormat(raw: string): boolean {
  // European: last separator is a comma and there's a dot before it used as thousands
  // e.g. "1.234,56" or "1234,56"
  const lastComma = raw.lastIndexOf(",");
  const lastDot = raw.lastIndexOf(".");

  if (lastComma === -1) return false; // No comma → standard format
  if (lastDot === -1) {
    // Only commas: "1234,56" → could be European decimal
    // Check if digits after comma ≤ 2 (decimal places)
    const afterComma = raw.slice(lastComma + 1);
    return /^\d{1,2}$/.test(afterComma);
  }

  // Both dot and comma present
  // European: dot before comma → "1.234,56"
  // US: comma before dot → "1,234.56"
  return lastDot < lastComma;
}

function normalizeEuropeanNumber(raw: string): string {
  // Remove dots (thousands separator), replace comma with dot (decimal)
  return raw.replace(/\./g, "").replace(",", ".");
}

export function toNumber(value: string | number | null): number | null {
  if (value === null || value === "") return null;

  // If already a number, return directly
  if (typeof value === "number") return Number.isFinite(value) ? value : null;

  let raw = String(value).trim();

  // Handle accounting negatives: (1234.56) → -1234.56
  const accountingMatch = raw.match(ACCOUNTING_NEG);
  if (accountingMatch) {
    raw = `-${accountingMatch[1]}`;
  }

  // Strip currency symbols and whitespace
  raw = raw.replace(CURRENCY_SYMBOLS, "");

  // Remove trailing non-numeric text like "USD", "units", "kg", etc.
  raw = raw.replace(/[a-zA-Z]+\s*$/, "").trim();

  // Remove leading non-numeric text (except minus)
  raw = raw.replace(/^[^0-9.\-]+/, "");

  if (!raw) return null;

  // Detect and handle European format (1.234,56)
  if (isEuropeanNumericFormat(raw)) {
    raw = normalizeEuropeanNumber(raw);
  } else {
    // Standard: just strip commas (thousands separator)
    raw = raw.replace(/,/g, "");
  }

  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

// ── Date Parsing ────────────────────────────────────────────────────

// Common date patterns
const ISO_DATE = /^\d{4}-\d{2}-\d{2}/; // 2024-01-15 or 2024-01-15T...
const US_DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/; // M/D/YYYY or MM/DD/YYYY
const EU_DOT_DATE = /^(\d{1,2})\.(\d{1,2})\.(\d{2,4})$/; // DD.MM.YYYY
const EU_DASH_DATE = /^(\d{1,2})-(\d{1,2})-(\d{2,4})$/; // DD-MM-YYYY (ambiguous)
const YEAR_MONTH = /^(\d{4})-(\d{2})$/; // 2024-01
const EXCEL_SERIAL = /^\d{4,5}$/; // 43831 (Excel serial date)

// Month names for text date parsing
const MONTH_NAMES: Record<string, number> = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3,
  apr: 4, april: 4, may: 5, jun: 6, june: 6,
  jul: 7, july: 7, aug: 8, august: 8, sep: 9, september: 9,
  oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
};

// Text dates: "15 Jan 2024", "Jan 15, 2024", "15-Jan-2024"
const TEXT_DATE = /^(\d{1,2})[\s\-./]([A-Za-z]+)[\s\-./,]*(\d{2,4})$/;
const TEXT_DATE_ALT = /^([A-Za-z]+)[\s\-./](\d{1,2})[\s,\-./]*(\d{2,4})$/;

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function expandYear(y: number): number {
  if (y >= 100) return y;
  return y >= 50 ? 1900 + y : 2000 + y;
}

function isValidDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  if (year < 1970 || year > 2100) return false;
  // Check actual date validity
  const d = new Date(year, month - 1, day);
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day;
}

function formatISO(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/**
 * Global date format hint detected by sampling.
 * "dmy" = DD/MM/YYYY (European), "mdy" = MM/DD/YYYY (US)
 */
let _dateFormatHint: "dmy" | "mdy" | null = null;

export function setDateFormatHint(hint: "dmy" | "mdy" | null): void {
  _dateFormatHint = hint;
}

/**
 * Detect whether a batch of date strings is more likely DD/MM/YYYY or MM/DD/YYYY.
 * Call this once on sample data before parsing.
 */
export function detectDateFormat(values: (string | number | null)[]): "dmy" | "mdy" {
  let dmyScore = 0;
  let mdyScore = 0;

  for (const raw of values) {
    if (raw === null || raw === "") continue;
    const s = String(raw).trim();
    const match = s.match(US_DATE) || s.match(EU_DASH_DATE);
    if (!match) continue;

    const a = parseInt(match[1], 10);
    const b = parseInt(match[2], 10);

    // If first part > 12, it must be a day (DMY)
    if (a > 12 && a <= 31) dmyScore += 10;
    // If second part > 12, it must be a day (MDY)
    if (b > 12 && b <= 31) mdyScore += 10;
    // If both ≤ 12, ambiguous — slight US bias since MM/DD/YYYY is default in JS
    if (a <= 12 && b <= 12) mdyScore += 1;
  }

  return dmyScore > mdyScore ? "dmy" : "mdy";
}

export function toDateKey(value: string | number | null): string | null {
  if (value === null || value === "") return null;

  const raw = String(value).trim();
  if (!raw) return null;

  // ISO format: 2024-01-15 or 2024-01-15T12:34:56Z
  if (ISO_DATE.test(raw)) {
    const parts = raw.slice(0, 10).split("-");
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);
    if (isValidDate(y, m, d)) return formatISO(y, m, d);
    return null;
  }

  // Year-Month: 2024-01
  const ymMatch = raw.match(YEAR_MONTH);
  if (ymMatch) {
    const y = parseInt(ymMatch[1], 10);
    const m = parseInt(ymMatch[2], 10);
    if (m >= 1 && m <= 12) return formatISO(y, m, 1);
    return null;
  }

  // European dot date: DD.MM.YYYY (always DMY)
  const euDotMatch = raw.match(EU_DOT_DATE);
  if (euDotMatch) {
    const day = parseInt(euDotMatch[1], 10);
    const month = parseInt(euDotMatch[2], 10);
    const year = expandYear(parseInt(euDotMatch[3], 10));
    if (isValidDate(year, month, day)) return formatISO(year, month, day);
    return null;
  }

  // Text dates: "15 Jan 2024", "Jan 15, 2024", "15-Jan-2024"
  const textMatch = raw.match(TEXT_DATE);
  if (textMatch) {
    const day = parseInt(textMatch[1], 10);
    const monthName = textMatch[2].toLowerCase();
    const year = expandYear(parseInt(textMatch[3], 10));
    const month = MONTH_NAMES[monthName];
    if (month && isValidDate(year, month, day)) return formatISO(year, month, day);
  }

  const textAltMatch = raw.match(TEXT_DATE_ALT);
  if (textAltMatch) {
    const monthName = textAltMatch[1].toLowerCase();
    const day = parseInt(textAltMatch[2], 10);
    const year = expandYear(parseInt(textAltMatch[3], 10));
    const month = MONTH_NAMES[monthName];
    if (month && isValidDate(year, month, day)) return formatISO(year, month, day);
  }

  // Slash dates: M/D/YYYY or D/M/YYYY (depends on format hint)
  const slashMatch = raw.match(US_DATE);
  if (slashMatch) {
    const a = parseInt(slashMatch[1], 10);
    const b = parseInt(slashMatch[2], 10);
    const year = expandYear(parseInt(slashMatch[3], 10));

    if (_dateFormatHint === "dmy") {
      // DD/MM/YYYY
      if (isValidDate(year, b, a)) return formatISO(year, b, a);
    } else {
      // MM/DD/YYYY (default)
      if (isValidDate(year, a, b)) return formatISO(year, a, b);
    }

    // Fallback: try the other interpretation
    if (_dateFormatHint === "dmy") {
      if (isValidDate(year, a, b)) return formatISO(year, a, b);
    } else {
      if (isValidDate(year, b, a)) return formatISO(year, b, a);
    }

    return null;
  }

  // Dash dates (ambiguous): DD-MM-YYYY or MM-DD-YYYY
  const dashMatch = raw.match(EU_DASH_DATE);
  if (dashMatch) {
    const a = parseInt(dashMatch[1], 10);
    const b = parseInt(dashMatch[2], 10);
    const year = expandYear(parseInt(dashMatch[3], 10));

    if (_dateFormatHint === "dmy") {
      if (isValidDate(year, b, a)) return formatISO(year, b, a);
    } else {
      if (isValidDate(year, a, b)) return formatISO(year, a, b);
    }

    if (_dateFormatHint === "dmy") {
      if (isValidDate(year, a, b)) return formatISO(year, a, b);
    } else {
      if (isValidDate(year, b, a)) return formatISO(year, b, a);
    }

    return null;
  }

  // Excel serial date (days since 1899-12-30)
  if (EXCEL_SERIAL.test(raw)) {
    const serial = parseInt(raw, 10);
    if (serial >= 1 && serial <= 100000) {
      // Excel epoch: Jan 0, 1900 (with the leap year bug)
      const excelEpoch = new Date(1899, 11, 30);
      const d = new Date(excelEpoch.getTime() + serial * 86400000);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const day = d.getDate();
      if (isValidDate(y, m, day)) return formatISO(y, m, day);
    }
  }

  // Final fallback: try JS Date.parse (handles many formats like "January 15, 2024")
  const fallback = new Date(raw);
  if (!Number.isNaN(fallback.getTime())) {
    const y = fallback.getFullYear();
    const m = fallback.getMonth() + 1;
    const d = fallback.getDate();
    if (y >= 1970 && y <= 2100) return formatISO(y, m, d);
  }

  return null;
}

// ── BOM / Delimiter Utilities ───────────────────────────────────────

/**
 * Strip UTF-8 BOM if present at the start of the string.
 */
export function stripBOM(text: string): string {
  return text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text;
}

/**
 * Auto-detect CSV delimiter by sampling the first few lines.
 * Returns the most likely delimiter: "," | ";" | "\t" | "|"
 */
export function detectDelimiter(text: string): string {
  const candidates = [",", ";", "\t", "|"];
  const sampleLines = text.split(/\r?\n/, 10).filter((l) => l.trim());

  if (sampleLines.length === 0) return ",";

  let bestDelimiter = ",";
  let bestScore = -1;

  for (const delim of candidates) {
    // Count fields per line and check consistency
    const counts = sampleLines.map((line) => line.split(delim).length);
    const firstCount = counts[0];

    // Score = number of fields (prefer more fields) + consistency bonus
    if (firstCount <= 1) continue; // This delimiter doesn't split the data

    const consistent = counts.every((c) => c === firstCount);
    const score = firstCount * (consistent ? 10 : 1);

    if (score > bestScore) {
      bestScore = score;
      bestDelimiter = delim;
    }
  }

  return bestDelimiter;
}
