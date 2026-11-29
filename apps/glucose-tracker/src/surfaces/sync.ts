import { Platform } from 'react-native';
import { loadSettings } from '../storage/settings';
import type { Reading } from '../types';
import { SURFACE_STALE_MS, buildSurfaceProps, type GlucoseSurfaceProps } from './surfaceProps';

type WidgetLike = {
  updateTimeline(entries: { date: Date; props: GlucoseSurfaceProps }[]): void;
};
type ActivityLike = {
  update(props: GlucoseSurfaceProps, staleDate?: Date): Promise<void>;
  end(policy?: 'default' | 'immediate'): Promise<void>;
};
type ActivityFactoryLike = {
  start(props: GlucoseSurfaceProps, url?: string, staleDate?: Date): ActivityLike;
  getInstances(): ActivityLike[];
};

interface Surfaces {
  widget: WidgetLike;
  liveActivity: ActivityFactoryLike;
}

let cached: Surfaces | null | undefined;

/**
 * Loads the widget modules lazily. They need the native ExpoWidgets module,
 * which exists in a development/production build but not in Expo Go, so the
 * rest of the app keeps working without them.
 */
function surfaces(): Surfaces | null {
  if (cached !== undefined) return cached;
  if (Platform.OS !== 'ios') return (cached = null);
  try {
    /* eslint-disable @typescript-eslint/no-require-imports */
    const widget = require('../widgets/GlucoseWidget').default as WidgetLike;
    const liveActivity = require('../widgets/GlucoseLiveActivity').default as ActivityFactoryLike;
    /* eslint-enable @typescript-eslint/no-require-imports */
    cached = { widget, liveActivity };
  } catch {
    cached = null;
  }
  return cached;
}

/** True when running as an installed build that can show widgets and Live Activities. */
export function surfacesAvailable(): boolean {
  return surfaces() !== null;
}

/**
 * Pushes the latest reading to the widgets (with a follow-up timeline entry so
 * they grey out on their own when data goes stale) and to the Live Activity.
 * Returns an error message if the Live Activity couldn't be started.
 */
export async function syncSurfaces(readings: Reading[], now = Date.now()): Promise<string | null> {
  const s = surfaces();
  if (!s) return null;
  const props = buildSurfaceProps(readings, now);

  try {
    const entries = [{ date: new Date(now), props }];
    const staleAt = props.t + SURFACE_STALE_MS + 1000;
    if (props.t > 0 && staleAt > now) entries.push({ date: new Date(staleAt), props });
    s.widget.updateTimeline(entries);
  } catch {
    // Widget refresh is best-effort; never break the app over it.
  }

  const { liveActivity } = await loadSettings();
  return updateLiveActivity(s.liveActivity, props, liveActivity);
}

async function updateLiveActivity(
  factory: ActivityFactoryLike,
  props: GlucoseSurfaceProps,
  enabled: boolean,
): Promise<string | null> {
  try {
    const instances = factory.getInstances();
    if (!enabled || props.value === null) {
      await Promise.all(instances.map((a) => a.end('immediate')));
      return null;
    }
    const staleDate = new Date(props.t + SURFACE_STALE_MS);
    const [current, ...extras] = instances;
    await Promise.all(extras.map((a) => a.end('immediate')));
    // iOS ends Live Activities after ~8 hours; start a new one if needed.
    if (current) await current.update(props, staleDate);
    else factory.start(props, 'glucosetracker://', staleDate);
    return null;
  } catch {
    return 'Couldn’t show the Live Activity. Check Settings → Glucose Tracker → Live Activities is on.';
  }
}
