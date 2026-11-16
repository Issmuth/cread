/**
 * `Candle`: the streak candle (`.candle`, `.dish`), app.css:434-443, spooky.css:150-151 (12.1, 12.4,
 * 12.7, 12.8).
 *
 *   .candle{width:46px;height:150px}                      .done-top .candle{height:112px}
 *   .candle::before{inset:0;border-radius:7px 7px 3px 3px;border:1.5px dashed rgba(234,223,202,.16)}
 *   .candle .wax{height:calc(var(--left,60)*1%);border-radius:7px 7px 3px 3px;background:linear-gradient(90deg,...)}
 *   .candle .wax::before{left:50%;top:-9px;width:3px;height:10px;margin-left:-1.5px;background:#191715}
 *   .candle .flame{bottom:calc(var(--left,60)*1% + 6px)}
 *   .dish{width:92px;height:12px;margin:0 auto;border-radius:3px 3px 12px 12px}
 *   .spooky .candle .wax::after{left:3px;right:3px;top:-3px;height:7px;border-radius:50%;background:radial-gradient(...)}
 *
 * The wax covers the dashed outline, so the outline shows only over the burned part. The state comes
 * from `useCandleState` (Streak, Chapter_Done), `LAPSED_CANDLE` (Lapsed) or the Welcome_Screen's
 * fixed 72 % lit candle. Under the Spooky_Theme a `CandleWax` skin (the Liquid_Renderer, task 8.2)
 * replaces the wax, outline and wick, and the flame then sits 2 pt above the wax (spooky.css:127).
 */
import { memo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { CandleState } from '@/domain';
import { backgroundStyle } from '@/components/controls/background';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useTheme } from '@/theme/ThemeProvider';

import { CandleFlame } from './CandleFlame';
import { useCardSkins } from './CardSkins';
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
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const Candle = memo(function Candle({ state, short = false, dish = false, style, testID }: CandleProps) {
  const { name, tokens } = useTheme();
  const { CandleWax } = useCardSkins();
  const { size, colour, shadow, gradient } = tokens;
  const spooky = name === 'spooky';
  const width = size.candleWidth;
  const height = short ? size.doneTopCandleHeight : size.candleHeight;
  const waxPct = Math.min(100, Math.max(0, state.waxPct));
  const waxHeight = (height * waxPct) / 100;
  const liquid = spooky && CandleWax !== undefined;
  const radii = {
    borderTopLeftRadius: size.candleWaxBorderTopLeftRadius,
    borderTopRightRadius: size.candleWaxBorderTopRightRadius,
    borderBottomRightRadius: size.candleWaxBorderBottomRightRadius,
    borderBottomLeftRadius: size.candleWaxBorderBottomLeftRadius,
  };
  const poolWidth = width - size.candleWaxAfterLeft - size.candleWaxAfterRight;
  const poolHeight = size.candleWaxAfterHeight;

  return (
    <View {...HIDDEN_FROM_SCREEN_READERS} style={[styles.stand, style]} testID={testID}>
      <View style={{ width, height }}>
        {liquid ? (
          <CandleWax state={state} width={width} height={height} />
        ) : (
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
            <View
              testID="candle-wax"
              style={[
                styles.wax,
                radii,
                { height: waxHeight, boxShadow: [...shadow.candleWax] },
                backgroundStyle(gradient.candleWax),
              ]}
            >
              {spooky && (
                <View
                  style={[styles.abs, { left: size.candleWaxAfterLeft, top: size.candleWaxAfterTop, width: poolWidth, height: poolHeight }]}
                >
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
            </View>
          </>
        )}
        {state.lit && <CandleFlame bottom={waxHeight + (liquid ? LIQUID_FLAME_LIFT : FLAME_LIFT)} />}
      </View>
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
