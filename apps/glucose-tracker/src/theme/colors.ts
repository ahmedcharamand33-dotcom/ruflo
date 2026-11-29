import { RANGES } from '../analytics/stats';

export const colors = {
  bg: '#F6F7F9',
  card: '#FFFFFF',
  text: '#1C2024',
  muted: '#60646C',
  border: '#E0E1E6',
  veryLow: '#A1141C',
  low: '#E5484D',
  inRange: '#30A46C',
  high: '#F5A623',
  veryHigh: '#E2711D',
  accent: '#0B68CB',
  bandFill: '#E9F6EE',
};

/** Colour for a glucose value, using the standard consensus ranges. */
export function colorForValue(v: number): string {
  if (v < RANGES.veryLow) return colors.veryLow;
  if (v < RANGES.low) return colors.low;
  if (v <= RANGES.high) return colors.inRange;
  if (v <= RANGES.veryHigh) return colors.high;
  return colors.veryHigh;
}
