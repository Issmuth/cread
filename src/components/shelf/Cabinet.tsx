/**
 * `Cabinet`: the Library_Screen's card catalogue (`.drawers` in design/app.css) (13.10): a stained-wood
 * case (`--wood` over `#1d1714`) with 14 pt corners, 9 pt padding and its inset shadows, holding its
 * Drawers in 2 equal columns, rows 9 pt apart.
 */
import { Children, memo, useMemo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTokens } from '@/theme/ThemeProvider';
import type { GradientToken } from '@/theme/types';

import { Surface } from './Surface';

export interface CabinetProps {
  /** The `Drawer`s, in reading order. */
  readonly children: ReactNode;
  readonly testID?: string;
}

/** `grid-template-columns: 1fr 1fr`. */
const COLUMNS = 2;

export const Cabinet = memo(function Cabinet({ children, testID }: CabinetProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const background = useMemo<GradientToken>(() => [{ kind: 'colour', colour: tokens.colour.drawersBackground }], [tokens]);
  const items = Children.toArray(children);
  const rows: ReactNode[][] = [];
  for (let i = 0; i < items.length; i += COLUMNS) rows.push(items.slice(i, i + COLUMNS));
  const r = s.drawersBorderRadius;
  return (
    <Surface
      testID={testID}
      cached
      radii={{ tl: r, tr: r, br: r, bl: r }}
      background={background}
      texture="wood"
      shadow={tokens.shadow.drawers}
      contentStyle={{ padding: s.drawersPadding, gap: s.drawersGap }}
    >
      {rows.map((row, i) => (
        <View key={i} style={[styles.row, { gap: s.drawersGap }]}>
          {row}
          {row.length < COLUMNS ? <View style={styles.empty} /> : null}
        </View>
      ))}
    </Surface>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  empty: { flex: 1 },
});
