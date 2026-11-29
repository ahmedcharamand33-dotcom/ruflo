import { StyleSheet, Text, View } from 'react-native';
import { TARGETS, type GlucoseStats } from '../analytics/stats';
import { colors } from '../theme/colors';
import { Card } from './Card';

const ROWS = [
  { key: 'veryHigh', label: 'Very high  >250', color: colors.veryHigh, target: `<${TARGETS.aboveVeryHighMax}%` },
  { key: 'high', label: 'High  181–250', color: colors.high, target: '' },
  { key: 'inRange', label: 'In range  70–180', color: colors.inRange, target: `>${TARGETS.inRangeMin}%` },
  { key: 'low', label: 'Low  54–69', color: colors.low, target: '' },
  { key: 'veryLow', label: 'Very low  <54', color: colors.veryLow, target: `<${TARGETS.belowVeryLowMax}%` },
] as const;

export function StatsCard({ stats, periodLabel }: { stats: GlucoseStats | null; periodLabel: string }) {
  if (!stats) {
    return (
      <Card title={`Summary · ${periodLabel}`}>
        <Text style={styles.muted}>No readings in this period yet.</Text>
      </Card>
    );
  }
  const below70 = stats.tir.low + stats.tir.veryLow;
  const above180 = stats.tir.high + stats.tir.veryHigh;

  return (
    <Card title={`Summary · ${periodLabel}`}>
      <View style={styles.bar}>
        {ROWS.map((r) => (
          <View key={r.key} style={{ flex: stats.tir[r.key], backgroundColor: r.color }} />
        ))}
      </View>
      {ROWS.map((r) => (
        <View key={r.key} style={styles.row}>
          <View style={[styles.swatch, { backgroundColor: r.color }]} />
          <Text style={styles.rowLabel}>{r.label}</Text>
          <Text style={styles.target}>{r.target}</Text>
          <Text style={styles.rowValue}>{stats.tir[r.key].toFixed(r.key === 'veryLow' ? 1 : 0)}%</Text>
        </View>
      ))}
      <Text style={styles.note}>
        Below 70: {below70.toFixed(1)}% (target &lt;{TARGETS.belowLowMax}%) · Above 180: {above180.toFixed(0)}% (target &lt;{TARGETS.aboveHighMax}%)
      </Text>

      <View style={styles.metrics}>
        <Metric
          label="GMI (est. A1C)"
          value={`${stats.gmi.toFixed(1)}%`}
          hint={stats.gmiReliable ? undefined : 'needs 14+ days'}
        />
        <Metric label="Average" value={`${Math.round(stats.mean)}`} hint="mg/dL" />
        <Metric
          label="Variability"
          value={`${stats.cv.toFixed(0)}%`}
          hint={`CV, target ≤${TARGETS.cvMax}%`}
          warn={stats.cv > TARGETS.cvMax}
        />
        <Metric label="Sensor data" value={`${stats.coveragePct.toFixed(0)}%`} hint="of period" />
      </View>
    </Card>
  );
}

function Metric({ label, value, hint, warn }: { label: string; value: string; hint?: string; warn?: boolean }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={[styles.metricValue, warn && { color: colors.veryHigh }]}>{value}</Text>
      {hint ? <Text style={styles.metricHint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden', marginBottom: 12, backgroundColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  swatch: { width: 10, height: 10, borderRadius: 3, marginRight: 8 },
  rowLabel: { flex: 1, fontSize: 14, color: colors.text },
  target: { fontSize: 12, color: colors.muted, marginRight: 12 },
  rowValue: { fontSize: 15, fontWeight: '600', color: colors.text, minWidth: 48, textAlign: 'right', fontVariant: ['tabular-nums'] },
  note: { fontSize: 12, color: colors.muted, marginTop: 8 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 16, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: 12 },
  metric: { width: '50%', paddingVertical: 8 },
  metricLabel: { fontSize: 12, color: colors.muted },
  metricValue: { fontSize: 24, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  metricHint: { fontSize: 11, color: colors.muted },
  muted: { color: colors.muted },
});
