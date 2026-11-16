/**
 * `ThemedText`: text drawn in a text style token of the active theme (6.4, 3.8), in `ink` unless a
 * colour token is given (`.phone { color: var(--ink) }`). Interface text scales with the operating
 * system's text size up to `tokens.maxFontScale` (73.2); the Reader_Screen's book text passes
 * `allowFontScaling={false}` and sizes itself from the reading aids (73.3). A face the Font_Loader
 * could not load draws in the platform font at the same weight and style (6.7).
 */
import { memo, useMemo } from 'react';
import { Text, type TextProps } from 'react-native';

import { useTokens } from './ThemeProvider';
import { nativeTextStyle } from './textStyle';
import type { ColourKey, TextStyleKey } from './tokens';
import { useFailedFaces } from './useFontsReady';

export interface ThemedTextProps extends Omit<TextProps, 'maxFontSizeMultiplier'> {
  readonly textStyle: TextStyleKey;
  readonly colour?: ColourKey;
}

export const ThemedText = memo(function ThemedText({
  textStyle,
  colour = 'ink',
  allowFontScaling = true,
  style,
  ...rest
}: ThemedTextProps) {
  const tokens = useTokens();
  const failedFaces = useFailedFaces();
  const base = useMemo(
    () => ({ ...nativeTextStyle(tokens.text[textStyle], failedFaces), color: tokens.colour[colour] }),
    [tokens, textStyle, colour, failedFaces],
  );
  return (
    <Text
      {...rest}
      allowFontScaling={allowFontScaling}
      maxFontSizeMultiplier={tokens.maxFontScale}
      style={[base, style]}
    />
  );
});
