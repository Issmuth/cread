/**
 * The Reader_Screen (`#reader`, screen 19; Requirements 37, 38, 39, 29.4 to 29.12, 36.7, 42.5, 42.6).
 *
 * A bare page in the reading aids' typeface, size, spacing and paper with the status bar hidden and
 * no header or Tab_Bar, in a strip between the pages either side (`usePageStrip`). A drag, or a tap
 * on the left or right of the page, turns it; a tap in the middle or a flick up zooms the strip out
 * to the Reader_Menu around it (`MenuChrome`), and a tap on the pages or a flick down zooms back in.
 * A tap on the bare page first closes the Dictionary_Sheet or note that is open. The foot shows the
 * next Checkpoint and the percentage, with the race's pace strip, and fades as the strip zooms out.
 * In Hunt_Mode the hunt bar sits over the page, taps are guesses and the strip does not zoom. After
 * dark only the one quiet corner web shows (the `reader` Spooky_Layer, 37.11), over the pages.
 *
 * The Reader_Menu_Screen's route opens this screen zoomed out (`startZoomed`).
 *
 * The page number at the foot and "Go to a page or chapter" on the Reader_Menu open the Go_To_Sheet
 * (user review, 30 Nov); the hunt bar's "Search" opens the Book_Search for the line and keeps
 * Hunt_Mode for the way back.
 */
import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, type GestureResponderEvent } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';

import { CreadScreen } from '@/components/frame';
import { useCopy } from '@/copy';
import type { BookId, NoteView } from '@/domain';
import { gateCheckpoint, gateOffset, nextCheckpoint, pageAt, pagesToCheckpoint, percentOf, sentenceAround } from '@/engines/readerLayout';
import { GuideTarget } from '@/guide/GuideTarget';
import { registerStage } from '@/guide/targets';
import { useOpen } from '@/navigation';
import { goToLimit } from '@/engines/hunt';
import { useCheckpoint, useNotesForBook, useDailyPart, useSavePositionMutation } from '@/query';
import { useAidsStore } from '@/state/aids';
import { readerPaper } from '@/theme/readingPaper';
import { useTokens } from '@/theme/ThemeProvider';

import { MenuChrome } from '../menu/MenuChrome';
import { FocusVeil } from '../reading/FocusVeil';
import { placeLabel } from '../reading/placeLabel';
import { useReaderBookLoad } from '../reading/useReaderBook';
import { isUserReader, useReadingBook } from '../reading/useReadingBook';
import { DictionarySheet } from './DictionarySheet';
import { GateLeaf } from './GateLeaf';
import { GoToSheet } from './GoToSheet';
import type { PressedWord } from './PageLine';
import { HuntBar } from './HuntBar';
import { HuntFound } from './HuntFound';
import { PageCard } from './PageCard';
import type { ShownPage } from './pagination/pagerSet';
import { usePageFit } from './pagination/usePageFit';
import { useScreenPages } from './pagination/useScreenPages';
import { ReaderPage } from './ReaderPage';
import { ReaderTextState } from './ReaderTextState';
import { ReadFoot } from './ReadFoot';
import { GoalLit } from './GoalLit';
import { useFocusBand } from './useFocusBand';
import { useGoalLit } from './useGoalLit';
import { QuestDone } from './QuestDone';
import { useQuestDone } from './useQuestDone';
import { useHunt } from './useHunt';
import { usePageStrip } from './usePageStrip';
import { useReadAloud } from './useReadAloud';
import { useOpenAt, useReadAlongEntry, useReaderTarget, useTurns } from './useReaderController';

const ignore = () => undefined;

/** Space between the hunt bar's foot and the first line of the page under it. */
const HUNT_BAR_GAP = 16;

export function ReaderScreen({ startZoomed = false }: { readonly startZoomed?: boolean }) {
  const t = useCopy();
  const tokens = useTokens();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const open = useOpen();
  const { bookId, target } = useReaderTarget();
  const load = useReaderBookLoad(bookId);
  const book = load.book;
  const reading = useReadingBook(bookId);
  const hunt = useHunt(bookId, target?.hunt === true);
  const aids = useAidsStore(useShallow((s) => ({ typeface: s.typeface, size: s.size, spacing: s.spacing, paper: s.paper, lineFocus: s.lineFocus })));
  // in Hunt_Mode the text starts under the hunt bar as laid out (its clue wraps to any number of lines)
  const [huntBarHeight, setHuntBarHeight] = useState(0);
  const top = hunt.active
    ? Math.max(tokens.size.huntingPagePaddingTop, Math.ceil(tokens.size.huntBarTop + huntBarHeight + HUNT_BAR_GAP))
    : tokens.size.pagePaddingTop;
  const fit = usePageFit(aids, { top, bottom: tokens.size.pagePaddingBottom });
  // no page is laid out before the reading face has loaded: the stand-in widths set narrow lines
  const laid = fit.ready ? book : null;
  // the gate: no text past the first unpassed Checkpoint's page; unknown while they load (a failed
  // load, such as offline with nothing kept, leaves the book open)
  const cps = reading.checkpoints;
  const gate = useMemo(
    () =>
      book === null ? null : cps.data !== undefined ? gateOffset(book.canonicalOffsets, reading.marks) : cps.isError ? null : undefined,
    [book, cps.data, cps.isError, reading.marks],
  );
  const gateMark = gateCheckpoint(reading.marks);
  // the gate's Checkpoint is read ahead, so its screen opens with the question already there
  useCheckpoint(gateMark?.id ?? '', { enabled: gateMark !== null });
  const pages = useScreenPages(laid, fit, gate);
  // opening a book saves its place as it stands, which makes it today's book on the Today_Screen at once
  // instead of after the first counted page (user, 4 Dec)
  const { mutate: savePosition } = useSavePositionMutation();
  const openedBook = useCallback(
    (id: BookId, saved: number) => savePosition({ bookId: id, positionOffset: saved }),
    [savePosition],
  );
  const huntStart = !hunt.ready ? undefined : hunt.start;
  useOpenAt({
    book: laid,
    target,
    saved: reading.state.data?.positionOffset ?? null,
    huntStart,
    pages,
    hunting: hunt.active,
    onOpen: openedBook,
  });

  const furthest = reading.state.data?.furthestPage ?? null;
  const part = useDailyPart(bookId ?? '', { enabled: bookId !== null }).data ?? null;
  const readAlongEntry = useReadAlongEntry();
  const goalLit = useGoalLit();
  const questDone = useQuestDone();
  const turns = useTurns({
    book,
    pages,
    furthest,
    checkpoints: reading.marks,
    hunting: hunt.active,
    part,
    entry: readAlongEntry,
    onRead: goalLit.read,
  });
  const band = useFocusBand(pages.shown?.lines ?? [], fit, aids.lineFocus);
  const strip = usePageStrip({
    forward: turns.forward,
    backward: turns.backward,
    canBack: pages.previous !== null,
    canOn: pages.next !== null || pages.gated,
    zoomable: !hunt.active,
    startZoomed,
    band: { enabled: aids.lineFocus, top: band.top, height: band.height, moveTo: band.moveTo },
  });
  const turnOn = () => strip.turnBy(1);
  const turnBack = () => strip.turnBy(-1);
  const say = useReadAloud(book?.text ?? null, pages.shown, turnOn);
  // the shared value alone: a worklet that read `strip` would copy the whole strip, gesture and all
  const zoom = strip.zoom;
  const footFade = useAnimatedStyle(() => ({ opacity: 1 - zoom.get() }));
  // back from the Checkpoint_Screen: the strip leaves the gate's leaf for the page
  const focused = useIsFocused();
  const { release } = strip;
  useEffect(() => {
    if (focused) release();
  }, [focused, release]);

  const notes = useNotesForBook(bookId ?? '', { enabled: bookId !== null });
  // the word long-pressed on the page, whose Word_Sheet is open (decision I84)
  const [word, setWord] = useState<PressedWord | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [noteId, setNoteId] = useState<string | null>(null);
  const [goTo, setGoTo] = useState(false);

  const paper = readerPaper(tokens, aids.paper);
  const sheet = { colour: paper.background, texture: paper.texture };
  const backdrop = tokens.colour.phoneDarkBackground;
  const shown = pages.shown;
  const pagesInBook = book?.pages ?? 0;
  const page = book !== null && pages.position !== null ? pageAt(book.canonicalOffsets, pages.position) : 0;
  const percent = percentOf(page, pagesInBook);
  // counted to the last Canonical_Page the screen shows: one ending in the checkpoint's page holds it (device review)
  const lastShown = book !== null && shown !== null ? pageAt(book.canonicalOffsets, Math.max(shown.start, shown.end - 1)) : page;
  const next = nextCheckpoint(reading.marks, page);
  const pagesTo = pagesToCheckpoint(reading.marks, page, lastShown);
  const race = reading.race;
  const pace = race === null ? null : race.readers.filter((r) => r.reader.avatar.kind !== 'self').map((r) => percentOf(r.furthestPage, pagesInBook));
  const shownNotes = notes.data?.shown ?? [];
  const goLimit = goToLimit(pagesInBook, furthest ?? 0, page);
  const openGoTo = () => {
    setSheetOpen(false);
    setNoteId(null);
    if (strip.zoomed) strip.setZoom(false);
    setGoTo(true);
  };
  // the route's position params move the page (`useOpenAt`), as a Contents row or a search result does
  const goToPage = (n: number) => {
    setGoTo(false);
    router.setParams({ page: String(n) });
  };
  const goToChapter = (n: number) => {
    setGoTo(false);
    router.setParams({ chapter: String(n) });
  };

  const closeAll = () => {
    setSheetOpen(false);
    setWord(null);
    setNoteId(null);
  };
  const tapPage = (e: GestureResponderEvent) => {
    // a hunt guesses on the lines, which the zoomed-out view cannot take: a tap there zooms back in
    if (hunt.active) {
      if (strip.zoomed) strip.setZoom(false);
      return;
    }
    if (sheetOpen || noteId !== null) closeAll();
    else strip.tap(e.nativeEvent.pageX);
  };
  // a hunt opened over the zoomed-out menu shows the page to guess on (device review: taps did nothing)
  const { zoomed, setZoom } = strip;
  useEffect(() => {
    if (hunt.active && zoomed) setZoom(false);
  }, [hunt.active, zoomed, setZoom]);
  // the Guide zooms out to show the Reader_Menu, and back in to show the page (user review, 4 Dec)
  const zoomedNow = useRef(zoomed);
  useEffect(() => {
    zoomedNow.current = zoomed;
  }, [zoomed]);
  useEffect(() => {
    if (!focused) return;
    return registerStage('reader', (stage) => {
      const out = stage === 'menu';
      if (zoomedNow.current === out) return false;
      zoomedNow.current = out;
      setZoom(out);
      return true;
    });
  }, [setZoom, focused]);
  const writerName = (note: NoteView) => (note.writer.avatar.kind === 'self' ? t('contents.you') : note.writer.name);

  /** A page beside the shown one: the same marks, no touches. */
  const beside = (p: ShownPage, place: number) =>
    book === null ? null : (
      <PageCard key={p.start} left={place * strip.pitch} width={window.width} height={window.height} paper={sheet} zoom={strip.zoom} scale={strip.scale} beside>
        <ReaderPage
          book={book}
          page={p}
          fit={fit}
          ink={paper.ink}
          notes={shownNotes}
          openNote={null}
          selected={null}
          hunt={null}
          huntFound={false}
          hunting={false}
          say={null}
          writerName={writerName}
          onWord={ignore}
          onNote={ignore}
          onHit={ignore}
          onMiss={ignore}
        />
      </PageCard>
    );

  return (
    <CreadScreen
      layout="reader"
      spooky="reader"
      // Folio's tips on the page and its menu, while the page shows (not while hunting)
      guide={hunt.active || book === null || shown === null ? undefined : 'reader'}
      websAbove
      paper={{ colour: backdrop, texture: false }}
      bars={{ statusHidden: !strip.zoomed, top: strip.zoomed ? backdrop : paper.background, bottom: strip.zoomed ? backdrop : paper.background }}
      testID="screen-reader"
    >
      <GestureDetector gesture={strip.gesture}>
        <Pressable
          accessible={strip.zoomed}
          accessibilityRole={strip.zoomed ? 'button' : undefined}
          accessibilityLabel={strip.zoomed ? t('readerMenu.backToPage') : undefined}
          style={StyleSheet.absoluteFill}
          onPress={tapPage}
          testID="reader-pages"
        >
          <Animated.View pointerEvents={strip.zoomed ? 'none' : 'box-none'} style={[StyleSheet.absoluteFill, strip.zoomStyle]}>
            <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, strip.stripStyle]}>
              {pages.previous !== null ? beside(pages.previous, strip.index - 1) : null}
              {book !== null && shown !== null ? (
                <PageCard
                  key={shown.start}
                  left={strip.index * strip.pitch}
                  width={window.width}
                  height={window.height}
                  paper={sheet}
                  zoom={strip.zoom}
                  scale={strip.scale}
                  beside={false}
                  testID="reader-page"
                >
                  <ReaderPage
                    book={book}
                    page={shown}
                    fit={fit}
                    ink={paper.ink}
                    notes={shownNotes}
                    openNote={noteId}
                    selected={sheetOpen ? word : null}
                    hunt={hunt.line === null ? null : { start: hunt.line.start, end: hunt.line.end }}
                    huntFound={hunt.found}
                    hunting={hunt.active}
                    say={say}
                    writerName={writerName}
                    onTap={tapPage}
                    onWord={(w) => {
                      setNoteId(null);
                      setWord(w);
                      setSheetOpen(true);
                    }}
                    onNote={(id) => {
                      setNoteId((current) => (current === id ? null : id));
                      setSheetOpen(false);
                    }}
                    onHit={hunt.hit}
                    onMiss={hunt.miss}
                    onNext={turnOn}
                    onPrevious={turnBack}
                  />
                </PageCard>
              ) : null}
              {pages.next !== null ? beside(pages.next, strip.index + 1) : null}
              {pages.next === null && pages.gated && gateMark !== null ? (
                <PageCard
                  key={`gate-${gateMark.id}`}
                  left={(strip.index + 1) * strip.pitch}
                  width={window.width}
                  height={window.height}
                  paper={{ colour: backdrop, texture: false }}
                  zoom={strip.zoom}
                  scale={strip.scale}
                  beside
                >
                  <GateLeaf page={gateMark.page} />
                </PageCard>
              ) : null}
            </Animated.View>
          </Animated.View>
          <FocusVeil visible={aids.lineFocus && shown !== null && !strip.zoomed} top={band.top} height={band.height} veil={paper.veil} />
        </Pressable>
      </GestureDetector>
      {/* the page, for the Guide's tips on its tap zones and words */}
      <GuideTarget id="pages" style={StyleSheet.absoluteFill} />
      {hunt.active && hunt.line !== null ? (
        <HuntBar
          clue={hunt.line.clue}
          place={hunt.place === null ? '' : placeLabel(t, hunt.place)}
          message={hunt.message}
          onBack={() => open('quests')}
          onHeight={setHuntBarHeight}
          next={hunt.next}
          onNext={hunt.huntNext}
          onSearch={() => {
            if (bookId === null) return;
            hunt.keep();
            open('booksearch', { book: bookId, hunt: '1' });
          }}
        />
      ) : null}
      <Animated.View pointerEvents={strip.zoomed ? 'none' : 'box-none'} style={[StyleSheet.absoluteFill, footFade]}>
        <ReadFoot
          pagesTo={pagesTo}
          percent={percent}
          page={page}
          pages={pagesInBook}
          bottomInset={insets.bottom}
          disabled={hunt.active}
          onPage={book !== null ? openGoTo : undefined}
          onCheckpoint={() => {
            if (bookId !== null && next !== null) open('checkpoint', { book: bookId, checkpoint: next.mark.id });
          }}
          pace={race !== null && isUserReader(race) ? pace : null}
        />
      </Animated.View>
      {questDone.shown !== null && goalLit.days === null && focused && !strip.zoomed ? (
        <QuestDone key={questDone.shown.key} quest={questDone.shown} topInset={insets.top} onDone={questDone.done} />
      ) : null}
      {hunt.celebration !== null ? (
        <HuntFound key={hunt.celebration.key} celebration={hunt.celebration} bottomInset={insets.bottom} onDone={hunt.celebrated} />
      ) : null}
      {goalLit.days !== null && !strip.zoomed ? <GoalLit days={goalLit.days} bottomInset={insets.bottom} onDone={goalLit.done} /> : null}
      {bookId !== null ? <MenuChrome bookId={bookId} page={page} pages={pagesInBook} zoom={strip.zoom} open={strip.zoomed} onGoTo={book !== null ? openGoTo : undefined} /> : null}
      {bookId !== null ? (
        <DictionarySheet
          word={word?.lookup ?? null}
          printed={word?.word}
          context={book !== null && word !== null ? sentenceAround(book.text, word.start, word.end) : ''}
          open={sheetOpen && !hunt.active}
          bookId={bookId}
          page={book !== null && word !== null ? pageAt(book.canonicalOffsets, word.start) : 1}
          onClose={() => setSheetOpen(false)}
        />
      ) : null}
      {book !== null ? (
        <GoToSheet
          open={goTo}
          onClose={() => setGoTo(false)}
          book={book}
          page={Math.max(1, page)}
          limit={goLimit}
          onPage={goToPage}
          onChapter={goToChapter}
        />
      ) : null}
      {load.status === 'unavailable' || shown === null ? (
        <ReaderTextState state={load.status === 'unavailable' ? 'unavailable' : 'loading'} width={window.width} onRetry={load.retry} />
      ) : null}
    </CreadScreen>
  );
}
