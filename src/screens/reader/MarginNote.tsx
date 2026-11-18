/**
 * A friend's margin note on the Reader_Screen (38.5 to 38.7): the `.ghost` avatar in the right margin
 * beside its line (26 pt, a 44 pt touch area, scaled to 1.1 while open) and the `.gnote` bubble under
 * it reading "{writer} · on this line" and the note. After dark the avatar is greyed with a pale glow
 * and bobs over 3.6 s (`hover-ghost`), and the bubble bleeds in over 0.9 s (`inkbleed`); neither
 * moves under the Motion_Policy.
 */
import { memo, useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
    cancelAnimation,
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withTiming,
} from 'react-native-reanimated';

import { Avatar, type AvatarPicture } from '@/components/cards';
import { hitSlopFor } from '@/components/controls';
import { AnimatedShadowView } from '@/components/controls/InsetShadow';
import { useCopy } from '@/copy';
import { ThemedText } from '@/theme/ThemedText';
import { useTheme } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

/** spooky.css:182-186. */
const HOVER_MS = 3600;
const HOVER_LIFT = -5;
const INKBLEED_MS = 900;
const INKBLEED_BLUR = 7;
/** `.ghost { opacity: .75 }`, 1 while open. */
const GHOST_OPACITY = 0.75;

export interface MarginNoteProps {
  readonly top: number;
  readonly writer: string;
  readonly text: string;
  readonly picture: AvatarPicture;
  readonly open: boolean;
  readonly disabled: boolean;
  readonly onToggle: () => void;
}

export const MarginNote = memo(function MarginNote({ top, writer, text, picture, open, disabled, onToggle }: MarginNoteProps) {
  const t = useCopy();
  const { name, tokens } = useTheme();
  const calm = useMotionPolicy();
  const s = tokens.size;
  const spooky = name === 'spooky';
  const bob = useSharedValue(0);
  const bleed = useSharedValue(1);

  useEffect(() => {
    if (!spooky || calm) {
      cancelAnimation(bob);
      bob.set(0);
      return;
    }
    bob.set(withRepeat(withTiming(HOVER_LIFT, { duration: HOVER_MS, easing: Easing.inOut(Easing.ease) }), -1, true));
    return () => cancelAnimation(bob);
  }, [spooky, calm, bob]);

  useEffect(() => {
    if (!open || !spooky || calm) {
      bleed.set(1);
      return;
    }
    bleed.set(0);
    bleed.set(withTiming(1, { duration: INKBLEED_MS, easing: Easing.out(Easing.ease) }));
  }, [open, spooky, calm, bleed]);

  const ghostStyle = useAnimatedStyle(() => ({ transform: [{ translateY: bob.get() }, { scale: open ? s.ghostExpandedScale : 1 }] }));
  const noteStyle = useAnimatedStyle(() => ({
    opacity: bleed.get(),
    filter: [{ blur: (1 - bleed.get()) * INKBLEED_BLUR }],
  }));

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('reader.ghostLabel', { name: writer })}
        accessibilityState={{ expanded: open, disabled }}
        disabled={disabled}
        hitSlop={hitSlopFor({ width: s.ghostWidth, height: s.ghostHeight })}
        onPress={onToggle}
        style={[styles.ghost, { top: top + s.ghostTop, right: s.ghostRight, opacity: open ? 1 : GHOST_OPACITY }]}
      >
        <Animated.View
          style={[
            { width: s.ghostWidth, height: s.ghostHeight, borderRadius: s.ghostWidth / 2, boxShadow: tokens.shadow.ghostImg },
            spooky && styles.grey,
            ghostStyle,
          ]}
        >
          <Avatar picture={picture} size={s.ghostWidth} />
        </Animated.View>
      </Pressable>
      {open ? (
        <AnimatedShadowView
          style={[
            styles.note,
            {
              top: top + s.gnoteTop,
              right: s.gnoteRight,
              width: s.gnoteWidth,
              paddingVertical: s.gnotePaddingVertical,
              paddingHorizontal: s.gnotePaddingHorizontal,
              borderRadius: s.gnoteBorderRadius,
              borderWidth: s.gnoteBorderWidth,
              borderColor: tokens.colour.wellBorderColor,
              backgroundColor: tokens.colour.wellBackground,
              boxShadow: tokens.shadow.well,
            },
            noteStyle,
          ]}
        >
          <View accessible accessibilityLiveRegion="polite">
            <ThemedText textStyle="gnoteB" colour="gnoteBColor" style={{ marginBottom: s.gnoteBMarginBottom }}>
              {t('reader.noteHead', { name: writer })}
            </ThemedText>
            <ThemedText textStyle="gnote" colour="wellColor">
              {text}
            </ThemedText>
          </View>
        </AnimatedShadowView>
      ) : null}
    </>
  );
});

const styles = StyleSheet.create({
  ghost: { position: 'absolute', zIndex: 2 },
  note: { position: 'absolute', zIndex: 3 },
  // .spooky .ghost img { filter: grayscale(1) brightness(1.25) contrast(1.1) }
  grey: { filter: [{ grayscale: 1 }, { brightness: 1.25 }, { contrast: 1.1 }] },
});
