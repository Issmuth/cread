/**
 * `IndexCards`: the Drawer_Screen's stack of index cards (`.icards`, `.icard`, `.icard::after`,
 * `.icard h4` in design/app.css) (13.11).
 *
 * Cards 14 pt apart; odd cards (1st, 3rd, ...) turned −0.5° about their centre and even cards +0.4°;
 * each with a 12 pt punched hole in the theme's `paper` with an inset shadow, centred, its lower edge
 * 8 pt above the card's foot. The cards are the screen's `LibraryCard`s (task 6.6), which take
 * `useIndexCardStyle()` for the 26 pt bottom padding; `IndexCardTitle` sets the title in the typed
 * font, bold, 16 pt with a 1.3 line height, a link without an underline where the book has a page.
 */
import { Children, memo, type ReactNode } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { ShadowView } from '@/components/controls/InsetShadow';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

/** `.icard { padding-bottom: 26px }`, for the card the stack holds. */
export function useIndexCardStyle(): ViewStyle {
  return { paddingBottom: useTokens().size.icardPaddingBottom };
}

export interface IndexCardsProps {
  readonly children: ReactNode;
  readonly testID?: string;
}

export const IndexCards = memo(function IndexCards({ children, testID }: IndexCardsProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const hole: ViewStyle = {
    bottom: s.icardAfterBottom,
    width: s.icardAfterWidth,
    height: s.icardAfterHeight,
    marginLeft: s.icardAfterMarginLeft,
    borderRadius: s.icardAfterWidth / 2,
    backgroundColor: tokens.colour.icardAfterBackground,
    boxShadow: [...tokens.shadow.icardAfter],
  };
  return (
    <View testID={testID} style={{ gap: s.icardsGap }}>
      {Children.toArray(children).map((card, i) => (
        <View
          key={i}
          testID="index-card"
          style={{ transform: [{ rotate: `${i % 2 === 0 ? s.icardNthOddRotate : s.icardNthEvenRotate}deg` }] }}
        >
          {card}
          <ShadowView {...HIDDEN_FROM_SCREEN_READERS} pointerEvents="none" style={[styles.hole, hole]} />
        </View>
      ))}
    </View>
  );
});

export interface IndexCardTitleProps {
  readonly title: string;
  /** Opens the Book_Screen where the catalogue has one. */
  readonly onPress?: () => void;
}

export const IndexCardTitle = memo(function IndexCardTitle({ title, onPress }: IndexCardTitleProps) {
  return (
    <ThemedText textStyle="icardH4" colour="libcardColor" accessibilityRole="header">
      {onPress === undefined ? (
        title
      ) : (
        <Text accessibilityRole="link" onPress={onPress} suppressHighlighting>
          {title}
        </Text>
      )}
    </ThemedText>
  );
});

const styles = StyleSheet.create({
  // .icard::after { position: absolute; left: 50% }
  hole: { position: 'absolute', left: '50%' },
});
