import { StyleSheet, Text, View } from 'react-native';
import type { Insight } from '../analytics/patterns';
import { colors } from '../theme/colors';
import { Card } from './Card';

const TONE = { good: colors.inRange, info: colors.accent, warning: colors.veryHigh } as const;

export function InsightsList({ insights }: { insights: Insight[] }) {
  return (
    <Card title="Patterns · last 14 days">
      {insights.length === 0 ? <Text style={styles.detail}>No data yet.</Text> : null}
      {insights.map((i) => (
        <View key={i.id} style={styles.item}>
          <View style={[styles.stripe, { backgroundColor: TONE[i.severity] }]} />
          <View style={styles.body}>
            <Text style={styles.title}>{i.title}</Text>
            <Text style={styles.detail}>{i.detail}</Text>
          </View>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', marginBottom: 14 },
  stripe: { width: 4, borderRadius: 2, marginRight: 12 },
  body: { flex: 1 },
  title: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 2 },
  detail: { fontSize: 14, color: colors.muted, lineHeight: 20 },
});
