/**
 * Swap_Done_Screen (45, `#swapdone`, index.html:1376-1408, app.css:755-773, app.js:584-605, Requirement
 * 59.5 to 59.11): "Swap agreed" (spooky "Bargain struck"), the exchange slip with both books, the date,
 * the two signatures and the big Stamp; "Meet up" with its row and "Message {name}"; the two handover
 * rows; and the First exchange seal.
 *
 * - The slip is signed stroke by stroke and then stamped when the screen first opens (59.6), unless
 *   the Motion_Policy is on.
 * - Before a Meet_Up is set its row opens the Swap_Chat_Screen with the Meet_Sheet (59.8).
 * - "I have it" and "I gave it" record the handovers (59.10); with both, the Stamp turns to
 *   "Exchanged" with the thump and the seal is pressed in moss (59.11).
 */
import { useLocalSearchParams } from 'expo-router';
import { memo, useEffect, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { Avatar, CardText, LibraryCard, RuledArea, RuledRow, Stamp, WaxSeal } from '@/components/cards';
import { BlockHead, Button, DoneButton, SettingDoneRow } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { RouteTabBar } from '@/components/navigation';
import { QuerySection } from '@/components/QuerySection';
import { Icon, Signature } from '@/components/vector';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useCopy } from '@/copy';
import type { PaperBook, SwapView } from '@/domain';
import { addDays, toISODate } from '@/engines/calendarDay';
import { admittedDate } from '@/engines/onboardingSetup';
import { dayAndMonth } from '@/engines/progressViews';
import { weekdayOf } from '@/engines/raceViews';
import { useOpen } from '@/navigation';
import { useCallOffSwapMutation, useReaderCard, useRecordHandoverMutation, useSwap } from '@/query';
import { useNow } from '@/query/clock';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

import { coverSource } from '../library/parts/covers';
import { Nav2 } from '../library/parts/Nav2';
import { useRacePicture } from '../race/parts/racePicture';
import { BoldText } from '../shared/BoldText';
import { DateChip } from '../shared/DateChip';
import { NotFound } from '@/screens/notfound/NotFound';

import { Press } from '../today/parts/Well';

/** About the slip. */
const PLACEHOLDER_HEIGHT = 300;
/** `animation:sign 1s .5s ease-out`; the second signature `1.3s` (app.css:767-768). */
const SIGN_MS = 1000;
const SIGN_FIRST_DELAY_MS = 500;
const SIGN_SECOND_DELAY_MS = 1300;
/** `.xslip.struck .stamp.big{animation:thump .34s 2.3s ...}`: the Stamp waits for both signatures. */
const STAMP_DELAY_MS = 2300;
/** `style="margin-top:12px"` on "Message {name}" (index.html:1399); `16px` on the handovers (1401). */
const MESSAGE_MARGIN_TOP = 12;
const HANDOVER_MARGIN_TOP = 16;
/** A swap lapses unmet 7 days after it is agreed (59.12). */
const LAPSE_DAYS = 7;

/** Slips already signed in front of the User this session: the signing plays on the first visit only. */
const SIGNED = new Set<string>();

export function SwapDoneScreen() {
  const id = useLocalSearchParams<{ swap?: string }>().swap ?? '';
  const swap = useSwap(id, { enabled: id !== '' });
  return (
    <CreadScreen testID="screen-swapdone" layout="tabs" spooky="swapdone" bar={<RouteTabBar current="library" />}>
      <SwapDoneTitle />
      {id === '' ? (
        <NotFound />
      ) : (
        <QuerySection query={swap} placeholderHeight={PLACEHOLDER_HEIGHT}>
          {(v) => <SwapDone view={v} />}
        </QuerySection>
      )}
    </CreadScreen>
  );
}

function SwapDoneTitle() {
  const t = useCopy();
  return <Nav2 screen="swapdone" title={t('swapDone.title')} />;
}

function SwapDone({ view }: { readonly view: SwapView }) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const { swap } = view;
  const name = view.with.name;
  const done = swap.state === 'done';
  const ended = swap.state === 'called_off' || swap.state === 'lapsed';
  const agreedOn = toISODate(swap.agreedAt);
  const lapse = dayAndMonth(addDays(agreedOn, LAPSE_DAYS));
  return (
    <>
      <Slip view={view} />
      {ended ? (
        <ThemedText textStyle="lead2" colour="lead2Color" style={{ marginTop: s.blockMarginTop }} testID="swapdone-ended">
          {swap.state === 'lapsed' ? t('swapDone.lapsed') : t('swapDone.ended')}
        </ThemedText>
      ) : (
        <>
          <View style={{ marginTop: s.blockMarginTop }}>
            <BlockHead title={t('swapDone.meetUp')} note={t('swapDone.by', { day: lapse.day, month: lapse.month })} />
            <MeetRow view={view} />
            <Button
              variant="coal"
              icon="chat-teardrop-text"
              label={t('swapDone.message', { name })}
              onPress={() => open('swapchat', { swap: swap.id })}
              style={{ marginTop: MESSAGE_MARGIN_TOP }}
              testID="swapdone-message"
            />
          </View>
          <NoShow view={view} />
          <Handovers view={view} />
        </>
      )}
      <View accessible style={[styles.earned, { gap: s.earnedGap, marginTop: s.earnedMarginTop }]} testID="swapdone-seal">
        <WaxSeal emblem="arrows-down-up" tone="moss" pressed={done} />
        <View style={styles.text}>
          <ThemedText textStyle="earnedB" colour="earnedBColor">
            {done ? t('swapDone.sealNew') : t('swapDone.seal')}
          </ThemedText>
          <ThemedText textStyle="earned" colour="earnedColor">
            {done ? t('swapDone.sealDone', { received: view.received.title, given: view.given.title }) : t('swapDone.sealWait')}
          </ThemedText>
        </View>
      </View>
    </>
  );
}

/** The exchange slip (`.libcard.xslip`, index.html:1382-1394). */
function Slip({ view }: { readonly view: SwapView }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const policy = useMotionPolicy();
  // the slip is signed as it first opens after agreeing (59.6); later visits show it signed
  const [first] = useState(() => view.swap.state === 'open' && !SIGNED.has(view.swap.id));
  useEffect(() => {
    SIGNED.add(view.swap.id);
  }, [view.swap.id]);
  const calm = policy || !first;
  const me = useReaderCard().data?.name ?? '';
  const { swap } = view;
  const done = swap.state === 'done';
  const stampText = done ? t('swapDone.stampExchanged') : t('swapDone.stampAgreed');
  // signed on opening, then stamped; the Stamp thumps again when it turns to "Exchanged"
  const thump = useMemo(() => ({ trigger: stampText, delayMs: calm ? 0 : STAMP_DELAY_MS }), [stampText, calm]);
  // later visits show the Stamp still, but it thumps when it turns to "Exchanged" here (59.11)
  const [doneOnOpen] = useState(done);
  const stampStill = policy || (!first && done === doneOnOpen);
  return (
    <LibraryCard head={t('swapDone.slip', { no: swap.no })} tilt="slip" style={{ paddingBottom: s.xslipPaddingBottom }} testID="swapdone-slip">
      <View style={[styles.pair, { gap: s.xpairGap }]}>
        <SlipBook book={view.given} owner={me} />
        <Icon
          name="arrows-down-up"
          size={s.xpairIconFontSize}
          colour="xpairIconColor"
          style={{ transform: [{ rotate: `${s.xpairIconRotate}deg` }] }}
        />
        <SlipBook book={view.received} owner={view.with.name} />
      </View>
      <RuledArea slip>
        <RuledRow>
          <CardText>{admittedDate(toISODate(swap.agreedAt))}</CardText>
        </RuledRow>
        <RuledRow>
          <CardText>{t('swapDone.oneForOne')}</CardText>
        </RuledRow>
        <RuledRow style={[styles.sigs, { minHeight: s.xslipSigsMinHeight }]}>
          <Signed which={1} delayMs={SIGN_FIRST_DELAY_MS} calm={calm} />
          <Signed which={2} delayMs={SIGN_SECOND_DELAY_MS} calm={calm} />
        </RuledRow>
      </RuledArea>
      <View style={[styles.stamp, { right: s.xslipStampBigRight, bottom: s.xslipStampBigBottom }]}>
        <Stamp text={stampText} big thump={stampStill ? undefined : thump} testID="swapdone-stamp" />
      </View>
    </LibraryCard>
  );
}

const SlipBook = memo(function SlipBook({ book, owner }: { readonly book: PaperBook; readonly owner: string }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const source = coverSource(book.cover);
  const cover = { width: s.xpairCoverWidth, height: s.xpairCoverHeight, borderRadius: s.coverBorderRadius };
  return (
    <View style={[styles.figure, { gap: s.xpairFigureGap }]}>
      {source !== undefined ? (
        <Image accessible={false} source={source} resizeMode="cover" style={[cover, { boxShadow: [...tokens.shadow.cover] }]} />
      ) : (
        <View style={[cover, { backgroundColor: book.spine.cloth }]} />
      )}
      <CardText textStyle="xpairFigure" style={styles.center}>
        <CardText textStyle="xpairFigcaptionB">{book.title}</CardText>
        {'\n'}
        {t('swapDone.from', { owner })}
      </CardText>
    </View>
  );
});

/**
 * A signature written as it is signed: the drawing is revealed from left to right over `sign 1s`, the
 * way the Prototype's stroke dash runs along the pen line.
 */
const Signed = memo(function Signed({ which, delayMs, calm }: { readonly which: 1 | 2; readonly delayMs: number; readonly calm: boolean }) {
  const s = useTokens().size;
  const shown = useSharedValue(calm ? 1 : 0);
  useEffect(() => {
    if (calm) {
      shown.set(1);
      return;
    }
    shown.set(0);
    shown.set(withDelay(delayMs, withTiming(1, { duration: SIGN_MS, easing: Easing.out(Easing.ease) })));
  }, [calm, delayMs, shown]);
  const reveal = useAnimatedStyle(() => ({ width: s.sigWidth * shown.get() }));
  return (
    <View {...HIDDEN_FROM_SCREEN_READERS} style={{ width: s.sigWidth, height: s.sigHeight }}>
      <Animated.View style={[styles.reveal, reveal]}>
        <Signature which={which} testID={`swapdone-sig-${which}`} />
      </Animated.View>
    </View>
  );
});

/** The Meet_Up row (`.press.day.xmeet`, index.html:1397). */
function MeetRow({ view }: { readonly view: SwapView }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const open = useOpen();
  const m = view.swap.meetUp;
  const lapse = dayAndMonth(addDays(toISODate(view.swap.agreedAt), LAPSE_DAYS));
  const chipDay = m === undefined ? t('swapDone.unknownDay') : String(dayAndMonth(m.day).day);
  const chipMonth = m === undefined ? lapse.month : dayAndMonth(m.day).month;
  const text = m === undefined ? t('swapDone.noMeetUp') : t('swapDone.meetSet', { weekday: weekdayOf(m.day), time: m.time, place: m.place.name });
  // a meet-up whose day has gone no longer promises a reminder (device check)
  const today = toISODate(useNow());
  const sub = m === undefined ? t('swapDone.propose') : m.day < today ? t('swapDone.meetPast') : t('swapDone.reminder');
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => open('swapchat', m === undefined ? { swap: view.swap.id, meet: '1' } : { swap: view.swap.id })}
      testID="swapdone-meet"
    >
      <Press style={[styles.day, { gap: s.dayGap, minHeight: s.dayMinHeight, paddingVertical: s.xmeetPaddingVertical, paddingHorizontal: s.xmeetPaddingHorizontal }]}>
        <DateChip day={chipDay} month={chipMonth} />
        <View style={styles.text}>
          <ThemedText textStyle="dayP" testID="swapdone-meet-text">
            {text}
          </ThemedText>
          <ThemedText textStyle="daySmall" colour="daySmallColor" style={{ marginTop: s.daySmallMarginTop }}>
            {sub}
          </ThemedText>
        </View>
        <Icon name="caret-right" size={s.dayIconFontSize} colour="dayIconColor" />
      </Press>
    </Pressable>
  );
}

/**
 * The handover rows (index.html:1401-1404). UI review: each reader confirms only the book they
 * received, so the User's row for their own book is a status, not a button: it changes when the
 * other reader confirms it is in their hands.
 */
function Handovers({ view }: { readonly view: SwapView }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const picture = useRacePicture();
  const record = useRecordHandoverMutation();
  const { swap } = view;
  // the User is member `a` (asked) or `b` (the requester); `handover.a` is `bookA` changing hands
  const userIsA = view.given.id === swap.bookA;
  const gave = userIsA ? swap.handover.a : swap.handover.b;
  const got = userIsA ? swap.handover.b : swap.handover.a;
  const row = [styles.row, { gap: s.rowGap, minHeight: s.rowMinHeight, paddingVertical: s.rowPaddingVertical }];
  return (
    <Press rows style={{ marginTop: HANDOVER_MARGIN_TOP }} testID="swapdone-handovers">
      <View style={row}>
        <Avatar picture={picture(view.with.avatar)} />
        <View style={styles.text}>
          <BoldText text={t('swapDone.theirs', { name: view.with.name })} textStyle="rowP" />
          <ThemedText textStyle="rowSmall" colour="rowSmallColor" style={{ marginTop: s.rowSmallMarginTop }}>
            {t('swapDone.theirsSub')}
          </ThemedText>
        </View>
        <DoneButton
          key={`them-${String(got)}`}
          size="small"
          variant="coal"
          label={got ? t('swapDone.inHands') : t('swapDone.haveIt')}
          doneLabel={t('swapDone.inHands')}
          unavailable={got}
          run={() => record.mutateAsync({ swapId: swap.id, who: 'them' }).then(() => undefined)}
          testID="swapdone-have"
        />
      </View>
      <View style={[...row, { borderTopWidth: s.rowNextRowBorderTopWidth, borderTopColor: tokens.colour.rowNextRowBorderTopColor }]}>
        <Avatar picture={picture({ kind: 'self' })} />
        <View style={styles.text}>
          <BoldText text={t('swapDone.yours', { title: view.given.title })} textStyle="rowP" />
          <ThemedText textStyle="rowSmall" colour="rowSmallColor" style={{ marginTop: s.rowSmallMarginTop }}>
            {t('swapDone.yoursSubTheirs', { name: view.with.name })}
          </ThemedText>
        </View>
        <ThemedText textStyle="rowSmall" colour="rowSmallColor" style={styles.status} testID="swapdone-gave">
          {gave ? t('swapDone.theyHaveIt', { name: view.with.name }) : t('swapDone.waitingThem', { name: view.with.name })}
        </ThemedText>
      </View>
    </Press>
  );
}

/**
 * After the agreed meet-up time, while the books have not both changed hands (UI review): "Did you
 * meet?". "We met" leaves the handover rows to confirm; "We didn't" offers a new time in the chat or
 * calling the swap off (a second tap), with no penalty either way.
 */
/** The inner padding of the "Did you meet?" panel, as a `.press` row's. */
const NOSHOW_PADDING = 14;

function NoShow({ view }: { readonly view: SwapView }) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const now = useNow();
  const callOff = useCallOffSwapMutation();
  const [answer, setAnswer] = useState<'met' | 'missed' | null>(null);
  const { swap } = view;
  const m = swap.meetUp;
  if (m === undefined || swap.state !== 'open' || answer === 'met') return null;
  const [hh, mm] = m.time.split(':').map(Number);
  const [y, mo, d] = m.day.split('-').map(Number);
  const at = new Date(y, mo - 1, d, hh, mm).getTime();
  if (now < at || (swap.handover.a && swap.handover.b)) return null;
  return (
    <Press style={{ marginTop: HANDOVER_MARGIN_TOP, padding: NOSHOW_PADDING }} testID="swapdone-noshow">
      <ThemedText textStyle="dayP">{t('swapDone.didYouMeet', { place: m.place.name })}</ThemedText>
      {answer === null ? (
        <View style={[styles.pair, { gap: s.twin2Gap, marginTop: s.twin2MarginTop }]}>
          <View style={styles.figure}>
            <Button size="small" variant="coal" label={t('swapDone.weMet')} onPress={() => setAnswer('met')} testID="swapdone-met" />
          </View>
          <View style={styles.figure}>
            <Button size="small" variant="coal" label={t('swapDone.weDidNot')} onPress={() => setAnswer('missed')} testID="swapdone-missed" />
          </View>
        </View>
      ) : (
        <View style={{ marginTop: s.twin2MarginTop }}>
          <Button
            variant="coal"
            label={t('swapDone.newTime')}
            onPress={() => open('swapchat', { swap: swap.id, meet: '1' })}
            testID="swapdone-newtime"
          />
          <SettingDoneRow
            confirm
            label={t('chatSheet.callOff')}
            confirmLabel={t('chatSheet.callOffConfirm', { no: swap.no })}
            doneLabel={t('chatSheet.callOffDone')}
            run={() => callOff.mutateAsync(swap.id).then(() => undefined)}
            testID="swapdone-calloff"
          />
        </View>
      )}
    </Press>
  );
}

const styles = StyleSheet.create({
  // the User's own book: a status, read at the row's end
  status: { flexShrink: 0, maxWidth: '40%', textAlign: 'right' },
  // .xpair { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center }
  pair: { flexDirection: 'row', alignItems: 'center' },
  // .xpair figure { display: grid; justify-items: center; text-align: center }
  figure: { flex: 1, alignItems: 'center' },
  center: { textAlign: 'center' },
  // .xslip .sigs { justify-content: space-around }
  sigs: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  reveal: { overflow: 'hidden', height: '100%' },
  stamp: { position: 'absolute' },
  earned: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
  day: { flexDirection: 'row', alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
});
