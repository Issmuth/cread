/**
 * `.seals` (app.css:430-431): Wax_Seals four to a row, each over its name, as the Friend_Screen and
 * Profile_Screen show a reader's seals (55.1, 61.1). Names come from the Copy_Table by seal id.
 *
 *   .seals{display:grid;grid-template-columns:repeat(4,1fr);gap:16px 6px}
 *   .seals div{display:grid;justify-items:center;gap:7px;text-align:center;font-size:11.5px;font-weight:600}
 */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { WaxSeal } from '@/components/cards';
import { sealNameKey, useCopy } from '@/copy';
import type { SealBadge } from '@/domain';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

/** `repeat(4,1fr)`. */
const COLUMNS = 4;

export interface SealGridProps {
  readonly seals: readonly SealBadge[];
  readonly testID?: string;
}

export const SealGrid = memo(function SealGrid({ seals, testID }: SealGridProps) {
  const t = useCopy();
  const s = useTokens().size;
  const rows: SealBadge[][] = [];
  for (let i = 0; i < seals.length; i += COLUMNS) rows.push(seals.slice(i, i + COLUMNS));
  return (
    <View style={{ gap: s.sealsRowGap }} testID={testID}>
      {rows.map((row, r) => (
        <View key={r} style={[styles.row, { gap: s.sealsColumnGap }]}>
          {Array.from({ length: COLUMNS }, (_, c) => {
            const seal = row[c];
            if (seal === undefined) return <View key={c} style={styles.cell} />;
            const key = sealNameKey(seal.id);
            const name = key === undefined ? '' : t(key);
            return (
              <View key={seal.id} accessible accessibilityLabel={name} style={[styles.cell, { gap: s.sealsDivGap }]} testID={`seal-${seal.id}`}>
                <WaxSeal emblem={seal.emblem} tone={seal.tone} pressed={seal.pressed} position={r * COLUMNS + c} />
                <ThemedText textStyle="sealsDiv" colour="sealsDivColor" style={styles.name} android_hyphenationFrequency="full">
                  {name}
                </ThemedText>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center' },
  // as wide as the cell: a label sized to its text can wrap on Android and lose its second line; a
  // name wider than the cell at a large text size breaks with a hyphen ("Rus-sian")
  name: { alignSelf: 'stretch', textAlign: 'center' },
});
