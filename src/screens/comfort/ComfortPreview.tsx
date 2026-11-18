/**
 * `.pvt` (app.css:856-858, index.html:148-150): a comfort option's sample text at 15 pt, weight 400,
 * in the option's own typeface. Classic is set at line height 1.55. Open and Guided use `.pvt.open`:
 * letter spacing 0.03 em, word spacing 0.12 em, line height 1.9; Guided draws "Some years ago, never
 * mind" on the `.pvt mark` highlight.
 *
 * React Native has no `word-spacing`. CSS adds it to each space on top of the letter spacing, so each
 * space here is its own span whose letter spacing is the letter spacing plus the word spacing, which
 * widens every gap by exactly 0.12 em. The highlight is a span background; React Native draws no
 * padding or corner radius on a span, so the mark's 2 pt padding and 3 pt corners are not drawn.
 */
import { memo, type ReactNode } from 'react';
import { Text } from 'react-native';

import type { AidTypeface } from '@/state/aids';
import { resolveFont, type FontFamilyName } from '@/theme/fonts';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

/** The `style="font-family:…"` of each preview (index.html:148-150). */
const PREVIEW_FAMILY: Readonly<Record<AidTypeface, FontFamilyName>> = {
  literata: 'Literata',
  atkinson: 'Atkinson Hyperlegible',
  lexend: 'Lexend',
};

/** `.pvt.open{word-spacing:.12em}`. */
export const OPEN_WORD_SPACING_EM = 0.12;

const SPACE = ' ';

export interface ComfortPreviewProps {
  readonly typeface: AidTypeface;
  /** `.pvt.open` */
  readonly open: boolean;
  readonly before: string;
  /** The words on the `.pvt mark` highlight, between `before` and `after`. */
  readonly mark?: string;
  readonly after?: string;
  readonly colour: 'ink' | 'optPressedColor';
}

export const ComfortPreview = memo(function ComfortPreview({
  typeface,
  open,
  before,
  mark,
  after,
  colour,
}: ComfortPreviewProps) {
  const tokens = useTokens();
  const token = tokens.text[open ? 'pvtOpen' : 'pvt'];
  const letter = token.letterSpacing ?? 0;
  const gap = open ? letter + OPEN_WORD_SPACING_EM * token.fontSize : letter;
  const words = (text: string, key: string): ReactNode[] =>
    text.split(SPACE).flatMap((word, i) =>
      i === 0
        ? [word]
        : [
            <Text key={`${key}-${i}`} style={{ letterSpacing: gap }}>
              {SPACE}
            </Text>,
            word,
          ],
    );
  const space = (key: string) => (
    <Text key={key} style={{ letterSpacing: gap }}>
      {SPACE}
    </Text>
  );
  return (
    <ThemedText
      textStyle={open ? 'pvtOpen' : 'pvt'}
      colour={colour}
      style={{ fontFamily: resolveFont(PREVIEW_FAMILY[typeface], token.weight) }}
    >
      {words(before, 'b')}
      {mark !== undefined ? (
        <>
          {space('s1')}
          <Text style={{ backgroundColor: tokens.colour.pvtMarkBackground }}>{words(mark, 'm')}</Text>
        </>
      ) : null}
      {after !== undefined ? (
        <>
          {space('s2')}
          {words(after, 'a')}
        </>
      ) : null}
    </ThemedText>
  );
});
