import { Chart, HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground, font, foregroundStyle, minimumScaleFactor, monospacedDigit, padding, widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import { EMPTY_SURFACE, type GlucoseSurfaceProps } from '../surfaces/surfaceProps';

/**
 * Home Screen + Lock Screen widget.
 *
 * The function marked 'widget' is serialised and run by iOS in the widget
 * process, so it must be self-contained: only its props, the environment and
 * the @expo/ui components/modifiers are available inside it — no other imports.
 */
const GlucoseWidgetLayout = (props: GlucoseSurfaceProps, env: WidgetEnvironment) => {
  'widget';
  const STALE_MS = 15 * 60 * 1000;
  const now = env.date ? new Date(env.date).getTime() : Date.now();
  const hasData = props.value !== null && props.t > 0;
  const stale = !hasData || now - props.t > STALE_MS;
  const tint = stale ? '#8B8D98' : props.color;
  const valueText = hasData ? String(props.value) : '--';
  const arrow = stale ? '' : props.arrow;
  const family = env.widgetFamily ?? 'systemSmall';
  const dark = env.colorScheme === 'dark';
  const cardBg = dark ? '#1C1C1E' : '#FFFFFF';
  const muted = '#8B8D98';
  const readingTime = hasData ? new Date(props.t) : new Date(now);
  const status = !hasData ? 'Open app to sign in' : stale ? 'No recent data' : props.delta ? `${props.delta} mg/dL` : 'mg/dL';
  const root = [widgetURL('glucosetracker://'), containerBackground(family.startsWith('accessory') ? 'clear' : cardBg, 'widget')];

  if (family === 'accessoryInline') {
    return <Text modifiers={root}>{hasData ? `${valueText} ${arrow}${stale ? ' · old' : ''}` : 'Glucose --'}</Text>;
  }

  if (family === 'accessoryCircular') {
    return (
      <VStack spacing={0} modifiers={root}>
        <Text modifiers={[font({ size: 20, weight: 'bold', design: 'rounded' }), minimumScaleFactor(0.5), monospacedDigit()]}>
          {valueText}
        </Text>
        <Text modifiers={[font({ size: 13, weight: 'semibold' })]}>{stale ? '···' : arrow}</Text>
      </VStack>
    );
  }

  if (family === 'accessoryRectangular') {
    return (
      <VStack alignment="leading" spacing={0} modifiers={root}>
        <HStack spacing={4}>
          <Text modifiers={[font({ size: 26, weight: 'bold', design: 'rounded' }), monospacedDigit()]}>{valueText}</Text>
          <Text modifiers={[font({ size: 20, weight: 'semibold' })]}>{arrow}</Text>
        </HStack>
        <Text modifiers={[font({ size: 13 })]}>{status}</Text>
        {hasData ? <Text date={readingTime} dateStyle="time" modifiers={[font({ size: 12 })]} /> : null}
      </VStack>
    );
  }

  const summary = (
    <VStack alignment="leading" spacing={2}>
      <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(muted)]}>Glucose</Text>
      <HStack spacing={4} alignment="firstTextBaseline">
        <Text modifiers={[font({ size: 44, weight: 'bold', design: 'rounded' }), foregroundStyle(tint), minimumScaleFactor(0.6), monospacedDigit()]}>
          {valueText}
        </Text>
        <Text modifiers={[font({ size: 28, weight: 'semibold' }), foregroundStyle(tint)]}>{arrow}</Text>
      </HStack>
      <Text modifiers={[font({ size: 13 }), foregroundStyle(stale ? '#E5484D' : muted)]}>{status}</Text>
      <Spacer />
      {hasData ? (
        <Text date={readingTime} dateStyle="time" modifiers={[font({ size: 12 }), foregroundStyle(muted)]} />
      ) : null}
    </VStack>
  );

  if (family === 'systemSmall' || props.spark.length < 2) {
    return <VStack alignment="leading" modifiers={[...root, padding({ all: 4 })]}>{summary}</VStack>;
  }

  return (
    <HStack spacing={12} modifiers={[...root, padding({ all: 4 })]}>
      {summary}
      <VStack alignment="trailing" spacing={4}>
        <Chart
          type="line"
          data={props.spark.map((v, i) => ({ x: i, y: v }))}
          showGrid={false}
          animate={false}
          lineStyle={{ width: 2, color: tint }}
        />
        <Text modifiers={[font({ size: 12 }), foregroundStyle(muted)]}>
          {props.tir === null ? '3h trend' : `3h trend · ${props.tir}% in range today`}
        </Text>
      </VStack>
    </HStack>
  );
};


export default createWidget<GlucoseSurfaceProps>('GlucoseWidget', GlucoseWidgetLayout, EMPTY_SURFACE);
