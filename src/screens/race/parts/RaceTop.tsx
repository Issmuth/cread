/**
 * `.race-top` (index.html:851-855, 936-940; app.css:251-254, 1059): the race book's 44 × 68 pt cover,
 * its title over "{n} readers · ends {day}" (or "ended {date}"), and the User's place chip.
 */
import { memo } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { ShadowView } from '@/components/controls/InsetShadow';
import type { CoverRef } from '@/domain';
import { ordinal } from '@/engines/format';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { coverSource } from '../../library/parts/covers';

/** `<img class="cover" width="44" height="68">` (index.html:852). */
export const RACE_COVER = { width: 44, height: 68 } as const;

export interface RaceTopProps {
  readonly title: string;
  readonly cover: CoverRef | undefined;
  readonly line: string;
  /** The User's place, drawn as the `.chip` ("2nd"); none while the User is not racing. */
  readonly place: number | null;
}

export const RaceTop = memo(function RaceTop({ title, cover, line, place }: RaceTopProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const source = coverSource(cover);
  return (
    <View style={[styles.top, { gap: s.raceTopGap }]}>
      {source !== undefined ? (
        <Image
          source={source}
          accessible={false}
          resizeMode="cover"
          style={[RACE_COVER, { borderRadius: s.coverBorderRadius, boxShadow: [...tokens.shadow.cover] }]}
        />
      ) : null}
      <View style={styles.text}>
        <ThemedText textStyle="raceTopH3" colour="wellColor" accessibilityRole="header">
          {title}
        </ThemedText>
        <ThemedText textStyle="raceTopP" colour="raceTopPColor" style={{ marginTop: s.raceTopPMarginTop }}>
          {line}
        </ThemedText>
      </View>
      {place !== null ? (
        <ShadowView
          style={[
            styles.chip,
            {
              paddingVertical: s.chipPaddingVertical,
              paddingHorizontal: s.chipPaddingHorizontal,
              borderRadius: s.chipBorderRadius,
              backgroundColor: tokens.colour.chipBackground,
              boxShadow: [...tokens.shadow.chip],
            },
          ]}
        >
          <ThemedText textStyle="chip" colour="chipColor" testID="race-place">
            {ordinal(place)}
          </ThemedText>
        </ShadowView>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  // .race-top { display: flex; align-items: center }
  top: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
  // .chip { margin-left: auto; align-self: flex-start }
  chip: { alignSelf: 'flex-start' },
});
