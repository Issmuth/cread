/**
 * Books lying flat at the end of a plank (`.pile`, `.lay`, `.lay .spine`, app.css:547-551): each Spine
 * turned on its side with its head to the left (`rotate(-90deg) translateX(-100%)` about its top-left
 * corner) in a box as long as the book is tall, stacked bottom up with 0, 6 and 2 pt left margins,
 * 9 pt after the standing books and 2 pt before the plank's end.
 *
 * `filter: drop-shadow(3px 0 3px rgba(0,0,0,.5))` has no token (the generator reads `box-shadow` only)
 * and React Native has no drop-shadow filter on iOS: each lying book casts it, as `Faceout` does.
 */
import { memo } from 'react';
import { StyleSheet, View, type BoxShadowValue } from 'react-native';

import { Spine } from '@/components/shelf';
import { PILE_MARGINS } from '@/engines/shelfLayout';
import type { ShelvedBook } from '@/engines/shelfView';
import { useTokens } from '@/theme/ThemeProvider';

/** `.pile { filter: drop-shadow(3px 0 3px rgba(0,0,0,.5)) }` (app.css:547). */
const DROP: readonly BoxShadowValue[] = [{ offsetX: 3, offsetY: 0, blurRadius: 3, color: 'rgba(0,0,0,0.5)' }];

export interface ShelfPileProps {
  readonly books: readonly ShelvedBook[];
  readonly done: boolean;
  readonly onOpen: (book: ShelvedBook) => void;
}

export const ShelfPile = memo(function ShelfPile({ books, done, onOpen }: ShelfPileProps) {
  const s = useTokens().size;
  return (
    <View style={[styles.pile, { marginLeft: s.pileMarginLeft, marginRight: s.pileMarginRight }]} testID="shelf-pile">
      {books.map((b, k) => (
        <View
          key={b.key}
          style={[styles.lay, { width: b.h, height: b.w, marginLeft: PILE_MARGINS[k] ?? 0, boxShadow: [...DROP] }]}
        >
          <View
            style={[
              styles.turned,
              {
                left: s.laySpineLeft,
                top: s.laySpineTop,
                width: b.w,
                height: b.h,
                transform: [{ rotate: `${s.laySpineRotate}deg` }, { translateX: -b.w }],
              },
            ]}
          >
            <Spine book={{ ...b.book.spine, lean: false }} done={done} lying onPress={() => onOpen(b)} testID={`spine-${b.key}`} />
          </View>
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  // .pile { flex: none; display: flex; flex-direction: column-reverse; align-items: flex-start }
  pile: { flexGrow: 0, flexShrink: 0, flexDirection: 'column-reverse', alignItems: 'flex-start' },
  // .lay { flex: none; position: relative }
  lay: { flexGrow: 0, flexShrink: 0 },
  // .lay .spine { position: absolute; transform-origin: 0 0 }
  turned: { position: 'absolute', transformOrigin: 'left top' },
});
