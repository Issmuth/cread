/**
 * `BottomSheet`: the Prototype's `.sheet.well` (and `.opts-sheet`) panel for the seven sheets (18.1).
 *
 * - Full width at the bottom of its screen, above the content and the Tab_Bar (`z-index: 8`); the
 *   `well` colour with a 6 pt `coal-rim` border on the top and sides, 32 pt top corners, the
 *   `.sheet` inner top and upward shadows, a 44 × 5 pt grab handle, and no dimming of the screen.
 * - Slides by transform over 320 ms with cubic-bezier(.2,.9,.3,1), or instantly under the
 *   Motion_Policy (18.2, 18.7); see `useSheetMotion`.
 * - A tap anywhere above the sheet closes it without reaching the control under it (18.4); the
 *   Dictionary_Sheet passes `closeOnOutsideTap={false}` so taps reach the page.
 * - Screen-reader focus stays in the sheet while it is open and returns to its opener after (18.5,
 *   18.6); the sheet carries its Prototype `aria-label` (18.8).
 * - The sheet stays between 36 pt below the screen top and the keyboard top, scrolls its content with
 *   no indicator and keeps a focused field shown (18.9).
 * - While open on the focused screen it is in the sheet registry, so Android back closes it (16.10).
 *
 * Render it as the last child of the screen frame, so its siblings are the screen and Tab_Bar.
 */
import { useScreenFocused } from '@/components/frame/screenFocus';
import { memo, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type HostInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedShadowView, ShadowView } from '@/components/controls/InsetShadow';
import { useTokens } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

import { SHEET_Z, TOP_GAP } from './sheetLayout';
import { useSheetLayer } from './sheetPortal';
import { useSheetEntry } from './sheetRegistry';
import { useSheetFocus, type FocusRef } from './useSheetFocus';
import { useFieldReveal, useKeyboardHeight } from './useSheetKeyboard';
import { useSheetMotion } from './useSheetMotion';

export type SheetKind = 'options' | 'dictionary';

export interface BottomSheetProps {
  readonly open: boolean;
  /** Called by the outside tap, the Android back button and the screen reader's escape gesture. */
  readonly onClose: () => void;
  /** The Prototype `aria-label` (18.8), from the Copy_Table or the friend's member name. */
  readonly accessibilityLabel: string;
  /** `options` for the six `.opts-sheet` sheets (22 pt bottom padding), `dictionary` for 26 pt. */
  readonly kind?: SheetKind;
  /** False on the Dictionary_Sheet: taps above it reach the page (18.4). */
  readonly closeOnOutsideTap?: boolean;
  /** The sheet's first element, focused on open (18.5). */
  readonly initialFocusRef?: FocusRef;
  /** The control that opened the sheet, focused again after it closes (18.6). */
  readonly returnFocusRef?: FocusRef;
  /** The screen's first element, used when `returnFocusRef` is unset or no longer shown (18.6). */
  readonly fallbackFocusRef?: FocusRef;
  readonly children: ReactNode;
  readonly testID?: string;
}

export const BottomSheet = memo(function BottomSheet({
  open,
  onClose,
  accessibilityLabel,
  kind = 'options',
  closeOnOutsideTap = true,
  initialFocusRef,
  returnFocusRef,
  fallbackFocusRef,
  children,
  testID,
}: BottomSheetProps) {
  const tokens = useTokens();
  const calm = useMotionPolicy();
  const focused = useScreenFocused();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight(calm);
  const { visible, slide, onLayout } = useSheetMotion(open, calm);
  const field = useFieldReveal(calm);
  const sheetRef = useRef<HostInstance>(null);
  const { reveal } = field;

  useSheetEntry(open && focused, onClose);
  useSheetFocus({ open, visible, screenFocused: focused, sheetRef, initialFocusRef, returnFocusRef, fallbackFocusRef });

  useEffect(() => {
    if (keyboard > 0) reveal();
  }, [keyboard, reveal]);

  const look = useMemo(() => {
    const s = tokens.size;
    const c = tokens.colour;
    const innerRadius = s.sheetBorderTopLeftRadius - s.wellBorderWidth;
    return {
      sheet: {
        backgroundColor: c.wellBackground,
        borderColor: c.wellBorderColor,
        borderTopWidth: s.wellBorderWidth,
        borderLeftWidth: s.wellBorderWidth,
        borderRightWidth: s.wellBorderWidth,
        borderBottomWidth: s.sheetBorderBottomWidth,
        borderTopLeftRadius: s.sheetBorderTopLeftRadius,
        borderTopRightRadius: s.sheetBorderTopRightRadius,
        borderBottomRightRadius: s.sheetBorderBottomRightRadius,
        borderBottomLeftRadius: s.sheetBorderBottomLeftRadius,
        boxShadow: tokens.shadow.sheet,
      },
      // The scroll box clips inside the border, so content scrolls under the rounded top corners.
      scroll: { borderTopLeftRadius: innerRadius, borderTopRightRadius: innerRadius },
      handle: {
        width: s.sheetBeforeWidth,
        height: s.sheetBeforeHeight,
        borderRadius: s.sheetBeforeBorderRadius,
        marginTop: s.sheetBeforeMarginTop,
        marginBottom: s.sheetBeforeMarginBottom,
        backgroundColor: c.sheetBeforeBackground,
        boxShadow: tokens.shadow.sheetBefore,
      },
      padTop: s.sheetPaddingTop,
      padSides: s.sheetPaddingHorizontal,
      padBottom: kind === 'options' ? s.optsSheetPaddingBottom : s.sheetPaddingBottom,
    };
  }, [tokens, kind]);

  // The bottom padding counts from the top of the bottom safe-area inset, or from the keyboard top.
  const padding = {
    paddingTop: look.padTop,
    paddingHorizontal: look.padSides,
    paddingBottom: look.padBottom + (keyboard > 0 ? 0 : insets.bottom),
  };

  // drawn in the screen's sheet layer, over its content and Tab_Bar, wherever it is declared
  return useSheetLayer(
    <View
      ref={sheetRef}
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      accessibilityViewIsModal={visible}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
      onAccessibilityEscape={kind === 'options' ? onClose : undefined}
      pointerEvents={visible ? 'box-none' : 'none'}
      style={[StyleSheet.absoluteFill, styles.layer, !visible && styles.hidden]}
    >
      {open && closeOnOutsideTap ? (
        <Pressable
          testID={testID === undefined ? undefined : `${testID}-outside`}
          accessible={false}
          importantForAccessibility="no"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <View pointerEvents="box-none" style={[styles.frame, { paddingBottom: visible ? keyboard : 0 }]}>
        <AnimatedShadowView onLayout={onLayout} style={[styles.sheet, look.sheet, slide]}>
          <ScrollView
            ref={field.scrollRef}
            onScroll={field.onScroll}
            onLayout={field.onLayout}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={[styles.scroll, look.scroll]}
            contentContainerStyle={padding}
          >
            <ShadowView accessible={false} importantForAccessibility="no" style={[styles.handle, look.handle]} />
            {children}
          </ScrollView>
        </AnimatedShadowView>
      </View>
    </View>,
  );
});

const styles = StyleSheet.create({
  layer: { zIndex: SHEET_Z },
  // `visibility: hidden` once the closing slide has ended.
  hidden: { opacity: 0 },
  // `inset: auto 0 0 0`, with the top held 36 pt below the screen top (`max-height: calc(100% - 36px)`).
  frame: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, justifyContent: 'flex-end', paddingTop: TOP_GAP },
  sheet: { flexShrink: 1 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  // `.sheet::before { display: block; margin: 0 auto 14px }`
  handle: { alignSelf: 'center' },
});
