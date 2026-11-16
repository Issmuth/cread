/**
 * What the screen frame gives the Spooky_Theme's objects (Requirements 68 and 70):
 *
 * - `LiquidIndexProvider`: each Liquid_Element's place among its kind on the screen (its seed);
 * - `LiquidViewportProvider`: the content's scroll offset, so each Liquid_Element mounts its canvas
 *   only inside the visible area plus 60 pt and drops it when scrolled away (70.5, 70.15);
 * - the touch point the eye switches turn to (68.2): a touch in the content is only observed,
 *   never claimed, so the press still reaches its control.
 *
 * The scroll offset and the touch point are followed under the Spooky_Theme only.
 */
import { useCallback, type ReactNode } from 'react';
import type { GestureResponderEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';

import { noteTouch } from '@/components/controls/eyeLook';
import { LiquidViewportProvider } from '@/components/liquid/liquidGates';
import { LiquidIndexProvider } from '@/components/liquid/liquidIndex';
import { useTheme } from '@/theme/ThemeProvider';

/** The scroll position is published at most every 16 ms. */
const SCROLL_THROTTLE_MS = 16;

interface ContentHandlers {
  readonly onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  readonly onTouchStart?: (event: GestureResponderEvent) => void;
  readonly scrollEventThrottle?: number;
}

export interface FrameLiquid {
  readonly viewport: SharedValue<number>;
  /** For the frame's scroll view, composed with the screen's own handlers. */
  readonly scroll: ContentHandlers;
  /** For the fixed content view of the Reader_Screen and Aids_Screen. */
  readonly onTouchStart: (event: GestureResponderEvent) => void;
}

export function useFrameLiquid(own?: ContentHandlers): FrameLiquid {
  const spooky = useTheme().name === 'spooky';
  const viewport = useSharedValue(0);
  const ownScroll = own?.onScroll;
  const ownTouch = own?.onTouchStart;

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      viewport.set(event.nativeEvent.contentOffset.y);
      ownScroll?.(event);
    },
    [viewport, ownScroll],
  );
  const onTouchStart = useCallback(
    (event: GestureResponderEvent) => {
      if (spooky) noteTouch(event.nativeEvent.pageX, event.nativeEvent.pageY);
      ownTouch?.(event);
    },
    [spooky, ownTouch],
  );

  return {
    viewport,
    scroll: {
      onScroll: spooky ? onScroll : ownScroll,
      onTouchStart,
      scrollEventThrottle: own?.scrollEventThrottle ?? (spooky ? SCROLL_THROTTLE_MS : undefined),
    },
    onTouchStart,
  };
}

/** Wraps a screen's content. */
export function FrameLiquidScope({ viewport, children }: { readonly viewport: SharedValue<number>; readonly children: ReactNode }) {
  return (
    <LiquidIndexProvider>
      <LiquidViewportProvider offset={viewport}>{children}</LiquidViewportProvider>
    </LiquidIndexProvider>
  );
}
