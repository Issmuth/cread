/**
 * `ProgressBar`: `.bar` and its fill `.bar i` (app.css:69-72, 124, 604, 804-805, 904, 976-977).
 *
 *   .bar { height: 8px; border-radius: 6px; background: var(--coal-deep); box-shadow: ...; overflow: hidden }
 *   .bar i { display: block; height: 100%; border-radius: 6px; background: linear-gradient(#f1e4cd, #cdbd9f) }
 *   .press .bar, .ob-top .bar, .fprog .bar { background: rgba(var(--ink-rgb), .2); ... }  i { background: var(--ink) }
 *   .quest .bar, .badge .bar, .sealinfo .bar { height: 6px }      .ob-top .bar { height: 10px }
 *
 * Under the Spooky_Theme every bar is an 11 pt glass tube filled with blood (68.7): the tokens give
 * the tube, and the fill is a Liquid_Element (`LiquidTube`) that runs in from empty when the screen
 * first shows (68.8) and stands at its length under the Motion_Policy (71.4). One image to screen
 * readers where the Prototype labels it (`role="img"`, "{n} percent read", 72.3).
 */
import { memo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { LiquidTube } from '@/components/liquid/LiquidTube';
import { useLiquidIndex } from '@/components/liquid/liquidIndex';
import { useTheme } from '@/theme/ThemeProvider';
import type { GradientKey, ShadowKey, SizeKey } from '@/theme/tokens';

import { backgroundStyle } from './background';
import { ShadowView } from './InsetShadow';

/** Which `.bar` colouring: on a coal panel, in a `.press`, in the sign-up `.ob-top`, in `.fprog`. */
export type BarTone = 'plain' | 'press' | 'obTop' | 'fprog';
/** Which `.bar` height: 8 pt, 6 pt in `.quest`, `.badge` and `.sealinfo`, 10 pt in `.ob-top`. */
export type BarSize = 'default' | 'quest' | 'badge' | 'sealinfo' | 'obTop';

const TONES: Readonly<Record<BarTone, { track: GradientKey & ShadowKey; fill: GradientKey }>> = {
  plain: { track: 'bar', fill: 'barI' },
  press: { track: 'pressBar', fill: 'pressBarI' },
  obTop: { track: 'obTopBar', fill: 'obTopBarI' },
  fprog: { track: 'fprogBar', fill: 'fprogBarI' },
};

const SIZES: Readonly<Record<BarSize, { height: SizeKey; radius: SizeKey }>> = {
  default: { height: 'barHeight', radius: 'barBorderRadius' },
  quest: { height: 'questBarHeight', radius: 'questBarBorderRadius' },
  badge: { height: 'badgeBarHeight', radius: 'badgeBarBorderRadius' },
  sealinfo: { height: 'sealinfoBarHeight', radius: 'barBorderRadius' },
  obTop: { height: 'obTopBarHeight', radius: 'obTopBarBorderRadius' },
};

export interface ProgressBarProps {
  /** The fill, 0 to 100. */
  readonly pct: number;
  readonly tone?: BarTone;
  readonly size?: BarSize;
  /** The Prototype's `aria-label`; a bar without one is decoration of its row. */
  readonly accessibilityLabel?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const ProgressBar = memo(function ProgressBar({
  pct,
  tone = 'plain',
  size = 'default',
  accessibilityLabel,
  style,
  testID,
}: ProgressBarProps) {
  const { name: theme, tokens } = useTheme();
  const index = useLiquidIndex('bar');
  const s = tokens.size;
  const keys = TONES[tone];
  const height = s[SIZES[size].height];
  const fill = Math.min(100, Math.max(0, pct));
  const label =
    accessibilityLabel === undefined
      ? ({ accessible: false } as const)
      : ({ accessible: true, accessibilityRole: 'image', accessibilityLabel } as const);
  const track: ViewStyle = {
    height,
    borderRadius: s[SIZES[size].radius],
    boxShadow: [...tokens.shadow[keys.track]],
    ...backgroundStyle(tokens.gradient[keys.track]),
  };

  if (theme === 'spooky') {
    return (
      <View {...label} testID={testID} style={style}>
        <LiquidTube
          kind="bar"
          index={index}
          pct={fill}
          style={track}
          column={{
            height,
            radius: s.barIBorderRadius,
            fill: tokens.gradient[keys.fill],
            // `.spooky .bar i` sets the same fill shadow and glint on every bar
            shadow: tokens.shadow.barI,
            glint: { token: tokens.gradient.barIAfter, right: s.barIAfterRight, width: s.barIAfterWidth },
          }}
        />
      </View>
    );
  }

  return (
    <ShadowView {...label} testID={testID} style={[track, styles.clip, style]}>
      <View
        testID="bar-fill"
        style={[styles.fill, { width: `${fill}%`, borderRadius: s.barIBorderRadius }, backgroundStyle(tokens.gradient[keys.fill])]}
      />
    </ShadowView>
  );
});

const styles = StyleSheet.create({
  // .bar { overflow: hidden }
  clip: { overflow: 'hidden' },
  // .bar i { display: block; height: 100% }
  fill: { height: '100%' },
});
