/**
 * The Leaderboard (UI review, under Compete beside Races): every reader ranked by the XP they earned this
 * week, one league with no tiers. The lead says when the week ends and what earns XP; the list shows the
 * top ten, the readers around the User and friends, with "···" where ranks are skipped (49.5); the count
 * of readers ranked closes it. When a week has just closed, its result comes first as a card with "Got it".
 */
import { memo, useMemo } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/controls';
import { QuerySection } from '@/components/QuerySection';
import { useCopy } from '@/copy';
import type { League } from '@/domain';
import { ordinal } from '@/engines/format';
import { leagueLines, weekdayAndTime } from '@/engines/raceViews';
import { useDismissWeekResultMutation, useLeague } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { LeagueList } from './LeagueList';
import { Well } from './Panels';

/** About the lead and fourteen league rows. */
const PLACEHOLDER_HEIGHT = 760;

export const Leaderboard = memo(function Leaderboard() {
  const league = useLeague();
  return (
    <QuerySection query={league} placeholderHeight={PLACEHOLDER_HEIGHT}>
      {(data) => <Board league={data} />}
    </QuerySection>
  );
});

function Board({ league }: { readonly league: League }) {
  const t = useCopy();
  const s = useTokens().size;
  const dismiss = useDismissWeekResultMutation();
  // a server from before the global ranking sends no size: its rows are the whole list
  const size = (league.size as number | undefined) ?? league.rows.length;
  const lines = useMemo(() => leagueLines(league.rows, size), [league.rows, size]);
  const ends = weekdayAndTime(league.weekEndsAt);
  return (
    <View testID="league-board">
      {league.lastWeek !== undefined ? (
        <Well style={{ marginBottom: s.blockMarginTop }} testID="race-week-result">
          <ThemedText textStyle="eventH3" colour="wellColor" accessibilityRole="header">
            {t('races.weekOver')}
          </ThemedText>
          <ThemedText textStyle="eventPD" colour="eventPDColor" style={{ marginTop: s.eventPDMarginTop }}>
            {t('races.weekPlace', { place: ordinal(league.lastWeek.rank), size: league.lastWeek.size })}
          </ThemedText>
          <Button
            variant="cream"
            label={t('races.weekGotIt')}
            onPress={() => dismiss.mutate()}
            style={{ marginTop: s.eventNextBtnMarginTop }}
            testID="race-week-gotit"
          />
        </Well>
      ) : null}
      <ThemedText textStyle="lead2" colour="lead2Color" style={{ marginBottom: s.lead2MarginBottom }} testID="league-lead">
        {t('league.lead', { day: ends.day, time: ends.time })}
      </ThemedText>
      <LeagueList lines={lines} testID="league-table" />
      <ThemedText textStyle="lead2" colour="lead2Color" style={{ marginTop: s.lead2MarginBottom }} testID="league-size">
        {size <= 1 ? t('league.sizeOne') : t('league.size', { n: size })}
      </ThemedText>
    </View>
  );
}
