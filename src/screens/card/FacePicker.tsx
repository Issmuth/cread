/**
 * The Face picker, `.faces` (app.css:827-839, 1084-1085, index.html:105-113, Requirement 22.6): one
 * row of seven 44 pt circles 6 pt apart, grouped as "Face", which narrow together when the row does not
 * fit. First the upload button ("Upload a photo for your card"): a 21 pt camera on the `.faces .up`
 * well, or the Kept_Photo filling the circle with the photo look of 22.10. Then the six face colours,
 * each drawn as its face. The chosen one is ringed by a 2 pt `paper` gap and a 2.5 pt `ink` ring.
 */
import { memo, useCallback, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { Face } from '@/components/cards';
import { hitSlopFor, MIN_TOUCH } from '@/components/controls';
import { Icon } from '@/components/vector';
import { useCopy } from '@/copy';
import { FACE_COLOUR_NAMES, type FaceChoice, type FaceColourName } from '@/domain';
import { useTheme } from '@/theme/ThemeProvider';

/** `.faces button, .faces .up { flex: 0 1 44px }`. */
export const FACE_SIDE = 44;
const CIRCLES = FACE_COLOUR_NAMES.length + 1;

/** The side of each circle in a row `width` wide with `gap` between circles. */
export function faceSide(width: number | null, gap: number): number {
  if (width === null) return FACE_SIDE;
  return Math.min(FACE_SIDE, (width - gap * (CIRCLES - 1)) / CIRCLES);
}

export interface FacePickerProps {
  readonly choice: FaceChoice;
  readonly photo: string | null;
  /** Whether the photo is toned after dark, as the User has it now. */
  readonly toned: boolean;
  readonly onUpload: () => void;
  readonly onColour: (colour: FaceColourName) => void;
}

export const FacePicker = memo(function FacePicker({ choice, photo, toned, onUpload, onColour }: FacePickerProps) {
  const t = useCopy();
  const { name: theme, tokens } = useTheme();
  const s = tokens.size;
  const [width, setWidth] = useState<number | null>(null);
  const onLayout = useCallback((e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width), []);
  const side = faceSide(width, s.facesGap);
  const circle = { width: side, height: side, borderRadius: side / 2 };
  const hitSlop = side < MIN_TOUCH ? hitSlopFor({ width: side, height: side }) : undefined;
  const photoOn = choice.kind === 'photo' && photo !== null;

  const upRing = photoOn ? tokens.shadow.facesUpOn : [];
  return (
    <View role="group" accessibilityLabel={t('card.faceLabel')} onLayout={onLayout} style={[styles.row, { gap: s.facesGap }]}>
      <Pressable
        testID="face-upload"
        accessibilityRole="button"
        accessibilityLabel={t('card.upload')}
        accessibilityState={{ selected: photoOn }}
        hitSlop={hitSlop}
        onPress={onUpload}
        style={[styles.centre, circle, { boxShadow: [...upRing] }]}
      >
        {photo !== null ? (
          <>
            <Face choice={{ kind: 'photo' }} photoUri={photo} toned={toned} size={side} />
            {/* By day `.faces .up.has` keeps the `.faces .up` inset ring over the photo; after dark a toned `Face` draws its own. */}
            {theme === 'day' || !toned ? (
              <View
                pointerEvents="none"
                style={[StyleSheet.absoluteFill, circle, { boxShadow: [...tokens.shadow.facesUp] }]}
              />
            ) : null}
          </>
        ) : (
          <View
            style={[
              StyleSheet.absoluteFill,
              styles.centre,
              circle,
              { backgroundColor: tokens.colour.facesUpBackground, boxShadow: [...tokens.shadow.facesUp] },
            ]}
          >
            <Icon name="camera" size={tokens.text.facesUp.fontSize} colour="facesUpColor" />
          </View>
        )}
      </Pressable>
      {FACE_COLOUR_NAMES.map((colour) => {
        const pressed = choice.kind === 'colour' && choice.colour === colour;
        return (
          <Pressable
            key={colour}
            testID={`face-${colour}`}
            accessibilityRole="button"
            accessibilityLabel={t(`card.face.${colour}` as const)}
            accessibilityState={{ selected: pressed }}
            hitSlop={hitSlop}
            onPress={() => onColour(colour)}
            style={[circle, pressed ? { boxShadow: [...tokens.shadow.facesButtonPressed] } : null]}
          >
            <Face choice={{ kind: 'colour', colour }} size={side} />
          </Pressable>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  // .faces { display: flex }
  row: { flexDirection: 'row' },
  centre: { alignItems: 'center', justifyContent: 'center' },
});
