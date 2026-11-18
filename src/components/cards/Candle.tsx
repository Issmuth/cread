/**
 * `Candle`: the streak candle (`.candle`, `.dish`), app.css:434-443, spooky.css:150-161 (12.1, 12.4,
 * 12.7, 12.8, 68.6).
 *
 *   .candle{width:46px;height:150px}                      .done-top .candle{height:112px}
 *   .candle::before{inset:0;border-radius:7px 7px 3px 3px;border:1.5px dashed rgba(234,223,202,.16)}
 *   .candle .wax{height:calc(var(--left,60)*1%);border-radius:7px 7px 3px 3px;background:linear-gradient(90deg,...)}
 *   .candle .wax::before{left:50%;top:-9px;width:3px;height:10px;margin-left:-1.5px;background:#191715}
 *   .candle .flame{bottom:calc(var(--left,60)*1% + 6px)}
 *   .dish{width:92px;height:12px;margin:0 auto;border-radius:3px 3px 12px 12px}
 *   .spooky .candle .wax::after{left:3px;right:3px;top:-3px;height:7px;border-radius:50%;background:radial-gradient(...)}
 *   .liquid .candle.liq .wax{background:none;box-shadow:none}  .liquid .candle.liq .flame{bottom:calc(var(--left,60)*1% + 2px)}
 *
 * The wax covers the dashed outline, so the outline shows only over the burned part. The state comes
 * from `useCandleState` (Streak, Chapter_Done), `LAPSED_CANDLE` (Lapsed) or the Welcome_Screen's
 * fixed 72 % lit candle. Under the Spooky_Theme the wax takes the spooky colours and its molten pool,
 * three smoke puffs rise (`CandleSmoke`), and the column is a Liquid_Element that melts in runs: once
 * the Liquid_Renderer draws, the wax, pool, wick and outline give way to its picture and the flame
 * sits 2 pt above the wax, on the drawn wick (70.4). A `CandleGutter` box gutters the flame.
 */
import { memo, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { backgroundStyle } from '@/components/controls/background';
import { ShadowView } from '@/components/controls/InsetShadow';
import { LiquidCanvas } from '@/components/liquid/LiquidCanvas';
import { useLiquidIndex } from '@/components/liquid/liquidIndex';
import { useLiquidElement } from '@/components/liquid/useLiquidElement';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import type { CandleState } from '@/domain';
import { useTheme } from '@/theme/ThemeProvider';

import { CandleFlame } from './CandleFlame';
import { CandleSmoke } from './CandleSmoke';
import { RadialPaint } from './RadialPaint';

/** `bottom: calc(var(--left)*1% + 6px)`; `+ 2px` while the Liquid_Renderer draws the wax. */
export const FLAME_LIFT = 6;
export const LIQUID_FLAME_LIFT = 2;

/** The Welcome_Screen's candle: 72 % wax, lit, whatever the clock (12.8). */
export const WELCOME_CANDLE: CandleState = { waxPct: 72, lit: true };

export interface CandleProps {
  readonly state: CandleState;
  /** The 112 pt column of the Lapsed_Screen and Chapter_Done_Screen (`.done-top .candle`). */
  readonly short?: boolean;
  /** The 92 × 12 pt dish under the column; not on the Welcome_Screen (12.7). */
  readonly dish?: boolean;
  /**
   * Room above the column for a flame that rises past its top (wax over 80 %), for a candle in a box
   * that clips: the Streak_Screen's `.candle-box` cut a full candle's flame off at its top edge.
   */
  readonly flameRoom?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

interface ColumnProps {
  readonly index: number;
  readonly width: number;
  readonly height: number;
  readonly waxHeight: number;
  readonly lit: boolean;
  /** The plain wax, pool, wick and outline. */
  readonly wax: ReactNode;
}

/** The Spooky_Theme column: the wax as a Liquid_Element, the flame on its wick, and the smoke. */
const LiquidCandle = memo(function LiquidCandle({ index, width, height, waxHeight, lit, wax }: ColumnProps) {
  const liquid = useLiquidElement({ kind: 'candle', index, waxHeight });
  const plain = useAnimatedStyle(() => ({ opacity: 1 - liquid.live.get() }));
  // the flame moves from 6 pt to 2 pt above the wax once the drawn wick is there
  const onWick = useAnimatedStyle(() => ({ transform: [{ translateY: (FLAME_LIFT - LIQUID_FLAME_LIFT) * liquid.live.get() }] }));
  return (
    <Animated.View ref={liquid.ref} collapsable={false} onLayout={liquid.onLayout} style={{ width, height }}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, plain]}>
        {wax}
      </Animated.View>
      <LiquidCanvas handle={liquid} />
      {lit && (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, onWick]}>
          <CandleFlame bottom={waxHeight + FLAME_LIFT} />
        </Animated.View>
      )}
      <CandleSmoke waxHeight={waxHeight} />
    </Animated.View>
  );
});

export const Candle = memo(function Candle({ state, short = false, dish = false, flameRoom = false, style, testID }: CandleProps) {
  const { name, tokens } = useTheme();
  const index = useLiquidIndex('candle');
  const { size, colour, shadow, gradient } = tokens;
  const spooky = name === 'spooky';
  const width = size.candleWidth;
  const height = short ? size.doneTopCandleHeight : size.candleHeight;
  const waxPct = Math.min(100, Math.max(0, state.waxPct));
  const waxHeight = (height * waxPct) / 100;
  const radii = {
    borderTopLeftRadius: size.candleWaxBorderTopLeftRadius,
    borderTopRightRadius: size.candleWaxBorderTopRightRadius,
    borderBottomRightRadius: size.candleWaxBorderBottomRightRadius,
    borderBottomLeftRadius: size.candleWaxBorderBottomLeftRadius,
  };
  const above = flameRoom && state.lit ? Math.max(0, waxHeight + FLAME_LIFT + size.candleFlameHeight - height) : 0;
  const poolWidth = width - size.candleWaxAfterLeft - size.candleWaxAfterRight;
  const poolHeight = size.candleWaxAfterHeight;

  const wax = (
    <>
      <View
        style={[
          StyleSheet.absoluteFill,
          radii,
          {
            borderStyle: 'dashed',
            borderWidth: size.candleBeforeBorderWidth,
            borderColor: colour.candleBeforeBorderColor,
          },
        ]}
      />
      <ShadowView
        testID="candle-wax"
        style={[styles.wax, radii, { height: waxHeight, boxShadow: [...shadow.candleWax] }, backgroundStyle(gradient.candleWax)]}
      >
        {spooky && (
          <View style={[styles.abs, { left: size.candleWaxAfterLeft, top: size.candleWaxAfterTop, width: poolWidth, height: poolHeight }]}>
            <RadialPaint
              width={poolWidth}
              height={poolHeight}
              d={`M0 ${poolHeight / 2} A${poolWidth / 2} ${poolHeight / 2} 0 1 1 ${poolWidth} ${poolHeight / 2} A${poolWidth / 2} ${poolHeight / 2} 0 1 1 0 ${poolHeight / 2} Z`}
              layers={gradient.candleWaxAfter}
            />
          </View>
        )}
        <View
          testID="candle-wick"
          style={[
            styles.wick,
            {
              top: size.candleWaxBeforeTop,
              width: size.candleWaxBeforeWidth,
              height: size.candleWaxBeforeHeight,
              marginLeft: size.candleWaxBeforeMarginLeft,
              borderRadius: size.candleWaxBeforeBorderRadius,
              backgroundColor: colour.candleWaxBeforeBackground,
            },
          ]}
        />
      </ShadowView>
    </>
  );

  return (
    <View {...HIDDEN_FROM_SCREEN_READERS} style={[styles.stand, above > 0 && { paddingTop: above }, style]} testID={testID}>
      {spooky ? (
        <LiquidCandle index={index} width={width} height={height} waxHeight={waxHeight} lit={state.lit} wax={wax} />
      ) : (
        <View style={{ width, height }}>
          {wax}
          {state.lit && <CandleFlame bottom={waxHeight + FLAME_LIFT} />}
        </View>
      )}
      {dish && (
        <View
          testID="candle-dish"
          style={[
            {
              width: size.dishWidth,
              height: size.dishHeight,
              marginVertical: size.dishMarginVertical,
              borderTopLeftRadius: size.dishBorderTopLeftRadius,
              borderTopRightRadius: size.dishBorderTopRightRadius,
              borderBottomRightRadius: size.dishBorderBottomRightRadius,
              borderBottomLeftRadius: size.dishBorderBottomLeftRadius,
              boxShadow: [...shadow.dish],
            },
            backgroundStyle(gradient.dish),
          ]}
        />
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  // .candle { flex: none }; .dish { margin: 0 auto }
  stand: { flexGrow: 0, flexShrink: 0, alignItems: 'center' },
  abs: { position: 'absolute' },
  wax: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  wick: { position: 'absolute', left: '50%' },
});
