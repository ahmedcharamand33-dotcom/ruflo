import { Chart, HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { activityBackgroundTint, font, foregroundStyle, monospacedDigit, padding } from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity, type LiveActivityEnvironment } from 'expo-widgets';
import type { GlucoseSurfaceProps } from '../surfaces/surfaceProps';

/**
 * Lock Screen + Dynamic Island Live Activity. Like the widget, the 'widget'
 * function runs in iOS's widget process and must be self-contained.
 * `env.isStale` turns true on its own once the stale date passes, even while
 * the app is suspended, so old numbers grey out instead of looking current.
 */
const GlucoseLiveActivityLayout = (props: GlucoseSurfaceProps, env: LiveActivityEnvironment) => {
  'widget';
  const stale = env.isStale === true || props.value === null;
  const tint = stale ? '#8B8D98' : props.color;
  const valueText = props.value === null ? '--' : String(props.value);
  const arrow = stale ? '' : props.arrow;
  const muted = '#8B8D98';
  const readingTime = new Date(props.t || Date.now());
  const status = stale ? 'No recent data. Open app' : props.delta ? `${props.delta} mg/dL` : 'mg/dL';
  const big = [font({ size: 40, weight: 'bold', design: 'rounded' }), foregroundStyle(tint), monospacedDigit()];
  const compact = [font({ size: 15, weight: 'bold', design: 'rounded' }), foregroundStyle(tint), monospacedDigit()];
  const spark =
    props.spark.length >= 2 ? (
      <Chart
        type="line"
        data={props.spark.map((v, i) => ({ x: i, y: v }))}
        showGrid={false}
        animate={false}
        lineStyle={{ width: 2, color: tint }}
      />
    ) : null;

  return {
    banner: (
      <HStack spacing={12} modifiers={[padding({ all: 14 }), activityBackgroundTint(env.colorScheme === 'dark' ? '#1C1C1E' : '#FFFFFF')]}>
        <HStack spacing={4} alignment="firstTextBaseline">
          <Text modifiers={big}>{valueText}</Text>
          <Text modifiers={[font({ size: 26, weight: 'semibold' }), foregroundStyle(tint)]}>{arrow}</Text>
        </HStack>
        <VStack alignment="leading" spacing={2}>
          <Text modifiers={[font({ size: 14, weight: 'semibold' })]}>{status}</Text>
          <Text date={readingTime} dateStyle="time" modifiers={[font({ size: 13 }), foregroundStyle(muted)]} />
        </VStack>
        <Spacer />
        {props.tir === null ? null : (
          <VStack alignment="trailing" spacing={0}>
            <Text modifiers={[font({ size: 20, weight: 'bold' }), monospacedDigit()]}>{`${props.tir}%`}</Text>
            <Text modifiers={[font({ size: 11 }), foregroundStyle(muted)]}>in range 24h</Text>
          </VStack>
        )}
      </HStack>
    ),
    compactLeading: <Text modifiers={compact}>{valueText}</Text>,
    compactTrailing: <Text modifiers={compact}>{arrow || '·'}</Text>,
    minimal: <Text modifiers={compact}>{valueText}</Text>,
    expandedLeading: (
      <HStack spacing={2} alignment="firstTextBaseline">
        <Text modifiers={[font({ size: 30, weight: 'bold', design: 'rounded' }), foregroundStyle(tint), monospacedDigit()]}>{valueText}</Text>
        <Text modifiers={[font({ size: 22, weight: 'semibold' }), foregroundStyle(tint)]}>{arrow}</Text>
      </HStack>
    ),
    expandedTrailing: (
      <VStack alignment="trailing" spacing={0}>
        <Text modifiers={[font({ size: 14, weight: 'semibold' })]}>{status}</Text>
        <Text date={readingTime} dateStyle="time" modifiers={[font({ size: 12 }), foregroundStyle(muted)]} />
      </VStack>
    ),
    expandedBottom: spark,
  };
};

export default createLiveActivity<GlucoseSurfaceProps>('GlucoseLiveActivity', GlucoseLiveActivityLayout);
