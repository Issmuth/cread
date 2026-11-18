/**
 * The Reader_Screen's book, place and turns (17.5, 17.6, 17.9, 29.4, 36.6, 37.2, 37.8 to 37.10).
 *
 * - The book is the `book` param, else the User's current book. It opens at the place the params
 *   name (`at`, `page`, `chapter`, or the hunt sentence) or at the saved position; once moved there
 *   the position params are cleared, so a later control naming a place moves this screen again.
 * - A forward turn records the pages read past for the first time, saves the position (not in
 *   Hunt_Mode) and opens the Checkpoint_Screen, the Chapter_Done_Screen or the Finished_Screen as
 *   `forwardTurn` decides. Each turn reports whether the page moved, so the page strip either
 *   settles on the new page or springs back.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

import type { BookId } from '@/domain';
import { forwardTurn, type CheckpointMark } from '@/engines/readerLayout';
import { parseReaderParams, useOpen } from '@/navigation';
import { useRecordPageTurnMutation, useSavePositionMutation, useTodaySummary } from '@/query';

import type { ReaderBook } from '../reading/useReaderBook';
import type { ShownPage } from './pagination/pagerSet';
import type { ScreenPages } from './pagination/useScreenPages';

/** The book named by the route, or the User's current book; whether Hunt_Mode was asked for. */
export function useReaderTarget() {
  const params = useLocalSearchParams<{ book?: string; page?: string; chapter?: string; at?: string; hunt?: string }>();
  const target = parseReaderParams(params);
  const today = useTodaySummary({ enabled: target === null });
  const bookId: BookId | null = target?.book ?? today.data?.currentBookId ?? null;
  return { bookId, target };
}

type Target = ReturnType<typeof useReaderTarget>['target'];

export interface OpenAtInput {
  readonly book: ReaderBook | null;
  readonly target: Target;
  /** The saved position, once the reading state has loaded. */
  readonly saved: number | null;
  /** The hunt sentence's start once known, `undefined` while the hunt is still loading. */
  readonly huntStart: number | null | undefined;
  readonly pages: ScreenPages;
}

/** Opens the book at its place, and moves it when a control names another place (17.9). */
export function useOpenAt({ book, target, saved, huntStart, pages }: OpenAtInput): void {
  const opened = useRef<string | null>(null);
  const { show } = pages;
  const at = target?.at;
  const page = target?.page;
  const chapter = target?.chapter;
  const hunt = target?.hunt === true;
  const named = at !== undefined || page !== undefined || chapter !== undefined || hunt;

  useEffect(() => {
    if (book === null || saved === null) return;
    if (opened.current === book.id && !named) return;
    if (hunt && huntStart === undefined) return;
    let offset = saved;
    if (at !== undefined) offset = at;
    else if (page !== undefined) offset = book.canonicalOffsets[Math.min(page, book.pages) - 1];
    else if (chapter !== undefined) {
      offset = (book.chapters.find((c) => c.number >= chapter) ?? book.chapters[book.chapters.length - 1]).start;
    } else if (hunt && huntStart !== null && huntStart !== undefined) offset = huntStart;
    opened.current = book.id;
    show(Math.min(Math.max(0, offset), Math.max(0, book.text.length - 1)));
    if (named) router.setParams({ at: undefined, page: undefined, chapter: undefined, hunt: undefined });
  }, [book, saved, at, page, chapter, hunt, named, huntStart, show]);
}

export interface TurnsInput {
  readonly book: ReaderBook | null;
  readonly pages: ScreenPages;
  readonly furthest: number | null;
  readonly checkpoints: readonly CheckpointMark[];
  readonly hunting: boolean;
}

export function useTurns({ book, pages, furthest, checkpoints, hunting }: TurnsInput) {
  const open = useOpen();
  const record = useRecordPageTurnMutation();
  const save = useSavePositionMutation();
  const read = useRef<number>(0);
  useEffect(() => {
    if (furthest !== null) read.current = Math.max(read.current, furthest);
  }, [furthest]);
  const { mutate: recordTurn } = record;
  const { mutate: savePosition } = save;

  const moved = useCallback(
    (page: ShownPage) => {
      if (book === null) return;
      pages.showPage(page);
      if (!hunting) savePosition({ bookId: book.id, positionOffset: page.start });
    },
    [book, pages, hunting, savePosition],
  );

  /** Turns on; true when the next page is now shown. */
  const forward = useCallback((): boolean => {
    const shown = pages.shown;
    if (book === null || shown === null) return false;
    const next = pages.next;
    const lastChapter = shown.chapter === book.chapters.length - 1;
    if (next === null && !(shown.lastOfChapter && lastChapter)) return false; // the new layout is not ready
    const turn = forwardTurn({
      canonicalOffsets: book.canonicalOffsets,
      furthest: read.current,
      readTo: shown.end,
      checkpoints,
      lastOfChapter: shown.lastOfChapter,
      chapter: book.chapters[shown.chapter].number,
      lastChapter,
    });
    if (turn.newFurthest !== null) {
      read.current = turn.newFurthest;
      recordTurn({ bookId: book.id, canonicalPage: turn.newFurthest });
    }
    const advanced = turn.advance && next !== null;
    if (advanced) moved(next);
    const { outcome } = turn;
    if (outcome.kind === 'checkpoint') open('checkpoint', { book: book.id, checkpoint: outcome.id });
    else if (outcome.kind === 'chapterDone') open('done', { book: book.id, chapter: String(outcome.chapter) });
    else if (outcome.kind === 'finished') open('finished', { book: book.id });
    return advanced;
  }, [book, pages, checkpoints, recordTurn, moved, open]);

  /** Turns back; true when the previous page is now shown. */
  const backward = useCallback((): boolean => {
    const previous = pages.previous;
    if (previous === null) return false;
    moved(previous);
    return true;
  }, [pages, moved]);

  return { forward, backward };
}
