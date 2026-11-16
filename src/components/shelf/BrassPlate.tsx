/**
 * `BrassPlate`: the gold plate centred on a Ledge (`.ledge b`, `.ledge a` in design/app.css) (13.3, 13.4).
 *
 * A plate: 2 × 10 pt padding, 2 pt corners, the brass gradient and bevel, its label on one line in
 * the display font, bold, 9.5 pt, capitals, 0.1 em apart. A plate that is a link (`onPress`) carries
 * the brass itself (`.ledge a`: 2/5/2/10 pt padding) with the 8 pt caret-right 3 pt after the label,
 * moves 1 pt down while pressed, and answers touches 12 pt above and below it and 14 pt either side
 * (`.ledge a::before { inset: -12px -14px }`), widened equally where that is under 44 × 44 pt (9.7).
 */
import { memo, useState } from 'react';
import { Pressable, StyleSheet, View, type Insets } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { backgroundStyle } from '@/components/controls/background';
import { MIN_TOUCH } from '@/components/controls/useHitSlop';
import { usePressFeedback } from '@/components/controls/usePressFeedback';
import { Icon } from '@/components/vector';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

export interface BrassPlateProps {
  readonly label: string;
  readonly onPress?: () => void;
  /** Defaults to the label. */
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}

/** `.ledge a::before` reach plus the equal widening up to 44 × 44 pt. */
export function plateHitSlop(width: number, height: number, reach: { x: number; y: number }): Insets {
  const y = reach.y + Math.max(0, (MIN_TOUCH - (height + 2 * reach.y)) / 2);
  const x = reach.x + Math.max(0, (MIN_TOUCH - (width + 2 * reach.x)) / 2);
  return { top: y, bottom: y, left: x, right: x };
}

export const BrassPlate = memo(function BrassPlate({ label, onPress, accessibilityLabel, testID }: BrassPlateProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { progress, onPressIn, onPressOut } = usePressFeedback(onPress !== undefined);
  const drop = s.ledgeAActiveTranslateY;
  const press = useAnimatedStyle(() => ({ transform: [{ translateY: drop * progress.value }] }));

  if (onPress === undefined) {
    return (
      <View
        testID={testID}
        style={[
          styles.plate,
          backgroundStyle(tokens.gradient.ledgeB),
          {
            paddingVertical: s.ledgeBPaddingVertical,
            paddingHorizontal: s.ledgeBPaddingHorizontal,
            borderRadius: s.ledgeBBorderRadius,
            boxShadow: [...tokens.shadow.ledgeB],
          },
        ]}
      >
        <ThemedText textStyle="ledgeB" colour="ledgeBColor" numberOfLines={1}>
          {label}
        </ThemedText>
      </View>
    );
  }

  return (
    <Pressable
      testID={testID}
      accessibilityRole="link"
      accessibilityLabel={accessibilityLabel ?? label}
      hitSlop={plateHitSlop(size.width, size.height, { x: -s.ledgeABeforeLeft, y: -s.ledgeABeforeTop })}
      onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
    >
      <Animated.View
        style={[
          styles.plate,
          styles.link,
          backgroundStyle(tokens.gradient.ledgeA),
          {
            gap: s.ledgeAGap,
            paddingTop: s.ledgeAPaddingVertical,
            paddingBottom: s.ledgeAPaddingVertical,
            paddingLeft: s.ledgeAPaddingLeft,
            paddingRight: s.ledgeAPaddingRight,
            borderRadius: s.ledgeABorderRadius,
            boxShadow: [...tokens.shadow.ledgeA],
          },
          press,
        ]}
      >
        <ThemedText textStyle="ledgeB" colour="ledgeBColor" numberOfLines={1}>
          {label}
        </ThemedText>
        <Icon name="caret-right" size={tokens.text.ledgeA.fontSize} colour="ledgeAColor" />
      </Animated.View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  plate: { flexGrow: 0, flexShrink: 0 },
  // .ledge a { display: flex; align-items: center }
  link: { flexDirection: 'row', alignItems: 'center' },
});
