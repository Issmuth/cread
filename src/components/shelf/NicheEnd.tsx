/**
 * `NicheEnd`: the end of a finished shelf under the Spooky_Theme (68.5), the bookend holding the row
 * upright and the skull resting on a book lying flat, spooky.css:
 *
 *   .skull { flex: none; align-self: flex-end; width: 92px; margin-left: -1px; filter: drop-shadow(4px 2px 4px rgba(0,0,0,.55)) }
 *   .bookend { flex: none; align-self: flex-end; width: 34px; margin-left: 1px; filter: drop-shadow(3px 0 3px rgba(0,0,0,.5)) }
 *
 * The drawings are `BOOKEND` and `SKULL` of spooky.js (Vector_Art). React Native clips a filtered
 * view to its bounds, so each drop shadow is drawn on a wrapper with room round the drawing that a
 * negative margin takes back, leaving the row's layout as the Prototype's.
 */
import { memo, type ReactNode } from 'react';
import { StyleSheet, View, type DropShadowValue } from 'react-native';

import { Bookend, Skull } from '@/components/vector';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useTokens } from '@/theme/ThemeProvider';

/** `.bookend { filter: drop-shadow(3px 0 3px rgba(0,0,0,.5)) }`. */
const BOOKEND_SHADOW: DropShadowValue = { offsetX: 3, offsetY: 0, standardDeviation: 3, color: 'rgba(0,0,0,0.5)' };
/** `.skull { filter: drop-shadow(4px 2px 4px rgba(0,0,0,.55)) }`. */
const SKULL_SHADOW: DropShadowValue = { offsetX: 4, offsetY: 2, standardDeviation: 4, color: 'rgba(0,0,0,0.55)' };
/** Room for the larger shadow: its 4 pt offset plus three deviations. */
const ROOM = 16;

function Shadowed({ shadow, marginLeft, children }: { shadow: DropShadowValue; marginLeft: number; children: ReactNode }) {
  return (
    <View
      style={[
        styles.item,
        { marginLeft: marginLeft - ROOM, marginRight: -ROOM, marginVertical: -ROOM, padding: ROOM, filter: [{ dropShadow: shadow }] },
      ]}
    >
      {children}
    </View>
  );
}

export const NicheEnd = memo(function NicheEnd({ testID }: { readonly testID?: string }) {
  const { size } = useTokens();
  return (
    <View {...HIDDEN_FROM_SCREEN_READERS} pointerEvents="none" testID={testID} style={[styles.end, { gap: size.nicheGap }]}>
      <Shadowed shadow={BOOKEND_SHADOW} marginLeft={size.bookendMarginLeft}>
        <Bookend testID="niche-bookend" />
      </Shadowed>
      <Shadowed shadow={SKULL_SHADOW} marginLeft={size.skullMarginLeft}>
        <Skull testID="niche-skull" />
      </Shadowed>
    </View>
  );
});

const styles = StyleSheet.create({
  // the two stand in the Niche's row, at its foot, the row's gap apart
  end: { flexDirection: 'row', alignItems: 'flex-end', alignSelf: 'flex-end' },
  // flex: none; align-self: flex-end
  item: { flexGrow: 0, flexShrink: 0, alignSelf: 'flex-end' },
});
