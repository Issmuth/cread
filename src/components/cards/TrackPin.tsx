/**
 * One reader's pin on a race Track (`.pin`), app.css:81-84.
 *
 *   .pin{position:absolute;bottom:26px;width:36px;height:36px;margin-left:-18px;border-radius:50%;
 *        border:2px solid var(--cream);background:var(--coal);box-shadow:0 3px 5px rgba(0,0,0,.4);
 *        transition:left .6s cubic-bezier(.3,1.3,.5,1)}
 *   .pin::after{left:50%;bottom:-9px;margin-left:-6px;border:6px solid transparent;border-bottom:0;
 *               border-top-color:var(--cream)}
 *   .pin>*{width:100%;height:100%;border-radius:50%}
 *   .pin.me{border-color:var(--ember);z-index:2}.pin.me::after{border-top-color:var(--ember)}
 *
 * The pin slides to a new position over 0.6 s, or jumps there under the Motion_Policy.
 */
import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useTokens } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

import { Avatar, type AvatarPicture } from './Avatar';

/** `transition: left .6s cubic-bezier(.3,1.3,.5,1)`. */
export const PIN_MS = 600;
const PIN_EASE = Easing.bezier(0.3, 1.3, 0.5, 1);

/** How faint the Ghost pace pin is. */
const GHOST_OPACITY = 0.38;

export interface TrackPinSpec {
  readonly key: string;
  /** Centre of the pin as a share of the Track's width, 0 to 100. */
  readonly at: number;
  /** The User's pin: `ember` border, drawn over the others. */
  readonly me?: boolean;
  /** Ghost pace: the leader's earlier place, drawn faint under the others (UI review). */
  readonly ghost?: boolean;
  readonly picture: AvatarPicture;
}

export const TrackPin = memo(function TrackPin({ at, me = false, ghost = false, picture }: Omit<TrackPinSpec, 'key'>) {
  const { size, colour, shadow } = useTokens();
  const calm = useMotionPolicy();
  const left = useSharedValue(at);

  useEffect(() => {
    left.value = calm ? at : withTiming(at, { duration: PIN_MS, easing: PIN_EASE });
  }, [at, calm, left]);

  const moving = useAnimatedStyle(() => ({ left: `${left.value}%` }));
  const ring = me ? colour.pinMeBorderColor : colour.pinBorderColor;
  const inner = size.pinWidth - 2 * size.pinBorderWidth;
  return (
    <Animated.View
      {...HIDDEN_FROM_SCREEN_READERS}
      testID={me ? 'track-pin-me' : ghost ? 'track-pin-ghost' : 'track-pin'}
      style={[
        styles.pin,
        {
          bottom: size.pinBottom,
          width: size.pinWidth,
          height: size.pinHeight,
          marginLeft: size.pinMarginLeft,
          borderRadius: size.pinWidth / 2,
          borderWidth: size.pinBorderWidth,
          borderColor: ring,
          backgroundColor: colour.pinBackground,
          boxShadow: [...shadow.pin],
          zIndex: me ? 2 : ghost ? 0 : undefined,
          opacity: ghost ? GHOST_OPACITY : 1,
        },
        moving,
      ]}
    >
      <Avatar picture={picture} size={inner} />
      <View
        style={[
          styles.point,
          {
            bottom: size.pinAfterBottom,
            marginLeft: size.pinAfterMarginLeft,
            borderTopWidth: size.pinAfterBorderTopWidth,
            borderLeftWidth: size.pinAfterBorderLeftWidth,
            borderRightWidth: size.pinAfterBorderRightWidth,
            borderBottomWidth: size.pinAfterBorderBottomWidth,
            borderTopColor: me ? colour.pinMeAfterBorderTopColor : colour.pinAfterBorderTopColor,
            borderLeftColor: colour.pinAfterBorderLeftColor,
            borderRightColor: colour.pinAfterBorderRightColor,
            borderBottomColor: colour.pinAfterBorderBottomColor,
          },
        ]}
      />
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  pin: { position: 'absolute' },
  point: { position: 'absolute', left: '50%', width: 0, height: 0 },
});
