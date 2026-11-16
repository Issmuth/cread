/**
 * `Stepper`: `.step` (app.css:204-206), a minus button, the value (`output`, announced on change) and
 * a plus button. As the Prototype's text size control (app.js:195-196), a press moves the value by
 * `step` and clamps it to `min`…`max`; the buttons stay enabled at the bounds.
 */
import { memo, useCallback } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from '@/theme/ThemedText';
import type { ColourKey } from '@/theme/tokens';

import { IconButton } from './IconButton';

/** The value after one press: `value + delta`, clamped to `[min, max]`. */
export function stepValue(value: number, delta: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value + delta));
}

export interface StepperProps {
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step?: number;
  readonly onChange: (next: number) => void;
  /** The shown value, e.g. "19 pt" from the Copy_Table. */
  readonly display: string;
  /** "Smaller text" */
  readonly decreaseLabel: string;
  /** "Larger text" */
  readonly increaseLabel: string;
  /** The output inherits its colour from where the stepper sits (`.aid` in a coal sheet: cream). */
  readonly colour?: ColourKey;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const Stepper = memo(function Stepper({
  value,
  min,
  max,
  step = 1,
  onChange,
  display,
  decreaseLabel,
  increaseLabel,
  colour = 'ink',
  style,
  testID,
}: StepperProps) {
  const move = useCallback(
    (delta: number) => {
      const next = stepValue(value, delta, min, max);
      if (next !== value) onChange(next);
    },
    [value, min, max, onChange],
  );
  return (
    <View testID={testID} style={[styles.step, style]}>
      <IconButton
        testID={testID === undefined ? undefined : `${testID}-minus`}
        variant="step"
        icon="minus"
        accessibilityLabel={decreaseLabel}
        onPress={() => move(-step)}
      />
      <ThemedText textStyle="stepOutput" colour={colour} accessibilityLiveRegion="polite">
        {display}
      </ThemedText>
      <IconButton
        testID={testID === undefined ? undefined : `${testID}-plus`}
        variant="step"
        icon="plus"
        accessibilityLabel={increaseLabel}
        onPress={() => move(step)}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  // display: flex; align-items: center; justify-content: space-between
  step: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
