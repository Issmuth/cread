/**
 * Hunt_Mode on the Reader_Screen (29.4 to 29.8, 29.10, 29.12, app.js:622-632). It starts when the
 * Reader_Screen is opened with `hunt` on the book of the line to hunt and ends when the screen stops
 * being the current screen, except for the Book_Search opened from the hunt bar (`keep`), whose Back
 * returns to the hunt. A tap on the target sentence adds the found line once (taps while that call is
 * pending are ignored); a tap elsewhere in a paragraph shows the miss hint.
 *
 * The line hunted is the week's first line not found yet (`nextHuntLine`, user review 30 Nov: a found
 * line stayed the hunt). Once found it stays on the page, highlighted, for the celebration, and the
 * hunt bar offers the next one (`next`): "Next line" opens Hunt_Mode on it when it is in this book and
 * read far enough, else the reader is told where it waits.
 *
 * The hunt only starts once the User has read through the line's chapter (`huntReach`, user review
 * 30 Nov), and it opens at that chapter's heading (`start`), not on the line's own page.
 */
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';

import { useCopy } from '@/copy';
import type { BookId, HuntLine } from '@/domain';
import { nextHuntLine, type BookPlace } from '@/engines/hunt';
import { useMarkHuntLineFoundMutation, useQuestBoard } from '@/query';

import { useHuntReach } from '../reading/useHuntReach';
import type { HuntCelebration } from './HuntFound';

type Say = 'none' | 'found' | 'miss' | 'failed';

/** After a find: the next line is here to hunt now, waits further on or in another book, or there is none. */
export type HuntNext = 'here' | 'later' | 'none';

export interface Hunt {
  /** The quest board has loaded or failed, so the hunt sentence is known (or there is none). */
  readonly ready: boolean;
  readonly active: boolean;
  readonly line: HuntLine | null;
  /** Where Hunt_Mode opens (the line's chapter heading); null without an open hunt on this book. */
  readonly start: number | null;
  /** The line's chapter, for the hunt bar. */
  readonly place: BookPlace | null;
  /** Whether the target sentence shows the `#huntLine.found` highlight. */
  readonly found: boolean;
  /** The message line, or '' for none. */
  readonly message: string;
  /** Once the line is found, what comes next; null before. */
  readonly next: HuntNext | null;
  /** Starts Hunt_Mode on the next line, at its chapter. */
  readonly huntNext: () => void;
  /** A tap on the target sentence, with the touch in screen points (null from a screen reader). */
  readonly hit: (at: { readonly x: number; readonly y: number } | null) => void;
  /** A new find to celebrate (`HuntFound`), until `celebrated` is called. */
  readonly celebration: HuntCelebration | null;
  readonly celebrated: () => void;
  /** A miss inside a paragraph: shows the hint. */
  readonly miss: () => void;
  /** Keeps Hunt_Mode through the next time the screen loses focus (the hunt's Book_Search). */
  readonly keep: () => void;
}

export function useHunt(bookId: BookId | null, requested: boolean): Hunt {
  const t = useCopy();
  const board = useQuestBoard({ enabled: requested || bookId !== null });
  const mark = useMarkHuntLineFoundMutation();
  const [active, setActive] = useState(requested);
  const [say, setSay] = useState<Say>('none');
  /** The line found in this hunt, kept on the page after the week moves on to the next. */
  const [pinned, setPinned] = useState<string | null>(null);
  const kept = useRef(false);
  const [celebration, setCelebration] = useState<HuntCelebration | null>(null);

  // the board's lines, with a find the board has not refetched yet
  const boardLines = board.data?.hunt.lines;
  const saved = mark.data;
  const lines = useMemo(() => {
    const finds = new Set(saved?.lines.filter((l) => l.found).map((l) => l.id) ?? []);
    return (boardLines ?? []).map((l) => (l.found || !finds.has(l.id) ? l : { ...l, found: true }));
  }, [boardLines, saved]);
  const next = nextHuntLine({ lines });
  const line = (pinned === null ? null : lines.find((l) => l.id === pinned)) ?? next;
  const reach = useHuntReach(line !== null && line.bookId === bookId ? line : null);
  const nextReach = useHuntReach(pinned !== null && next !== null && next.bookId === bookId ? next : null);
  // on this book and read far enough: a hunt ahead of the reader never starts
  const onBook = line !== null && line.bookId === bookId && reach?.reached === true;

  // Each request starts Hunt_Mode afresh on the next line (state derived from the params while rendering).
  const [wasRequested, setWasRequested] = useState(requested);
  if (requested !== wasRequested) {
    setWasRequested(requested);
    if (requested) {
      setActive(true);
      setSay('none');
      setPinned(null);
    }
  }

  // Leaving the screen in any way ends Hunt_Mode (29.8).
  useFocusEffect(
    useCallback(
      () => () => {
        if (kept.current) {
          kept.current = false;
          return;
        }
        setActive(false);
        setSay('none');
        setPinned(null);
      },
      [],
    ),
  );

  const foundCount = lines.filter((l) => l.found).length;
  const found = line?.found === true;
  const { mutate, isPending } = mark;

  const hit = useCallback(
    (at: { readonly x: number; readonly y: number } | null) => {
      if (line === null) return;
      if (found) {
        setSay('found');
        return;
      }
      if (isPending) return;
      const id = line.id;
      mutate(id, {
        onSuccess: (week) => {
          setPinned(id);
          setSay('found');
          // celebrated once the find is saved, so a failed save is never cheered
          setCelebration({ key: Date.now(), at, found: week.lines.filter((l) => l.found).length, total: week.lines.length });
        },
        onError: () => setSay('failed'),
      });
    },
    [line, found, isPending, mutate],
  );
  const celebrated = useCallback(() => setCelebration(null), []);
  const miss = useCallback(() => setSay('miss'), []);
  const keep = useCallback(() => {
    kept.current = true;
  }, []);
  // the `hunt` param starts Hunt_Mode afresh and moves the page to the next line's chapter (useOpenAt)
  const huntNext = useCallback(() => router.setParams({ hunt: '1' }), []);

  const after: HuntNext | null = !found ? null : next === null ? 'none' : nextReach?.reached === true ? 'here' : 'later';
  let message = '';
  if (line !== null) {
    if (say === 'miss') message = line.missHint;
    else if (say === 'failed') message = t('reader.hunt.notSaved');
    else if (found) {
      const total = lines.length;
      if (after === 'none') message = t('reader.hunt.foundAll', { total });
      else if (after === 'later') message = t('reader.hunt.foundLater', { n: foundCount, total });
      else message = t('reader.hunt.foundOf', { n: foundCount, total });
    }
  }

  const onThisBook = line !== null && line.bookId === bookId;
  return {
    // the board, and for a line in this book whether it is reached, are known
    ready: board.status !== 'pending' && (!onThisBook || reach !== undefined),
    active: active && onBook,
    line: onBook ? line : null,
    start: onBook && reach != null ? reach.openAt : null,
    place: onBook && reach != null ? reach.place : null,
    found: found && say !== 'failed',
    message,
    next: onBook ? after : null,
    huntNext,
    hit,
    miss,
    keep,
    celebration,
    celebrated,
  };
}
