import { parseDexcomDate, parseReadings, parseTrend } from '../src/dexcom/parse';

describe('parseDexcomDate', () => {
  it('reads epoch ms with or without a timezone suffix', () => {
    expect(parseDexcomDate('Date(1691455258000-0400)')).toBe(1691455258000);
    expect(parseDexcomDate('/Date(1691455258000)/')).toBe(1691455258000);
  });
  it('rejects garbage', () => {
    expect(parseDexcomDate('yesterday')).toBeNull();
    expect(parseDexcomDate(123)).toBeNull();
  });
});

describe('parseTrend', () => {
  it('handles string and legacy numeric trends', () => {
    expect(parseTrend('FortyFiveDown')).toBe('fortyFiveDown');
    expect(parseTrend(4)).toBe('flat');
    expect(parseTrend('NotComputable')).toBe('unknown');
    expect(parseTrend('Sideways')).toBe('unknown');
  });
});

describe('parseReadings', () => {
  it('converts, validates, and sorts oldest first', () => {
    const raw = [
      { WT: 'Date(2000)', ST: 'Date(2000)', DT: 'Date(2000-0500)', Value: 120, Trend: 'Flat' },
      { WT: 'Date(1000)', Value: 95, Trend: 'SingleUp' },
      { WT: 'bad', Value: 100 },
      { WT: 'Date(3000)', Value: 'high' },
      { WT: 'Date(4000)', Value: 5 },
      null,
    ];
    expect(parseReadings(raw)).toEqual([
      { t: 1000, v: 95, trend: 'singleUp' },
      { t: 2000, v: 120, trend: 'flat' },
    ]);
  });
  it('returns [] for non-arrays', () => {
    expect(parseReadings({ Code: 'oops' })).toEqual([]);
  });
});
