/**
 * The Today_Screen's Race block (index.html:268-279, app.css:116-117, Requirements 27.2, 27.6, 27.10,
 * 27.11): "Race" with "See all {N} readers", the Track of the User's running race on the current
 * book, and the note on the reader just ahead. Shown only while such a race runs.
 *
 *   .note{margin-top:10px;font-size:14px;line-height:1.45;color:var(--ink-2)}  .note b{color:var(--ink);font-weight:700}
 */
import { memo } from 'react';
import { View } from 'react-native';

import { Track } from '@/components/cards';
import { BlockHead } from '@/components/controls';
import { useCopy } from '@/copy';
import type { Race } from '@/domain';
import { byRacePosition, isUser, numberWord, raceNote, trackShares } from '@/engines/progressViews';
import { useOpen } from '@/navigation';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { useAvatarPicture } from './parts/readerPicture';

export interface RaceBlockProps {
  readonly race: Race;
  /** The book's Canonical_Pages, P. */
  readonly pages: number;
}

export const RaceBlock = memo(function RaceBlock({ race, pages }: RaceBlockProps) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const picture = useAvatarPicture();
  const shares = trackShares(race, pages);
  const note = raceNote(race);
  const positions = byRacePosition(race.readers)
    .map((r) => t('today.trackReader', { name: isUser(r.reader) ? t('today.you') : r.reader.name, page: r.racePosition }))
    .join(', ');

  let bold = '';
  let rest = '';
  if (note?.kind === 'lead') rest = t('today.raceLead');
  else if (note?.kind === 'ahead') {
    bold = note.pages === 1 ? t('today.raceAheadOne', { name: note.name }) : t('today.raceAhead', { name: note.name, d: note.pages });
    rest = note.checkpoint === null ? t('today.raceAheadEnd') : t('today.raceCheckpoint', { c: note.checkpoint });
  }

  return (
    <View style={{ marginTop: s.blockMarginTop }} testID="today-race">
      <BlockHead
        title={t('today.raceTitle')}
        action={{ label: t('today.seeAllReaders', { n: numberWord(race.readers.length) }), onPress: () => open('race') }}
      />
      <Track
        fillPct={shares.fill}
        pins={shares.pins.map((pin) => ({ key: pin.reader.id, at: pin.at, me: pin.me, picture: picture(pin.reader.avatar) }))}
        checkpoints={shares.checkpoints}
        accessibilityLabel={t('today.trackLabel', { list: positions })}
        testID="today-track"
      />
      {note !== null ? (
        <ThemedText textStyle="note" colour="noteColor" style={{ marginTop: s.noteMarginTop }} testID="today-race-note">
          {bold !== '' ? (
            <ThemedText textStyle="noteB" colour="noteBColor">
              {bold}
            </ThemedText>
          ) : null}
          {rest}
        </ThemedText>
      ) : null}
    </View>
  );
});
