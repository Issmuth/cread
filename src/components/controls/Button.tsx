/**
 * `Button`: `.btn-coal`, `.btn-cream`, `.btn-ghost`, `.btn-bad` (size `full`) and `.btn-sm`,
 * `.btn-sm.coal` (size `small`) (9.1).
 *
 * - Press: the button moves down by its `:active` offset and its outer shadow fades to the `:active`
 *   shadow over 120 ms; nothing else on the screen moves (9.2, 9.12).
 * - `unavailable` (`aria-disabled`): resting position, saturation 0.5 and brightness 0.85 (9.3).
 * - `disabled` (`[disabled]`, after a Done_Control): sunk 3 pt; a small button also loses its ledge
 *   (9.8). Both ignore presses (9.9).
 * - "Larger buttons" raises the heights and the full button's text (73.1).
 * - Under the Spooky_Theme a coal button is a blood button (68.3): its shadows and face are the plain
 *   look of a Liquid_Element (`BloodButtonFace`), and a press sets its runs off (69.8).
 */
import { memo, useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useLiquidIndex } from '@/components/liquid/liquidIndex';
import { Icon, IconStyleProvider, type IconName } from '@/components/vector';
import { ThemedText } from '@/theme/ThemedText';
import { useTheme } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

import { backgroundStyle, splitShadow } from './background';
import { BloodButtonFace } from './BloodButtonFace';
import { buttonFilter, buttonLook, type FullVariant, type SmallVariant } from './buttonLook';
import { ShadowView } from './InsetShadow';
import { CrossFade, Dimmed } from './PressLayers';
import { buttonTextStyle, controlSizes, useLargerButtons } from './useControlSizes';
import { CSS_EASE, PRESS_MS, usePressFeedback } from './usePressFeedback';

interface CommonProps {
  readonly label: string;
  readonly onPress?: () => void;
  /** Disabled after its Done_Control action (`[disabled]`). */
  readonly disabled?: boolean;
  /** Not available yet (`aria-disabled`), e.g. "Stamp my card" while the name is taken. */
  readonly unavailable?: boolean;
  /** Called by a press while `unavailable` (still drawn and announced as unavailable), to say what is missing. */
  readonly onUnavailablePress?: () => void;
  readonly accessibilityLabel?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export type ButtonProps = CommonProps &
  (
    | { readonly size?: 'full'; readonly variant: FullVariant; readonly icon?: IconName; readonly twin?: boolean }
    | { readonly size: 'small'; readonly variant: SmallVariant; readonly icon?: never; readonly twin?: never }
  );

export const Button = memo(function Button(props: ButtonProps) {
  const { label, onPress, disabled = false, unavailable = false, onUnavailablePress, accessibilityLabel, style, testID } = props;
  const size = props.size ?? 'full';
  const twin = props.twin === true;
  const { name: theme, tokens } = useTheme();
  const larger = useLargerButtons();
  const calm = useMotionPolicy();
  const look = buttonLook(size, props.variant);
  const inert = disabled || unavailable;
  const { progress, down, onPressIn, onPressOut } = usePressFeedback(!inert);
  const liquidIndex = useLiquidIndex(size === 'small' ? 'small' : 'button');
  const hurry = useRef<(() => void) | null>(null);
  // `el.addEventListener('pointerdown', () => hurry(it.drips))`
  const pressIn = () => {
    hurry.current?.();
    onPressIn();
  };

  // `.btn[disabled]` keeps the `transition` of `.btn`: the button sinks over 120 ms.
  const sunk = useSharedValue(disabled ? 1 : 0);
  useEffect(() => {
    sunk.set(withTiming(disabled ? 1 : 0, { duration: calm ? 0 : PRESS_MS, easing: CSS_EASE }));
  }, [disabled, calm, sunk]);

  const pressY = tokens.size[look.pressY];
  const sunkY = tokens.size[look.sunkY];
  const move = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.max(progress.value * pressY, sunk.value * sunkY) }],
  }));

  const box = useMemo(() => {
    const sizes = controlSizes(tokens, larger);
    const s = tokens.size;
    const full = size === 'full';
    return {
      radius: full ? s.btnBorderRadius : s.btnSmBorderRadius,
      face: {
        minHeight: full ? sizes.btnMinHeight : sizes.btnSmMinHeight,
        paddingHorizontal: full
          ? twin
            ? s.twin2BtnPaddingHorizontal
            : s.btnPaddingHorizontal
          : sizes.btnSmPaddingHorizontal,
        gap: full ? s.btnGap : 0,
      },
    };
  }, [tokens, larger, size, twin]);

  const rest = splitShadow(tokens.shadow[look.shadow]);
  // A disabled button takes no press, so the active layer shows its `[disabled]` shadow instead.
  const active = splitShadow(tokens.shadow[disabled ? look.shadowSunk : look.shadowActive]);
  // A small button loses its ledge when disabled (app.css:293); a full one keeps its resting shadow.
  const holdShadow = look.shadowSunk !== look.shadow ? sunk : undefined;
  const textStyle = size === 'small' ? 'btnSm' : buttonTextStyle(theme, larger, twin);
  const blood = theme === 'spooky' && props.variant === 'coal';
  const round = { borderRadius: box.radius };

  const shadows = (
    <CrossFade
      rest={{ boxShadow: rest.outer }}
      active={{ boxShadow: active.outer }}
      progress={progress}
      hold={holdShadow}
      borderRadius={box.radius}
    />
  );
  const face =
    look.face !== null ? (
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, round, backgroundStyle(tokens.gradient[look.face])]} />
    ) : null;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: inert }}
      // a press while unavailable reaches `onUnavailablePress`; `accessibilityState` still says unavailable
      disabled={disabled || (unavailable && onUnavailablePress === undefined) ? true : undefined}
      onPress={unavailable ? onUnavailablePress : onPress}
      onPressIn={pressIn}
      onPressOut={onPressOut}
      style={[size === 'full' ? styles.full : styles.small, style]}
    >
      <Dimmed filter={buttonFilter(size, disabled, unavailable)}>
        <Animated.View style={[round, move]}>
          {blood ? (
            <BloodButtonFace
              kind={size === 'small' ? 'small' : 'button'}
              index={liquidIndex}
              radius={box.radius}
              hurryRef={hurry}
              plain={
                <>
                  {shadows}
                  {face}
                  <ShadowView style={[StyleSheet.absoluteFill, round, { boxShadow: rest.inner }]} />
                </>
              }
            />
          ) : (
            <>
              {shadows}
              {look.fill !== null && look.fillActive !== null ? (
                <CrossFade
                  rest={{ backgroundColor: tokens.colour[look.fill] }}
                  active={{ backgroundColor: tokens.colour[look.fillActive] }}
                  progress={down}
                  borderRadius={box.radius}
                />
              ) : null}
              {face}
            </>
          )}
          <ShadowView style={[styles.face, box.face, round, blood ? null : { boxShadow: rest.inner }]}>
            <IconStyleProvider size={size === 'full' ? tokens.size.btnIconFontSize : undefined} colour={look.colour}>
              {props.icon !== undefined ? <Icon name={props.icon} /> : null}
              <ThemedText
                textStyle={textStyle}
                colour={look.colour}
                numberOfLines={size === 'small' ? 1 : undefined}
                style={styles.label}
              >
                {label}
              </ThemedText>
            </IconStyleProvider>
          </ShadowView>
        </Animated.View>
      </Dimmed>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  // .btn { width: 100% }
  full: { alignSelf: 'stretch' },
  // .btn-sm { display: inline-grid }
  small: {},
  face: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  // A label too long for one line wraps inside the button instead of pushing the icon past its edge.
  label: { textAlign: 'center', flexShrink: 1 },
});
