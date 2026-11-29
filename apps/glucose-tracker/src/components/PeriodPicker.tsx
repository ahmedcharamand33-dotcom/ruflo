import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

export const PERIODS = [
  { key: '1d', label: '24h', days: 1 },
  { key: '7d', label: '7 days', days: 7 },
  { key: '14d', label: '14 days', days: 14 },
  { key: '30d', label: '30 days', days: 30 },
] as const;

export type PeriodKey = (typeof PERIODS)[number]['key'];

export function PeriodPicker({ value, onChange }: { value: PeriodKey; onChange: (k: PeriodKey) => void }) {
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {PERIODS.map((p) => {
        const active = p.key === value;
        return (
          <Pressable
            key={p.key}
            onPress={() => onChange(p.key)}
            style={[styles.item, active && styles.active]}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.label, active && styles.activeLabel]}>{p.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', backgroundColor: colors.border, borderRadius: 10, padding: 2, marginBottom: 12 },
  item: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  active: { backgroundColor: colors.card },
  label: { fontSize: 14, color: colors.muted, fontWeight: '500' },
  activeLabel: { color: colors.text, fontWeight: '600' },
});
