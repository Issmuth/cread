/**
 * A Room_Card, `.room` (app.css:866-883, index.html:167-185, Requirement 24.11): one button holding
 * the arch, the Ledge reaching 4 pt beyond it on each side, then, centred, the title in 16 pt display
 * bold after its 16 pt round marker and the description at 12.5 pt in `ink-2`. The card marked pressed
 * has an `ember` arch border and a filled marker; the other is drawn at 66 % opacity with an empty
 * ring. The card scales to 0.98 while the finger is down. Screen readers get one button labelled with
 * the title and the description; the arch and the Ledge are hidden.
 */
import { memo, useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { CSS_EASE } from '@/components/controls/usePressFeedback';
import { Ledge } from '@/components/shelf';
import { LIFT_EASE, LIFT_MS, usePressTween } from '@/components/shelf/usePressTween';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useCopy } from '@/copy';
import type { SpineSpec } from '@/domain';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

import { RoomArch, type RoomKind } from './RoomArch';

/** `.room[aria-pressed=false]{opacity:.66}`, with `transition: opacity .2s`. */
export const UNPRESSED_OPACITY = 0.66;
const OPACITY_MS = 200;

export interface RoomCardProps {
  readonly kind: RoomKind;
  readonly title: string;
  readonly detail: string;
  readonly spines: readonly SpineSpec[];
  readonly pressed: boolean;
  readonly onPress: () => void;
}

export const RoomCard = memo(function RoomCard({ kind, title, detail, spines, pressed, onPress }: RoomCardProps) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const calm = useMotionPolicy();
  // `.room { transition: transform .18s cubic-bezier(.3,1.4,.5,1) }`, `.room:active { scale(.98) }`
  const { progress, onPressIn, onPressOut } = usePressTween(LIFT_MS, LIFT_EASE);
  const opacity = useSharedValue(pressed ? 1 : UNPRESSED_OPACITY);
  useEffect(() => {
    const target = pressed ? 1 : UNPRESSED_OPACITY;
    opacity.set(calm ? target : withTiming(target, { duration: OPACITY_MS, easing: CSS_EASE }));
  }, [pressed, calm, opacity]);
  const activeScale = s.roomActiveScale;
  const look = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: 1 + (activeScale - 1) * progress.value }],
  }));

  const marker = pressed
    ? { backgroundColor: tokens.colour.roomPressedBBeforeBackground, boxShadow: [...tokens.shadow.roomPressedBBefore] }
    : { boxShadow: [...tokens.shadow.roomBBefore] };

  return (
    <Pressable
      testID={`room-${kind}`}
      accessibilityRole="button"
      accessibilityLabel={t('room.cardLabel', { title, detail })}
      accessibilityState={{ selected: pressed }}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={styles.column}
    >
      <Animated.View style={[styles.room, look]}>
        <View {...HIDDEN_FROM_SCREEN_READERS} style={styles.stretch}>
          <RoomArch kind={kind} spines={spines} pressed={pressed} />
          <Ledge under="room" />
        </View>
        <View style={[styles.title, { marginTop: s.roomBMarginTop, gap: s.roomBGap }]}>
          <View
            testID="room-marker"
            style={[{ width: s.roomBBeforeWidth, height: s.roomBBeforeHeight, borderRadius: s.roomBBeforeWidth / 2 }, marker]}
          />
          <ThemedText textStyle="roomB">{title}</ThemedText>
        </View>
        <ThemedText textStyle="roomSmall" colour="roomSmallColor" style={[styles.centre, { marginTop: s.roomSmallMarginTop }]}>
          {detail}
        </ThemedText>
      </Animated.View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  // .rooms { grid-template-columns: 1fr 1fr }
  column: { flex: 1, minWidth: 0 },
  // .room { display: grid; justify-items: center; align-content: start; text-align: center }
  room: { alignItems: 'center' },
  stretch: { alignSelf: 'stretch' },
  // .room b { display: flex; align-items: center }
  title: { flexDirection: 'row', alignItems: 'center' },
  centre: { textAlign: 'center' },
});
