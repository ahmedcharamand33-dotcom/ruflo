import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { HOUR, RANGES } from '../analytics/stats';
import { colorForValue, colors } from '../theme/colors';
import type { Reading } from '../types';

const HEIGHT = 180;
const Y_MIN = 40;
const Y_MAX = 350;
const DOT = 4;

const yFor = (v: number) => {
  const clamped = Math.min(Y_MAX, Math.max(Y_MIN, v));
  return HEIGHT - ((clamped - Y_MIN) / (Y_MAX - Y_MIN)) * HEIGHT;
};

/** Dot plot of the last `hours` of readings with the 70–180 target band. */
export function GlucoseChart({ readings, now, hours = 24 }: { readings: Reading[]; now: number; hours?: number }) {
  const [width, setWidth] = useState(0);
  const start = now - hours * HOUR;
  const visible = readings.filter((r) => r.t >= start);
  const xFor = (t: number) => ((t - start) / (now - start)) * (width - DOT);
  const bandTop = yFor(RANGES.high);
  const bandBottom = yFor(RANGES.low);

  return (
    <View>
      <View
        style={styles.plot}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        accessibilityLabel={`Glucose chart, last ${hours} hours, ${visible.length} readings`}
      >
        <View style={[styles.band, { top: bandTop, height: bandBottom - bandTop }]} />
        <Text style={[styles.gridLabel, { top: bandTop - 14 }]}>{RANGES.high}</Text>
        <Text style={[styles.gridLabel, { top: bandBottom + 1 }]}>{RANGES.low}</Text>
        {width > 0 &&
          visible.map((r) => (
            <View
              key={r.t}
              style={[styles.dot, { left: xFor(r.t), top: yFor(r.v) - DOT / 2, backgroundColor: colorForValue(r.v) }]}
            />
          ))}
      </View>
      <View style={styles.axis}>
        <Text style={styles.axisLabel}>{hours}h ago</Text>
        <Text style={styles.axisLabel}>{Math.round(hours / 2)}h</Text>
        <Text style={styles.axisLabel}>now</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  plot: { height: HEIGHT, position: 'relative', overflow: 'hidden' },
  band: { position: 'absolute', left: 0, right: 0, backgroundColor: colors.bandFill },
  gridLabel: { position: 'absolute', right: 2, fontSize: 10, color: colors.muted },
  dot: { position: 'absolute', width: DOT, height: DOT, borderRadius: DOT / 2 },
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  axisLabel: { fontSize: 11, color: colors.muted },
});
