/**
 * Read aloud in the Aids_Screen preview (42.7, app.js:199-210): turning it on lights the first
 * paragraph's words one by one every 300 ms, from the first, and turns the switch off after the
 * last word. Turning it off, or leaving the screen, stops the walk.
 */
import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { wordSpans, type TextSpan } from '@/engines/readerLayout';
import { useAidsStore } from '@/state/aids';

/** `setInterval(tick, 300)`. */
export const ALOUD_TICK_MS = 300;

export function usePreviewAloud(text: string, firstEnd: number) {
  const update = useAidsStore((s) => s.update);
  const on = useAidsStore((s) => s.readAloud);
  const focused = useIsFocused();
  const [walking, setWalking] = useState(false);
  const [at, setAt] = useState(0);
  const next = useRef(0);
  const words = useMemo(() => wordSpans(text, 0, firstEnd), [text, firstEnd]);
  const count = words.length;

  // `tick()`: the next word, or the end of the walk after the last one
  useEffect(() => {
    if (!walking || !on || !focused) return;
    const timer = setInterval(() => {
      next.current += 1;
      if (next.current >= count) {
        clearInterval(timer);
        setWalking(false);
        update({ readAloud: false });
        return;
      }
      setAt(next.current);
    }, ALOUD_TICK_MS);
    return () => clearInterval(timer);
  }, [walking, on, focused, count, update]);

  const setReadAloud = useCallback(
    (value: boolean) => {
      update({ readAloud: value });
      next.current = 0;
      setAt(0);
      setWalking(value);
    },
    [update],
  );

  const say: TextSpan | null = walking && on && focused ? (words[at] ?? null) : null;
  return { say, setReadAloud };
}
