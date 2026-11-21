/**
 * `Face`: the User's picture, a face colour or the Photo_Face (22.10), app.css:66-68, 351, 838-839, 1084.
 *
 *   .face{background:var(--fc,var(--coal))}
 *   .face::before,.face::after{top:40%;width:13%;height:13%;border-radius:50%;background:var(--cream)}
 *   .face::before{left:30%}.face::after{right:30%}
 *   .me-photo span.av.face{background:var(--me) center/cover}     (no eyes)
 *   .spooky.me-photo span.av.face{filter:sepia(.8) contrast(1.12) brightness(.88);
 *                                 box-shadow:inset 0 0 9px 3px rgba(18,8,2,.8)}
 *
 * The face colours are the Face picker's `--fc` values, as tokens. The Photo_Face draws the Kept_Photo
 * (the `ui` store's file) scaled to cover the circle; with no Kept_Photo it draws Coal, the choice
 * "take it off" falls back to (22.13). After dark the photo is toned unless the User turned the tone
 * off on the Card_Screen (the `ui` store's `keptPhotoToned`).
 */
import { memo } from 'react';
import { Image, StyleSheet, View, type FilterFunction, type StyleProp, type ViewStyle } from 'react-native';

import { ShadowView } from '@/components/controls/InsetShadow';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import type { FaceChoice, FaceColourName } from '@/domain';
import { useUiStore } from '@/state/ui';
import { useTheme } from '@/theme/ThemeProvider';
import type { ColourKey } from '@/theme/tokens';

/** The Face picker's `--fc` of each face colour (index.html:106-111). */
export const FACE_COLOUR_TOKENS: Readonly<Record<FaceColourName, ColourKey>> = {
  coal: 'facesButtonFcCoal',
  oxblood: 'facesButtonFcOxblood',
  moss: 'facesButtonFcMoss',
  inkBlue: 'facesButtonFcInkBlue',
  brass: 'facesButtonFcBrass',
  russet: 'facesButtonFcRusset',
};

/** `.spooky.me-photo span.av.face{filter:sepia(.8) contrast(1.12) brightness(.88)}`. */
export const SPOOKY_PHOTO_FILTER: readonly FilterFunction[] = [{ sepia: 0.8 }, { contrast: 1.12 }, { brightness: 0.88 }];

/** `.face::before/::after`: 13 % across, tops at 40 %, outer edges 30 % in from each side. */
export const EYE = { size: 0.13, top: 0.4, inset: 0.3 } as const;

export interface FaceProps {
  readonly choice: FaceChoice;
  /** The circle's side in pt. */
  readonly size: number;
  /** Overrides the Kept_Photo file (e.g. the Card_Screen preview of a photo just taken). */
  readonly photoUri?: string | null;
  /** Overrides whether the photo is toned after dark (the Card_Screen preview of an unsaved choice). */
  readonly toned?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const Face = memo(function Face({ choice, size, photoUri, toned, style, testID }: FaceProps) {
  const { name, tokens } = useTheme();
  const kept = useUiStore((s) => s.keptPhotoPath);
  const keptToned = useUiStore((s) => s.keptPhotoToned);
  const uri = photoUri === undefined ? kept : photoUri;
  const circle: ViewStyle = { width: size, height: size, borderRadius: size / 2 };

  if (choice.kind === 'photo' && uri !== null) {
    const spooky = name === 'spooky' && (toned ?? keptToned);
    return (
      <View
        {...HIDDEN_FROM_SCREEN_READERS}
        testID={testID}
        style={[styles.clip, circle, spooky && { filter: [...SPOOKY_PHOTO_FILTER] }, style]}
      >
        <Image source={{ uri }} resizeMode="cover" style={StyleSheet.absoluteFill} testID="face-photo" />
        {/* app.css:1084 sets this inset shadow for `.spooky .faces .up.has` in the same rule: that token. */}
        {spooky && (
          <ShadowView pointerEvents="none" style={[StyleSheet.absoluteFill, circle, { boxShadow: [...tokens.shadow.facesUpHas] }]} />
        )}
      </View>
    );
  }

  const colourName = choice.kind === 'colour' ? choice.colour : 'coal';
  const eye = size * EYE.size;
  const eyeStyle: ViewStyle = {
    position: 'absolute',
    top: size * EYE.top,
    width: eye,
    height: eye,
    borderRadius: eye / 2,
    backgroundColor: tokens.colour.faceBeforeBackground,
  };
  return (
    <View
      {...HIDDEN_FROM_SCREEN_READERS}
      testID={testID}
      style={[circle, { backgroundColor: tokens.colour[FACE_COLOUR_TOKENS[colourName]] }, style]}
    >
      <View testID="face-eye" style={[eyeStyle, { left: size * EYE.inset }]} />
      <View testID="face-eye" style={[eyeStyle, { right: size * EYE.inset }]} />
    </View>
  );
});

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
});
