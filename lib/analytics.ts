/**
 * Analytics helpers for dashboard global time-series.
 * Pure functions for testability; DB query stays in Server Components.
 */

export function toDateKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Returns array of YYYY-MM-DD strings for last `days` days inclusive of today (UTC), ordered ascending.
 * @param days - window size, e.g. 7 or 30
 * @param now - reference date, defaults to new Date()
 */
export function generateDateKeys(days: number, now: Date = new Date()): string[] {
  if (days <= 0) return [];
  const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const keys: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(todayUTC);
    d.setUTCDate(todayUTC.getUTCDate() - i);
    keys.push(toDateKey(d));
  }
  return keys;
}

/**
 * Returns UTC midnight Date for the first day in the window.
 */
export function getStartDate(days: number, now: Date = new Date()): Date {
  const keys = generateDateKeys(days, now);
  if (keys.length === 0) return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const first = keys[0];
  // first is YYYY-MM-DD, construct UTC midnight
  return new Date(`${first}T00:00:00.000Z`);
}

/**
 * Parse ?days= query param -> 7 | 30, defaults to 7 for invalid.
 */
export function parseDaysParam(value?: string): 7 | 30 {
  if (value === "30") return 30;
  if (value === "7") return 7;
  return 7;
}

export type RawTimeSeriesRow = {
  day: string | Date;
  clicks: number | string;
};

export type TimeSeriesPoint = {
  date: string; // YYYY-MM-DD
  clicks: number;
};

function normalizeDayToKey(day: string | Date): string {
  if (day instanceof Date) {
    return toDateKey(day);
  }
  const s = String(day).trim();
  // If ISO datetime like "2026-03-10T00:00:00.000Z" or "2026-03-10 00:00:00", extract first 10 chars that look like date
  // Also handles "2026-03-10" directly
  // Use regex to extract YYYY-MM-DD
  const match = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  // Fallback: try parsing as Date
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    return toDateKey(parsed);
  }
  return s.slice(0, 10);
}

/**
 * Fill missing days with 0, ordered ascending.
 * - rows: DB aggregation rows [{day, clicks}]
 * - days: window size (7 or 30)
 * - now: reference date for window calculation
 *
 * Handles day as string 'YYYY-MM-DD' or Date, clicks as number or string.
 * Sums duplicates defensively.
 */
export function fillMissingDays(
  rows: RawTimeSeriesRow[],
  days: number,
  now: Date = new Date(),
): TimeSeriesPoint[] {
  const keys = generateDateKeys(days, now);
  const map = new Map<string, number>();

  for (const row of rows) {
    const key = normalizeDayToKey(row.day);
    const clicks = Number(row.clicks);
    const safeClicks = Number.isFinite(clicks) ? clicks : 0;
    const existing = map.get(key) ?? 0;
    map.set(key, existing + safeClicks);
  }

  return keys.map((date) => ({
    date,
    clicks: map.get(date) ?? 0,
  }));
}

export type BreakdownRow = {
  key: string | null;
  count: number | string;
};

export type BreakdownPoint = {
  key: string;
  count: number;
};

/**
 * Aggregate Top-N breakdown rows. Handles NULL → "Unknown", string counts, sums duplicates.
 * For social `direct` is preserved; for geo/device/browser NULL becomes "Unknown".
 */
export function aggregateTopN(rows: BreakdownRow[], limit = 10): BreakdownPoint[] {
  const map = new Map<string, number>();
  for (const row of rows) {
    const key = row.key == null || String(row.key).trim() === "" ? "Unknown" : String(row.key).trim();
    const count = Number(row.count);
    const safe = Number.isFinite(count) ? count : 0;
    map.set(key, (map.get(key) ?? 0) + safe);
  }
  const sorted = [...map.entries()]
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
  return sorted.slice(0, limit);
}
