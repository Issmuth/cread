/**
 * The screen frame with the on-screen keyboard. Expo apps are edge to edge, so on Android the window
 * does not resize for the keyboard and a field low on a screen would sit behind it.
 *
 * - `lift`: how far the keyboard reaches above the frame's bottom inset, 0 while it is hidden. The
 *   scroll area ends that much higher, and the chat's composer rises by it (60.4).
 * - `onLayout`: when the scroll area has shrunk, a focused text field it hides is scrolled up to a
 *   third of the way down the area, so its heading shows above it and what it brings up (search
 *   results, a hint) has room below; a field already in view stays where it is.
 */
import { useCallback, useRef, type RefObject } from 'react';
import { TextInput, type LayoutChangeEvent, type ScrollViewInstance, type ScrollViewProps } from 'react-native';

import { useKeyboardHeight } from '../sheets/useSheetKeyboard';

type ScrollHandle = ScrollViewInstance;

/** Where a revealed field's top sits: this share of the way down the area above the keyboard. */
const REVEAL_AT = 1 / 3;

/** The content offset that shows a field hidden by the keyboard, or null when it is in view. */
export function keyboardRevealOffset(top: number, height: number, offset: number, viewport: number): number | null {
  if (top >= offset && top + height <= offset + viewport) return null;
  return Math.max(0, top - viewport * REVEAL_AT);
}

export interface FrameKeyboard {
  readonly lift: number;
  readonly ref: RefObject<ScrollHandle | null>;
  readonly onLayout: (event: LayoutChangeEvent) => void;
}

/** `areaTop` is where the scroll area starts in the window; `outer` the screen's own ref and onLayout. */
export function useFrameKeyboard(
  calm: boolean,
  insetBottom: number,
  areaTop: number,
  outer: { readonly ref?: RefObject<ScrollHandle | null>; readonly onLayout?: ScrollViewProps['onLayout'] },
): FrameKeyboard {
  const keyboard = useKeyboardHeight(calm);
  const lift = Math.max(0, keyboard - insetBottom);
  const own = useRef<ScrollHandle | null>(null);
  // the screen's own ref when it passes one, so both read the same scroll view
  const scroll = outer.ref ?? own;
  const outerLayout = outer.onLayout;

  const onLayout = useCallback(
    (event: LayoutChangeEvent) => {
      outerLayout?.(event);
      // no keyboard up (always so on the web, which has no focused-input lookup)
      if (lift === 0) return;
      const viewport = event.nativeEvent.layout.height;
      const view = scroll.current;
      const inner = view?.getInnerViewRef();
      const input = TextInput.State.currentlyFocusedInput();
      if (view == null || inner == null || input == null) return;
      // Fails for a field outside this scroll area (in a sheet), which is then left alone.
      input.measureLayout(
        inner,
        (_x, top, _width, height) => {
          input.measureInWindow((_wx, windowY) => {
            // the content offset now: the field's place in the content less its place in the area
            const offset = top - (windowY - areaTop);
            const next = keyboardRevealOffset(top, height, offset, viewport);
            if (next !== null) view.scrollTo({ y: next, animated: !calm });
          });
        },
        () => undefined,
      );
    },
    [outerLayout, lift, areaTop, calm, scroll],
  );

  return { lift, ref: scroll, onLayout };
}
