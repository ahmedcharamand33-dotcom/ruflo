import { mergeReadings, minutesToFetch } from '../src/storage/mergeReadings';
import { DAY } from '../src/analytics/stats';

describe('mergeReadings', () => {
  const now = 100 * DAY;
  it('dedupes, sorts, and keeps newer data for the same timestamp', () => {
    const merged = mergeReadings(
      [{ t: now - 2000, v: 100, trend: 'flat' }, { t: now - 1000, v: 110, trend: 'flat' }],
      [{ t: now - 1000, v: 111, trend: 'singleUp' }, { t: now - 3000, v: 90, trend: 'flat' }],
      now,
    );
    expect(merged.map((r) => r.v)).toEqual([90, 100, 111]);
  });
  it('drops readings past retention', () => {
    const merged = mergeReadings([{ t: now - 31 * DAY, v: 100, trend: 'flat' }], [], now);
    expect(merged).toEqual([]);
  });
});

describe('minutesToFetch', () => {
  it('backfills a full day on first run and just the gap afterward', () => {
    expect(minutesToFetch(undefined, 0)).toBe(1440);
    expect(minutesToFetch({ t: 0, v: 1, trend: 'flat' }, 3 * 60_000)).toBe(10);
    expect(minutesToFetch({ t: 0, v: 1, trend: 'flat' }, 60 * 60_000)).toBe(65);
    expect(minutesToFetch({ t: 0, v: 1, trend: 'flat' }, 5 * DAY)).toBe(1440);
  });
});
