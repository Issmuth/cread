/**
 * The Races_Screen's league block (index.html:884-890, Requirement 47.5): "{league} League" with
 * "See all {n} readers" (to the League_Screen) and the User's row between the rows directly above
 * and below it.
 */
import { memo, useMemo } from 'react';
import { View } from 'react-native';

import { BlockHead } from '@/components/controls';
import { QuerySection } from '@/components/QuerySection';
import { useCopy } from '@/copy';
import { leagueNeighbourRows, type LeagueLine } from '@/engines/raceViews';
import { useOpen } from '@/navigation';
import { useLeague } from '@/query';
import { useTokens } from '@/theme/ThemeProvider';

import { LeagueList } from './LeagueList';

/** About three 50 pt league rows. */
const PLACEHOLDER_HEIGHT = 162;

export const LeagueBlock = memo(function LeagueBlock() {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const league = useLeague();
  const lines = useMemo<LeagueLine[]>(
    () => leagueNeighbourRows(league.data?.rows ?? []).map((row) => ({ kind: 'row', row })),
    [league.data],
  );
  return (
    <View style={{ marginTop: s.blockMarginTop }} testID="race-league">
      <QuerySection query={league} placeholderHeight={PLACEHOLDER_HEIGHT}>
        {(data) => (
          <>
            <BlockHead
              title={t('races.leagueTitle', { league: t(`races.league.${data.name}`) })}
              action={{ label: t('races.leagueSeeAll', { n: data.rows.length }), onPress: () => open('league') }}
            />
            <LeagueList lines={lines} />
          </>
        )}
      </QuerySection>
    </View>
  );
});
