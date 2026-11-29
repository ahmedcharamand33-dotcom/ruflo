import { StyleSheet, Text, View } from 'react-native';
import { RANGES } from '../analytics/stats';
import { colors } from '../theme/colors';
import type { Reading } from '../types';
import { STALE_MINUTES } from './CurrentReading';

interface Alert {
  tone: string;
  text: string;
}

export function alertFor(latest: Reading | undefined, now: number): Alert | null {
  if (!latest) return null;
  const minutes = Math.round((now - latest.t) / 60_000);
  if (minutes >= STALE_MINUTES) {
    return { tone: colors.muted, text: `No new reading for ${minutes} min. Check your Dexcom app and sensor.` };
  }
  if (latest.v < RANGES.veryLow) return { tone: colors.veryLow, text: `Urgent low: ${latest.v} mg/dL. Treat now.` };
  if (latest.v < RANGES.low) return { tone: colors.low, text: `Low: ${latest.v} mg/dL.` };
  if (latest.v > RANGES.veryHigh) return { tone: colors.veryHigh, text: `High: ${latest.v} mg/dL.` };
  return null;
}

export function AlertBanner({ latest, now }: { latest?: Reading; now: number }) {
  const alert = alertFor(latest, now);
  if (!alert) return null;
  return (
    <View style={[styles.banner, { backgroundColor: alert.tone }]} accessibilityRole="alert">
      <Text style={styles.text}>{alert.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { borderRadius: 12, padding: 12, marginBottom: 12 },
  text: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
