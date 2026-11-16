/**
 * `LibraryCard`: the typed library card (11.1, 11.8), app.css:409-410 and the per-card rules.
 *
 *   .libcard{border-radius:8px;padding:14px 16px 16px;background:#efe2c8;color:#2a2118;
 *            font:400 13.5px/1.5 var(--typed);box-shadow:<three layers>}
 *   .lc-head{font-weight:700;font-size:11.5px;letter-spacing:.14em;border-bottom:1.5px solid #b5452c;
 *            padding-bottom:6px;margin-bottom:12px}
 *   .icard:nth-child(odd){rotate(-.5deg)} .icard:nth-child(even){rotate(.4deg)}
 *   .fin{rotate(-1.2deg)} .xslip{rotate(-.8deg)}       (reader and borrow cards: no rotation)
 *   .spooky .libcard{filter:sepia(.3) brightness(.86)}
 *
 * Under the Spooky_Theme the whole card, with everything on it, is drawn through the filter. React
 * Native draws `sepia` on Android; iOS draws the brightness part.
 */
import { memo, type ReactNode } from 'react';
import { StyleSheet, View, type FilterFunction, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { ThemedText, type ThemedTextProps } from '@/theme/ThemedText';
import type { Tokens } from '@/theme/tokens';

/** Which card's rotation: an index card by its place in the list, the finished card, the exchange slip. */
export type CardTilt = 'none' | 'indexOdd' | 'indexEven' | 'finished' | 'slip';

/** `.spooky .libcard{filter:sepia(.3) brightness(.86)}`. */
export const SPOOKY_CARD_FILTER: readonly FilterFunction[] = [{ sepia: 0.3 }, { brightness: 0.86 }];

/** `:nth-child(odd)` counts from 1, so the first card (index 0) is odd. */
export function indexCardTilt(index: number): CardTilt {
  return index % 2 === 0 ? 'indexOdd' : 'indexEven';
}

export function cardRotation(size: Tokens['size'], tilt: CardTilt): number {
  switch (tilt) {
    case 'indexOdd':
      return size.icardNthOddRotate;
    case 'indexEven':
      return size.icardNthEvenRotate;
    case 'finished':
      return size.finRotate;
    case 'slip':
      return size.xslipRotate;
    default:
      return 0;
  }
}

export interface LibraryCardProps {
  /** The `.lc-head` line, in the capitals the Copy_Table holds. */
  readonly head?: string;
  readonly tilt?: CardTilt;
  readonly children?: ReactNode;
  /** Per-card padding (`.me-card`, `.icard`, `.fin`, `.xslip` bottoms) and placement. */
  readonly style?: StyleProp<ViewStyle>;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}

export const LibraryCard = memo(function LibraryCard({
  head,
  tilt = 'none',
  children,
  style,
  accessibilityLabel,
  testID,
}: LibraryCardProps) {
  const { name, tokens } = useTheme();
  const { size, colour, shadow } = tokens;
  const rotation = cardRotation(size, tilt);
  const card: ViewStyle = {
    backgroundColor: colour.libcardBackground,
    borderRadius: size.libcardBorderRadius,
    paddingTop: size.libcardPaddingTop,
    paddingHorizontal: size.libcardPaddingHorizontal,
    paddingBottom: size.libcardPaddingBottom,
    boxShadow: [...shadow.libcard],
    transform: rotation === 0 ? undefined : [{ rotate: `${rotation}deg` }],
    filter: name === 'spooky' ? [...SPOOKY_CARD_FILTER] : undefined,
  };
  return (
    <View style={[styles.card, card, style]} accessibilityLabel={accessibilityLabel} testID={testID}>
      {head !== undefined && (
        <View
          style={{
            borderBottomWidth: size.lcHeadBorderBottomWidth,
            borderBottomColor: colour.lcHeadBorderBottomColor,
            paddingBottom: size.lcHeadPaddingBottom,
            marginBottom: size.lcHeadMarginBottom,
          }}
        >
          <ThemedText textStyle="lcHead" colour="libcardColor" accessibilityRole="header">
            {head}
          </ThemedText>
        </View>
      )}
      {children}
    </View>
  );
});

/** Body text of a card: the typed role at 400, 13.5 / 20.25 pt, in the card's ink. */
export function CardText({ textStyle = 'libcard', colour = 'libcardColor', ...rest }: Partial<ThemedTextProps>) {
  return <ThemedText textStyle={textStyle} colour={colour} {...rest} />;
}

const styles = StyleSheet.create({
  // .libcard { position: relative; display: block }
  card: { position: 'relative' },
});
