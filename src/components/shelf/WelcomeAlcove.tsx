/**
 * `WelcomeAlcove`: the arched recess of the Welcome_Screen and its board (`.alcove`, `.alcove::before`,
 * `.alcove .candle`, `.wel .ledge` in design/app.css; screen 01 in design/index.html) (13.7).
 *
 * 318 pt high, 10 pt in from each side and 4 pt below the content above, 150 pt top corners, a 7 pt
 * `coal-rim` border without a bottom edge, 28 pt side padding, the `pit` background, the inset top
 * shadow and a 240 pt `ember` glow centred 180 pt below the inside of the rim. On its floor, centred and
 * 5 pt apart: three Spines, the Candle (12 pt clear each side), two Spines, at the sizes of
 * `WELCOME_ALCOVE_SPINES` with their books' colours and Bindings. Over a Ledge without a plate. The
 * alcove is hidden from screen readers and its Spines do not respond to touch; under the Spooky_Theme
 * a touch on the arch gutters the Candle and dims the arch for 1.7 s (68.6).
 *
 * The Candle (task 6.6) is passed in; the screen builds the five Spines from the catalogue.
 */
import { memo, useMemo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { CandleGutter } from '@/components/cards/CandleGutter';
import { backgroundStyle } from '@/components/controls/background';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import type { SpineSpec } from '@/domain';
import { useTokens } from '@/theme/ThemeProvider';
import type { GradientToken } from '@/theme/types';

import { Ledge } from './Ledge';
import { Spine } from './Spine';
import { Surface } from './Surface';

/** The alcove's Spines in order, with the `--w` and `--h` set on them in index.html (they replace `BOOKS` sizes). */
export const WELCOME_ALCOVE_SPINES = [
  { key: 'sleepyhollow', w: 30, h: 134, lean: false },
  { key: 'timemachine', w: 26, h: 124, lean: false },
  { key: 'dracula', w: 34, h: 142, lean: false },
  { key: 'janeeyre', w: 30, h: 128, lean: false },
  { key: 'jekyll', w: 28, h: 138, lean: true },
] as const;

/** The Candle stands after this many Spines. */
export const WELCOME_CANDLE_AFTER = 3;

export interface WelcomeAlcoveProps {
  /** The five Spines in `WELCOME_ALCOVE_SPINES` order, already at those sizes. */
  readonly spines: readonly SpineSpec[];
  readonly candle: ReactNode;
  readonly testID?: string;
}

export const WelcomeAlcove = memo(function WelcomeAlcove({ spines, candle, testID }: WelcomeAlcoveProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const look = useMemo(() => {
    const background: GradientToken = [{ kind: 'colour', colour: tokens.colour.alcoveBackground }];
    return {
      background,
      glow: {
        ...backgroundStyle(tokens.gradient.alcoveBefore),
        top: s.alcoveBeforeTop,
        width: s.alcoveBeforeWidth,
        height: s.alcoveBeforeHeight,
        marginLeft: s.alcoveBeforeMarginLeft,
        borderRadius: s.alcoveBeforeWidth / 2,
      },
    };
  }, [tokens, s]);

  const spine = (book: SpineSpec, i: number) => <Spine key={i} book={book} testID="alcove-spine" />;
  return (
    <View testID={testID} {...HIDDEN_FROM_SCREEN_READERS} pointerEvents="box-none">
      {/* `.alcove` gutters its Candle when touched after dark (68.6); nothing inside takes the touch */}
      <CandleGutter dim pointerEvents="box-only" testID="alcove-gutter">
        <Surface
          radii={{
            tl: s.alcoveBorderTopLeftRadius,
            tr: s.alcoveBorderTopRightRadius,
            br: s.alcoveBorderBottomRightRadius,
            bl: s.alcoveBorderBottomLeftRadius,
          }}
          border={{ top: s.alcoveBorderTopWidth, right: s.alcoveBorderRightWidth, bottom: s.alcoveBorderBottomWidth, left: s.alcoveBorderLeftWidth }}
          borderColour={tokens.colour.alcoveBorderColor}
          background={look.background}
          shadow={tokens.shadow.alcove}
          style={{ height: s.alcoveHeight, marginTop: s.alcoveMarginTop, marginHorizontal: s.alcoveMarginHorizontal }}
          contentStyle={[styles.floor, { gap: s.alcoveGap, paddingHorizontal: s.alcovePaddingHorizontal }]}
        >
          <View testID="alcove-glow" style={[styles.glow, look.glow]} />
          {spines.slice(0, WELCOME_CANDLE_AFTER).map(spine)}
          <View style={{ marginHorizontal: s.alcoveCandleMarginHorizontal }}>{candle}</View>
          {spines.slice(WELCOME_CANDLE_AFTER).map((book, i) => spine(book, WELCOME_CANDLE_AFTER + i))}
        </Surface>
      </CandleGutter>
      <Ledge under="alcove" />
    </View>
  );
});

const styles = StyleSheet.create({
  // .alcove { display: flex; align-items: flex-end; justify-content: center }
  floor: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' },
  // .alcove::before { position: absolute; left: 50% }
  glow: { position: 'absolute', left: '50%' },
});
