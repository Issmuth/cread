/**
 * `EmptyNote`: what a list shows when it has nothing in it, in place of a bare line of text. An
 * engraved icon sits in a small round hollow pressed into the paper (`.search`'s deboss, `.av`'s
 * circle at twice the size), with the note under it in the `.note` style, centred; actions the
 * screen offers for the empty case follow it. The hollow is decoration, so the reader hears the note.
 */
import { memo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ShadowView } from '@/components/controls/InsetShadow';
import { Icon, type IconName } from '@/components/vector';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';
import type { ColourKey } from '@/theme/tokens';

export interface EmptyNoteProps {
  readonly icon: IconName;
  readonly text: string;
  /** The hollow's colour token: `paperHi` on paper, a darker one inside a well. */
  readonly colour?: ColourKey;
  /** The icon's and the note's colour token. */
  readonly ink?: ColourKey;
  /** Actions for the empty case, under the note. */
  readonly children?: ReactNode;
  readonly testID?: string;
}

export const EmptyNote = memo(function EmptyNote({ icon, text, colour = 'paperHi', ink = 'ink2', children, testID }: EmptyNoteProps) {
  const { colour: c, size, shadow } = useTokens();
  const hollow = 2 * size.avWidth;
  return (
    <View testID={testID} style={[styles.note, { paddingVertical: size.blockMarginTop / 2, gap: size.twin2MarginTop }]}>
      <ShadowView
        {...HIDDEN_FROM_SCREEN_READERS}
        style={[styles.hollow, { width: hollow, height: hollow, borderRadius: hollow / 2, backgroundColor: c[colour], boxShadow: shadow.search }]}
      >
        <Icon name={icon} size={size.rmActsIconFontSize} colour={ink} />
      </ShadowView>
      <ThemedText textStyle="note" colour={ink} style={styles.text}>
        {text}
      </ThemedText>
      {children}
    </View>
  );
});

const styles = StyleSheet.create({
  note: { alignItems: 'center' },
  hollow: { alignItems: 'center', justifyContent: 'center' },
  // as wide as the column: a text sized to itself can lose its second line on Android
  text: { alignSelf: 'stretch', textAlign: 'center' },
});
