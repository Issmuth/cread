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
 */
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, type GestureResponderEvent } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';

import { CreadScreen } from '@/components/frame';
import { useCopy } from '@/copy';
import type { NoteView } from '@/domain';
import { nextCheckpoint, pageAt, pagesToCheckpoint, percentOf, sentenceAround } from '@/engines/readerLayout';
import { useOpen } from '@/navigation';
import { useNotesForBook, useDailyPart } from '@/query';
import { useAidsStore } from '@/state/aids';
import { readerPaper } from '@/theme/readingPaper';
import { useTokens } from '@/theme/ThemeProvider';

import { MenuChrome } from '../menu/MenuChrome';
import { FocusVeil } from '../reading/FocusVeil';
import { useReaderBook } from '../reading/useReaderBook';
import { isUserReader, useReadingBook } from '../reading/useReadingBook';
import { DictionarySheet } from './DictionarySheet';
import type { PressedWord } from './PageLine';
import { HuntBar } from './HuntBar';
import { PageCard } from './PageCard';
import type { ShownPage } from './pagination/pagerSet';
import { usePageFit } from './pagination/usePageFit';
import { useScreenPages } from './pagination/useScreenPages';
import { ReaderPage } from './ReaderPage';
import { ReadFoot } from './ReadFoot';
import { useFocusBand } from './useFocusBand';
import { useHunt } from './useHunt';
import { usePageStrip } from './usePageStrip';
import { useReadAloud } from './useReadAloud';
import { useOpenAt, useReadAlongEntry, useReaderTarget, useTurns } from './useReaderController';

const ignore = () => undefined;

export function ReaderScreen({ startZoomed = false }: { readonly startZoomed?: boolean }) {
  const t = useCopy();
  const tokens = useTokens();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const open = useOpen();
  const { bookId, target } = useReaderTarget();
  const book = useReaderBook(bookId);
  const reading = useReadingBook(bookId);
  const hunt = useHunt(bookId, target?.hunt === true);
  const aids = useAidsStore(useShallow((s) => ({ typeface: s.typeface, size: s.size, spacing: s.spacing, paper: s.paper, lineFocus: s.lineFocus })));
  const top = hunt.active ? tokens.size.huntingPagePaddingTop : tokens.size.pagePaddingTop;
  const fit = usePageFit(aids, { top, bottom: tokens.size.pagePaddingBottom });
  const pages = useScreenPages(book, fit);
  const huntStart = !hunt.ready ? undefined : (hunt.line?.start ?? null);
  useOpenAt({ book, target, saved: reading.state.data?.positionOffset ?? null, huntStart, pages });

  const furthest = reading.state.data?.furthestPage ?? null;
  const part = useDailyPart(bookId ?? '', { enabled: bookId !== null }).data ?? null;
  const readAlongEntry = useReadAlongEntry();
  const turns = useTurns({ book, pages, furthest, checkpoints: reading.marks, hunting: hunt.active, part, entry: readAlongEntry });
  const band = useFocusBand(pages.shown?.lines ?? [], fit, aids.lineFocus);
  const strip = usePageStrip({
    forward: turns.forward,
    backward: turns.backward,
    canBack: pages.previous !== null,
    canOn: pages.next !== null,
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

  const notes = useNotesForBook(bookId ?? '', { enabled: bookId !== null });
  // the word long-pressed on the page, whose Word_Sheet is open (decision I84)
  const [word, setWord] = useState<PressedWord | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [noteId, setNoteId] = useState<string | null>(null);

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
            </Animated.View>
          </Animated.View>
          <FocusVeil visible={aids.lineFocus && shown !== null && !strip.zoomed} top={band.top} height={band.height} veil={paper.veil} />
        </Pressable>
      </GestureDetector>
      {hunt.active && hunt.line !== null ? (
        <HuntBar clue={hunt.line.clue} message={hunt.message} onBack={() => open('quests')} />
      ) : null}
      <Animated.View pointerEvents={strip.zoomed ? 'none' : 'box-none'} style={[StyleSheet.absoluteFill, footFade]}>
        <ReadFoot
          pagesTo={pagesTo}
          percent={percent}
          paper={paper.background}
          bottomInset={insets.bottom}
          disabled={hunt.active}
          onCheckpoint={() => {
            if (bookId !== null && next !== null) open('checkpoint', { book: bookId, checkpoint: next.mark.id });
          }}
          pace={race !== null && isUserReader(race) ? pace : null}
        />
      </Animated.View>
      {bookId !== null ? <MenuChrome bookId={bookId} page={page} pages={pagesInBook} zoom={strip.zoom} open={strip.zoomed} /> : null}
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
    </CreadScreen>
  );
}
