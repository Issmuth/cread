/**
 * `CandleGutter`: the box a Candle stands in (`.candle-box`, `.alcove`, `.done-top`), whose touch makes
 * the flame gutter (68.6), spooky.js and spooky.css:
 *
 *   $$('.candle-box, .alcove, .done-top').forEach(c => c.addEventListener('pointerdown', () => {
 *     if (!on()) return; c.classList.add('gutter'); clearTimeout(c._g); c._g = setTimeout(() => c.classList.remove('gutter'), 1700); }));
 *   .spooky :is(.candle-box,.alcove,.done-top).gutter .flame { animation: gutter .18s linear infinite alternate }
 *   .spooky :is(.candle-box,.alcove).gutter { filter: brightness(.8) }
 *
 * A touch under the Spooky_Theme gutters every flame inside for 1.7 s from the last touch; `dim`
 * (the candle box and the alcove) also darkens the box to 0.8 brightness meanwhile. The touch is
 * only observed: it is never claimed, so what lies under it still gets the press.
 */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

/** `setTimeout(..., 1700)`. */
export const GUTTER_HOLD_MS = 1700;
/** `filter: brightness(.8)`. */
const GUTTER_BRIGHTNESS = 0.8;

const GutterContext = createContext(false);

/** True while the flame's box gutters it. */
export function useCandleGutter(): boolean {
  return useContext(GutterContext);
}

export interface CandleGutterProps {
  /** `.candle-box` and `.alcove` dim while guttering; `.done-top` does not. */
  readonly dim?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  /** `box-only` where the box's own contents take no touch (the alcove). */
  readonly pointerEvents?: 'auto' | 'box-only';
  readonly children?: ReactNode;
  readonly testID?: string;
}

export function CandleGutter({ dim = false, style, pointerEvents = 'auto', children, testID }: CandleGutterProps) {
  const { name } = useTheme();
  const spooky = name === 'spooky';
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );

  const onTouchStart = () => {
    if (!spooky) return;
    setOn(true);
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      setOn(false);
    }, GUTTER_HOLD_MS);
  };

  const gutter = spooky && on;
  return (
    <GutterContext.Provider value={gutter}>
      <View
        testID={testID}
        pointerEvents={pointerEvents}
        onTouchStart={onTouchStart}
        style={[style, dim && gutter ? { filter: [{ brightness: GUTTER_BRIGHTNESS }] } : null]}
      >
        {children}
      </View>
    </GutterContext.Provider>
  );
}
