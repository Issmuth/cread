/**
 * `StepBar`: `.ob-top` (app.css:803-806, 646) on the sign-up steps: the back control in a 44 pt
 * column, the step bar (10 pt, filled to the step) and the step count ("1/6") in a 44 pt column.
 * The bar is one image to screen readers labelled "Step {i} of 6" (72.3). `editing` (a step opened
 * again from Settings) hides the bar and the count but keeps their space.
 */
import { memo, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { backgroundStyle } from './background';

/** The Prototype's fill widths: 17%, 33%, 50%, 67%, 83%, 100% for steps 1 to 6 of 6. */
export function stepFill(step: number, total: number): `${number}%` {
  return `${Math.round((100 * step) / total)}%`;
}

export interface StepBarProps {
  readonly step: number;
  readonly total: number;
  /** "Step {i} of 6" from the Copy_Table. */
  readonly accessibilityLabel: string;
  /** The back `IconButton` (variant `pb`). */
  readonly back?: ReactNode;
  readonly editing?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const StepBar = memo(function StepBar({
  step,
  total,
  accessibilityLabel,
  back,
  editing = false,
  style,
  testID,
}: StepBarProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const column = { width: s.obTopMinHeight };
  const hidden = editing ? styles.hidden : null;
  const count = `${step}/${total}`;
  return (
    <View
      testID={testID}
      style={[
        styles.top,
        {
          gap: s.obTopGap,
          minHeight: s.obTopMinHeight,
          marginTop: s.obTopMarginTop,
          marginBottom: s.obTopMarginBottom,
          marginHorizontal: s.obTopMarginHorizontal,
        },
        style,
      ]}
    >
      <View style={column}>{back}</View>
      <View
        accessible={!editing}
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
        accessibilityElementsHidden={editing}
        importantForAccessibility={editing ? 'no-hide-descendants' : 'auto'}
        style={[
          styles.bar,
          {
            height: s.obTopBarHeight,
            borderRadius: s.obTopBarBorderRadius,
            boxShadow: tokens.shadow.obTopBar,
          },
          backgroundStyle(tokens.gradient.obTopBar),
          hidden,
        ]}
      >
        <View
          style={[
            styles.fill,
            { width: stepFill(step, total), borderRadius: s.barIBorderRadius },
            backgroundStyle(tokens.gradient.obTopBarI),
          ]}
        />
      </View>
      <View
        style={[column, hidden]}
        importantForAccessibility={editing ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={editing}
      >
        <ThemedText textStyle="stepn" colour="stepnColor" style={styles.count}>
          {count}
        </ThemedText>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  // display: grid; grid-template-columns: 44px 1fr 44px; align-items: center
  top: { flexDirection: 'row', alignItems: 'center' },
  // .bar { overflow: hidden }
  bar: { flex: 1, overflow: 'hidden' },
  // .bar i { display: block; height: 100% }
  fill: { height: '100%' },
  count: { textAlign: 'center' },
  // visibility: hidden
  hidden: { opacity: 0 },
});
