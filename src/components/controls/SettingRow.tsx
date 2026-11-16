/**
 * `SettingRow`: `.set` (app.css:397-406, 588-591, 628-629): a full-width row with its label and, at
 * the end, a value and/or icon (`.set>span`). `tone` is `bad` (`.set.bad`, "Leave the club") or
 * `locked` (`.set.locked`, "Always on"); `inSheet` is the `.opts-sheet .set` colouring, where a row
 * can be `selected` (`aria-pressed`, gold). A row without `onPress` is a plain line (`div.set`).
 */
import { memo } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, IconStyleProvider, type IconName } from '@/components/vector';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';
import type { ColourKey } from '@/theme/tokens';

export type SettingTone = 'plain' | 'bad' | 'locked';

export interface SettingRowProps {
  readonly label: string;
  readonly value?: string;
  readonly icon?: IconName;
  readonly tone?: SettingTone;
  readonly inSheet?: boolean;
  readonly selected?: boolean;
  readonly divider?: boolean;
  readonly onPress?: () => void;
  readonly disabled?: boolean;
  readonly accessibilityRole?: 'button' | 'link';
  readonly accessibilityLabel?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

function labelColour(tone: SettingTone, inSheet: boolean, selected: boolean, disabled: boolean): ColourKey {
  if (inSheet) {
    if (disabled) return 'optsSheetSetDisabledColor';
    if (tone === 'bad') return 'optsSheetSetBadColor';
    return selected ? 'optsSheetSetPressedColor' : 'optsSheetSetColor';
  }
  return tone === 'bad' ? 'setBadColor' : 'ink';
}

function spanColour(tone: SettingTone, inSheet: boolean): ColourKey {
  if (inSheet) return 'optsSheetSetSpanColor';
  return tone === 'locked' ? 'setLockedSpanColor' : 'setSpanColor';
}

export const SettingRow = memo(function SettingRow({
  label,
  value,
  icon,
  tone = 'plain',
  inSheet = false,
  selected,
  divider = false,
  onPress,
  disabled = false,
  accessibilityRole = 'button',
  accessibilityLabel,
  style,
  testID,
}: SettingRowProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const end = spanColour(tone, inSheet);
  const rowStyle = [
    styles.row,
    { gap: s.setGap, minHeight: s.setMinHeight, paddingVertical: s.setPaddingVertical, paddingHorizontal: s.setPaddingHorizontal },
    divider && {
      borderTopWidth: s.setNextSetBorderTopWidth,
      borderTopColor: inSheet ? tokens.colour.optsSheetSetNextSetBorderTopColor : tokens.colour.setNextSetBorderTopColor,
    },
    style,
  ];
  const content = (
    <>
      <ThemedText textStyle="set" colour={labelColour(tone, inSheet, selected === true, disabled)} style={styles.label}>
        {label}
      </ThemedText>
      {value !== undefined || icon !== undefined ? (
        <View style={[styles.end, { gap: s.setSpanGap }]}>
          <IconStyleProvider size={tokens.text.setSpan.fontSize} colour={end}>
            {icon !== undefined ? <Icon name={icon} /> : null}
            {value !== undefined ? (
              <ThemedText textStyle="setSpan" colour={end}>
                {value}
              </ThemedText>
            ) : null}
          </IconStyleProvider>
        </View>
      ) : null}
    </>
  );
  if (onPress === undefined) {
    return (
      <View testID={testID} accessible accessibilityLabel={accessibilityLabel} style={rowStyle}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      testID={testID}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={selected === undefined ? { disabled } : { selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={rowStyle}
    >
      {content}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  // display: flex; justify-content: space-between; align-items: center; width: 100%; text-align: left
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', alignSelf: 'stretch' },
  label: { flexShrink: 1 },
  // .set>span { display: flex; align-items: center }
  end: { flexDirection: 'row', alignItems: 'center' },
});
