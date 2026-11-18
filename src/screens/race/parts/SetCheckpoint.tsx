/**
 * "Set a checkpoint" (index.html:874-878, app.css:268-270, Requirement 47.3): shown while a reader of a
 * running race is behind the User, with "{N} readers are behind you. Ask them one question about pages
 * {a} to {b}." (N as a word; a and b the first and last page of the Write_Screen's passages) and
 * "Write a question", opening the Write_Screen for that race.
 *
 * Once the User has set a Checkpoint that the readers behind have still to meet, the panel says so
 * and the button reads "Write another" (44.8, app.js:835-838).
 */
import { memo } from 'react';

import { Button } from '@/components/controls';
import { useCopy } from '@/copy';
import type { Race } from '@/domain';
import { countWord, isUser, passageSpan, readersBehind } from '@/engines/raceViews';
import { useOpen } from '@/navigation';
import { usePassages } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { BoldText } from '../../shared/BoldText';
import { readerList } from '../../write/readerList';
import { Press } from './Panels';

/** The page of the User's latest Checkpoint that every reader behind has still to reach, and those readers. */
function setByUser(race: Race): { page: number; readers: string[] } | null {
  const me = race.readers.find(isUser);
  if (me === undefined) return null;
  const behind = race.readers.filter((r) => !isUser(r) && r.furthestPage < me.furthestPage);
  const pages = race.markers
    .filter((m) => m.setBy === me.reader.id && behind.length > 0 && behind.every((r) => r.furthestPage < m.page))
    .map((m) => m.page);
  return pages.length === 0 ? null : { page: Math.max(...pages), readers: behind.map((r) => r.reader.name) };
}

export const SetCheckpoint = memo(function SetCheckpoint({ race }: { readonly race: Race }) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const passages = usePassages(race.id);
  const span = passageSpan(passages.data ?? []);
  if (span === null) return null;
  const behind = readersBehind(race);
  const say = { N: countWord(behind), a: span.from, b: span.to };
  const set = setByUser(race);
  const names = set === null ? '' : readerList(set.readers, t);
  const pStyle = { marginTop: s.setcpPMarginTop, marginBottom: s.setcpPMarginBottom, marginHorizontal: s.setcpPMarginHorizontal };
  return (
    <Press
      style={{ marginTop: s.setcpMarginTop, paddingVertical: s.setcpPadding, paddingHorizontal: s.setcpPadding }}
      testID="race-setcp"
    >
      <ThemedText textStyle="setcpH3" accessibilityRole="header">
        {t('races.setcpTitle')}
      </ThemedText>
      {set === null ? (
        <ThemedText textStyle="setcpP" colour="setcpPColor" style={pStyle}>
          {behind === 1 ? t('races.setcpSayOne', say) : t('races.setcpSay', say)}
        </ThemedText>
      ) : (
        <BoldText
          text={set.readers.length === 1 ? t('write.setDoneOne', { b: set.page, readers: names }) : t('write.setDone', { b: set.page, readers: names })}
          textStyle="setcpP"
          colour="setcpPColor"
          style={pStyle}
          testID="race-setcp-done"
        />
      )}
      <Button
        variant="coal"
        icon="note-pencil"
        label={set === null ? t('races.writeQuestion') : t('write.another')}
        onPress={() => open('write', { race: race.id })}
      />
    </Press>
  );
});
