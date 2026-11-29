import type { Reading } from '../types';
import { DAY, MINUTE, RANGES, TARGETS, computeStats, readingsInWindow } from './stats';

export type InsightSeverity = 'good' | 'info' | 'warning';

export interface Insight {
  id: string;
  severity: InsightSeverity;
  title: string;
  detail: string;
}

export interface Episode {
  start: number;
  end: number;
  /** Lowest value for low episodes, highest for high episodes. */
  extreme: number;
}

export type DayPart = 'overnight' | 'morning' | 'afternoon' | 'evening';

export const DAY_PART_LABELS: Record<DayPart, string> = {
  overnight: 'Overnight (12–6 AM)',
  morning: 'Mornings (6 AM–12 PM)',
  afternoon: 'Afternoons (12–6 PM)',
  evening: 'Evenings (6 PM–12 AM)',
};

export function dayPartOf(t: number): DayPart {
  const h = new Date(t).getHours();
  if (h < 6) return 'overnight';
  if (h < 12) return 'morning';
  if (h < 18) return 'afternoon';
  return 'evening';
}

/**
 * Finds runs of consecutive readings matching `predicate` that last at least
 * `minMinutes`. A gap longer than `maxGapMinutes` (sensor dropout) ends a run.
 */
export function findEpisodes(
  readings: Reading[],
  predicate: (v: number) => boolean,
  minMinutes: number,
  extreme: 'min' | 'max',
  maxGapMinutes = 15,
): Episode[] {
  const episodes: Episode[] = [];
  let run: Reading[] = [];
  const flush = () => {
    if (run.length > 0 && run[run.length - 1].t - run[0].t >= minMinutes * MINUTE) {
      const vals = run.map((r) => r.v);
      episodes.push({
        start: run[0].t,
        end: run[run.length - 1].t,
        extreme: extreme === 'min' ? Math.min(...vals) : Math.max(...vals),
      });
    }
    run = [];
  };
  for (const r of readings) {
    const prev = run[run.length - 1];
    if (prev && r.t - prev.t > maxGapMinutes * MINUTE) flush();
    if (predicate(r.v)) run.push(r);
    else flush();
  }
  flush();
  return episodes;
}

function localDateKey(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function formatHour(h: number): string {
  const suffix = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${suffix}`;
}

function mode(nums: number[]): number {
  const counts = new Map<number, number>();
  for (const n of nums) counts.set(n, (counts.get(n) ?? 0) + 1);
  let best = nums[0];
  let bestCount = 0;
  for (const [n, c] of counts) if (c > bestCount) [best, bestCount] = [n, c];
  return best;
}

function median(nums: number[]): number {
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

const isLow = (v: number) => v < RANGES.low;
const isVeryHigh = (v: number) => v > RANGES.veryHigh;

/** Looks for recurring problems over the last 14 days. */
export function analyzePatterns(all: Reading[], now: number): Insight[] {
  const readings = readingsInWindow(all, 14 * DAY, now);
  if (readings.length === 0) return [];
  const spanDays = (readings[readings.length - 1].t - readings[0].t) / DAY;
  if (spanDays < 3) {
    return [{
      id: 'collecting',
      severity: 'info',
      title: 'Learning your patterns',
      detail: `Patterns need at least 3 days of data — you have ${spanDays.toFixed(1)}. Open the app at least once a day so it can save your readings (Dexcom Share only keeps the last 24 hours).`,
    }];
  }
  const days = Math.max(1, Math.round(spanDays));
  const insights: Insight[] = [];
  const lows = findEpisodes(readings, isLow, 15, 'min');

  // 1. Overnight lows
  const nightLows = lows.filter((e) => dayPartOf(e.start) === 'overnight');
  const nights = new Set(nightLows.map((e) => localDateKey(e.start)));
  if (nights.size >= 2) {
    const h = mode(nightLows.map((e) => new Date(e.start).getHours()));
    insights.push({
      id: 'overnight-lows',
      severity: 'warning',
      title: `Overnight lows on ${nights.size} of the last ${days} nights`,
      detail: `Most started around ${formatHour(h)}–${formatHour(h + 1)}. Lowest: ${Math.min(...nightLows.map((e) => e.extreme))} mg/dL. Worth reviewing your overnight basal or evening boluses with your care team.`,
    });
  }

  // 2. Daytime lows clustered in one part of the day
  const dayLowCounts: Partial<Record<DayPart, number>> = {};
  for (const e of lows) {
    const part = dayPartOf(e.start);
    if (part !== 'overnight') dayLowCounts[part] = (dayLowCounts[part] ?? 0) + 1;
  }
  const [lowPart, lowCount] = topEntry(dayLowCounts);
  if (lowPart && lowCount >= 3) {
    insights.push({
      id: 'daytime-lows',
      severity: 'warning',
      title: `${DAY_PART_LABELS[lowPart].split(' (')[0]} are your low-risk time`,
      detail: `${lowCount} lows lasting 15+ minutes in the last ${days} days during ${DAY_PART_LABELS[lowPart].toLowerCase()}. Look at what usually happens before them — exercise, a correction bolus, or a late meal.`,
    });
  }

  // 3. Highs concentrated in one part of the day
  const overallHigh = (readings.filter((r) => r.v > RANGES.high).length / readings.length) * 100;
  const partHigh: Partial<Record<DayPart, number>> = {};
  for (const part of Object.keys(DAY_PART_LABELS) as DayPart[]) {
    const inPart = readings.filter((r) => dayPartOf(r.t) === part);
    if (inPart.length >= 24) {
      partHigh[part] = (inPart.filter((r) => r.v > RANGES.high).length / inPart.length) * 100;
    }
  }
  const [highPart, highPct] = topEntry(partHigh);
  if (highPart && highPct >= 40 && highPct >= overallHigh + 10) {
    insights.push({
      id: 'daypart-highs',
      severity: 'warning',
      title: `${DAY_PART_LABELS[highPart].split(' (')[0]} run high`,
      detail: `${Math.round(highPct)}% of readings during ${DAY_PART_LABELS[highPart].toLowerCase()} are above ${RANGES.high} mg/dL, versus ${Math.round(overallHigh)}% overall. Meal timing, carb ratio, or pre-bolus timing for that part of the day may be worth a look.`,
    });
  }

  // 4. Prolonged severe highs
  const longHighs = findEpisodes(readings, isVeryHigh, 120, 'max');
  if (longHighs.length >= 2) {
    insights.push({
      id: 'prolonged-highs',
      severity: 'warning',
      title: `${longHighs.length} long stretches above ${RANGES.veryHigh}`,
      detail: `Each lasted 2+ hours (peak ${Math.max(...longHighs.map((e) => e.extreme))} mg/dL). Long highs can mean a pod/site issue, a missed bolus, or illness — check ketones if you feel unwell.`,
    });
  }

  // 5. Variability
  const stats = computeStats(readings, 14 * DAY, now);
  if (stats && stats.cv > TARGETS.cvMax) {
    insights.push({
      id: 'variability',
      severity: 'warning',
      title: 'Glucose is swinging a lot',
      detail: `Variability (CV) is ${stats.cv.toFixed(0)}% — the target is ${TARGETS.cvMax}% or lower. High variability raises the risk of lows even when your average looks fine.`,
    });
  }

  // 6. Dawn rise (median 2–4 AM vs 6–8 AM, per day)
  const rises: number[] = [];
  const byDay = new Map<string, Reading[]>();
  for (const r of readings) {
    const k = localDateKey(r.t);
    byDay.set(k, [...(byDay.get(k) ?? []), r]);
  }
  for (const dayReadings of byDay.values()) {
    const early = dayReadings.filter((r) => { const h = new Date(r.t).getHours(); return h >= 2 && h < 4; });
    const wake = dayReadings.filter((r) => { const h = new Date(r.t).getHours(); return h >= 6 && h < 8; });
    if (early.length >= 6 && wake.length >= 6) rises.push(median(wake.map((r) => r.v)) - median(early.map((r) => r.v)));
  }
  if (rises.length >= 3) {
    const avgRise = rises.reduce((s, x) => s + x, 0) / rises.length;
    if (avgRise >= 30) {
      insights.push({
        id: 'dawn-rise',
        severity: 'info',
        title: 'Early-morning rise',
        detail: `On average your glucose climbs ${Math.round(avgRise)} mg/dL between 3 AM and 7 AM before you eat. This is often the "dawn phenomenon".`,
      });
    }
  }

  // Positive reinforcement
  if (stats) {
    const below70 = stats.tir.veryLow + stats.tir.low;
    if (stats.tir.inRange >= TARGETS.inRangeMin && below70 < TARGETS.belowLowMax) {
      insights.unshift({
        id: 'on-target',
        severity: 'good',
        title: 'You’re hitting the main targets',
        detail: `${Math.round(stats.tir.inRange)}% time in range with ${below70.toFixed(1)}% low over the last ${days} days. Nice work.`,
      });
    }
  }
  if (!insights.some((i) => i.severity === 'warning')) {
    insights.push({
      id: 'no-issues',
      severity: 'good',
      title: 'No recurring problems found',
      detail: `Nothing stood out in the last ${days} days of data.`,
    });
  }
  return insights;
}

function topEntry<K extends string>(rec: Partial<Record<K, number>>): [K | null, number] {
  let best: K | null = null;
  let bestVal = -Infinity;
  for (const [k, v] of Object.entries(rec) as [K, number][]) {
    if (v > bestVal) [best, bestVal] = [k, v];
  }
  return [best, best ? bestVal : 0];
}

