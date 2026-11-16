/**
 * The screen frame's root view, watching every touch for the Spooky_Layer with one Gesture Handler
 * Manual gesture that never activates (67.16). It only reads where fingers go down and move; it never
 * claims a touch, cancels no JS responder and no native view's touches, and fails as soon as the last
 * finger lifts, so every press still reaches the control under it.
 *
 *   const point = e => { px = e.clientX; py = e.clientY; moved = true; ...; if (!frame && on()) frame = requestAnimationFrame(loop); };
 *   document.addEventListener('pointermove', point, { passive: true });
 *   document.addEventListener('pointerdown', point, { passive: true });
 *
 * As in the Prototype, the touches of one frame are handled once, at the latest point, on the next
 * animation frame. The view is its own Gesture Handler root, so the frame works whether or not an
 * ancestor provides one.
 */
import { memo, useCallback, useEffect, useRef, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  GestureStateManager,
  useManualGesture,
  type GestureTouchEvent,
} from 'react-native-gesture-handler';

/** A touch at (`x`, `y`) in the frame's own coordinates. */
export type SpookyTouch = (x: number, y: number) => void;

export interface SpookyTouchObserverProps {
  /** Called once a frame with the latest touch point, or never when undefined. */
  readonly onTouch: SpookyTouch | undefined;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
  readonly children?: ReactNode;
}

/** Lets the gesture go once no finger is down; a gesture that never activates stays out of the way. */
function letGo(event: GestureTouchEvent): void {
  if (event.numberOfTouches > 0) return;
  try {
    GestureStateManager.fail(event.handlerTag);
  } catch {
    // No native gesture state to set (a test renderer): there is nothing to let go of.
  }
}

export const SpookyTouchObserver = memo(function SpookyTouchObserver({ onTouch, style, testID, children }: SpookyTouchObserverProps) {
  const handler = useRef(onTouch);
  const point = useRef<{ x: number; y: number } | null>(null);
  const frame = useRef<number | null>(null);

  useEffect(() => {
    handler.current = onTouch;
  }, [onTouch]);

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    [],
  );

  const flush = useCallback(() => {
    frame.current = null;
    const at = point.current;
    point.current = null;
    if (at !== null) handler.current?.(at.x, at.y);
  }, []);

  const seen = useCallback(
    (event: GestureTouchEvent) => {
      if (handler.current === undefined) return;
      const touch = event.changedTouches[event.changedTouches.length - 1];
      if (touch === undefined) return;
      point.current = { x: touch.x, y: touch.y };
      if (frame.current === null) frame.current = requestAnimationFrame(flush);
    },
    [flush],
  );

  const gesture = useManualGesture({
    disableReanimated: true,
    runOnJS: true,
    cancelsJSResponder: false,
    cancelsTouchesInView: false,
    onTouchesDown: seen,
    onTouchesMove: seen,
    onTouchesUp: letGo,
    onTouchesCancel: letGo,
  });

  return (
    <GestureHandlerRootView style={styles.fill}>
      <GestureDetector gesture={gesture}>
        <View testID={testID} style={style}>
          {children}
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
});

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
