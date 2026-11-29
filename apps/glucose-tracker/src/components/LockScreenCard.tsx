import { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { loadSettings, saveSettings } from '../storage/settings';
import { surfacesAvailable, syncSurfaces } from '../surfaces/sync';
import { colors } from '../theme/colors';
import type { Reading } from '../types';
import { Card } from './Card';

export function LockScreenCard({ readings, surfaceError }: { readings: Reading[]; surfaceError: string | null }) {
  const [enabled, setEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const available = surfacesAvailable();

  useEffect(() => {
    void loadSettings().then((s) => setEnabled(s.liveActivity));
  }, []);

  const toggle = async (value: boolean) => {
    setEnabled(value);
    await saveSettings({ liveActivity: value });
    setError(await syncSurfaces(readings));
  };

  if (!available) {
    return (
      <Card title="Lock Screen & widgets">
        <Text style={styles.note}>
          Widgets and Live Activities need the installed app. They don’t run in Expo Go. Build it with Xcode on your Mac
          (the iOS Simulator is free) to turn them on.
        </Text>
      </Card>
    );
  }

  const shownError = error ?? surfaceError;
  return (
    <Card title="Lock Screen & widgets">
      <View style={styles.row}>
        <Text style={styles.label}>Live Activity</Text>
        <Switch value={enabled} onValueChange={toggle} accessibilityLabel="Show glucose as a Live Activity" />
      </View>
      {shownError ? <Text style={styles.error}>{shownError}</Text> : null}
      <Text style={styles.note}>
        Shows your glucose on the Lock Screen and Dynamic Island. It updates every 5 minutes while the app is open, and
        only when iOS allows a background refresh (roughly every 15 minutes or less) when it’s closed. Numbers grey out
        once they’re 15 minutes old, so you won’t mistake old data for current.
      </Text>
      <Text style={styles.note}>
        Widgets: long-press your Home Screen or Lock Screen → Edit → Add Widget → Glucose Tracker.
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  label: { fontSize: 16, color: colors.text, fontWeight: '500' },
  note: { fontSize: 13, color: colors.muted, lineHeight: 18, marginTop: 6 },
  error: { fontSize: 13, color: colors.low, marginTop: 4 },
});
