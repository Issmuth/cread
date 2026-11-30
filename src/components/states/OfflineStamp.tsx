/**
 * `OfflineStamp`: while the phone cannot reach the server, an ink stamp low on the screen, over the bar,
 * ("Offline · showing saved") says that what shows is the copy the phone kept (UI review). It is
 * the library card's `.stamp` (Courier, red ink, a 2 pt border, set a little crooked) on a slip of
 * paper, so it reads as a note on the page rather than a system banner. Taps pass through it.
 */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { Icon } from '@/components/vector';
import { useCopy } from '@/copy';
import { useOffline } from '@/query/offline';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

/** The stamp's tilt, as `.stamp`'s. */
const TILT = '-2deg';
const BORDER = 2;
const FADE_MS = 220;

export const OfflineStamp = memo(function OfflineStamp({ bottom }: { readonly bottom: number }) {
  const offline = useOffline();
  const t = useCopy();
  const { colour: c, text } = useTokens();
  const calm = useMotionPolicy();
  if (!offline) return null;
  return (
    <Animated.View
      entering={calm ? undefined : FadeIn.duration(FADE_MS)}
      exiting={calm ? undefined : FadeOut.duration(FADE_MS)}
      pointerEvents="none"
      style={[styles.place, { bottom }]}
      testID="offline-stamp"
    >
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={t('offline.stampLabel')}
        accessibilityLiveRegion="polite"
        style={[
          styles.stamp,
          { backgroundColor: c.paperHi, borderColor: c.stampColor, boxShadow: [{ offsetX: 0, offsetY: 2, blurRadius: 6, color: 'rgba(0,0,0,0.25)' }] },
        ]}
      >
        <Icon name="cloud-slash" size={text.stamp.fontSize + 2} colour="stampColor" />
        <ThemedText textStyle="stamp" colour="stampColor" numberOfLines={1}>
          {t('offline.stamp')}
        </ThemedText>
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 8 },
  stamp: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: BORDER,
    borderRadius: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
    transform: [{ rotate: TILT }],
  },
});
