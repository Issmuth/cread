/**
 * `WaxSeal`: a pressed (lit) or unpressed seal (11.4, 11.5), app.css:425-429.
 *
 * - Lit: the Seal_Image_Set image for the emblem, tone (`.seal` red, `.gold`, `.moss`), ragged-edge
 *   variant (`position mod 4`) and size, centred on the 60 × 60 pt (or 46 × 46 pt `.seal.sm`) layout
 *   box at 1.7 times its side, so the edge and shadow spill past the box without moving the layout.
 *   A wax that is not baked is its baked base under the tone's colour filter (`SEAL_TONE_LOOK`).
 * - Off (`.seal.off`): no image; the box with the irregular `.seal` outline
 *   (`47% 53% 50% 50%/52% 48% 54% 46%`), filled `rgba(var(--pf-rgb),.07)`, the `--press` shadow, and
 *   the emblem in `rgba(var(--ink-rgb),.38)`.
 *
 * React Native corners are circular, so each corner of the off outline takes the mean of the CSS
 * corner's two radii after the CSS overlap scaling (`cornerRadii`).
 */
import { memo, useState } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ShadowView } from '@/components/controls/InsetShadow';
import type { IconRef, SealTone } from '@/domain';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { Icon } from '@/components/vector/Icon';
import { useTokens } from '@/theme/ThemeProvider';

import { cornerRadii, type RadiusPercents } from './cssShapes';
import { isSealEmblem, SEAL_IMAGE_SCALE, SEAL_TONE_LOOK, sealImageKey, sealImageSource, WAX_COLOURS, type SealSize } from './sealImage';

/** `.seal{border-radius:47% 53% 50% 50%/52% 48% 54% 46%}`. */
const SEAL_RADIUS_X: RadiusPercents = [47, 53, 50, 50];
const SEAL_RADIUS_Y: RadiusPercents = [52, 48, 54, 46];

export interface WaxSealProps {
  readonly emblem: IconRef;
  readonly tone: SealTone;
  /** Pressed seals are lit; unpressed ones draw as `.seal.off`. */
  readonly pressed: boolean;
  readonly size?: SealSize;
  /** Place in its grid or row; picks the ragged-edge variant. */
  readonly position?: number;
  /** Set where the seal stands alone; inside a labelled button leave it unset. */
  readonly accessibilityLabel?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export function offSealCorners(side: number): ViewStyle {
  const { tl, tr, br, bl } = cornerRadii(side, side, SEAL_RADIUS_X, SEAL_RADIUS_Y);
  return {
    borderTopLeftRadius: (tl.x + tl.y) / 2,
    borderTopRightRadius: (tr.x + tr.y) / 2,
    borderBottomRightRadius: (br.x + br.y) / 2,
    borderBottomLeftRadius: (bl.x + bl.y) / 2,
  };
}

export const WaxSeal = memo(function WaxSeal({
  emblem,
  tone,
  pressed,
  size = 'md',
  position = 0,
  accessibilityLabel,
  style,
  testID,
}: WaxSealProps) {
  const tokens = useTokens();
  const side = size === 'sm' ? tokens.size.sealSmWidth : tokens.size.sealWidth;
  const emblemSize = tokens.text[size === 'sm' ? 'sealSm' : 'seal'].fontSize;
  const a11y =
    accessibilityLabel === undefined
      ? HIDDEN_FROM_SCREEN_READERS
      : { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel };
  const box = { width: side, height: side };
  // an image that cannot load (a debug build cut off from Metro) draws as plain wax, never as nothing
  const [failed, setFailed] = useState(false);

  const source = pressed && isSealEmblem(emblem) ? sealImageSource(sealImageKey(emblem, tone, position, size)) : undefined;
  if (pressed && (source === undefined || failed)) {
    const wax = WAX_COLOURS[tone];
    return (
      <View
        {...a11y}
        style={[
          styles.box,
          styles.centre,
          box,
          offSealCorners(side),
          styles.wax,
          {
            backgroundImage: `radial-gradient(circle at 38% 32%, ${wax.light} 0%, ${wax.light} 30%, ${wax.dark} 100%)`,
            boxShadow: `0 3px 6px rgba(0,0,0,0.35)`,
          },
          style,
        ]}
        testID={testID}
      >
        {isSealEmblem(emblem) ? <Icon name={emblem} size={emblemSize} fill={wax.ink} /> : null}
      </View>
    );
  }
  if (pressed && source !== undefined) {
    const image = side * SEAL_IMAGE_SCALE;
    const inset = (side - image) / 2;
    return (
      <View {...a11y} style={[styles.box, box, style]} testID={testID}>
        <Image
          source={source}
          onError={() => setFailed(true)}
          testID={testID === undefined ? undefined : `${testID}-image`}
          style={{
            position: 'absolute',
            left: inset,
            top: inset,
            width: image,
            height: image,
            filter: SEAL_TONE_LOOK[tone].filter.length > 0 ? [...SEAL_TONE_LOOK[tone].filter] : undefined,
          }}
        />
      </View>
    );
  }

  const off: ViewStyle = {
    ...offSealCorners(side),
    backgroundColor: tokens.colour.sealOffBackground,
    boxShadow: [...tokens.shadow.sealOff],
  };
  return (
    <ShadowView {...a11y} style={[styles.box, styles.centre, box, off, style]} testID={testID}>
      {isSealEmblem(emblem) && <Icon name={emblem} size={emblemSize} colour="sealOffColor" />}
    </ShadowView>
  );
});

const styles = StyleSheet.create({
  // .seal { flex: none }
  box: { flexGrow: 0, flexShrink: 0 },
  // display: grid; place-items: center
  centre: { alignItems: 'center', justifyContent: 'center' },
  wax: { overflow: 'hidden' },
});
