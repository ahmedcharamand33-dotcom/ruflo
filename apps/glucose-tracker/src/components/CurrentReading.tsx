import { StyleSheet, Text, View } from 'react-native';
import { TREND_ARROWS } from '../dexcom/parse';
import { colorForValue, colors } from '../theme/colors';
import type { Reading } from '../types';

export const STALE_MINUTES = 15;

export function CurrentReading({ latest, previous, now }: { latest?: Reading; previous?: Reading; now: number }) {
  if (!latest) {
    return (
      <View style={styles.wrap}>
        <Text style={styles.placeholder}>No readings yet</Text>
      </View>
    );
  }
  const minutesAgo = Math.max(0, Math.round((now - latest.t) / 60_000));
  const stale = minutesAgo >= STALE_MINUTES;
  const delta = previous && latest.t - previous.t <= 10 * 60_000 ? latest.v - previous.v : null;
  const color = stale ? colors.muted : colorForValue(latest.v);

  return (
    <View style={styles.wrap} accessibilityLabel={`Glucose ${latest.v} milligrams per deciliter, ${minutesAgo} minutes ago`}>
      <View style={styles.row}>
        <Text style={[styles.value, { color }]}>{latest.v}</Text>
        <Text style={[styles.arrow, { color }]}>{stale ? '' : TREND_ARROWS[latest.trend]}</Text>
      </View>
      <Text style={styles.sub}>
        mg/dL{delta !== null ? `  ·  ${delta >= 0 ? '+' : ''}${delta}` : ''}  ·  {minutesAgo === 0 ? 'just now' : `${minutesAgo} min ago`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: 20 },
  row: { flexDirection: 'row', alignItems: 'center' },
  value: { fontSize: 80, fontWeight: '700', fontVariant: ['tabular-nums'] },
  arrow: { fontSize: 56, marginLeft: 8, fontWeight: '600' },
  sub: { fontSize: 16, color: colors.muted, marginTop: 4 },
  placeholder: { fontSize: 18, color: colors.muted },
});
