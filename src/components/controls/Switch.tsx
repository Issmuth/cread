/**
 * `Switch`: `.switch` (app.css:208-213), the 48 pt coal pill of the Reading_Aids sheet ("Line focus",
 * "Read aloud") with its label and track, a `switch` to screen readers with its checked state (72.2).
 * Pressing it flips it and nothing else (9.11). Not the native switch: the track is drawn from tokens.
 */
import { memo } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { InsetShadow, outerShadow } from './InsetShadow';
import { ToggleTrack } from './ToggleTrack';

export interface SwitchProps {
  readonly label: string;
  readonly value: boolean;
  readonly onChange: (next: boolean) => void;
  readonly disabled?: boolean;
  readonly accessibilityLabel?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const Switch = memo(function Switch({
  label,
  value,
  onChange,
  disabled = false,
  accessibilityLabel,
  style,
  testID,
}: SwitchProps) {
  const tokens = useTokens();
  const s = tokens.size;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={[
        styles.switch,
        {
          gap: s.switchGap,
          height: s.switchHeight,
          paddingLeft: s.switchPaddingLeft,
          paddingRight: s.switchPaddingRight,
          borderRadius: s.switchBorderRadius,
          backgroundColor: tokens.colour.switchBackground,
          boxShadow: outerShadow(tokens.shadow.switch),
        },
        style,
      ]}
    >
      <InsetShadow layers={tokens.shadow.switch} radius={s.switchBorderRadius} />
      <ThemedText textStyle="switch" colour={value ? 'switchCheckedColor' : 'switchColor'} style={styles.label}>
        {label}
      </ThemedText>
      <ToggleTrack kind="switch" checked={value} />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  // display: flex; align-items: center; justify-content: space-between
  switch: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { flexShrink: 1 },
});
