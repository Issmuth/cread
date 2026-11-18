/**
 * `FloatingBar`: the shell shared by the Tab_Bar (`.tabs`) and the Swap_Chat_Screen's message
 * composer (`.composer`) (19.9).
 *
 * Both are `position: absolute; left: 12px; right: 12px; bottom: 14px; height: 66px; z-index: 7`
 * with `background: var(--well); border: 5px solid var(--coal-rim); border-radius: 28px` and the
 * same inset and outer shadows; they differ only in padding and gap (`.tabs` 0 8 / 4,
 * `.composer` 0 8 0 18 / 8). On a phone the bottom edge sits at the larger of 14 pt and the bottom
 * Safe_Area_Inset. Children are laid out in a centred row.
 */
import { memo } from 'react';
import { StyleSheet, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ShadowView } from '@/components/controls/InsetShadow';
import { useTokens } from '@/theme/ThemeProvider';

import { floatingBarPlacement, type FloatingBarKind } from './frameLayout';

/** `.tabs, .composer { z-index: 7 }`. */
export const FLOATING_BAR_Z = 7;

export interface FloatingBarProps extends ViewProps {
  readonly kind: FloatingBarKind;
}

/** The placement of a floating bar on this device (left, right, bottom, height in pt). */
export function useFloatingBarPlacement(kind: FloatingBarKind) {
  const tokens = useTokens();
  const insets = useSafeAreaInsets();
  return floatingBarPlacement(kind, tokens.size, insets.bottom);
}

export const FloatingBar = memo(function FloatingBar({ kind, style, children, ...rest }: FloatingBarProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const c = tokens.colour;
  const placement = useFloatingBarPlacement(kind);
  const look =
    kind === 'tabs'
      ? {
          backgroundColor: c.tabsBackground,
          borderColor: c.tabsBorderColor,
          borderWidth: s.tabsBorderWidth,
          borderRadius: s.tabsBorderRadius,
          boxShadow: tokens.shadow.tabs,
          paddingVertical: s.tabsPaddingVertical,
          paddingHorizontal: s.tabsPaddingHorizontal,
          gap: s.tabsGap,
          justifyContent: 'space-between' as const,
        }
      : {
          backgroundColor: c.composerBackground,
          borderColor: c.composerBorderColor,
          borderWidth: s.composerBorderWidth,
          borderRadius: s.composerBorderRadius,
          boxShadow: tokens.shadow.composer,
          paddingVertical: s.composerPaddingVertical,
          paddingLeft: s.composerPaddingLeft,
          paddingRight: s.composerPaddingRight,
          gap: s.composerGap,
        };
  return (
    <ShadowView {...rest} style={[styles.bar, placement, look, style]}>
      {children}
    </ShadowView>
  );
});

const styles = StyleSheet.create({
  // display: flex; align-items: center
  bar: { position: 'absolute', zIndex: FLOATING_BAR_Z, flexDirection: 'row', alignItems: 'center' },
});
