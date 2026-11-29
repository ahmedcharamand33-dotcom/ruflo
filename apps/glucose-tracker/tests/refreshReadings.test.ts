import { refreshReadings } from '../src/sync/refreshReadings';
import type { Reading } from '../src/types';

describe('refreshReadings', () => {
  it('requests only the gap and merges the result', async () => {
    const now = 10 * 3600_000;
    const existing: Reading[] = [{ t: now - 30 * 60_000, v: 100, trend: 'flat' }];
    const source = { getReadings: jest.fn(async () => [{ t: now - 5 * 60_000, v: 110, trend: 'flat' as const }]) };
    const merged = await refreshReadings(source, existing, now);
    expect(source.getReadings).toHaveBeenCalledWith(35, 8);
    expect(merged.map((r) => r.v)).toEqual([100, 110]);
  });
});
