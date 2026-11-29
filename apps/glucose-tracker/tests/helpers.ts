import type { Reading } from '../src/types';

export const MIN = 60_000;

/** Builds 5-minute readings from `start` using `valueAt(index, time)`. */
export function series(start: number, count: number, valueAt: (i: number, t: number) => number): Reading[] {
  return Array.from({ length: count }, (_, i) => {
    const t = start + i * 5 * MIN;
    return { t, v: Math.round(valueAt(i, t)), trend: 'flat' as const };
  });
}

/** Local-time timestamp (tests run with TZ=America/New_York). */
export function local(y: number, mo: number, d: number, h = 0, m = 0): number {
  return new Date(y, mo - 1, d, h, m).getTime();
}
