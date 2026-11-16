/**
 * `ToggleRow`: `.tog` (app.css:397-403), a full-width row with its label, an optional second line
 * (`small`) and the track at the end, a `switch` to screen readers with its checked state (72.2).
 * Pressing it flips it and nothing else (9.11). `divider` draws the 1 pt rule a row has when it
 * follows another row (`.tog+.tog`, `.set+.tog`); `inSheet` is the `.opts-sheet .tog` colouring.
 */
import { memo } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { ToggleTrack } from './ToggleTrack';

export interface ToggleRowProps {
  readonly label: string;
  readonly detail?: string;
  readonly value: boolean;
  readonly onChange: (next: boolean) => void;
  readonly divider?: boolean;
  readonly inSheet?: boolean;
  readonly disabled?: boolean;
  readonly accessibilityLabel?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const ToggleRow = memo(function ToggleRow({
  label,
  detail,
  value,
  onChange,
  divider = false,
  inSheet = false,
  disabled = false,
  accessibilityLabel,
  style,
  testID,
}: ToggleRowProps) {
  const tokens = useTokens();
  const s = tokens.size;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={detail}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={[
        styles.row,
        {
          gap: s.togGap,
          minHeight: s.togMinHeight,
          paddingVertical: s.togPaddingVertical,
          paddingHorizontal: s.togPaddingHorizontal,
        },
        divider && { borderTopWidth: s.togNextTogBorderTopWidth, borderTopColor: tokens.colour.togNextTogBorderTopColor },
        style,
      ]}
    >
      <View style={styles.text}>
        <ThemedText textStyle="tog" colour={inSheet ? 'optsSheetTogColor' : 'ink'}>
          {label}
        </ThemedText>
        {detail !== undefined ? (
          <ThemedText
            textStyle="togSmall"
            colour={inSheet ? 'optsSheetTogSmallColor' : 'togSmallColor'}
            style={{ marginTop: s.togSmallMarginTop }}
          >
            {detail}
          </ThemedText>
        ) : null}
      </View>
      <ToggleTrack kind="tog" checked={value} />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  // display: flex; justify-content: space-between; align-items: center; width: 100%; text-align: left
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', alignSelf: 'stretch' },
  text: { flexShrink: 1 },
});
