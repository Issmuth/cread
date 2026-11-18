/**
 * `BoldText`: a Copy_Table line with its `<b>…</b>` runs (`boldParts`) drawn in the bold style of
 * the rule that holds them (`.stakes p b`, `.verify b`, `.dark .lead b`, ...). Without a bold text
 * style the run takes the line's style at weight 700, the `<b>` default.
 */
import { memo, useMemo } from 'react';
import type { StyleProp, TextStyle } from 'react-native';

import { boldParts } from '@/engines/boldParts';
import { resolveFont } from '@/theme/fonts';
import { ThemedText, type ThemedTextProps } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';
import type { ColourKey, TextStyleKey } from '@/theme/tokens';

/** `b { font-weight: bold }`. */
const BOLD = 700;

export interface BoldTextProps extends Omit<ThemedTextProps, 'children'> {
  readonly text: string;
  readonly boldStyle?: TextStyleKey;
  readonly boldColour?: ColourKey;
}

export const BoldText = memo(function BoldText({ text, textStyle, colour, boldStyle, boldColour, ...rest }: BoldTextProps) {
  const tokens = useTokens();
  const parts = useMemo(() => boldParts(text), [text]);
  const weight: StyleProp<TextStyle> =
    boldStyle === undefined ? { fontFamily: resolveFont(tokens.text[textStyle].family, BOLD) } : undefined;
  return (
    <ThemedText textStyle={textStyle} colour={colour} {...rest}>
      {parts.map((part, i) =>
        part.bold ? (
          <ThemedText key={i} textStyle={boldStyle ?? textStyle} colour={boldColour ?? colour} style={weight}>
            {part.text}
          </ThemedText>
        ) : (
          part.text
        ),
      )}
    </ThemedText>
  );
});
