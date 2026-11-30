/**
 * The weekly hunt well (index.html:388-394, app.css:896-900, Requirements 29.2, 29.4): "This week's
 * hunt", "Find the line", the paper scrap with the Current_Hunt_Line's clue, the five pips with the
 * found count and "Open the book to hunt", which opens the Reader_Screen in Hunt_Mode on its book.
 * The title names that book ("Find the line in Crime and Punishment"), so a reader with several books
 * open knows where to look.
 *
 *   <h3 style="font:700 16px var(--display);margin-top:6px">
 *   .scrap{margin:12px 0 14px;padding:14px 16px;background:#efe2c8;color:#2a2118;border-radius:3px;
 *          font:400 italic 16px/1.5 var(--book);transform:rotate(-.8deg);box-shadow:0 6px 12px rgba(0,0,0,.4)}
 *   .spooky .scrap{filter:sepia(.3) brightness(.86)}
 */
import { memo } from 'react';

import { Button, Eyebrow, Pips } from '@/components/controls';
import { EmptyNote } from '@/components/states';
import { useCopy } from '@/copy';
import type { WeeklyHunt } from '@/domain';
import { useOpen } from '@/navigation';
import { useBook } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTheme } from '@/theme/ThemeProvider';

import { Scrap } from '../shared/Scrap';
import { Well } from '../today/parts/Well';

export const HuntWell = memo(function HuntWell({ hunt }: { readonly hunt: WeeklyHunt }) {
  const t = useCopy();
  const { tokens } = useTheme();
  const s = tokens.size;
  const open = useOpen();
  const line = hunt.lines.find((l) => l.id === hunt.currentId);
  const found = hunt.lines.filter((l) => l.found).length;
  const total = hunt.lines.length;
  const title = useBook(line?.bookId ?? '', { enabled: line !== undefined }).data?.title;
  // a week whose lines are not chosen yet (readers' clues are still being gathered, decision I78)
  if (total === 0)
    return (
      <Well block testID="quests-hunt">
        <Eyebrow text={t('quests.huntEyebrow')} />
        <EmptyNote icon="puzzle-piece" title={t('empty.huntTitle')} text={t('empty.hunt')} colour="wellGrooveBackground" ink="wellColor" testID="quests-hunt-empty" />
      </Well>
    );
  return (
    <Well block testID="quests-hunt">
      <Eyebrow text={t('quests.huntEyebrow')} />
      {/* the inline font of #h-hunt is 700 16px var(--display), as `.sealinfo b`; its 6 pt margin is `.event h3`'s */}
      <ThemedText textStyle="sealinfoB" colour="wellColor" accessibilityRole="header" style={{ marginTop: s.eventH3MarginTop }}>
        {title === undefined ? t('quests.huntTitle') : t('quests.huntTitleIn', { title })}
      </ThemedText>
      {line !== undefined ? (
        <Scrap text={t('quests.huntScrap', { clue: line.clue })} testID="quests-scrap" />
      ) : null}
      <Pips count={total} filled={found} label={t('quests.linesFound', { n: found, total })} testID="quests-pips" />
      <Button
        variant="cream"
        icon="magnifying-glass"
        label={t('quests.openHunt')}
        onPress={() => {
          // `hunt` opens Hunt_Mode on the Current_Hunt_Line (readerParams, 29.4)
          if (line !== undefined) open('reader', { book: line.bookId, hunt: '1' });
        }}
        testID="quests-open-hunt"
      />
    </Well>
  );
});
