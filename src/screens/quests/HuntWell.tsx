/**
 * The weekly hunt well (index.html:388-394, app.css:896-900, Requirements 29.2, 29.4): "This week's
 * hunt", "Find the line in {title}", the five pips with the found count, and below them one of:
 *
 * - while the book or the User's place in it loads: nothing more (no flash of a clue or a lock);
 * - before the User has read through the chapter holding the Current_Hunt_Line (user review, 30 Nov):
 *   a sealed slip naming the chapter and the page to read to, and "Keep reading", which opens the book
 *   at the saved place. The clue is not shown, so it never points into pages ahead;
 * - once it is read: the paper scrap with the clue and its chapter, "Open the book to hunt" (Hunt_Mode
 *   at that chapter's start) and "Search for the words" for a reader who remembers the phrase, which
 *   opens the Book_Search in Hunt_Mode;
 * - once every line is found: "Hunt complete" and when the next hunt starts.
 *
 * The line shown is the week's first line not found yet (`nextHuntLine`, user review 30 Nov: a found
 * line stayed the hunt until the next day).
 */
import { memo } from 'react';

import { Button, Eyebrow, Pips } from '@/components/controls';
import { EmptyNote } from '@/components/states';
import { useCopy } from '@/copy';
import type { WeeklyHunt } from '@/domain';
import { nextHuntLine } from '@/engines/hunt';
import { readerParams, useOpen } from '@/navigation';
import { useBook } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTheme } from '@/theme/ThemeProvider';

import { placeLabel } from '../reading/placeLabel';
import { useHuntReach } from '../reading/useHuntReach';
import { Scrap } from '../shared/Scrap';
import { Well } from '../today/parts/Well';

export const HuntWell = memo(function HuntWell({ hunt }: { readonly hunt: WeeklyHunt }) {
  const t = useCopy();
  const { tokens } = useTheme();
  const s = tokens.size;
  const open = useOpen();
  const line = nextHuntLine(hunt);
  const found = hunt.lines.filter((l) => l.found).length;
  const total = hunt.lines.length;
  const title = useBook(line?.bookId ?? '', { enabled: line !== null }).data?.title;
  const reach = useHuntReach(line);
  // a week whose lines are not chosen yet (readers' clues are still being gathered, decision I78)
  if (total === 0)
    return (
      <Well block testID="quests-hunt">
        <Eyebrow text={t('quests.huntEyebrow')} />
        <EmptyNote icon="puzzle-piece" title={t('empty.huntTitle')} text={t('empty.hunt')} colour="wellGrooveBackground" ink="wellColor" testID="quests-hunt-empty" />
      </Well>
    );
  const place = reach == null ? '' : placeLabel(t, reach.place);
  return (
    <Well block testID="quests-hunt">
      <Eyebrow text={t('quests.huntEyebrow')} />
      {/* the inline font of #h-hunt is 700 16px var(--display), as `.sealinfo b`; its 6 pt margin is `.event h3`'s */}
      <ThemedText textStyle="sealinfoB" colour="wellColor" accessibilityRole="header" style={{ marginTop: s.eventH3MarginTop }}>
        {title === undefined ? t('quests.huntTitle') : t('quests.huntTitleIn', { title })}
      </ThemedText>
      {line === null ? (
        <EmptyNote
          icon="trophy"
          title={t('quests.huntDoneTitle')}
          text={t('quests.huntDone', { total })}
          colour="wellGrooveBackground"
          ink="wellColor"
          testID="quests-hunt-done"
        />
      ) : null}
      {line !== null && reach != null && !reach.reached ? (
        <EmptyNote
          icon="lock-simple"
          title={t('quests.huntLockedTitle')}
          text={
            place === ''
              ? t('quests.huntLockedLineNoPlace', { p: reach.readTo })
              : t('quests.huntLockedLine', { place, p: reach.readTo })
          }
          colour="wellGrooveBackground"
          ink="wellColor"
          testID="quests-hunt-locked"
        />
      ) : null}
      {line !== null && reach?.reached === true ? (
        <Scrap
          text={place === '' ? t('quests.huntScrap', { clue: line.clue }) : t('quests.huntScrapIn', { clue: line.clue, place })}
          testID="quests-scrap"
        />
      ) : null}
      <Pips count={total} filled={found} label={t('quests.linesFound', { n: found, total })} testID="quests-pips" />
      {line !== null && reach != null && !reach.reached ? (
        <Button
          variant="cream"
          icon="book-open"
          label={t('quests.huntKeepReading')}
          onPress={() => open('reader', readerParams({ book: line.bookId }))}
          testID="quests-hunt-read"
        />
      ) : null}
      {line !== null && reach?.reached === true ? (
        <>
          <Button
            variant="cream"
            icon="puzzle-piece"
            label={t('quests.openHunt')}
            // `hunt` opens Hunt_Mode at the start of the line's chapter (readerParams, 29.4)
            onPress={() => open('reader', readerParams({ book: line.bookId, hunt: true }))}
            testID="quests-open-hunt"
          />
          <Button
            variant="cream"
            icon="magnifying-glass"
            label={t('quests.searchHunt')}
            onPress={() => open('booksearch', { book: line.bookId, hunt: '1' })}
            style={{ marginTop: s.twin2MarginTop }}
            testID="quests-search-hunt"
          />
        </>
      ) : null}
    </Well>
  );
});
