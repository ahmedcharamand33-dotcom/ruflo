import type { Reading, Trend } from '../types';

const TREND_BY_NAME: Record<string, Trend> = {
  None: 'unknown',
  DoubleUp: 'doubleUp',
  SingleUp: 'singleUp',
  FortyFiveUp: 'fortyFiveUp',
  Flat: 'flat',
  FortyFiveDown: 'fortyFiveDown',
  SingleDown: 'singleDown',
  DoubleDown: 'doubleDown',
  NotComputable: 'unknown',
  RateOutOfRange: 'unknown',
};

// Older Share responses use numbers 0-9 in the same order as the names above.
const TREND_BY_NUMBER: Trend[] = [
  'unknown', 'doubleUp', 'singleUp', 'fortyFiveUp', 'flat',
  'fortyFiveDown', 'singleDown', 'doubleDown', 'unknown', 'unknown',
];

export const TREND_ARROWS: Record<Trend, string> = {
  doubleUp: '⇈',
  singleUp: '↑',
  fortyFiveUp: '↗',
  flat: '→',
  fortyFiveDown: '↘',
  singleDown: '↓',
  doubleDown: '⇊',
  unknown: '',
};

/** Parses Dexcom's `Date(1691455258000-0400)` format into epoch ms. */
export function parseDexcomDate(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const match = /Date\((\d+)([+-]\d{4})?\)/.exec(value);
  return match ? Number(match[1]) : null;
}

export function parseTrend(value: unknown): Trend {
  if (typeof value === 'number') return TREND_BY_NUMBER[value] ?? 'unknown';
  if (typeof value === 'string') return TREND_BY_NAME[value] ?? 'unknown';
  return 'unknown';
}

/**
 * Validates a raw Share API response and converts it to readings,
 * oldest first. Malformed entries are dropped rather than trusted.
 */
export function parseReadings(raw: unknown): Reading[] {
  if (!Array.isArray(raw)) return [];
  const out: Reading[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const t = parseDexcomDate(rec.WT ?? rec.ST ?? rec.DT);
    const v = rec.Value;
    if (t === null || typeof v !== 'number' || !Number.isFinite(v)) continue;
    if (v < 20 || v > 600) continue;
    out.push({ t, v, trend: parseTrend(rec.Trend) });
  }
  return out.sort((a, b) => a.t - b.t);
}
