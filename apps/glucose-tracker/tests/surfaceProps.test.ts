import { EMPTY_SURFACE, buildSurfaceProps } from '../src/surfaces/surfaceProps';
import { MIN, series } from './helpers';

describe('buildSurfaceProps', () => {
  const now = Date.UTC(2026, 10, 29, 12);

  it('returns an empty surface with no readings', () => {
    expect(buildSurfaceProps([], now)).toEqual(EMPTY_SURFACE);
  });

  it('summarises the latest reading for widgets', () => {
    const readings = series(now - 4 * 60 * MIN, 48, (i) => 100 + i); // rising to 147
    readings[readings.length - 1].trend = 'singleUp';
    const p = buildSurfaceProps(readings, now);
    expect(p.value).toBe(147);
    expect(p.arrow).toBe('↑');
    expect(p.delta).toBe('+1');
    expect(p.t).toBe(readings[readings.length - 1].t);
    expect(p.color).toBe('#30A46C');
    expect(p.tir).toBe(100);
    expect(p.spark.length).toBe(35); // readings in the last 3 hours (latest is 5 min old)
  });

  it('omits the delta across a sensor gap and colours lows', () => {
    const readings = [
      { t: now - 60 * MIN, v: 90, trend: 'flat' as const },
      { t: now - 5 * MIN, v: 62, trend: 'singleDown' as const },
    ];
    const p = buildSurfaceProps(readings, now);
    expect(p.delta).toBe('');
    expect(p.color).toBe('#E5484D');
  });
});
