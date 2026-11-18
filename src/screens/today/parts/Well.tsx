/**
 * The two panels of the Today group's screens, app.css:46-49, 383:
 *
 *   .well{background:var(--well);border:6px solid var(--coal-rim);border-radius:30px;padding:14px;color:var(--cream);
 *         box-shadow:inset 0 7px 12px rgba(0,0,0,.6),...}
 *   .press{border-radius:22px;padding:6px 14px;background:rgba(var(--pf-rgb),.09);box-shadow:var(--press)}
 *   .press.rows{padding:2px 14px}
 *   .block{margin-top:26px}
 *
 * `block` adds the `.block` space above. Icons in a well take the well's `cream`.
 */
import { memo, type ReactNode } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';

import { ShadowView } from '@/components/controls/InsetShadow';
import { IconStyleProvider } from '@/components/vector';
import { useTokens } from '@/theme/ThemeProvider';

interface PanelProps {
  /** `.block`: 26 pt above. */
  readonly block?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly accessibilityLabel?: string;
  readonly children?: ReactNode;
  readonly testID?: string;
}

export const Well = memo(function Well({ block = false, style, accessibilityLabel, children, testID }: PanelProps) {
  const { size: s, colour, shadow } = useTokens();
  return (
    <ShadowView
      testID={testID}
      accessible={accessibilityLabel !== undefined ? true : undefined}
      accessibilityLabel={accessibilityLabel}
      style={[
        {
          padding: s.wellPadding,
          borderWidth: s.wellBorderWidth,
          borderRadius: s.wellBorderRadius,
          borderColor: colour.wellBorderColor,
          backgroundColor: colour.wellBackground,
          boxShadow: [...shadow.well],
        },
        block && { marginTop: s.blockMarginTop },
        style,
      ]}
    >
      <IconStyleProvider colour="wellColor">{children}</IconStyleProvider>
    </ShadowView>
  );
});

export const Press = memo(function Press({
  rows = false,
  style,
  children,
  testID,
}: Omit<PanelProps, 'block' | 'accessibilityLabel'> & { readonly rows?: boolean }) {
  const { size: s, colour, shadow } = useTokens();
  return (
    <ShadowView
      testID={testID}
      style={[
        {
          paddingVertical: rows ? s.pressRowsPaddingVertical : s.pressPaddingVertical,
          paddingHorizontal: rows ? s.pressRowsPaddingHorizontal : s.pressPaddingHorizontal,
          borderRadius: s.pressBorderRadius,
          backgroundColor: colour.pressBackground,
          boxShadow: [...shadow.press],
        },
        style,
      ]}
    >
      {children}
    </ShadowView>
  );
});
