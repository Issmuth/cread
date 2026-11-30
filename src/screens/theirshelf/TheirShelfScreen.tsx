/**
 * Their_Shelf_Screen (43, `#theirshelf`, index.html:1315-1342, app.js:440-460, 724-729, Requirement 58):
 * "{name}'s shelf", the reader row with a "Friend" or "Club" Stamp, their paper Spines with the chosen
 * one pulled out, the plate, the book panel with the ask button and the three request pips, and "In
 * return" with the User's open books.
 *
 * The shelf opens on the book already asked of this reader, or on the first (58.3). The ask button
 * reads as 58.4 sets out; asking for another book of the same reader replaces that request (58.5).
 */
import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar, Stamp } from '@/components/cards';
import { BlockHead, Button, errorCodeOf, FieldHint, Pips } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { RouteTabBar } from '@/components/navigation';
import { QuerySection } from '@/components/QuerySection';
import { errorCopy, useCopy } from '@/copy';
import type { PaperBook, SwapRequestView, TheirShelf } from '@/domain';
import { daysLeft, REQUEST_LIMIT } from '@/engines/exchangeRules';
import { useAskSwapMutation, useMyPaperShelf, useOutgoingRequests, useTheirShelf } from '@/query';
import { useNow } from '@/query/clock';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { BookPanel, PickShelf, Thumbs } from '../exchange/parts';
import { Nav2 } from '../library/parts/Nav2';
import { useRacePicture } from '../race/parts/racePicture';
import { NotFoundScreen } from '@/screens/notfound/NotFound';

/** About the reader row, the Niche and the panel. */
const PLACEHOLDER_HEIGHT = 420;

export function TheirShelfScreen() {
  const t = useCopy();
  const who = useLocalSearchParams<{ who?: string }>().who ?? '';
  const shelf = useTheirShelf(who, { enabled: who !== '' });
  const outgoing = useOutgoingRequests();
  const name = shelf.data?.owner.reader.name ?? '';
  if (who === '') return <NotFoundScreen line={t('notFound.noReader')} />;
  return (
    <CreadScreen testID="screen-theirshelf" layout="tabs" spooky="theirshelf" bar={<RouteTabBar current="library" />}>
      <Nav2 screen="theirshelf" title={t('theirShelf.title', { name })} />
      <QuerySection query={shelf} placeholderHeight={PLACEHOLDER_HEIGHT}>
        {(s) => (
          <QuerySection query={outgoing} placeholderHeight={PLACEHOLDER_HEIGHT}>
            {(outs) => <Shelf shelf={s} outgoing={outs} />}
          </QuerySection>
        )}
      </QuerySection>
    </CreadScreen>
  );
}

function Shelf({ shelf, outgoing }: { readonly shelf: TheirShelf; readonly outgoing: readonly SwapRequestView[] }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const picture = useRacePicture();
  const now = useNow();
  const ask = useAskSwapMutation();
  const mine = useMyPaperShelf().data ?? [];
  const { owner, books } = shelf;
  const name = owner.reader.name;
  const asked = outgoing.find((r) => r.to.id === owner.reader.id);
  const [chosen, setChosen] = useState<string | null>(asked?.book.id ?? books[0]?.id ?? null);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(false);
  const book = books.find((b) => b.id === chosen) ?? null;
  const out = outgoing.length;
  const left = out < REQUEST_LIMIT;

  const relation = owner.relation === 'friend' ? t('theirShelf.friend') : t('theirShelf.club');
  const whoLine =
    owner.swapsDone === 1
      ? t('theirShelf.whoOne', { n: owner.onPaper, relation })
      : t('theirShelf.who', { n: owner.onPaper, swaps: owner.swapsDone, relation });

  const isAsked = asked !== undefined && book !== null && asked.book.id === book.id;
  const label = isAsked
    ? t('theirShelf.asked', { name, d: daysLeft(asked.request.madeAt, now) })
    : asked !== undefined
      ? t('theirShelf.instead')
      : left
        ? t('theirShelf.ask')
        : t('theirShelf.noneLeft');
  const canAsk = book !== null && !isAsked && (asked !== undefined || left);
  const outText = left ? t('exchange.out', { n: out }) : t('theirShelf.outNone', { n: out });
  const openBooks = mine.filter((b) => b.openToSwap);

  const onAsk = async (target: PaperBook) => {
    if (pending.current) return;
    pending.current = true;
    setError(null);
    try {
      await ask.mutateAsync({ ownerId: owner.reader.id, bookId: target.id });
    } catch (reason) {
      setError(t(errorCopy(errorCodeOf(reason), 'action')));
    } finally {
      pending.current = false;
    }
  };

  return (
    <>
      <View
        style={[styles.row, { gap: s.rowGap, minHeight: s.rowMinHeight, paddingVertical: s.rowPaddingVertical, marginBottom: s.xwhoMarginBottom }]}
        testID="theirshelf-who"
      >
        <Avatar picture={picture(owner.reader.avatar)} />
        <View style={styles.text}>
          <ThemedText textStyle="rowPB">{name}</ThemedText>
          <ThemedText textStyle="rowSmall" colour="rowSmallColor" style={{ marginTop: s.rowSmallMarginTop }}>
            {whoLine}
          </ThemedText>
        </View>
        <Stamp text={owner.relation === 'friend' ? t('theirShelf.stampFriend') : t('theirShelf.stampClub')} ink="blue" inRow />
      </View>
      <PickShelf
        books={books}
        chosen={chosen}
        onChoose={setChosen}
        label={t('theirShelf.books', { name })}
        plate={t('theirShelf.plate', { name, n: owner.onPaper })}
        testID="theirshelf-shelf"
      />
      {book !== null ? (
        <BookPanel book={book} testID="theirshelf-book">
          <Button
            variant="cream"
            icon="arrows-down-up"
            label={label}
            disabled={isAsked}
            unavailable={!canAsk && !isAsked}
            onPress={() => {
              if (canAsk) void onAsk(book);
            }}
            style={{ marginTop: s.eventNextBtnMarginTop }}
            testID="theirshelf-ask"
          />
          {error !== null ? <FieldHint text={error} tone="bad" /> : null}
          <Pips
            count={REQUEST_LIMIT}
            filled={out}
            label={outText}
            style={{ marginTop: s.xquotaMarginTop, marginBottom: s.xquotaMarginBottom, marginHorizontal: s.xquotaMarginHorizontal }}
            testID="theirshelf-quota"
          />
        </BookPanel>
      ) : null}
      <View style={{ marginTop: s.blockMarginTop }}>
        <BlockHead title={t('theirShelf.inReturn')} note={t('theirShelf.picks', { name, k: openBooks.length })} />
        <Thumbs books={openBooks} />
        <ThemedText textStyle="note" colour="noteColor" style={{ marginTop: s.thumbsNextNoteMarginTop }}>
          {t('theirShelf.returnNote', { name })}
        </ThemedText>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
});
