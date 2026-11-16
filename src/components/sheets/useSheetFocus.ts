/**
 * Screen-reader focus for the Bottom_Sheet (18.5, 18.6).
 *
 * - On open, focus moves to the sheet's first element (`initialFocusRef`), or to the sheet itself.
 * - When the sheet is no longer drawn after closing and its screen is still focused, focus returns
 *   to the control that opened it (`returnFocusRef`; for the Dictionary_Sheet, the marked word last
 *   tapped), or, where that control is gone or the sheet opened without a press on the screen, to
 *   the screen's first element (`fallbackFocusRef`).
 */
import { useEffect, useRef, type RefObject } from 'react';
import { AccessibilityInfo, type HostInstance } from 'react-native';

export type FocusRef = RefObject<HostInstance | null>;

function focusOn(target: HostInstance | null | undefined): void {
  if (target != null) AccessibilityInfo.sendAccessibilityEvent(target, 'focus');
}

export interface SheetFocusOptions {
  readonly open: boolean;
  readonly visible: boolean;
  readonly screenFocused: boolean;
  readonly sheetRef: FocusRef;
  readonly initialFocusRef?: FocusRef;
  readonly returnFocusRef?: FocusRef;
  readonly fallbackFocusRef?: FocusRef;
}

export function useSheetFocus({
  open,
  visible,
  screenFocused,
  sheetRef,
  initialFocusRef,
  returnFocusRef,
  fallbackFocusRef,
}: SheetFocusOptions): void {
  useEffect(() => {
    if (!open) return;
    // After the frame that first draws the sheet, so the target is in the accessibility tree.
    const frame = requestAnimationFrame(() => focusOn(initialFocusRef?.current ?? sheetRef.current));
    return () => cancelAnimationFrame(frame);
  }, [open, initialFocusRef, sheetRef]);

  const wasVisible = useRef(visible);
  useEffect(() => {
    const was = wasVisible.current;
    wasVisible.current = visible;
    if (!was || visible || !screenFocused) return;
    focusOn(returnFocusRef?.current ?? fallbackFocusRef?.current);
  }, [visible, screenFocused, returnFocusRef, fallbackFocusRef]);
}
