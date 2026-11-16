/**
 * The Reader_Screen (`#reader`, screen 19; Requirements 37, 38, 29.4 to 29.12, 36.7, 42.5, 42.6).
 *
 * A bare page in the reading aids' typeface, size, spacing and paper with the status bar hidden and
 * no header or Tab_Bar. A swipe turns the page; a tap on the bare page opens the Reader_Menu_Screen,
 * or closes the Dictionary_Sheet or note that is open. The foot shows the next Checkpoint and the
 * percentage, with the race's pace strip. In Hunt_Mode the hunt bar sits over the page and taps are
 * guesses. After dark only the one quiet corner web shows (the `reader` Spooky_Layer, 37.11).
 */
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';

import { CreadScreen } from '@/components/frame';
import { useCopy } from '@/copy';
import type { NoteView } from '@/domain';
import { nextCheckpoint, pageAt, percentOf } from '@/engines/readerLayout';
import { useOpen } from '@/navigation';
import { useDictionary, useNotesForBook } from '@/query';
import { useAidsStore } from '@/state/aids';
import { readerPaper } from '@/theme/readingPaper';
import { useTokens } from '@/theme/ThemeProvider';

import { FocusVeil } from '../reading/FocusVeil';
import { useReaderBook } from '../reading/useReaderBook';
import { isUserReader, useReadingBook } from '../reading/useReadingBook';
import { DictionarySheet } from './DictionarySheet';
import { HuntBar } from './HuntBar';
import { usePageFit } from './pagination/usePageFit';
import { useScreenPages } from './pagination/useScreenPages';
import { ReaderPage } from './ReaderPage';
import { ReadFoot } from './ReadFoot';
import { useFocusBand } from './useFocusBand';
import { useHunt } from './useHunt';
import { useReadAloud } from './useReadAloud';
import { useOpenAt, useReaderTarget, useTurns } from './useReaderController';
import { usePageGestures, usePageTurnMotion } from './useReaderGestures';

export function ReaderScreen() {
  const t = useCopy();
  const tokens = useTokens();
  const insets = useSafeAreaInsets();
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

  const motion = usePageTurnMotion();
  const furthest = reading.state.data?.furthestPage ?? null;
  const turns = useTurns({ book, pages, furthest, checkpoints: reading.marks, hunting: hunt.active, onTurned: motion.onTurned });
  const say = useReadAloud(book?.text ?? null, pages.shown, turns.forward);
  const band = useFocusBand(pages.shown?.lines ?? [], fit, aids.lineFocus);
  const gesture = usePageGestures(turns.forward, turns.backward, { enabled: aids.lineFocus, onBand: band.onBand, moveTo: band.moveTo });

  const dictionary = useDictionary();
  const notes = useNotesForBook(bookId ?? '', { enabled: bookId !== null });
  const [word, setWord] = useState<{ word: string; start: number } | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [noteId, setNoteId] = useState<string | null>(null);

  const paper = readerPaper(tokens, aids.paper);
  const shown = pages.shown;
  const pagesInBook = book?.pages ?? 0;
  const page = book !== null && pages.position !== null ? pageAt(book.canonicalOffsets, pages.position) : 0;
  const percent = percentOf(page, pagesInBook);
  const next = nextCheckpoint(reading.marks, page);
  const race = reading.race;
  const pace = race === null ? null : race.readers.filter((r) => r.reader.avatar.kind !== 'self').map((r) => percentOf(r.furthestPage, pagesInBook));
  const entries = dictionary.data ?? [];
  const entry = entries.find((e) => e.word === word?.word) ?? null;

  const closeAll = () => {
    setSheetOpen(false);
    setWord(null);
    setNoteId(null);
  };
  const tapPage = () => {
    if (hunt.active) return;
    if (sheetOpen || noteId !== null) closeAll();
    else if (bookId !== null) open('menu', { book: bookId });
  };
  const writerName = (note: NoteView) => (note.writer.avatar.kind === 'self' ? t('contents.you') : note.writer.name);

  return (
    <CreadScreen layout="reader" spooky="reader" paper={{ colour: paper.background, texture: paper.texture }} testID="screen-reader">
      <GestureDetector gesture={gesture}>
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={tapPage}>
          <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, motion.turnStyle]}>
            {book !== null && shown !== null ? (
              <ReaderPage
                book={book}
                page={shown}
                fit={fit}
                ink={paper.ink}
                words={entries.map((e) => e.word)}
                notes={notes.data?.shown ?? []}
                openNote={noteId}
                selected={sheetOpen ? (word?.start ?? null) : null}
                hunt={hunt.line === null ? null : { start: hunt.line.start, end: hunt.line.end }}
                huntFound={hunt.found}
                hunting={hunt.active}
                say={say}
                writerName={writerName}
                onWord={(w, start) => {
                  setNoteId(null);
                  setWord({ word: w, start });
                  setSheetOpen(true);
                }}
                onNote={(id) => {
                  setNoteId((current) => (current === id ? null : id));
                  setSheetOpen(false);
                }}
                onHit={hunt.hit}
                onMiss={hunt.miss}
                onNext={turns.forward}
                onPrevious={turns.backward}
              />
            ) : null}
          </Animated.View>
          <FocusVeil visible={aids.lineFocus && shown !== null} top={band.top} height={band.height} veil={paper.veil} />
        </Pressable>
      </GestureDetector>
      {hunt.active && hunt.line !== null ? (
        <HuntBar clue={hunt.line.clue} message={hunt.message} onBack={() => open('quests')} />
      ) : null}
      <ReadFoot
        pagesTo={next?.pagesTo ?? null}
        percent={percent}
        paper={paper.background}
        bottomInset={insets.bottom}
        disabled={hunt.active}
        onCheckpoint={() => {
          if (bookId !== null && next !== null) open('checkpoint', { book: bookId, checkpoint: next.mark.id });
        }}
        pace={race !== null && isUserReader(race) ? pace : null}
      />
      {bookId !== null ? (
        <DictionarySheet
          entry={entry}
          open={sheetOpen && !hunt.active}
          bookId={bookId}
          page={book !== null && word !== null ? pageAt(book.canonicalOffsets, word.start) : 1}
          onClose={() => setSheetOpen(false)}
        />
      ) : null}
    </CreadScreen>
  );
}
