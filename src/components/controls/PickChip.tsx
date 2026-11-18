/**
 * `PickChip`: `.pick-chip` (app.css:985-989, 1071-1073), the 46 pt reader chip of the New_Race_Screen
 * with an avatar or round icon (`leading`, 34 pt) before the name. A chip with `selected` is a toggle
 * (`aria-pressed`): pressing flips it and leaves the other chips unchanged (9.11). Without `selected`
 * it is a plain button ("Invite by link"). It scales to 0.96 while pressed (9.12).
 */
import { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { AnimatedShadowView } from './InsetShadow';
import { useHitSlop } from './useHitSlop';
import { usePressFeedback, usePressScale } from './usePressFeedback';

export interface PickChipProps {
  readonly label: string;
  readonly leading?: ReactNode;
  readonly selected?: boolean;
  /** Called with the flipped state for a toggle chip, or with `true` for a plain chip. */
  readonly onPress?: (next: boolean) => void;
  readonly disabled?: boolean;
  readonly accessibilityLabel?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const PickChip = memo(function PickChip({
  label,
  leading,
  selected,
  onPress,
  disabled = false,
  accessibilityLabel,
  style,
  testID,
}: PickChipProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const hitSlop = useHitSlop(undefined, s.pickChipHeight);
  const { progress, onPressIn, onPressOut } = usePressFeedback(!disabled);
  const scale = usePressScale(progress, s.pickChipActiveScale);
  const on = selected === true;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={selected === undefined ? { disabled } : { selected: on, disabled }}
      disabled={disabled}
      hitSlop={hitSlop}
      onPress={() => onPress?.(selected === undefined ? true : !on)}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={style}
    >
      <AnimatedShadowView
        style={[
          styles.chip,
          {
            gap: s.pickChipGap,
            height: s.pickChipHeight,
            paddingLeft: s.pickChipPaddingLeft,
            paddingRight: s.pickChipPaddingRight,
            borderRadius: s.pickChipBorderRadius,
            backgroundColor: on ? tokens.colour.pickChipPressedBackground : tokens.colour.pickChipBackground,
            boxShadow: on ? tokens.shadow.pickChipPressed : tokens.shadow.pickChip,
          },
          scale,
        ]}
      >
        {leading}
        <ThemedText textStyle="pickChip" colour={on ? 'pickChipPressedColor' : 'ink'} numberOfLines={1}>
          {label}
        </ThemedText>
      </AnimatedShadowView>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  // display: flex; align-items: center
  chip: { flexDirection: 'row', alignItems: 'center' },
});
