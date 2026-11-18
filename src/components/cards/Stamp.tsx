/**
 * `Stamp`: an ink stamp (11.3, 11.6, 11.7, 11.9), app.css:416-418.
 *
 *   .stamp{font:700 11.5px/1.4 var(--typed);letter-spacing:.06em;text-transform:uppercase;color:#9c3a26;
 *          border:2px solid currentColor;border-radius:4px;padding:1px 7px;transform:rotate(-3deg);
 *          opacity:.88;white-space:nowrap}
 *   .stamp.blue{color:#2c4a73;transform:rotate(2deg)}
 *   .stamp.big{font-size:17px;padding:5px 12px;border-width:3px;transform:rotate(-7deg)}
 *   .spooky .row>.stamp.blue{color:#9db9de}
 *
 * The text comes in already worded by the Copy_Table and is upper-cased by the text style. A Stamp
 * sitting directly in a list row passes `inRow` for the night blue. A big Stamp may `thump`.
 */
import { memo, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { useTokens } from '@/theme/ThemeProvider';
import { ThemedText } from '@/theme/ThemedText';
import type { ColourKey, Tokens } from '@/theme/tokens';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

import { STAMP_OPACITY, useStampThump, type StampThump } from './useStampThump';

export type StampInk = 'red' | 'blue';

export interface StampProps {
  readonly text: string;
  readonly ink?: StampInk;
  /** `.stamp.big`, in the red ink. */
  readonly big?: boolean;
  /** `.row>.stamp`: a Stamp placed directly in a list row (11.9). */
  readonly inRow?: boolean;
  /** Plays the thump of 11.6 (big Stamps on the Swap_Done_Screen). */
  readonly thump?: StampThump;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export function stampInkColour(ink: StampInk, inRow: boolean): ColourKey {
  if (ink === 'red') return 'stampColor';
  return inRow ? 'rowStampBlueColor' : 'stampBlueColor';
}

/** `rotate()` of the Stamp in degrees: big −7, blue +2, red −3. */
export function stampRotation(size: Tokens['size'], ink: StampInk, big: boolean): number {
  if (big) return size.stampBigRotate;
  return ink === 'blue' ? size.stampBlueRotate : size.stampRotate;
}

const StampFace = memo(function StampFace({
  text,
  ink,
  big,
  inRow,
  opacity,
}: {
  readonly text: string;
  readonly ink: StampInk;
  readonly big: boolean;
  readonly inRow: boolean;
  readonly opacity: number;
}) {
  const { size, colour } = useTokens();
  const inkColour = stampInkColour(ink, inRow);
  const face: ViewStyle = {
    borderColor: colour[inkColour],
    borderWidth: big ? size.stampBigBorderWidth : size.stampBorderWidth,
    borderRadius: size.stampBorderRadius,
    paddingVertical: big ? size.stampBigPaddingVertical : size.stampPaddingVertical,
    paddingHorizontal: big ? size.stampBigPaddingHorizontal : size.stampPaddingHorizontal,
    transform: [{ rotate: `${stampRotation(size, ink, big)}deg` }],
    opacity,
  };
  return (
    <View style={[styles.face, face]}>
      <ThemedText textStyle={big ? 'stampBig' : 'stamp'} colour={inkColour} numberOfLines={1} ellipsizeMode="clip">
        {text}
      </ThemedText>
    </View>
  );
});

function ThumpingStamp({ thump, children }: { readonly thump: StampThump; readonly children: ReactNode }) {
  const calm = useMotionPolicy();
  const animated = useStampThump(thump, calm);
  return <Animated.View style={[styles.inline, animated]}>{children}</Animated.View>;
}

export const Stamp = memo(function Stamp({ text, ink = 'red', big = false, inRow = false, thump, style, testID }: StampProps) {
  if (thump === undefined) {
    return (
      <View style={[styles.inline, inRow && styles.inRow, style]} testID={testID}>
        <StampFace text={text} ink={ink} big={big} inRow={inRow} opacity={STAMP_OPACITY} />
      </View>
    );
  }
  return (
    <View style={[styles.inline, inRow && styles.inRow, style]} testID={testID}>
      <ThumpingStamp thump={thump}>
        <StampFace text={text} ink={ink} big={big} inRow={inRow} opacity={1} />
      </ThumpingStamp>
    </View>
  );
});

const styles = StyleSheet.create({
  // display: inline-block; white-space: nowrap
  inline: { alignSelf: 'flex-start', flexShrink: 0 },
  // `.row{align-items:center}`: a Stamp at the end of a list row sits on the row's middle
  inRow: { alignSelf: 'center' },
  face: { flexShrink: 0 },
});
