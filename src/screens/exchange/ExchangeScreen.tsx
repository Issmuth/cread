/**
 * Exchange_Screen (40, `#exchange`, index.html:1219-1270, Requirement 56): "Exchange" (spooky
 * "Bargains") with its add button and lead, the User's paper shelf (add slot, Spines with their
 * open-to-swap dots, "On paper · {n}"), the swaps under way, the offers and the shelves to browse.
 *
 * A Spine opens the Own_Book_Sheet on that book (56.2); the sheet reads the book from the shelf query,
 * so its changes show at once on the sheet, the Spine's dot, the open count and the plate (56.3).
 */
import { memo, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/cards';
import { backgroundStyle, BlockHead, Button, IconButton, ListRow } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { RouteTabBar } from '@/components/navigation';
import { QuerySection } from '@/components/QuerySection';
import { EmptyNote } from '@/components/states';
import { AddSlot, BrassPlate, Ledge, Niche, Spine } from '@/components/shelf';
import { useCopy } from '@/copy';
import { GuideTarget } from '@/guide/GuideTarget';
import type { PaperBook, PaperShelfOwner, SwapRequestView, SwapView } from '@/domain';
import { daysLeft } from '@/engines/exchangeRules';
import { weekdayOf } from '@/engines/raceViews';
import { useOpen } from '@/navigation';
import { useIncomingRequests, useMyPaperShelf, useOutgoingRequests, useShelvesToBrowse, useSwaps, useWithdrawRequestMutation } from '@/query';
import { useNow } from '@/query/clock';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { coverSource } from '../library/parts/covers';
import { Nav2 } from '../library/parts/Nav2';
import { useRacePicture } from '../race/parts/racePicture';
import { BoldText } from '../shared/BoldText';
import { XRule } from '../shared/XRule';
import { Press } from '../today/parts/Well';
import { OwnBookSheet } from './OwnBookSheet';

/** `<img class="cover" width="36" height="54">` in a row (index.html:1236). */
const ROW_COVER = { width: 36, height: 54 } as const;
/** About a short Niche and its ledge. */
const SHELF_PLACEHOLDER = 200;
/** About two rows. */
const ROWS_PLACEHOLDER = 130;

export function ExchangeScreen() {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const shelf = useMyPaperShelf();
  const [ownId, setOwnId] = useState<string | null>(null);
  const own = shelf.data?.find((b) => b.id === ownId) ?? null;
  return (
    <CreadScreen refreshable testID="screen-exchange" layout="tabs" spooky="exchange" guide="exchange" bar={<RouteTabBar current="library" />}>
      <Nav2
        screen="exchange"
        title={t('exchange.title')}
        trailing={<IconButton icon="plus" variant="pb" accessibilityLabel={t('exchange.add')} onPress={() => open('addpaper')} testID="exchange-add" />}
      />
      <ThemedText textStyle="lead2" colour="lead2Color" style={{ marginBottom: s.lead2MarginBottom }}>
        {t('exchange.lead')}
      </ThemedText>
      <QuerySection query={shelf} placeholderHeight={SHELF_PLACEHOLDER}>
        {(books) => <PaperShelf books={books} onBook={(b) => setOwnId(b.id)} />}
      </QuerySection>
      <UnderWay />
      <Offers />
      <Browse />
      <OwnBookSheet book={own} onClose={() => setOwnId(null)} />
    </CreadScreen>
  );
}

function PaperShelf({ books, onBook }: { readonly books: readonly PaperBook[]; readonly onBook: (book: PaperBook) => void }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const open = useOpen();
  const openCount = books.filter((b) => b.openToSwap).length;
  const dot = (
    <View
      style={[
        backgroundStyle(tokens.gradient.dotkey),
        {
          width: s.dotkeyWidth,
          height: s.dotkeyHeight,
          marginRight: s.dotkeyMarginRight,
          borderRadius: s.dotkeyWidth / 2,
          boxShadow: [...tokens.shadow.dotkey],
        },
      ]}
    />
  );
  return (
    <View testID="exchange-shelf">
      <GuideTarget id="shelf">
        <BlockHead title={t('exchange.shelf')} note={t('exchange.openCount', { o: openCount })} noteLead={dot} />
        <Niche variant="short" accessibilityLabel={t('exchange.shelfLabel')}>
          <AddSlot accessibilityLabel={t('exchange.add')} onPress={() => open('addpaper')} testID="exchange-slot" />
          {books.map((book) => (
            <Spine
              key={book.id}
              book={book.spine}
              open={book.openToSwap}
              onPress={() => onBook(book)}
              accessibilityRole="button"
              testID={`exchange-own-${book.id}`}
            />
          ))}
        </Niche>
        <Ledge>
          <BrassPlate label={t('library.paperPlate', { n: books.length })} testID="exchange-plate" />
        </Ledge>
      </GuideTarget>
    </View>
  );
}

const RowCover = memo(function RowCover({ book }: { readonly book: PaperBook }) {
  const tokens = useTokens();
  const source = coverSource(book.cover);
  return source !== undefined ? (
    <Image
      accessible={false}
      source={source}
      resizeMode="cover"
      style={[ROW_COVER, { borderRadius: tokens.size.coverBorderRadius, boxShadow: [...tokens.shadow.cover] }]}
    />
  ) : (
    <View style={[ROW_COVER, { borderRadius: tokens.size.coverBorderRadius, backgroundColor: book.spine.cloth }]} />
  );
});

/** "Under way" (56.5): a row per swap the User agreed, left out while there is none. */
function UnderWay() {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const swaps = useSwaps().data?.filter((v) => v.swap.state === 'open' || v.swap.state === 'done') ?? [];
  if (swaps.length === 0) return null;
  const allDone = swaps.every((v) => v.swap.state === 'done');
  return (
    <View style={{ marginTop: s.blockMarginTop }} testID="exchange-underway">
      <BlockHead
        title={allDone ? t('exchange.done') : t('exchange.underWay')}
        note={swaps.length === 1 ? t('exchange.swapsOne') : t('exchange.swapsMany', { n: swaps.length })}
      />
      <Press rows>
        {swaps.map((v, i) => (
          <ListRow
            key={v.swap.id}
            leading={<RowCover book={v.received} />}
            title={t('exchange.swapRow', { no: v.swap.no, name: v.with.name })}
            detail={swapLine(v, t)}
            endIcon="caret-right"
            onPress={() => open('swapdone', { swap: v.swap.id })}
            divider={i > 0}
            testID={`exchange-swap-${v.swap.id}`}
          />
        ))}
      </Press>
    </View>
  );
}

function swapLine(v: SwapView, t: ReturnType<typeof useCopy>): string {
  if (v.swap.state === 'done') return t('exchange.bothHanded');
  const m = v.swap.meetUp;
  return m === undefined ? t('exchange.noMeetUp') : t('exchange.meetUp', { weekday: weekdayOf(m.day), time: m.time, place: m.place.name });
}

/** "Offers" (56.6 to 56.8): requests to the User with "Answer", the User's own with "Withdraw". */
function Offers() {
  const t = useCopy();
  const s = useTokens().size;
  const incoming = useIncomingRequests();
  const outgoing = useOutgoingRequests();
  const out = outgoing.data?.length ?? 0;
  return (
    <View style={{ marginTop: s.blockMarginTop }} testID="exchange-offers">
      <BlockHead title={t('exchange.offers')} note={t('exchange.out', { n: out })} />
      <QuerySection query={incoming} placeholderHeight={ROWS_PLACEHOLDER}>
        {(ins) => (
          <QuerySection query={outgoing} placeholderHeight={ROWS_PLACEHOLDER}>
            {(outs) =>
              ins.length + outs.length > 0 ? (
                <Press rows>
                  {ins.map((r, i) => (
                    <IncomingRow key={r.request.id} view={r} divider={i > 0} />
                  ))}
                  {outs.map((r, i) => (
                    <OutgoingRow key={r.request.id} view={r} divider={ins.length + i > 0} />
                  ))}
                </Press>
              ) : null
            }
          </QuerySection>
        )}
      </QuerySection>
      <XRule text={t('exchange.rule')} />
    </View>
  );
}

const IncomingRow = memo(function IncomingRow({ view, divider }: { readonly view: SwapRequestView; readonly divider: boolean }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const open = useOpen();
  const picture = useRacePicture();
  const now = useNow();
  const d = daysLeft(view.request.madeAt, now);
  return (
    <View
      style={[
        styles.row,
        { gap: s.rowGap, minHeight: s.rowMinHeight, paddingVertical: s.rowPaddingVertical },
        divider && { borderTopWidth: s.rowNextRowBorderTopWidth, borderTopColor: tokens.colour.rowNextRowBorderTopColor },
      ]}
      testID={`exchange-in-${view.request.id}`}
    >
      <Avatar picture={picture(view.from.avatar)} />
      <View style={styles.text}>
        <BoldText text={t('exchange.asks', { name: view.from.name, title: view.book.title })} textStyle="rowP" />
        <ThemedText textStyle="rowSmall" colour="rowSmallColor" style={{ marginTop: s.rowSmallMarginTop }}>
          {d === 1 ? t('exchange.asksSubOne') : t('exchange.asksSub', { d })}
        </ThemedText>
      </View>
      <Button
        size="small"
        variant="coal"
        label={t('exchange.answer')}
        onPress={() => open('swapoffer', { request: view.request.id })}
        testID={`exchange-answer-${view.request.id}`}
      />
    </View>
  );
});

const OutgoingRow = memo(function OutgoingRow({ view, divider }: { readonly view: SwapRequestView; readonly divider: boolean }) {
  const t = useCopy();
  const picture = useRacePicture();
  const withdraw = useWithdrawRequestMutation();
  const now = useNow();
  const d = daysLeft(view.request.madeAt, now);
  return (
    <ListRow
      leading={<Avatar picture={picture(view.to.avatar)} />}
      title={view.book.title}
      detail={d === 1 ? t('exchange.askedOfOne', { name: view.to.name }) : t('exchange.askedOf', { name: view.to.name, d })}
      end={
        <Button
          size="small"
          variant="cream"
          label={t('exchange.withdraw')}
          onPress={() => withdraw.mutate(view.request.id)}
          testID={`exchange-withdraw-${view.request.id}`}
        />
      }
      divider={divider}
      testID={`exchange-out-${view.request.id}`}
    />
  );
});

/** "Shelves to browse" (56.9) with "Find readers" and the privacy footnote. */
function Browse() {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const owners = useShelvesToBrowse();
  const mine = useMyPaperShelf().data ?? [];
  return (
    <View style={{ marginTop: s.blockMarginTop }} testID="exchange-browse">
      <BlockHead title={t('exchange.browse')} action={{ label: t('exchange.findReaders'), onPress: () => open('find') }} />
      <QuerySection query={owners} placeholderHeight={ROWS_PLACEHOLDER}>
        {(list) =>
          list.length === 0 ? (
            // shelves come from friends and club members; the head finds readers, this finds clubs
            <EmptyNote icon="books" title={t('empty.browseTitle')} text={t('empty.browse')} testID="exchange-browse-empty">
              <Button variant="ghost" icon="magnifying-glass" label={t('club.find')} onPress={() => open('find')} testID="exchange-browse-clubs" />
            </EmptyNote>
          ) : (
            <Press rows>
              {list.map((o, i) => (
                <OwnerRow key={o.reader.id} owner={o} mine={mine} divider={i > 0} />
              ))}
            </Press>
          )
        }
      </QuerySection>
      <XRule icon="lock-simple" text={t('exchange.privacy')} />
    </View>
  );
}

const OwnerRow = memo(function OwnerRow({ owner, mine, divider }: { readonly owner: PaperShelfOwner; readonly mine: readonly PaperBook[]; readonly divider: boolean }) {
  const t = useCopy();
  const open = useOpen();
  const picture = useRacePicture();
  const relation = owner.relation === 'friend' ? t('exchange.friend') : t('exchange.club');
  const n = owner.onPaper;
  const tag = owner.tag;
  const detail =
    tag === undefined
      ? t('exchange.ownerRow', { relation, n })
      : tag.kind === 'onYourUpNext'
        ? t('exchange.ownerUpNext', { relation, n, k: tag.count })
        : tag.kind === 'asksForYours'
          ? t('exchange.ownerWants', { relation, n, title: mine.find((b) => b.id === tag.bookId)?.title ?? '' })
          : t('exchange.ownerAsked', { relation, n });
  const who = owner.reader.id;
  return (
    <ListRow
      leading={<Avatar picture={picture(owner.reader.avatar)} />}
      title={owner.reader.name}
      detail={detail}
      endIcon="caret-right"
      onPress={() => (tag?.kind === 'asksForYours' ? open('swapoffer', { who }) : open('theirshelf', { who }))}
      divider={divider}
      testID={`exchange-owner-${who}`}
    />
  );
});

const styles = StyleSheet.create({
  // .row { display: grid; grid-template-columns: 36px 1fr auto; align-items: center }
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
});
