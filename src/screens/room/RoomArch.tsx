/**
 * `.room .arch` (app.css:867-876, index.html:168-183): a picture of one reading room, the same in both
 * themes. The card's full width and 200 pt high, a 6 pt border on its top and sides (`ember` while the
 * card is marked pressed), 84 pt top corners, its contents clipped. On its floor the Spines stand
 * centred 2 pt apart, colours only (14.7), in front of the night room's moonlet (44 pt, left edge at
 * 52 % of the inner width, top 34 pt down) and its bats and hanging spider (`svg.bats`).
 */
import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { backgroundStyle } from '@/components/controls/background';
import { Spine, Surface } from '@/components/shelf';
import { RoomBats } from '@/components/vector';
import type { SpineSpec } from '@/domain';
import { useTokens } from '@/theme/ThemeProvider';

export type RoomKind = 'day' | 'night';

export interface RoomArchProps {
  readonly kind: RoomKind;
  readonly spines: readonly SpineSpec[];
  readonly pressed: boolean;
}

export const RoomArch = memo(function RoomArch({ kind, spines, pressed }: RoomArchProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const night = kind === 'night';
  const moonlet = useMemo(
    () => ({
      ...backgroundStyle(tokens.gradient.roomMoonlet),
      top: s.roomMoonletTop,
      width: s.roomMoonletWidth,
      height: s.roomMoonletHeight,
      borderRadius: s.roomMoonletWidth / 2,
      boxShadow: [...tokens.shadow.roomMoonlet],
    }),
    [tokens, s],
  );
  return (
    <Surface
      testID={`room-arch-${kind}`}
      radii={{
        tl: s.roomArchBorderTopLeftRadius,
        tr: s.roomArchBorderTopRightRadius,
        br: s.roomArchBorderBottomRightRadius,
        bl: s.roomArchBorderBottomLeftRadius,
      }}
      border={{
        top: s.roomArchBorderTopWidth,
        right: s.roomArchBorderRightWidth,
        bottom: s.roomArchBorderBottomWidth,
        left: s.roomArchBorderLeftWidth,
      }}
      borderColour={pressed ? tokens.colour.roomPressedArchBorderColor : tokens.colour.roomArchBorderColor}
      background={night ? tokens.gradient.roomRNightArch : tokens.gradient.roomRDayArch}
      shadow={night ? tokens.shadow.roomRNightArch : tokens.shadow.roomRDayArch}
      style={[styles.arch, { height: s.roomArchHeight }]}
      contentStyle={[styles.floor, { gap: s.roomArchGap }]}
    >
      {night ? (
        <>
          <View testID="room-moonlet" style={[styles.moonlet, moonlet]} />
          <RoomBats />
        </>
      ) : null}
      {/* `.room .spine { z-index: 1 }`: drawn after the moonlet and bats, so in front of them */}
      {spines.map((book, i) => (
        <Spine key={i} book={book} bare testID="room-spine" />
      ))}
    </Surface>
  );
});

const styles = StyleSheet.create({
  // width: 100%
  arch: { alignSelf: 'stretch' },
  // display: flex; align-items: flex-end; justify-content: center
  floor: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' },
  // .room .moonlet { position: absolute; left: 52% }
  moonlet: { position: 'absolute', left: '52%' },
});
