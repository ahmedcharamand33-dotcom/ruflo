import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { DexcomShareClient, DexcomShareError } from '../dexcom/shareClient';
import { loadReadings, saveReadings } from '../storage/readingsStore';
import { mergeReadings, minutesToFetch } from '../storage/mergeReadings';
import type { Credentials, Reading } from '../types';

const AUTH_ERRORS = new Set([
  'AccountPasswordInvalid',
  'SSO_AuthenticatePasswordInvalid',
  'SSO_AuthenticateAccountNotFound',
  'InvalidId',
  'InvalidInput',
]);

export interface GlucoseState {
  readings: Reading[];
  loading: boolean;
  error: string | null;
  authFailed: boolean;
  now: number;
  lastSync: number | null;
  refresh: () => Promise<void>;
}

/**
 * Loads saved history, then polls Dexcom Share while the app is open,
 * timed to land just after each new 5-minute sensor reading.
 * Polling stops in the background — iOS doesn't allow reliable background polling.
 */
export function useGlucose(credentials: Credentials): GlucoseState {
  const [readings, setReadings] = useState<Reading[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authFailed, setAuthFailed] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [lastSync, setLastSync] = useState<number | null>(null);

  const clientRef = useRef<DexcomShareClient | null>(null);
  const readingsRef = useRef<Reading[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef(false);
  const refreshRef = useRef<() => Promise<void>>(async () => {});

  const clearTimer = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  };

  const scheduleNext = useCallback((failed: boolean) => {
    clearTimer();
    if (AppState.currentState !== 'active') return;
    const latest = readingsRef.current[readingsRef.current.length - 1];
    let delay = 60_000;
    if (!failed && latest) delay = latest.t + 5 * 60_000 + 20_000 - Date.now();
    delay = Math.min(5 * 60_000, Math.max(30_000, delay));
    timerRef.current = setTimeout(() => void refreshRef.current(), delay);
  }, []);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    let failed = false;
    try {
      clientRef.current ??= new DexcomShareClient(credentials);
      const latest = readingsRef.current[readingsRef.current.length - 1];
      const minutes = minutesToFetch(latest, Date.now());
      const fresh = await clientRef.current.getReadings(minutes, Math.ceil(minutes / 5) + 1);
      const merged = mergeReadings(readingsRef.current, fresh, Date.now());
      readingsRef.current = merged;
      setReadings(merged);
      setError(null);
      setLastSync(Date.now());
      await saveReadings(merged);
    } catch (err) {
      failed = true;
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      if (err instanceof DexcomShareError && AUTH_ERRORS.has(err.code)) setAuthFailed(true);
    } finally {
      inFlight.current = false;
      setLoading(false);
      setNow(Date.now());
      scheduleNext(failed);
    }
  }, [credentials, scheduleNext]);

  refreshRef.current = refresh;

  useEffect(() => {
    let cancelled = false;
    clientRef.current = null;
    void (async () => {
      const saved = await loadReadings();
      if (cancelled) return;
      readingsRef.current = saved;
      setReadings(saved);
      await refreshRef.current();
    })();

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshRef.current();
      else clearTimer();
    });
    const tick = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      cancelled = true;
      sub.remove();
      clearInterval(tick);
      clearTimer();
    };
  }, [credentials]);

  return { readings, loading, error, authFailed, now, lastSync, refresh };
}
