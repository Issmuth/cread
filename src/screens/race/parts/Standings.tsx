/**
 * `.stand` (index.html:863-868, 941-946; app.css:256-265, 1058): one row per race reader, laid out as
 * `grid-template-columns: 18px 32px 1fr auto 44px`: the rank, the avatar, the name ("You" in ember
 * for the User), "p. {page}" (the finish date, "31 Mar", for a reader who finished) and the
 * checkpoints passed over met with the flag icon, or the lock icon in the `bad` colour while a
 * Checkpoint holds the reader (47.1, 49.1).
 */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/cards';
import { Icon } from '@/components/vector';
import { useCopy } from '@/copy';
import type { Race } from '@/domain';
import { dayMonthShort, type RaceStanding } from '@/engines/raceViews';
import { resolveFont } from '@/theme/fonts';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { useRacePicture } from './racePicture';

/** The fixed rank column of `.stand li`, 18 pt. */
const RANK_COLUMN = 18;
/** `.stand b { font-weight: 600 }`. */
const NAME_WEIGHT = 600;

export interface StandingsProps {
  readonly standings: readonly RaceStanding[];
  /** The Race_End_Screen's final standings show finish dates (49.1). */
  readonly final?: boolean;
  /** With Even start, the race whose distance the standings count race pages over (UI review). */
  readonly race?: Race;
}

export const Standings = memo(function Standings({ standings, final = false, race }: StandingsProps) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const picture = useRacePicture();
  const nameFont = resolveFont(tokens.text.standLi.family, NAME_WEIGHT);
  return (
    <View style={{ marginTop: s.standMarginTop }} testID="race-standings">
      {standings.map(({ rank, entry, you }, i) => {
        const name = you ? t('races.you') : entry.reader.name;
        const finished = final && entry.finishedOn !== undefined ? entry.finishedOn : undefined;
        // with Even start, race pages over the distance ("212 of 430"); else the page (UI review)
        const even = race !== undefined && race.rules.evenStart && race.distance !== undefined;
        const pagesRun = Math.max(0, entry.racePosition - (entry.startPage ?? 0));
        const where =
          finished !== undefined
            ? dayMonthShort(finished)
            : even
              ? t('races.racePages', { n: pagesRun, d: race.distance ?? 0 })
              : t('races.page', { page: entry.racePosition });
        const whereSaid =
          finished !== undefined ? t('races.finishedLabel', { date: where }) : t('races.pageLabel', { page: entry.racePosition });
        const held = entry.heldAt !== undefined;
        const counts = { rank, name, where: whereSaid, passed: entry.checkpointsPassed, met: entry.checkpointsMet };
        return (
          <View
            key={entry.reader.id}
            accessible
            accessibilityLabel={held ? t('races.standHeldLabel', counts) : t('races.standLabel', counts)}
            testID={you ? 'stand-you' : 'stand-row'}
            style={[
              styles.row,
              { gap: s.standLiGap, minHeight: s.standLiMinHeight },
              i > 0 && { borderTopWidth: s.standLiNextLiBorderTopWidth, borderTopColor: tokens.colour.standLiNextLiBorderTopColor },
            ]}
          >
            <ThemedText textStyle="standRk" colour="standRkColor" style={{ width: RANK_COLUMN }}>
              {rank}
            </ThemedText>
            <Avatar picture={picture(entry.reader.avatar)} size={s.standAvWidth} textStyle="standAv" />
            <ThemedText
              textStyle="standLi"
              colour={you ? 'standYouBColor' : 'wellColor'}
              numberOfLines={1}
              style={[styles.name, { fontFamily: nameFont }]}
            >
              {name}
            </ThemedText>
            {/* the place and the checkpoints in words, stacked so "5 of 7 passed" fits (UI review) */}
            <View style={styles.figures}>
              <ThemedText textStyle="standPg" colour="wellColor" numberOfLines={1}>
                {where}
              </ThemedText>
              <View style={[styles.checkpoints, { gap: s.standCGap }]}>
                <Icon
                  name={held ? 'lock-simple' : 'flag-checkered'}
                  size={tokens.text.standC.fontSize}
                  colour={held ? 'standHeldColor' : 'standCColor'}
                />
                <ThemedText textStyle="standC" colour={held ? 'standHeldColor' : 'standCColor'} numberOfLines={1}>
                  {t('races.checkpoints', { passed: entry.checkpointsPassed, met: entry.checkpointsMet })}
                </ThemedText>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  // display: grid; align-items: center
  row: { flexDirection: 'row', alignItems: 'center' },
  // the 1fr column; white-space: nowrap; text-overflow: ellipsis
  name: { flex: 1, minWidth: 0 },
  // .stand .c { display: flex; align-items: center; justify-content: flex-end }
  checkpoints: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' },
  figures: { alignItems: 'flex-end', flexShrink: 0 },
});
