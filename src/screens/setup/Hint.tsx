/**
 * `.hint` (app.css:855): the line under a setup step's options or face picker, 16 pt below them at
 * 14 / 20.3 pt in `ink-2`. A hint the Prototype marks `aria-live="polite"` (the goal hint) passes
 * `live`: a change of its text is announced to screen readers (9.6, 72.5), through the polite live
 * region on Android and an announcement on iOS, which has no live regions.
 */
import { memo, useEffect, useRef, type ReactNode } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

export interface HintProps {
  readonly children: ReactNode;
  readonly live?: boolean;
  readonly testID?: string;
}

/** Announces `text` on iOS each time it changes after the first render. */
export function useIosAnnounce(text: string | undefined, on: boolean): void {
  const last = useRef(text);
  useEffect(() => {
    if (last.current === text) return;
    last.current = text;
    if (on && text !== undefined && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(text);
  }, [text, on]);
}

export const Hint = memo(function Hint({ children, live = false, testID }: HintProps) {
  const tokens = useTokens();
  useIosAnnounce(typeof children === 'string' ? children : undefined, live);
  return (
    <ThemedText
      testID={testID}
      textStyle="hint"
      colour="hintColor"
      accessibilityLiveRegion={live ? 'polite' : 'none'}
      style={{ marginTop: tokens.size.hintMarginTop }}
    >
      {children}
    </ThemedText>
  );
});
