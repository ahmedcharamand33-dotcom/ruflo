import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Reading } from '../types';

const KEY = 'glucose.readings.v1';

/** Loads saved readings from on-device storage. Never throws. */
export async function loadReadings(): Promise<Reading[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r): r is Reading =>
        !!r && typeof r.t === 'number' && typeof r.v === 'number' && typeof r.trend === 'string',
    );
  } catch {
    return [];
  }
}

export async function saveReadings(readings: Reading[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(readings));
}

export async function clearReadings(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}
