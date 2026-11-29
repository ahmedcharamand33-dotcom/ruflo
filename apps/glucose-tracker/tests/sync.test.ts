import type { Reading } from '../src/types';

const updateTimeline = jest.fn();
const update = jest.fn(async () => {});
const end = jest.fn(async () => {});
const start = jest.fn(() => ({ update, end }));
let instances: Array<{ update: typeof update; end: typeof end }> = [];
let liveActivityEnabled = true;

jest.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
jest.mock('../src/storage/settings', () => ({ loadSettings: async () => ({ liveActivity: liveActivityEnabled }) }));
jest.mock('../src/widgets/GlucoseWidget', () => ({ default: { updateTimeline } }));
jest.mock('../src/widgets/GlucoseLiveActivity', () => ({
  default: { start: (...a: unknown[]) => start(...(a as [])), getInstances: () => instances },
}));

// eslint-disable-next-line import/first
import { surfacesAvailable, syncSurfaces } from '../src/surfaces/sync';

const now = 1_000_000_000_000;
const readings: Reading[] = [{ t: now - 60_000, v: 120, trend: 'flat' }];

beforeEach(() => {
  jest.clearAllMocks();
  instances = [];
  liveActivityEnabled = true;
});

describe('syncSurfaces', () => {
  it('is available when the native widget modules load', () => {
    expect(surfacesAvailable()).toBe(true);
  });

  it('pushes a current entry plus a stale entry to the widget timeline', async () => {
    await syncSurfaces(readings, now);
    const entries = updateTimeline.mock.calls[0][0];
    expect(entries).toHaveLength(2);
    expect(entries[0].date.getTime()).toBe(now);
    expect(entries[1].date.getTime()).toBe(readings[0].t + 15 * 60_000 + 1000);
    expect(entries[0].props.value).toBe(120);
  });

  it('starts a Live Activity with a stale date when none is running', async () => {
    await syncSurfaces(readings, now);
    expect(start).toHaveBeenCalledWith(
      expect.objectContaining({ value: 120 }),
      'glucosetracker://',
      new Date(readings[0].t + 15 * 60_000),
    );
  });

  it('updates the running Live Activity and ends duplicates', async () => {
    const extra = { update: jest.fn(async () => {}), end: jest.fn(async () => {}) };
    instances = [{ update, end }, extra];
    await syncSurfaces(readings, now);
    expect(update).toHaveBeenCalled();
    expect(extra.end).toHaveBeenCalledWith('immediate');
    expect(start).not.toHaveBeenCalled();
  });

  it('ends the Live Activity when turned off', async () => {
    liveActivityEnabled = false;
    instances = [{ update, end }];
    await syncSurfaces(readings, now);
    expect(end).toHaveBeenCalledWith('immediate');
    expect(start).not.toHaveBeenCalled();
  });

  it('reports a friendly error if iOS refuses to start one', async () => {
    start.mockImplementationOnce(() => { throw new Error('denied'); });
    expect(await syncSurfaces(readings, now)).toMatch(/Live Activities/);
  });
});
