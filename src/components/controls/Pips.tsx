/**
 * `Pips`: `.pips` (app.css:897-900), a row of diamond pips, the first `filled` in gold, with the count
 * line at the end ("2 of 5 lines found"). One image to screen readers, labelled with that line (72.3).
 */
import { memo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { ShadowView } from './InsetShadow';

export interface PipsProps {
  readonly count: number;
  readonly filled: number;
  /** The visible line and the image label, e.g. "2 of 5 lines found". */
  readonly label: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const Pips = memo(function Pips({ count, filled, label, style, testID }: PipsProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const pip = { width: s.pipsIWidth, height: s.pipsIHeight, transform: [{ rotate: `${s.pipsIRotate}deg` }] };
  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={[styles.pips, { gap: s.pipsGap, marginBottom: s.pipsMarginBottom }, style]}
    >
      {Array.from({ length: count }, (_, i) => (
        <ShadowView
          key={i}
          style={[
            pip,
            i < filled
              ? { backgroundColor: tokens.colour.pipsIOnBackground, boxShadow: tokens.shadow.pipsIOn }
              : { backgroundColor: tokens.colour.pipsIBackground, boxShadow: tokens.shadow.pipsI },
          ]}
        />
      ))}
      <ThemedText textStyle="pips" colour="pipsColor" style={styles.label}>
        {label}
      </ThemedText>
    </View>
  );
});

const styles = StyleSheet.create({
  // display: flex; align-items: center
  pips: { flexDirection: 'row', alignItems: 'center' },
  // span { margin-left: auto }
  label: { marginLeft: 'auto' },
});
