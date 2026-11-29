import { DAY, computeStats, gmiFromMean, timeInRange } from '../src/analytics/stats';
import { series } from './helpers';

describe('gmiFromMean', () => {
  it('matches the published formula', () => {
    expect(gmiFromMean(154)).toBeCloseTo(6.99, 2); // mean 154 mg/dL ≈ 7.0%
    expect(gmiFromMean(100)).toBeCloseTo(5.70, 2);
  });
});

describe('timeInRange', () => {
  it('uses consensus boundaries (70 and 180 are in range)', () => {
    const tir = timeInRange([53, 54, 69, 70, 180, 181, 250, 251, 120, 120]);
    expect(tir).toEqual({ veryLow: 10, low: 20, inRange: 40, high: 20, veryHigh: 10 });
  });
  it('is all zeros with no data', () => {
    expect(timeInRange([]).inRange).toBe(0);
  });
});

describe('computeStats', () => {
  const now = Date.UTC(2026, 10, 29, 12);

  it('returns null with no readings in the window', () => {
    expect(computeStats([], DAY, now)).toBeNull();
  });

  it('computes mean, CV, coverage and GMI for a full 14 days', () => {
    const start = now - 14 * DAY + 5 * 60_000;
    const readings = series(start, 14 * 288, (i) => (i % 2 ? 160 : 140)); // mean 150
    const s = computeStats(readings, 14 * DAY, now)!;
    expect(s.mean).toBeCloseTo(150, 5);
    expect(s.coveragePct).toBeCloseTo(100, 0);
    expect(s.gmi).toBeCloseTo(3.31 + 0.02392 * 150, 5);
    expect(s.gmiReliable).toBe(true);
    expect(s.tir.inRange).toBe(100);
    expect(s.cv).toBeCloseTo((10 / 150) * 100, 0);
  });

  it('flags GMI as unreliable with too little data', () => {
    const readings = series(now - DAY + 60_000, 288, () => 150);
    expect(computeStats(readings, 14 * DAY, now)!.gmiReliable).toBe(false);
  });

  it('ignores readings outside the window', () => {
    const old = series(now - 3 * DAY, 10, () => 300);
    const recent = series(now - 60 * 60_000, 10, () => 100);
    expect(computeStats([...old, ...recent], DAY, now)!.mean).toBe(100);
  });
});
