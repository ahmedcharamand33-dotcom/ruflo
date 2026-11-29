import { mergeReadings, minutesToFetch } from '../storage/mergeReadings';
import type { Reading } from '../types';

export interface ReadingSource {
  getReadings(minutes: number, maxCount: number): Promise<Reading[]>;
}

/**
 * Fetches only the readings missing since the last saved one and merges them
 * into history. Shared by the foreground poller and the background task.
 */
export async function refreshReadings(
  source: ReadingSource,
  existing: Reading[],
  now = Date.now(),
): Promise<Reading[]> {
  const latest = existing[existing.length - 1];
  const minutes = minutesToFetch(latest, now);
  const fresh = await source.getReadings(minutes, Math.ceil(minutes / 5) + 1);
  return mergeReadings(existing, fresh, now);
}
