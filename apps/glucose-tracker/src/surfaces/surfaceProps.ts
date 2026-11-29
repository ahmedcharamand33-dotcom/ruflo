import { DAY, HOUR, MINUTE, computeStats } from '../analytics/stats';
import { TREND_ARROWS } from '../dexcom/parse';
import { colorForValue } from '../theme/colors';
import type { Reading } from '../types';

/** After this long without a new reading, widgets and the Live Activity grey out. */
export const SURFACE_STALE_MS = 15 * MINUTE;

/**
 * Plain JSON data handed to the home/lock screen widget and the Live Activity.
 * Those run in a separate iOS process, so everything they show is precomputed here.
 */
export interface GlucoseSurfaceProps {
  /** Latest glucose in mg/dL, or null when there is no data. */
  value: number | null;
  arrow: string;
  /** Change since the previous reading, e.g. "+4", or "" if unknown. */
  delta: string;
  /** Time of the latest reading, epoch ms (0 when no data). */
  t: number;
  /** Colour for the value's range. */
  color: string;
  /** Time in range over the last 24 hours, whole %, or null. */
  tir: number | null;
  /** Last 3 hours of values for the sparkline, oldest first. */
  spark: number[];
}

export const EMPTY_SURFACE: GlucoseSurfaceProps = {
  value: null, arrow: '', delta: '', t: 0, color: '#8B8D98', tir: null, spark: [],
};

export function buildSurfaceProps(readings: Reading[], now: number): GlucoseSurfaceProps {
  const latest = readings[readings.length - 1];
  if (!latest) return EMPTY_SURFACE;
  const previous = readings[readings.length - 2];
  const hasDelta = previous && latest.t - previous.t <= 10 * MINUTE;
  const d = hasDelta ? latest.v - previous.v : 0;
  const stats = computeStats(readings, DAY, now);
  return {
    value: latest.v,
    arrow: TREND_ARROWS[latest.trend],
    delta: hasDelta ? `${d >= 0 ? '+' : ''}${d}` : '',
    t: latest.t,
    color: colorForValue(latest.v),
    tir: stats ? Math.round(stats.tir.inRange) : null,
    spark: readings.filter((r) => r.t > now - 3 * HOUR).map((r) => r.v),
  };
}
