/**
 * `.well.race-card` (index.html:850-870, 935-947): the race top, the Track (on the Races_Screen) and
 * the standings, with the gating rule under them on the Races_Screen (47.1, 49.1).
 *
 * The Track's fill reaches the User's Race_Position / P, each reader's pin is centred at their
 * Race_Position / P and each Checkpoint marker at its page / P (27.11, 47.1).
 */
import { memo, useMemo } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Track, type TrackPinSpec } from '@/components/cards';
import { ShadowView } from '@/components/controls/InsetShadow';
import { Icon } from '@/components/vector';
import { useCopy } from '@/copy';
import { GuideTarget } from '@/guide/GuideTarget';
import type { CatalogueBook, Race, RaceReader } from '@/domain';
import { ordinal } from '@/engines/format';
import { isUser, placeOf, raceStandings, trackMarkers, trackShare } from '@/engines/raceViews';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { Well } from './Panels';
import { useRacePicture } from './racePicture';
import { RaceTop } from './RaceTop';
import { Standings } from './Standings';

export interface RaceWellProps {
  readonly race: Race;
  readonly book: CatalogueBook | undefined;
  /** The line under the title ("4 readers · ends Sunday"). */
  readonly line: string;
  /** The Race_End_Screen's final result: no Track or rule, finish dates in the standings. */
  readonly final?: boolean;
  readonly accessibilityLabel: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
  /** Marks the Track for the Guide's tip on it (`race.track`). */
  readonly trackTarget?: boolean;
}

export const RaceWell = memo(function RaceWell({ race, book, line, final = false, accessibilityLabel, style, testID, trackTarget = false }: RaceWellProps) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const picture = useRacePicture();
  const standings = useMemo(() => raceStandings(race), [race]);
  const place = placeOf(standings);
  const pages = book?.pages ?? 0;
  const me = standings.find((r) => r.you)?.entry;
  // positions in race pages over the distance (UI review): with Even start, from each racer's start
  const distance = race.distance ?? pages;
  const racePages = (r: RaceReader) => (race.rules.evenStart ? Math.max(0, r.racePosition - (r.startPage ?? 0)) : r.racePosition);
  const leader = standings[0]?.entry;
  const pins: TrackPinSpec[] = [
    ...race.readers.map((r) => ({
      key: r.reader.id,
      at: trackShare(racePages(r), distance),
      me: isUser(r),
      picture: picture(r.reader.avatar),
    })),
    // Ghost pace: where the leader was after as many days as the User has raced
    ...(race.ghost !== undefined && leader !== undefined
      ? [{ key: 'ghost', at: trackShare(race.ghost, distance), ghost: true, picture: picture(leader.reader.avatar) }]
      : []),
  ];

  return (
    <Well accessibilityLabel={accessibilityLabel} style={style} testID={testID}>
      <RaceTop title={book?.title ?? ''} cover={book?.cover} line={line} place={place} />
      {!final ? (
        <GuideTarget id="track" active={trackTarget} style={{ marginTop: s.raceCardTrackMarginTop }}>
          <Track
            setting="well"
            fillPct={trackShare(me === undefined ? 0 : racePages(me), distance)}
            pins={pins}
            // only the Checkpoints someone still has ahead, at most ten (UI review)
            checkpoints={trackMarkers(race, { pages }).map((page) => trackShare(page, pages))}
            accessibilityLabel={t('races.trackLabel', {
              place: place === null ? '' : ordinal(place),
              n: race.readers.length,
              page: me?.racePosition ?? 0,
              pages,
            })}
            testID="race-track"
          />
        </GuideTarget>
      ) : null}
      <Standings standings={standings} final={final} race={race} />
      {!final ? (
        <ShadowView
          style={[
            styles.rule,
            {
              gap: s.ruleGap,
              marginTop: s.ruleMarginTop,
              padding: s.rulePadding,
              borderRadius: s.ruleBorderRadius,
              backgroundColor: tokens.colour.ruleBackground,
              boxShadow: [...tokens.shadow.rule],
            },
          ]}
        >
          <Icon name="lock-simple" size={s.ruleIconFontSize} colour="ruleIconColor" style={{ marginTop: s.ruleIconMarginTop }} />
          <ThemedText textStyle="rule" colour="ruleColor" style={styles.ruleText}>
            {t('races.rule')}
          </ThemedText>
        </ShadowView>
      ) : null}
    </Well>
  );
});

const styles = StyleSheet.create({
  // .rule { display: flex; align-items: flex-start }
  rule: { flexDirection: 'row', alignItems: 'flex-start' },
  ruleText: { flex: 1 },
});
