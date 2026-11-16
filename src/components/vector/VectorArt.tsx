/**
 * Named Vector_Art drawings (7.3), each sized as the Prototype's CSS sizes it. Drop shadows
 * (`.skull { filter: drop-shadow(...) }`) and motion (the bat's flight and flapping, the signature's
 * stroke-on) belong to the component that places the drawing.
 */
import { memo, useMemo } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import type { NumberProp } from 'react-native-svg';

import { useTheme, useTokens } from '@/theme/ThemeProvider';
import { dayTokens } from '@/theme/tokens';

import { Art } from './Art';
import type { ArtName } from './generated/art';

interface SizedProps {
  readonly width?: NumberProp;
  readonly height?: NumberProp;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

/** The skull resting on a book (`SKULL` in `spooky.js`), `.skull { width: 92px }`, height from its viewBox. */
export const Skull = memo(function Skull({ width, ...rest }: SizedProps) {
  const { size } = useTokens();
  return <Art name="skull" width={width ?? size.skullWidth} {...rest} />;
});

/** The bookend (`BOOKEND` in `spooky.js`), `.bookend { width: 34px }`, height from its viewBox. */
export const Bookend = memo(function Bookend({ width, ...rest }: SizedProps) {
  const { size } = useTokens();
  return <Art name="bookend" width={width ?? size.bookendWidth} {...rest} />;
});

/** The nightfall bat (`BAT` in `spooky.js`), 80 x 40, drawn past its box (`.fbat svg { overflow: visible }`). */
export const Bat = memo(function Bat({ style, ...rest }: SizedProps) {
  return <Art name="bat" style={[styles.visible, style]} {...rest} />;
});

/**
 * The night room arch's bats and hanging spider (`svg.bats` in `index.html`), filling the arch:
 * `.room .bats { position: absolute; inset: 0; width: 100%; height: 100% }`, sliced to the top.
 */
export const RoomBats = memo(function RoomBats({ style, ...rest }: SizedProps) {
  const { size } = useTokens();
  const inset: ViewStyle = {
    position: 'absolute',
    top: size.roomBatsTop,
    right: size.roomBatsRight,
    bottom: size.roomBatsBottom,
    left: size.roomBatsLeft,
  };
  return <Art name="roomBats" width="100%" height="100%" style={[inset, style]} {...rest} />;
});

export interface SignatureProps extends SizedProps {
  /** The first (`svg.sig`) or second (`svg.sig.s2`) signature on the swap slip. */
  readonly which: 1 | 2;
}

/** A swap-slip signature: `.sig { width: 92px; height: 28px; margin-top: -6px; overflow: visible }`. */
export const Signature = memo(function Signature({ which, width, height, style, ...rest }: SignatureProps) {
  const { size } = useTokens();
  return (
    <Art
      name={which === 1 ? 'sig' : 'sig2'}
      width={width ?? size.sigWidth}
      height={height ?? size.sigHeight}
      style={[{ marginTop: size.sigMarginTop }, styles.visible, style]}
      {...rest}
    />
  );
});

export type OrnamentKind = 'a' | 'b' | 'c';

const ORNAMENTS: Readonly<Record<'day' | 'spooky', Readonly<Record<OrnamentKind, ArtName>>>> = {
  // --orn-a, --orn-b, --orn-c in app.css
  day: { a: 'ornA', b: 'ornB', c: 'ornC' },
  // html.spooky { --orn-a: var(--orn-na); ... }: after dark the tools are a bat, a moon and a coffin
  spooky: { a: 'ornNa', b: 'ornNb', c: 'ornNc' },
};

/**
 * The gilt every Ornament source is drawn in (`%23d9b46a`, the Day_Theme `--gold`), which `tint()` in
 * `app.js` replaces.
 */
export const ORNAMENT_GILT = dayTokens.colour.gold;

export interface OrnamentProps {
  readonly kind: OrnamentKind;
  /** Width and height in pt; the source is a 12 x 12 viewBox. */
  readonly size?: number;
  /** A tinted spine's title colour (`--acc`), replacing the gilt as `tint()` in `app.js` does. */
  readonly tint?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

/** One of the binder's Ornaments; the Spooky_Theme swaps each for its night tool. */
export const Ornament = memo(function Ornament({ kind, size = 12, tint, style, testID }: OrnamentProps) {
  const { name } = useTheme();
  const recolour = useMemo(() => (tint === undefined ? undefined : { [ORNAMENT_GILT]: tint }), [tint]);
  return (
    <Art
      name={ORNAMENTS[name][kind]}
      width={size}
      height={size}
      recolour={recolour}
      style={style}
      testID={testID}
    />
  );
});

const styles = StyleSheet.create({
  visible: { overflow: 'visible' },
});
