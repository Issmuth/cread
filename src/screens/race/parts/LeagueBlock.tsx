/**
 * The Races_Screen's league block (index.html:884-890, Requirement 47.5): "{league} League" with
 * "See all {n} readers" (to the League_Screen) and the User's row between the rows directly above
 * and below it. When a week has just closed, its result comes first as a card with "Got it" (UI review).
 */
import { memo, useMemo } from 'react';
import { View } from 'react-native';

import { BlockHead, Button } from '@/components/controls';
import { QuerySection } from '@/components/QuerySection';
import { useCopy } from '@/copy';
import { leagueNeighbourRows, type LeagueLine } from '@/engines/raceViews';
import { useOpen } from '@/navigation';
import { ordinal } from '@/engines/format';
import { useDismissWeekResultMutation, useLeague } from '@/query';
import { ThemedText } from '@/theme/ThemedText';

import { Well } from './Panels';
import { useTokens } from '@/theme/ThemeProvider';

import { LeagueList } from './LeagueList';

/** About three 50 pt league rows. */
const PLACEHOLDER_HEIGHT = 162;

export const LeagueBlock = memo(function LeagueBlock() {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const league = useLeague();
  const dismiss = useDismissWeekResultMutation();
  const lines = useMemo<LeagueLine[]>(
    () => leagueNeighbourRows(league.data?.rows ?? []).map((row) => ({ kind: 'row', row })),
    [league.data],
  );
  return (
    <View style={{ marginTop: s.blockMarginTop }} testID="race-league">
      <QuerySection query={league} placeholderHeight={PLACEHOLDER_HEIGHT}>
        {(data) => (
          <>
            {data.lastWeek !== undefined ? (
              <Well style={{ marginBottom: s.blockMarginTop }} testID="race-week-result">
                <ThemedText textStyle="eventH3" colour="wellColor" accessibilityRole="header">
                  {t('races.weekOver')}
                </ThemedText>
                <ThemedText textStyle="eventPD" colour="eventPDColor" style={{ marginTop: s.eventPDMarginTop }}>
                  {data.lastWeek.to === data.lastWeek.from
                    ? t('races.weekStay', { league: t(`races.league.${data.lastWeek.to}`), place: ordinal(data.lastWeek.rank) })
                    : t('races.weekMove', { league: t(`races.league.${data.lastWeek.to}`), place: ordinal(data.lastWeek.rank) })}
                </ThemedText>
                <Button variant="cream" label={t('races.weekGotIt')} onPress={() => dismiss.mutate()} style={{ marginTop: s.eventNextBtnMarginTop }} testID="race-week-gotit" />
              </Well>
            ) : null}
            <BlockHead
              title={t('races.leagueTitle', { league: t(`races.league.${data.name}`) })}
              action={{ label: data.rows.length === 1 ? t('races.leagueSeeOne') : t('races.leagueSeeAll', { n: data.rows.length }), onPress: () => open('league') }}
            />
            <LeagueList lines={lines} />
          </>
        )}
      </QuerySection>
    </View>
  );
});
