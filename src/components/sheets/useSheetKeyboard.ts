/**
 * Keyboard avoidance for the Bottom_Sheet (18.9), with React Native's `Keyboard` events as the Expo
 * keyboard guide recommends (Reanimated's `useAnimatedKeyboard` is deprecated in 4.x).
 *
 * - `useKeyboardHeight(calm)`: the height of the on-screen keyboard, 0 while it is hidden. On iOS the
 *   change follows the keyboard's own animation, as `KeyboardAvoidingView` does; Android reports the
 *   keyboard once it is shown (Expo apps are edge to edge, so the window does not resize).
 * - `useFieldReveal(calm)`: scrolls the sheet so that its focused text field is fully shown.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    Keyboard,
    LayoutAnimation,
    Platform,
    TextInput,
    type KeyboardEvent,
    type LayoutChangeEvent,
    type NativeScrollEvent,
    type NativeSyntheticEvent,
    type ScrollViewInstance
} from 'react-native';

import { revealOffset } from './sheetLayout';

export function useKeyboardHeight(calm: boolean): number {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const move = (event: KeyboardEvent, next: number) => {
      if (ios && !calm && event.duration > 0) {
        LayoutAnimation.configureNext({
          duration: event.duration,
          update: { duration: event.duration, type: LayoutAnimation.Types[event.easing] ?? 'keyboard' },
        });
      }
      setHeight(next);
    };
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (event) =>
      move(event, Math.max(0, event.endCoordinates.height)),
    );
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', (event) => move(event, 0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [calm]);

  return height;
}

export function useFieldReveal(calm: boolean) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const offset = useRef(0);
  const viewport = useRef(0);

  const reveal = useCallback(() => {
    // the web has no on-screen keyboard to reveal a field past, and no focused-input lookup (85.2)
    if (Platform.OS === 'web') return;
    const scroll = scrollRef.current;
    const inner = scroll?.getInnerViewRef();
    const input = TextInput.State.currentlyFocusedInput();
    if (scroll == null || inner == null || input == null) return;
    // Fails for a field outside this sheet, which is then left alone.
    input.measureLayout(
      inner,
      (_x, top, _width, height) => {
        const next = revealOffset(top, height, offset.current, viewport.current);
        if (next !== null) scroll.scrollTo({ y: next, animated: !calm });
      },
      () => undefined,
    );
  }, [calm]);

  const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    offset.current = event.nativeEvent.contentOffset.y;
  }, []);

  // The viewport shrinks when the keyboard lifts the sheet against its top limit.
  const onLayout = useCallback(
    (event: LayoutChangeEvent) => {
      viewport.current = event.nativeEvent.layout.height;
      reveal();
    },
    [reveal],
  );

  return { scrollRef, onScroll, onLayout, reveal };
}
