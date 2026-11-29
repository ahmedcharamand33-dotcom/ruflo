import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { DexcomShareClient } from '../dexcom/shareClient';
import { loadCredentials } from '../storage/credentials';
import { loadReadings, saveReadings } from '../storage/readingsStore';
import { syncSurfaces } from '../surfaces/sync';
import { refreshReadings } from '../sync/refreshReadings';

export const BACKGROUND_REFRESH_TASK = 'glucose-background-refresh';

/**
 * Runs when iOS grants background time (at most every ~15 min, often less,
 * and less again in Low Power Mode or if the app is rarely opened). It saves
 * new readings so history has no gaps, and refreshes widgets + Live Activity.
 */
try {
  TaskManager.defineTask(BACKGROUND_REFRESH_TASK, async () => {
    try {
      const credentials = await loadCredentials();
      if (!credentials) return BackgroundTask.BackgroundTaskResult.Success;
      const existing = await loadReadings();
      const merged = await refreshReadings(new DexcomShareClient(credentials), existing);
      await saveReadings(merged);
      await syncSurfaces(merged);
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
} catch {
  // Task manager unavailable (e.g. Expo Go); foreground polling still works.
}

export async function registerBackgroundRefresh(): Promise<void> {
  try {
    const status = await BackgroundTask.getStatusAsync();
    if (status !== BackgroundTask.BackgroundTaskStatus.Available) return;
    if (await TaskManager.isTaskRegisteredAsync(BACKGROUND_REFRESH_TASK)) return;
    await BackgroundTask.registerTaskAsync(BACKGROUND_REFRESH_TASK, { minimumInterval: 15 });
  } catch {
    // Not supported here; ignore.
  }
}

export async function unregisterBackgroundRefresh(): Promise<void> {
  try {
    if (await TaskManager.isTaskRegisteredAsync(BACKGROUND_REFRESH_TASK)) {
      await BackgroundTask.unregisterTaskAsync(BACKGROUND_REFRESH_TASK);
    }
  } catch {
    // ignore
  }
}
