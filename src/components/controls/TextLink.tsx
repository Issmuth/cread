/**
 * `TextLink`: `.textlink` (app.css:377), an underlined text control at least 44 pt high and the full
 * width, its text centred, or at the start where the Prototype sets `justify-items: start`
 * ("Reset my password"). React Native has no `text-underline-offset`; the underline sits at the font's
 * default offset.
 */
import { memo } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';
import type { ColourKey } from '@/theme/tokens';

import { buttonFilter } from './buttonLook';

export interface TextLinkProps {
  readonly label: string;
  readonly onPress?: () => void;
  readonly align?: 'center' | 'start';
  readonly colour?: ColourKey;
  readonly disabled?: boolean;
  /**
   * Not available yet (`aria-disabled`, e.g. "Reset my password" without a Valid_Email_Address,
   * 21.12): drawn at saturation 0.5 and brightness 0.85 as an unavailable button (9.3), ignoring presses.
   */
  readonly unavailable?: boolean;
  /** Called by a press while `unavailable` (still drawn and announced as unavailable), to say what is missing. */
  readonly onUnavailablePress?: () => void;
  readonly accessibilityLabel?: string;
  readonly accessibilityRole?: 'link' | 'button';
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const TextLink = memo(function TextLink({
  label,
  onPress,
  align = 'center',
  colour = 'ink',
  disabled = false,
  unavailable = false,
  onUnavailablePress,
  accessibilityLabel,
  accessibilityRole = 'button',
  style,
  testID,
}: TextLinkProps) {
  const tokens = useTokens();
  const inert = disabled || unavailable;
  const filter = !disabled && unavailable ? buttonFilter('full', false, true) : undefined;
  return (
    <Pressable
      testID={testID}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: inert }}
      // a press while unavailable reaches `onUnavailablePress`; `accessibilityState` still says unavailable
      disabled={disabled || (unavailable && onUnavailablePress === undefined) ? true : undefined}
      onPress={unavailable ? onUnavailablePress : onPress}
      style={[
        styles.link,
        { minHeight: tokens.size.textlinkMinHeight },
        align === 'start' && styles.start,
        filter !== undefined && { filter },
        style,
      ]}
    >
      <ThemedText textStyle="textlink" colour={colour} style={[styles.text, align === 'start' && styles.textStart]}>
        {label}
      </ThemedText>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  // width: 100%; display: grid; place-items: center
  link: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  start: { alignItems: 'flex-start' },
  text: { textAlign: 'center', textDecorationLine: 'underline' },
  textStart: { textAlign: 'left' },
});
