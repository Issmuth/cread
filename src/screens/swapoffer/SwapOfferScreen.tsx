/**
 * Swap_Offer_Screen (44, `#swapoffer`, index.html:1344-1374, Requirement 59.1 to 59.4): "An offer"
 * (spooky "A bargain"), the request well with the asked book and the requester's note, "Pick one of
 * theirs" (spooky "Name your price") with their paper Spines, the picked book, "Agree to the swap"
 * (spooky "Strike the bargain"), "Decline" and the fine print.
 *
 * The request is the `request` param (the Exchange_Screen's "Answer", an inbox row), or the open
 * request from the `who` param's reader (their shelf row on the Friend_Screen). The first of their
 * books starts pulled out. Agreeing makes the swap and opens the Swap_Done_Screen (59.3); declining
 * is a Done_Control that leaves "Agree to the swap" disabled (59.4).
 */
import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';

import { BlockHead, Button, DoneButton, errorCodeOf, FieldHint } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { RouteTabBar } from '@/components/navigation';
import { QuerySection } from '@/components/QuerySection';
import { errorCopy, useCopy } from '@/copy';
import type { PaperBook, SwapRequestView } from '@/domain';
import { daysLeft } from '@/engines/exchangeRules';
import { useOpen } from '@/navigation';
import { useAnswerRequestMutation, useIncomingRequests, useSwapRequest, useTheirShelf } from '@/query';
import { useNow } from '@/query/clock';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { EventTop } from '../club/EventTop';
import { useConditionLine, PickRow, PickShelf } from '../exchange/parts';
import { Nav2 } from '../library/parts/Nav2';
import { Scrap } from '../shared/Scrap';
import { Well } from '../today/parts/Well';

/** About the request well and the Niche. */
const PLACEHOLDER_HEIGHT = 420;
/** `style="margin-bottom:2px"` on the note (index.html:1356). */
const SCRAP_MARGIN_BOTTOM = 2;
/** `style="margin-top:16px"` on the picked book (index.html:1362). */
const PICK_MARGIN_TOP = 16;
/** `.xacts{display:grid;gap:10px;margin-top:18px}` (app.css:697). */
const ACTS_GAP = 10;
const ACTS_MARGIN_TOP = 18;
/** `style="margin-top:12px"` on the fine print (index.html:1370). */
const FINE_MARGIN_TOP = 12;

export function SwapOfferScreen() {
  const t = useCopy();
  const params = useLocalSearchParams<{ request?: string; who?: string }>();
  const byId = useSwapRequest(params.request ?? '', { enabled: params.request !== undefined });
  const incoming = useIncomingRequests({ enabled: params.request === undefined });
  const fromWho = incoming.data?.find((r) => r.from.id === params.who) ?? null;
  return (
    <CreadScreen testID="screen-swapoffer" layout="tabs" spooky="swapoffer" bar={<RouteTabBar current="library" />}>
      <Nav2 screen="swapoffer" title={t('swapOffer.title')} />
      {params.request !== undefined ? (
        <QuerySection query={byId} placeholderHeight={PLACEHOLDER_HEIGHT}>
          {(view) => <Offer view={view} />}
        </QuerySection>
      ) : (
        <QuerySection query={incoming} placeholderHeight={PLACEHOLDER_HEIGHT}>
          {() =>
            fromWho !== null ? (
              <Offer view={fromWho} />
            ) : (
              <ThemedText textStyle="lead2" colour="lead2Color" testID="swapoffer-gone">
                {t('swapOffer.gone')}
              </ThemedText>
            )
          }
        </QuerySection>
      )}
    </CreadScreen>
  );
}

function Offer({ view }: { readonly view: SwapRequestView }) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const now = useNow();
  const condition = useConditionLine();
  const answer = useAnswerRequestMutation();
  const theirs = useTheirShelf(view.from.id);
  const name = view.from.name;
  const [declined, setDeclined] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(false);
  const d = daysLeft(view.request.madeAt, now);

  const agree = async (book: PaperBook) => {
    if (declined || pending.current) return;
    pending.current = true;
    setError(null);
    try {
      const swap = await answer.mutateAsync({ id: view.request.id, answer: { accept: true, pickedBookId: book.id } });
      if (swap !== null) open('swapdone', { swap: swap.id });
    } catch (reason) {
      setError(t(errorCopy(errorCodeOf(reason), 'action')));
    } finally {
      pending.current = false;
    }
  };

  return (
    <>
      <Well testID="swapoffer-request">
        <EventTop
          cover={view.book.cover}
          eyebrow={t('swapOffer.asksFor', { name })}
          title={t('swapOffer.yours', { title: view.book.title })}
          line={condition(view.book)}
          look="event"
        />
        {view.message !== undefined ? <Scrap text={view.message} style={{ marginBottom: SCRAP_MARGIN_BOTTOM }} testID="swapoffer-note" /> : null}
      </Well>
      <QuerySection query={theirs} placeholderHeight={PLACEHOLDER_HEIGHT}>
        {(shelf) => {
          const books = shelf.books.filter((b) => b.openToSwap);
          const chosen = books.find((b) => b.id === picked) ?? books[0] ?? null;
          return (
            <>
              <View style={{ marginTop: s.blockMarginTop }}>
                <BlockHead title={t('swapOffer.pickHeading')} note={t('swapOffer.onPaper', { n: shelf.owner.onPaper })} />
                <PickShelf
                  books={books}
                  chosen={chosen?.id ?? null}
                  onChoose={setPicked}
                  label={t('theirShelf.books', { name })}
                  plate={t('theirShelf.plate', { name, n: shelf.owner.onPaper })}
                  testID="swapoffer-shelf"
                />
                {chosen !== null ? <PickRow book={chosen} style={{ marginTop: PICK_MARGIN_TOP }} testID="swapoffer-picked" /> : null}
              </View>
              <View style={{ gap: ACTS_GAP, marginTop: ACTS_MARGIN_TOP }}>
                <Button
                  variant="coal"
                  label={t('swapOffer.accept')}
                  disabled={declined}
                  unavailable={chosen === null}
                  onPress={() => {
                    if (chosen !== null) void agree(chosen);
                  }}
                  testID="swapoffer-accept"
                />
                <DoneButton
                  variant="ghost"
                  label={t('swapOffer.decline')}
                  doneLabel={t('swapOffer.declined', { name })}
                  run={async () => {
                    await answer.mutateAsync({ id: view.request.id, answer: { accept: false } });
                    setDeclined(true);
                  }}
                  testID="swapoffer-decline"
                />
              </View>
              {error !== null ? <FieldHint text={error} tone="bad" /> : null}
            </>
          );
        }}
      </QuerySection>
      <ThemedText textStyle="fine" colour="fineColor" style={{ marginTop: FINE_MARGIN_TOP }}>
        {d === 1 ? t('swapOffer.fineOne', { name }) : t('swapOffer.fine', { name, d })}
      </ThemedText>
    </>
  );
}
