/**
 * `Avatar`: a reader's round picture (`.av`), app.css:64-65, 352-353.
 *
 *   .av{width:36px;height:36px;border-radius:50%;object-fit:cover;background:#6a5338;color:var(--cream);
 *       font:700 14px var(--display)}
 *   .av.q{background:#55604a} .av.c{#3f5568} .av.i{#2c4a73} .av.t{#7c2416} .av.d{#33302b}
 *   .av.big{width:64px;height:64px;font-size:22px}
 *
 * A letter avatar, a member photo (covering the circle) or the User's `Face` (22.10). Contexts that
 * resize it (`.stand .av`, `.league .av`, `.nudge .av`, ...) pass their size and text style tokens.
 * Without an accessibility label the avatar is hidden from screen readers, as the row names the reader.
 */
import { memo } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';

import type { FaceChoice } from '@/domain';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useTokens } from '@/theme/ThemeProvider';
import { ThemedText } from '@/theme/ThemedText';
import type { ColourKey, TextStyleKey } from '@/theme/tokens';

import { Face } from './Face';

/** `.av` with no class, `.q`, `.c`, `.i`, `.t`, `.d`. */
export type AvatarTone = 'plain' | 'q' | 'c' | 'i' | 't' | 'd';

const TONE_COLOURS: Readonly<Record<AvatarTone, ColourKey>> = {
  plain: 'avBackground',
  q: 'avQBackground',
  c: 'avCBackground',
  i: 'avIBackground',
  t: 'avTBackground',
  d: 'avDBackground',
};

export type AvatarPicture =
  | { readonly kind: 'letter'; readonly letter: string; readonly tone?: AvatarTone }
  | { readonly kind: 'photo'; readonly source: ImageSourcePropType }
  | { readonly kind: 'face'; readonly choice: FaceChoice };

export interface AvatarProps {
  readonly picture: AvatarPicture;
  /** `.av.big` (64 pt, 22 pt letter). */
  readonly big?: boolean;
  /** A context's own side in pt (e.g. `tokens.size.standAvWidth`). */
  readonly size?: number;
  /** A context's own letter style (e.g. `'standAv'`). */
  readonly textStyle?: TextStyleKey;
  readonly accessibilityLabel?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const Avatar = memo(function Avatar({
  picture,
  big = false,
  size,
  textStyle,
  accessibilityLabel,
  style,
  testID,
}: AvatarProps) {
  const tokens = useTokens();
  const side = size ?? (big ? tokens.size.avBigWidth : tokens.size.avWidth);
  const a11y =
    accessibilityLabel === undefined
      ? HIDDEN_FROM_SCREEN_READERS
      : { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel };
  const circle: ViewStyle = { width: side, height: side, borderRadius: side / 2 };

  if (picture.kind === 'face') {
    return (
      <View {...a11y} style={[styles.box, style]} testID={testID}>
        <Face choice={picture.choice} size={side} />
      </View>
    );
  }
  if (picture.kind === 'photo') {
    return (
      <View {...a11y} style={[styles.box, styles.clip, circle, style]} testID={testID}>
        <Image source={picture.source} resizeMode="cover" style={styles.picture} />
      </View>
    );
  }
  const background = tokens.colour[TONE_COLOURS[picture.tone ?? 'plain']];
  return (
    <View {...a11y} style={[styles.box, styles.centre, circle, { backgroundColor: background }, style]} testID={testID}>
      <ThemedText textStyle={textStyle ?? (big ? 'avBig' : 'av')} colour="avColor" {...HIDDEN_FROM_SCREEN_READERS}>
        {picture.letter}
      </ThemedText>
    </View>
  );
});

const styles = StyleSheet.create({
  // .av { flex: none }
  box: { flexGrow: 0, flexShrink: 0 },
  clip: { overflow: 'hidden' },
  // A bundled image brings its own width and height, which outrank `absoluteFill`'s insets: the
  // picture is sized to the disc outright, or it is drawn at the file's size, a corner of it showing.
  picture: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  // display: grid; place-items: center
  centre: { alignItems: 'center', justifyContent: 'center' },
});
