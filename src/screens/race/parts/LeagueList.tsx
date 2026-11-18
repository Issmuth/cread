/**
 * `.press.league` (index.html:886-888, 967-982; app.css:271-277, 993-996, 1058, 1074-1076): the league
 * rows laid out as `grid-template-columns: 22px 32px 1fr auto` (rank, or the crown for rank 1; avatar;
 * name, "You" for the User; "{xp} XP"), the User's row in `ember-ink`, the "···" rows where ranks are
 * skipped and the move-up and drop lines (49.5 to 49.7).
 */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/cards';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { Icon } from '@/components/vector';
import { useCopy } from '@/copy';
import type { LeagueRow } from '@/domain';
import type { LeagueLine } from '@/engines/raceViews';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { Press } from './Panels';
import { useRacePicture } from './racePicture';

/** The 22 pt rank column of `.league li`. */
const RANK_COLUMN = 22;

const LeagueRowView = memo(function LeagueRowView({ row }: { readonly row: LeagueRow }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const picture = useRacePicture();
  const ink = row.you ? 'leagueYouColor' : 'ink';
  const name = row.you ? t('races.you') : row.reader.name;
  return (
    <View
      accessible
      accessibilityLabel={t('races.leagueRowLabel', { rank: row.rank, name, xp: row.xp })}
      testID={row.you ? 'league-you' : `league-rank-${row.rank}`}
      style={[styles.row, { gap: s.leagueLiGap, minHeight: s.leagueLiMinHeight }]}
    >
      <View style={{ width: RANK_COLUMN }}>
        {row.rank === 1 ? (
          <Icon name="crown-simple" size={s.leagueRkIconFontSize} colour="leagueRkIconColor" testID="league-crown" />
        ) : (
          <ThemedText textStyle="leagueRk" colour="leagueRkColor">
            {row.rank}
          </ThemedText>
        )}
      </View>
      <Avatar picture={picture(row.reader.avatar)} size={s.leagueAvWidth} textStyle="leagueAv" />
      <ThemedText textStyle="leagueLi" colour={ink} numberOfLines={1} style={styles.name}>
        {name}
      </ThemedText>
      <ThemedText textStyle="leagueXp" colour={ink}>
        {t('races.xp', { xp: row.xp })}
      </ThemedText>
    </View>
  );
});

export interface LeagueListProps {
  readonly lines: readonly LeagueLine[];
  readonly testID?: string;
}

export const LeagueList = memo(function LeagueList({ lines, testID }: LeagueListProps) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const rule = { borderTopWidth: s.leagueLiNextLiBorderTopWidth, borderTopColor: tokens.colour.leagueLiNextLiBorderTopColor };
  return (
    <Press testID={testID}>
      {lines.map((line, i) => {
        const divider = i > 0 ? rule : null;
        if (line.kind === 'row') {
          return (
            <View key={`row-${line.row.rank}`} style={divider}>
              <LeagueRowView row={line.row} />
            </View>
          );
        }
        if (line.kind === 'gap') {
          return (
            <View
              key={`gap-${line.after}`}
              {...HIDDEN_FROM_SCREEN_READERS}
              testID="league-gap"
              style={[styles.gap, { gap: s.leagueLiGapGap, minHeight: s.leagueLiGapMinHeight }, divider]}
            >
              <ThemedText textStyle="leagueLiGap" colour="leagueLiGapColor">
                {t('league.gap')}
              </ThemedText>
            </View>
          );
        }
        const up = line.kind === 'up';
        const colour = up ? 'leagueLineUpColor' : 'leagueLineDownColor';
        const league = t(`races.league.${line.to}`);
        return (
          <View
            key={line.kind}
            accessible
            testID={`league-line-${line.kind}`}
            style={[styles.line, { gap: s.leagueLiLineGap, minHeight: s.leagueLiLineMinHeight }, divider]}
          >
            <Icon name={up ? 'arrow-up' : 'arrow-down'} size={tokens.text.leagueLiLine.fontSize} colour={colour} />
            <ThemedText textStyle="leagueLiLine" colour={colour}>
              {up ? t('league.up', { league }) : t('league.down', { league })}
            </ThemedText>
          </View>
        );
      })}
    </Press>
  );
});

const styles = StyleSheet.create({
  // display: grid; align-items: center
  row: { flexDirection: 'row', alignItems: 'center' },
  name: { flex: 1, minWidth: 0 },
  // .league li.gap { display: flex; justify-content: center; align-items: center }
  gap: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  // .league li.line { display: flex; align-items: center }
  line: { flexDirection: 'row', alignItems: 'center' },
});
