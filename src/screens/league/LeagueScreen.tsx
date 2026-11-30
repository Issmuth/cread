/**
 * League_Screen (32, `#league`, index.html:959-986, Requirement 49.4 to 49.7): the ladder Paper ›
 * Cloth › Leather › Gilt with the User's league in bold, the lead with the week's end and the 30
 * readers ranked by weekly XP, with the "···" rows and the move-up and drop lines.
 */
import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { ShadowView } from '@/components/controls/InsetShadow';
import { CreadScreen } from '@/components/frame';
import { RouteTabBar } from '@/components/navigation';
import { QuerySection } from '@/components/QuerySection';
import { Icon } from '@/components/vector';
import { useCopy } from '@/copy';
import { LEAGUE_LADDER, type League, type LeagueName } from '@/domain';
import { leagueLines, weekdayAndTime } from '@/engines/raceViews';
import { useLeague } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { Nav2 } from '../library/parts/Nav2';
import { LeagueList } from '../race/parts/LeagueList';

/** About the ladder, the lead and fourteen league rows. */
const PLACEHOLDER_HEIGHT = 760;

export function LeagueScreen() {
  const t = useCopy();
  const league = useLeague();
  const title = league.data !== undefined ? t('races.leagueTitle', { league: t(`races.league.${league.data.name}`) }) : '';
  return (
    <CreadScreen refreshable testID="screen-league" layout="tabs" spooky="league" bar={<RouteTabBar current="races" />}>
      <Nav2 screen="league" title={title} />
      <QuerySection query={league} placeholderHeight={PLACEHOLDER_HEIGHT}>
        {(data) => <LeagueTable league={data} />}
      </QuerySection>
    </CreadScreen>
  );
}

function LeagueTable({ league }: { readonly league: League }) {
  const t = useCopy();
  const s = useTokens().size;
  const lines = useMemo(() => leagueLines(league.rows, league.name), [league]);
  const ends = weekdayAndTime(league.weekEndsAt);
  return (
    <>
      <Ladder current={league.name} />
      <ThemedText textStyle="lead2" colour="lead2Color" style={{ marginBottom: s.lead2MarginBottom }} testID="league-lead">
        {t('league.lead', { day: ends.day, time: ends.time })}
      </ThemedText>
      <LeagueList lines={lines} testID="league-table" />
    </>
  );
}

/** `.ladder` (index.html:965, app.css:990-992): the four leagues with the User's in a coal plate. */
const Ladder = memo(function Ladder({ current }: { readonly current: LeagueName }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  return (
    <View
      accessible
      accessibilityLabel={t('league.ladderLabel', { league: t(`races.league.${current}`) })}
      style={[styles.ladder, { gap: s.ladderGap, marginBottom: s.ladderMarginBottom }]}
      testID="league-ladder"
    >
      {LEAGUE_LADDER.map((name, i) => (
        <View key={name} style={[styles.ladder, { gap: s.ladderGap }]}>
          {i > 0 ? <Icon name="caret-right" size={s.ladderIconFontSize} colour="ladderColor" /> : null}
          {name === current ? (
            <ShadowView
              style={{
                paddingVertical: s.ladderBPaddingVertical,
                paddingHorizontal: s.ladderBPaddingHorizontal,
                borderRadius: s.ladderBBorderRadius,
                backgroundColor: tokens.colour.ladderBBackground,
                boxShadow: [...tokens.shadow.ladderB],
              }}
            >
              <ThemedText textStyle="ladder" colour="ladderBColor">
                {t(`races.league.${name}`)}
              </ThemedText>
            </ShadowView>
          ) : (
            <ThemedText textStyle="ladder" colour="ladderColor">
              {t(`races.league.${name}`)}
            </ThemedText>
          )}
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  // .ladder { display: flex; align-items: center }
  ladder: { flexDirection: 'row', alignItems: 'center' },
});
