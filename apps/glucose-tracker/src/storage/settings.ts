import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'glucose.settings.v1';

export interface Settings {
  /** Show live glucose as a Live Activity on the Lock Screen / Dynamic Island. */
  liveActivity: boolean;
}

const DEFAULTS: Settings = { liveActivity: false };

export async function loadSettings(): Promise<Settings> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<Settings>) : {};
    return { liveActivity: parsed.liveActivity === true };
  } catch {
    return DEFAULTS;
  }
}

export async function saveSettings(settings: Settings): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(settings));
}
