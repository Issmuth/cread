/**
 * The ruled area of the borrow card, the finished card and the exchange slip (11.2), app.css:414-415.
 *
 *   .ruled{margin-top:10px;line-height:28px;background:repeating-linear-gradient(transparent 0 27px,
 *          rgba(60,90,130,.28) 27px 28px)}
 *   .ruled p{display:flex;gap:10px;align-items:center;min-height:28px}
 *   .xslip .ruled{margin-top:12px}
 *
 * The lines belong to the area, not to its entries: a 1 pt line along the bottom of every 28 pt row
 * of the area's measured height, behind the entries.
 */
import { memo, useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useTokens } from '@/theme/ThemeProvider';
import type { GradientToken } from '@/theme/types';

import { cssLength, ruledLineTops } from './cssShapes';

/** The ink and row of `repeating-linear-gradient(transparent 0 27px, ink 27px 28px)`. */
export function ruledInk(token: GradientToken): { colour: string; row: number } | null {
  for (const layer of token) {
    if (layer.kind !== 'linear') continue;
    const ink = layer.stops.find((s) => s.colour !== 'transparent');
    const end = ink?.positions[ink.positions.length - 1];
    if (ink !== undefined && end !== undefined) return { colour: ink.colour, row: cssLength(end, 0) };
  }
  return null;
}

export interface RuledAreaProps {
  /** `.xslip .ruled`: 12 pt below the content above, in place of 10. */
  readonly slip?: boolean;
  readonly children?: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const RuledArea = memo(function RuledArea({ slip = false, children, style, testID }: RuledAreaProps) {
  const { size, gradient } = useTokens();
  const [height, setHeight] = useState(0);
  const ink = ruledInk(gradient.ruled);
  const row = ink?.row ?? size.ruledLineHeight;
  const onLayout = (e: LayoutChangeEvent) => setHeight(e.nativeEvent.layout.height);
  return (
    <View style={[{ marginTop: slip ? size.xslipRuledMarginTop : size.ruledMarginTop }, style]} onLayout={onLayout} testID={testID}>
      {ink !== null &&
        ruledLineTops(height, row).map((top) => (
          <View
            key={top}
            {...HIDDEN_FROM_SCREEN_READERS}
            pointerEvents="none"
            testID="ruled-line"
            style={[styles.line, { top, backgroundColor: ink.colour }]}
          />
        ))}
      {children}
    </View>
  );
});

/** One ruled entry (`.ruled p`): at least one 28 pt row, content centred in it, 10 pt gaps. */
export const RuledRow = memo(function RuledRow({ children, style }: { readonly children?: ReactNode; readonly style?: StyleProp<ViewStyle> }) {
  const { size } = useTokens();
  return <View style={[styles.row, { gap: size.ruledPGap, minHeight: size.ruledPMinHeight }, style]}>{children}</View>;
});

const styles = StyleSheet.create({
  line: { position: 'absolute', left: 0, right: 0, height: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
});
