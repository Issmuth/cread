/**
 * Named Vector_Art drawings (7.3), each sized as the Prototype's CSS sizes it. Drop shadows
 * (`.skull { filter: drop-shadow(...) }`) and motion (the bat's flight and flapping, the signature's
 * stroke-on) belong to the component that places the drawing.
 */
import { memo } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import type { NumberProp } from 'react-native-svg';

import { useTokens } from '@/theme/ThemeProvider';

import { Art } from './Art';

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


const styles = StyleSheet.create({
  visible: { overflow: 'visible' },
});
