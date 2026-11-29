import { analyzePatterns, dayPartOf, findEpisodes } from '../src/analytics/patterns';
import { local, MIN, series } from './helpers';
import type { Reading } from '../src/types';

const pts = (vals: number[], start = 0): Reading[] => vals.map((v, i) => ({ t: start + i * 5 * MIN, v, trend: 'flat' }));

describe('findEpisodes', () => {
  it('needs the run to last the minimum duration', () => {
    const lows = findEpisodes(pts([100, 65, 62, 60, 100, 66, 100]), (v) => v < 70, 10, 'min');
    expect(lows).toEqual([{ start: 5 * MIN, end: 15 * MIN, extreme: 60 }]);
  });
  it('splits runs at sensor gaps', () => {
    const readings = [...pts([60, 60, 60], 0), ...pts([60, 60, 60], 60 * MIN)];
    expect(findEpisodes(readings, (v) => v < 70, 10, 'min')).toHaveLength(2);
  });
});

describe('dayPartOf', () => {
  it('uses local hours', () => {
    expect(dayPartOf(local(2026, 11, 1, 3))).toBe('overnight');
    expect(dayPartOf(local(2026, 11, 1, 13))).toBe('afternoon');
  });
});

describe('analyzePatterns', () => {
  const start = local(2026, 11, 15, 0, 0);
  const now = start + 14 * 24 * 60 * MIN - MIN;

  it('asks for more data with under 3 days', () => {
    const r = series(now - 24 * 60 * MIN, 280, () => 120);
    expect(analyzePatterns(r, now)[0].id).toBe('collecting');
  });

  it('finds recurring overnight lows around 2-3 AM', () => {
    const r = series(start, 14 * 288, (_i, t) => {
      const d = new Date(t);
      const lowNight = d.getDate() % 2 === 0; // every other night
      return lowNight && d.getHours() === 2 && d.getMinutes() < 40 ? 58 : 130;
    });
    const ids = analyzePatterns(r, now);
    const night = ids.find((i) => i.id === 'overnight-lows');
    expect(night).toBeDefined();
    expect(night!.detail).toContain('2 AM');
    expect(night!.detail).toContain('58 mg/dL');
  });

  it('flags afternoons running high', () => {
    const r = series(start, 14 * 288, (_i, t) => {
      const h = new Date(t).getHours();
      return h >= 12 && h < 18 ? 220 : 120;
    });
    expect(analyzePatterns(r, now).map((i) => i.id)).toContain('daypart-highs');
  });

  it('celebrates good control with no warnings', () => {
    const r = series(start, 14 * 288, (i) => 115 + (i % 10));
    const ids = analyzePatterns(r, now).map((i) => i.id);
    expect(ids).toEqual(['on-target', 'no-issues']);
  });

  it('detects a dawn rise', () => {
    const r = series(start, 14 * 288, (_i, t) => {
      const h = new Date(t).getHours();
      if (h >= 2 && h < 4) return 100;
      if (h >= 6 && h < 8) return 150;
      return 120;
    });
    expect(analyzePatterns(r, now).map((i) => i.id)).toContain('dawn-rise');
  });
});
