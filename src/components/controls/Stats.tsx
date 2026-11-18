/**
 * `Stats` / `Stat`: `.stats` and `.stat` (app.css:391-396, 1060, 1071), a two-column grid of pressed-in
 * tiles, each a large value (`b`) over its label (`span`). `dark` is the `.dark .stat` look inside a
 * coal well (cream value, cream-2 label).
 */
import { memo } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { ShadowView } from './InsetShadow';

export interface StatItem {
  readonly value: string;
  readonly label: string;
  /** `a.stat`: the cell is a link (the Profile_Screen's Friends, 61.1). */
  readonly onPress?: () => void;
  readonly testID?: string;
}

export const Stat = memo(function Stat({ value, label, onPress, testID, dark = false }: StatItem & { readonly dark?: boolean }) {
  const tokens = useTokens();
  const s = tokens.size;
  const cell = (
    <ShadowView
      accessible={onPress === undefined}
      accessibilityLabel={`${value} ${label}`}
      testID={onPress === undefined ? testID : undefined}
      style={[
        styles.stat,
        {
          paddingVertical: s.statPaddingVertical,
          paddingHorizontal: s.statPaddingHorizontal,
          borderRadius: s.statBorderRadius,
          backgroundColor: dark ? tokens.colour.darkStatBackground : tokens.colour.statBackground,
          boxShadow: dark ? tokens.shadow.darkStat : tokens.shadow.stat,
        },
      ]}
    >
      <ThemedText textStyle="statB" colour={dark ? 'cream' : 'ink'}>
        {value}
      </ThemedText>
      <ThemedText textStyle="statSpan" colour={dark ? 'darkStatSpanColor' : 'statSpanColor'}>
        {label}
      </ThemedText>
    </ShadowView>
  );
  if (onPress === undefined) return cell;
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${value} ${label}`} onPress={onPress} testID={testID}>
      {cell}
    </Pressable>
  );
});

export interface StatsProps {
  readonly items: readonly StatItem[];
  readonly dark?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

/** `grid-template-columns: 1fr 1fr`: the items in rows of two equal columns. */
function pairs<T>(items: readonly T[]): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return rows;
}

export const Stats = memo(function Stats({ items, dark = false, style, testID }: StatsProps) {
  const tokens = useTokens();
  const gap = tokens.size.statsGap;
  return (
    <View testID={testID} style={[{ gap, marginTop: tokens.size.statsMarginTop }, style]}>
      {pairs(items).map((row, r) => (
        <View key={r} style={[styles.row, { gap }]}>
          {row.map((item, i) => (
            <View key={i} style={styles.cell}>
              <Stat value={item.value} label={item.label} onPress={item.onPress} testID={item.testID} dark={dark} />
            </View>
          ))}
          {row.length === 1 ? <View style={styles.cell} /> : null}
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch' },
  cell: { flex: 1, flexBasis: 0 },
  stat: { flexGrow: 1 },
});
