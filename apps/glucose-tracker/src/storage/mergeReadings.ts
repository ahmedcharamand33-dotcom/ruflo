import type { Reading } from '../types';
import { DAY } from '../analytics/stats';

export const RETENTION_DAYS = 30;

/**
 * Merges new readings into the saved history: de-duplicates by timestamp,
 * sorts oldest first, and drops anything older than the retention window.
 */
export function mergeReadings(
  existing: Reading[],
  incoming: Reading[],
  now: number,
  retentionDays = RETENTION_DAYS,
): Reading[] {
  const cutoff = now - retentionDays * DAY;
  const byTime = new Map<number, Reading>();
  for (const r of existing) byTime.set(r.t, r);
  for (const r of incoming) byTime.set(r.t, r);
  return [...byTime.values()].filter((r) => r.t >= cutoff).sort((a, b) => a.t - b.t);
}

/** Minutes of history to request so we fill the gap since the last saved reading. */
export function minutesToFetch(latest: Reading | undefined, now: number): number {
  if (!latest) return 1440;
  const gap = Math.ceil((now - latest.t) / 60_000) + 5;
  return Math.min(1440, Math.max(10, gap));
}
