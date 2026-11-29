import { useMemo, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text } from 'react-native';
import { analyzePatterns } from '../analytics/patterns';
import { DAY, computeStats } from '../analytics/stats';
import type { GlucoseState } from '../hooks/useGlucose';
import { colors } from '../theme/colors';
import { AlertBanner } from './AlertBanner';
import { Card } from './Card';
import { CurrentReading } from './CurrentReading';
import { GlucoseChart } from './GlucoseChart';
import { InsightsList } from './InsightsList';
import { LockScreenCard } from './LockScreenCard';
import { PERIODS, PeriodPicker, type PeriodKey } from './PeriodPicker';
import { StatsCard } from './StatsCard';

export function Dashboard({ glucose, onSignOut }: { glucose: GlucoseState; onSignOut: () => void }) {
  const { readings, now, loading, error, refresh, surfaceError } = glucose;
  const [period, setPeriod] = useState<PeriodKey>('14d');
  const days = PERIODS.find((p) => p.key === period)?.days ?? 14;
  const label = PERIODS.find((p) => p.key === period)?.label ?? '';

  // Recompute heavy analytics only when new readings arrive, not on every clock tick.
  const latestT = readings[readings.length - 1]?.t ?? 0;
  const stats = useMemo(() => computeStats(readings, days * DAY, Date.now()), [readings, days]);
  const insights = useMemo(() => analyzePatterns(readings, Date.now()), [readings]);

  const latest = readings[readings.length - 1];
  const previous = readings[readings.length - 2];
  const historyDays = readings.length ? (latestT - readings[0].t) / DAY : 0;

  const confirmSignOut = () =>
    Alert.alert('Sign out?', 'This removes your Dexcom login and saved readings from this iPhone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: onSignOut },
    ]);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />}
    >
      <AlertBanner latest={latest} now={now} />
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <CurrentReading latest={latest} previous={previous} now={now} />

      <Card title="Last 24 hours">
        <GlucoseChart readings={readings} now={now} />
      </Card>

      <PeriodPicker value={period} onChange={setPeriod} />
      {historyDays + 0.5 < days ? (
        <Text style={styles.hint}>
          Showing {historyDays.toFixed(1)} days saved so far. Dexcom Share only sends the last 24 hours, so this app builds
          up history each time you open it. Open it at least once a day.
        </Text>
      ) : null}
      <StatsCard stats={stats} periodLabel={label} />

      <InsightsList insights={insights} />

      <LockScreenCard readings={readings} surfaceError={surfaceError} />

      <Text style={styles.disclaimer}>
        Not a medical device. Keep your Dexcom G7 alerts on. This app, its widgets, and its Live Activity can’t alarm and may lag behind.
        Talk to your care team before changing insulin settings.
      </Text>
      <Pressable onPress={confirmSignOut} accessibilityRole="button">
        <Text style={styles.signOut}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingTop: 60, paddingBottom: 48 },
  error: { color: colors.low, textAlign: 'center', marginBottom: 8 },
  hint: { fontSize: 13, color: colors.muted, marginBottom: 12, lineHeight: 18 },
  disclaimer: { fontSize: 12, color: colors.muted, textAlign: 'center', marginTop: 8, lineHeight: 18 },
  signOut: { color: colors.accent, textAlign: 'center', marginTop: 20, fontSize: 15 },
});
