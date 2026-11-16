/**
 * `useSystemBars(request)`: a screen or Bottom_Sheet publishes the colours under the status bar and
 * the Android navigation bar (2.6, 2.10). The request counts while the screen is focused and
 * `active` is true (an open sheet passes its open state); the latest one to become active wins, so
 * an open sheet covers its screen and a newly focused screen covers the one it replaced.
 */
import { useIsFocused } from 'expo-router';
import { useEffect, useRef } from 'react';

import type { BarRequest } from './systemBars';
import { systemBars } from './systemBarsController';

export interface SystemBarsOptions {
  /** False while the publisher is not shown, e.g. a closed Bottom_Sheet. Defaults to true. */
  readonly active?: boolean;
}

export function useSystemBars(request: BarRequest, { active = true }: SystemBarsOptions = {}): void {
  const focused = useIsFocused();
  const on = focused && active;
  const { top, bottom, statusHidden = false } = request;
  const id = useRef<number | null>(null);

  useEffect(() => {
    if (!on) return;
    const pushed = systemBars.push({ top, bottom, statusHidden });
    id.current = pushed;
    return () => {
      systemBars.remove(pushed);
      id.current = null;
    };
    // Colour changes update the entry in place below, keeping its place in the order.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);

  useEffect(() => {
    if (id.current !== null) systemBars.update(id.current, { top, bottom, statusHidden });
  }, [top, bottom, statusHidden]);
}
