import type { Reading } from '../types';

/** International Consensus on Time in Range (Battelino et al., 2019), mg/dL. */
export const RANGES = { veryLow: 54, low: 70, high: 180, veryHigh: 250 } as const;

/** Consensus targets for most adults with type 1 / type 2 diabetes. */
export const TARGETS = {
  inRangeMin: 70,
  belowLowMax: 4,
  belowVeryLowMax: 1,
  aboveHighMax: 25,
  aboveVeryHighMax: 5,
  cvMax: 36,
} as const;

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
export const READING_INTERVAL = 5 * MINUTE;

export interface TimeInRange {
  veryLow: number;
  low: number;
  inRange: number;
  high: number;
  veryHigh: number;
}

export interface GlucoseStats {
  count: number;
  /** Share of expected 5-minute readings actually present, 0-100. */
  coveragePct: number;
  /** Days between first and last reading in the window. */
  spanDays: number;
  mean: number;
  sd: number;
  /** Coefficient of variation, %. */
  cv: number;
  /** Glucose Management Indicator (estimated A1C), %. */
  gmi: number;
  /** GMI is only meaningful with ≥14 days at ≥70% sensor wear. */
  gmiReliable: boolean;
  tir: TimeInRange;
}

/** GMI (%) = 3.31 + 0.02392 × mean glucose in mg/dL (Bergenstal et al., 2018). */
export function gmiFromMean(mean: number): number {
  return 3.31 + 0.02392 * mean;
}

export function timeInRange(values: number[]): TimeInRange {
  const tir = { veryLow: 0, low: 0, inRange: 0, high: 0, veryHigh: 0 };
  if (values.length === 0) return tir;
  for (const v of values) {
    if (v < RANGES.veryLow) tir.veryLow++;
    else if (v < RANGES.low) tir.low++;
    else if (v <= RANGES.high) tir.inRange++;
    else if (v <= RANGES.veryHigh) tir.high++;
    else tir.veryHigh++;
  }
  const n = values.length;
  return {
    veryLow: (tir.veryLow / n) * 100,
    low: (tir.low / n) * 100,
    inRange: (tir.inRange / n) * 100,
    high: (tir.high / n) * 100,
    veryHigh: (tir.veryHigh / n) * 100,
  };
}

export function readingsInWindow(readings: Reading[], windowMs: number, now: number): Reading[] {
  const start = now - windowMs;
  return readings.filter((r) => r.t > start && r.t <= now);
}

/** Summary statistics for readings in the last `windowMs`. Null if no data. */
export function computeStats(readings: Reading[], windowMs: number, now: number): GlucoseStats | null {
  const inWindow = readingsInWindow(readings, windowMs, now);
  if (inWindow.length === 0) return null;
  const values = inWindow.map((r) => r.v);
  const n = values.length;
  const mean = values.reduce((s, v) => s + v, 0) / n;
  const variance = n > 1 ? values.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1) : 0;
  const sd = Math.sqrt(variance);
  const expected = windowMs / READING_INTERVAL;
  const coveragePct = Math.min(100, (n / expected) * 100);
  const spanDays = (inWindow[n - 1].t - inWindow[0].t) / DAY;
  return {
    count: n,
    coveragePct,
    spanDays,
    mean,
    sd,
    cv: mean > 0 ? (sd / mean) * 100 : 0,
    gmi: gmiFromMean(mean),
    gmiReliable: windowMs >= 14 * DAY && coveragePct >= 70,
    tir: timeInRange(values),
  };
}
