/**
 * "Borrowed before you" (index.html:532-543, Requirement 34.10): the block head with "{n} friends" and
 * the borrow Library_Card, "DATE · BORROWER", one ruled line per borrower with its dated Stamp (blue,
 * red, blue, ... down the card) and one empty ruled line under them.
 */
import { memo } from 'react';
import { View } from 'react-native';

import { CardText, LibraryCard, RuledArea, RuledRow, Stamp } from '@/components/cards';
import { BlockHead } from '@/components/controls';
import { useCopy } from '@/copy';
import type { BorrowRecord } from '@/domain';
import { stampDate } from '@/engines/format';
import { useTokens } from '@/theme/ThemeProvider';

const isYou = (r: BorrowRecord): boolean => r.reader.avatar.kind === 'self';

export const BorrowBlock = memo(function BorrowBlock({ history }: { readonly history: readonly BorrowRecord[] }) {
  const t = useCopy();
  const s = useTokens().size;
  const friends = history.filter((r) => !isYou(r)).length;
  const line = (r: BorrowRecord): string => {
    const name = isYou(r) ? t('book.borrowYou') : r.reader.name;
    if (r.outcome.kind === 'finished') return t('book.borrowDone', { name, days: r.outcome.days });
    if (r.outcome.kind === 'stopped') return t('book.borrowStopped', { name, page: r.outcome.page });
    return t('book.borrowAt', { name, page: r.outcome.page });
  };
  return (
    <View style={{ marginTop: s.blockMarginTop }} testID="book-borrow">
      <BlockHead
        title={t('book.borrowTitle')}
        note={t(friends === 1 ? 'book.borrowFriendsOne' : 'book.borrowFriendsMany', { n: friends })}
      />
      <LibraryCard head={t('book.borrowHead')}>
        <RuledArea>
          {history.map((r, i) => (
            <RuledRow key={`${r.reader.id}|${r.date}`}>
              <Stamp text={stampDate(r.date)} ink={i % 2 === 0 ? 'blue' : 'red'} />
              <CardText textStyle="borrowRuledP" style={{ flexShrink: 1 }}>
                {line(r)}
              </CardText>
            </RuledRow>
          ))}
          <RuledRow />
        </RuledArea>
      </LibraryCard>
    </View>
  );
});
