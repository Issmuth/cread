/**
 * `EmptyNote`: what a list shows when it has nothing in it, and (as `FailedNote`) what a section shows
 * when it did not load. A slip pressed into the paper (`.search`'s deboss) holds an engraved icon in
 * a round hollow, a title in the display face, the note under it and the actions the screen offers
 * for the case. On a dark well the slip takes the well's groove colour. The hollow is decoration, so
 * the reader hears the title and the note.
 *
 * `compact` lays it out in one row (hollow, words, actions) for a section only a line or two tall.
 */
import { memo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ShadowView } from '@/components/controls/InsetShadow';
import { Icon, type IconName } from '@/components/vector';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';
import type { ColourKey } from '@/theme/tokens';

/** The hollow, as a multiple of an avatar's width; smaller in the one-row layout. */
const HOLLOW = 2.25;
const HOLLOW_COMPACT = 1.25;
/** The icon's share of the hollow. */
const ICON_SHARE = 0.46;
/** The longest a note's line runs, so a wide screen keeps it a readable paragraph. */
const NOTE_MAX_WIDTH = 300;

export interface EmptyNoteProps {
  readonly icon: IconName;
  /** A short heading over the note ("No races yet"). */
  readonly title?: string;
  readonly text: string;
  /** The slip's colour token: `paperHi` on paper, a darker one inside a well. */
  readonly colour?: ColourKey;
  /** The icon's and the note's colour token. */
  readonly ink?: ColourKey;
  /** The icon's colour, when it differs from the note's (the `bad` red of a failure). */
  readonly iconInk?: ColourKey;
  /** One row, for a short section. */
  readonly compact?: boolean;
  /** Read out as soon as it shows (a failure). */
  readonly alert?: boolean;
  /** Actions for the case, under the note (beside it when compact). */
  readonly children?: ReactNode;
  readonly testID?: string;
}

export const EmptyNote = memo(function EmptyNote({
  icon,
  title,
  text,
  colour = 'paperHi',
  ink = 'ink2',
  iconInk,
  compact = false,
  alert = false,
  children,
  testID,
}: EmptyNoteProps) {
  const { colour: c, size, shadow } = useTokens();
  const hollow = (compact ? HOLLOW_COMPACT : HOLLOW) * size.avWidth;
  const gap = size.twin2MarginTop;
  const slip = {
    borderRadius: size.searchBorderRadius,
    backgroundColor: c[colour],
    boxShadow: shadow.search,
    padding: compact ? gap : size.blockMarginTop / 2 + gap,
    gap: compact ? gap : gap * 1.25,
  };
  const words = (
    <View style={compact ? styles.wordsRow : styles.words}>
      {title !== undefined ? (
        <ThemedText textStyle="eventH3" colour={ink === 'ink2' ? 'ink' : ink} style={compact ? undefined : styles.centred}>
          {title}
        </ThemedText>
      ) : null}
      <ThemedText
        textStyle="note"
        colour={ink}
        style={compact ? undefined : styles.centred}
        accessibilityRole={alert ? 'alert' : undefined}
        accessibilityLiveRegion={alert ? 'polite' : undefined}
      >
        {text}
      </ThemedText>
    </View>
  );
  const mark = (
    <ShadowView
      {...HIDDEN_FROM_SCREEN_READERS}
      style={[styles.hollow, { width: hollow, height: hollow, borderRadius: hollow / 2, backgroundColor: c[colour], boxShadow: shadow.search }]}
    >
      <Icon name={icon} size={hollow * ICON_SHARE} colour={iconInk ?? ink} />
    </ShadowView>
  );
  return (
    <ShadowView testID={testID} style={[compact ? styles.row : styles.column, slip]}>
      {mark}
      {words}
      {children !== undefined ? <View style={compact ? styles.actsRow : styles.acts}>{children}</View> : null}
    </ShadowView>
  );
});

const styles = StyleSheet.create({
  column: { alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  hollow: { alignItems: 'center', justifyContent: 'center' },
  // as wide as the column: a text sized to itself can lose its second line on Android
  words: { alignSelf: 'stretch', alignItems: 'center', gap: 4 },
  wordsRow: { flex: 1, minWidth: 0, gap: 2 },
  centred: { width: '100%', maxWidth: NOTE_MAX_WIDTH, textAlign: 'center' },
  acts: { alignSelf: 'stretch', alignItems: 'center', gap: 8, marginTop: 4 },
  actsRow: { flexShrink: 0 },
});
