/**
 * `Field`: `.field` (app.css:815-821, 647-648): a label above a text box and an optional hint line
 * under it, plain, `ok` (green, bold) or `bad` (red, bold), with an optional leading icon. A hint the
 * Prototype marks `aria-live` (the name check) passes `hintLive` and is announced on change (72.5).
 * `children` replaces the text box (the password field puts its box and button there).
 */
import { memo, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, IconStyleProvider, type IconName } from '@/components/vector';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';
import type { ColourKey, TextStyleKey } from '@/theme/tokens';

import { FieldInput, type FieldInputProps } from './FieldInput';

export type HintTone = 'plain' | 'ok' | 'bad';

const HINT: Readonly<Record<HintTone, { text: TextStyleKey; colour: ColourKey }>> = {
  plain: { text: 'fieldSmall', colour: 'fieldSmallColor' },
  ok: { text: 'fieldSmallOk', colour: 'fieldSmallOkColor' },
  bad: { text: 'fieldSmallBad', colour: 'fieldSmallBadColor' },
};

export interface FieldHintProps {
  readonly text: string;
  readonly tone?: HintTone;
  readonly icon?: IconName;
  readonly live?: boolean;
  readonly testID?: string;
}

export const FieldHint = memo(function FieldHint({ text, tone = 'plain', icon, live = false, testID }: FieldHintProps) {
  const tokens = useTokens();
  const look = HINT[tone];
  return (
    <View
      testID={testID}
      accessibilityLiveRegion={live ? 'polite' : 'none'}
      style={[styles.hint, { gap: tokens.size.fieldSmallGap, marginTop: tokens.size.fieldSmallMarginTop }]}
    >
      <IconStyleProvider size={tokens.text[look.text].fontSize} colour={look.colour}>
        {icon !== undefined ? <Icon name={icon} /> : null}
        <ThemedText textStyle={look.text} colour={look.colour} style={styles.hintText}>
          {text}
        </ThemedText>
      </IconStyleProvider>
    </View>
  );
});

export interface FieldProps extends FieldInputProps {
  readonly label: string;
  readonly hint?: string;
  readonly hintTone?: HintTone;
  readonly hintIcon?: IconName;
  readonly hintLive?: boolean;
  readonly containerStyle?: StyleProp<ViewStyle>;
  readonly children?: ReactNode;
}

export const Field = memo(function Field({
  label,
  hint,
  hintTone,
  hintIcon,
  hintLive,
  containerStyle,
  children,
  ...input
}: FieldProps) {
  const tokens = useTokens();
  return (
    <View style={[{ marginTop: tokens.size.fieldMarginTop }, containerStyle]}>
      <ThemedText
        textStyle="fieldSpanFirstChild"
        colour="fieldSpanFirstChildColor"
        style={{ marginBottom: tokens.size.fieldSpanFirstChildMarginBottom }}
        importantForAccessibility="no"
        accessibilityElementsHidden
      >
        {label}
      </ThemedText>
      {children ?? <FieldInput accessibilityLabel={label} {...input} />}
      {hint !== undefined ? <FieldHint text={hint} tone={hintTone} icon={hintIcon} live={hintLive} /> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  // display: flex; align-items: center
  hint: { flexDirection: 'row', alignItems: 'center' },
  hintText: { flexShrink: 1 },
});
