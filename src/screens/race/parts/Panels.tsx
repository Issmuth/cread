/**
 * The two panels of the Races group (app.css:45-48, 1081):
 * - `Well`: `.well`, the coal well with its 6 pt rim, cream text and sunken shadow;
 * - `Press`: `.press`, the panel pressed into the paper (`.press.rows` and `.press.league` padding).
 */
import { memo, type ReactNode } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';

import { ShadowView } from '@/components/controls/InsetShadow';
import { useTokens } from '@/theme/ThemeProvider';

interface PanelProps {
  readonly children: ReactNode;
  readonly accessibilityLabel?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const Well = memo(function Well({ children, accessibilityLabel, style, testID }: PanelProps) {
  const { size, colour, shadow } = useTokens();
  return (
    <ShadowView
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      style={[
        {
          backgroundColor: colour.wellBackground,
          borderColor: colour.wellBorderColor,
          borderWidth: size.wellBorderWidth,
          borderRadius: size.wellBorderRadius,
          padding: size.wellPadding,
          boxShadow: shadow.well,
        },
        style,
      ]}
    >
      {children}
    </ShadowView>
  );
});

/** `.press`; `rows` is `.press.rows` (2 pt by 14 pt), otherwise `.press` (6 pt by 14 pt). */
export const Press = memo(function Press({ children, rows = false, accessibilityLabel, style, testID }: PanelProps & { readonly rows?: boolean }) {
  const { size, colour, shadow } = useTokens();
  return (
    <ShadowView
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      style={[
        {
          borderRadius: size.pressBorderRadius,
          paddingVertical: rows ? size.pressRowsPaddingVertical : size.pressPaddingVertical,
          paddingHorizontal: rows ? size.pressRowsPaddingHorizontal : size.pressPaddingHorizontal,
          backgroundColor: colour.pressBackground,
          boxShadow: shadow.press,
        },
        style,
      ]}
    >
      {children}
    </ShadowView>
  );
});
