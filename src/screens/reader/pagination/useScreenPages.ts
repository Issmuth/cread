/**
 * The Screen_Page shown on the Reader_Screen (36.3 to 36.8). Pages are laid out outside render:
 * the first page after the screen's interactions settle, the next pages in idle time after each
 * turn (`PREFETCH_AHEAD` ahead), so a turn shows text in the frame it is made. When the reading aids
 * or the screen size change, the book is laid out again at the first character the User was reading
 * (36.6): the place the book was opened at, or the first character of the page turned to.
 *
 * The gate (device review, 30 Nov): no text past the end of the first unpassed Checkpoint's page is
 * shown. The page holding that end is cut there, it has no next page, and a place past it opens
 * at the gate. While the Checkpoints are still unknown no next page is offered either.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { whenIdle } from '../../reading/idle';
import type { ReaderBook } from '../../reading/useReaderBook';
import { pagerSetFor, type PagerSet, type ShownPage } from './pagerSet';
import type { ReaderFit } from './usePageFit';

export interface ScreenPages {
  /** The page shown, or null before the first layout. */
  readonly shown: ShownPage | null;
  /** The first character the User is reading: inside `shown`, at or after its start. */
  readonly position: number | null;
  /** Shows the page holding `offset`. */
  readonly show: (offset: number) => void;
  /** The next page (without showing it), or null at the end of the book or while a new layout is made. */
  readonly next: ShownPage | null;
  readonly previous: ShownPage | null;
  /** Shows `next` or `previous`. */
  readonly showPage: (page: ShownPage) => void;
  /** The shown page ends at the gate: a turn on opens the Checkpoint. */
  readonly gated: boolean;
}

/** `page` without the text at or past `gate`. */
function cutAt(page: ShownPage, gate: number): ShownPage {
  if (page.end <= gate) return page;
  return {
    ...page,
    end: Math.max(page.start + 1, gate),
    lines: page.lines.filter((l) => l.start < gate),
  };
}

interface Shown {
  readonly key: string;
  readonly page: ShownPage;
  readonly at: number;
}

/**
 * `gate`: the reading-text offset no text may be shown at or past, `null` for none, `undefined`
 * while the book's Checkpoints are still loading.
 */
export function useScreenPages(book: ReaderBook | null, fit: ReaderFit, gate: number | null | undefined = null): ScreenPages {
  // `pagerSetFor` returns the cached set while the layout key stays the same
  const set: PagerSet | null = useMemo(() => (book === null ? null : pagerSetFor(book, fit)), [book, fit]);
  const [shown, setShown] = useState<Shown | null>(null);
  const anchor = useRef<number | null>(null);
  /** `offset`, moved back before the gate. */
  const inside = useCallback((offset: number): number => (typeof gate === 'number' && offset >= gate ? Math.max(0, gate - 1) : offset), [gate]);

  const display = useCallback(
    (page: ShownPage, at: number) => {
      if (set === null) return;
      anchor.current = at;
      setShown({ key: set.key, page, at });
      whenIdle(() => set.prefetch(page));
    },
    [set],
  );

  const showPage = useCallback((page: ShownPage) => display(page, page.start), [display]);
  const show = useCallback(
    (offset: number) => {
      if (set === null) return;
      const at = inside(offset);
      display(set.pageFor(at), at);
    },
    [set, display, inside],
  );

  // A new layout: the page holding the first character read before, at once. It waited for idle
  // time before, and with the page's animations running the old layout (such as the stand-in
  // widths' narrow lines) could stay shown for a long while (device review, 30 Nov).
  useEffect(() => {
    if (set === null || anchor.current === null) return;
    const at = inside(anchor.current);
    display(set.pageFor(at), at);
    // only a new layout moves the page; a new gate is placed below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [set, display]);

  // The gate came (or moved back) after the page was shown: a page past it shows the gate's page.
  const placed = useMemo(() => {
    if (shown === null || set === null || typeof gate !== 'number' || shown.page.start < gate) return shown;
    const at = Math.max(0, gate - 1);
    return { key: set.key, page: set.pageFor(at), at };
  }, [shown, set, gate]);

  // A page of the previous layout stays shown until the new layout is ready, but cannot be turned.
  const whole = placed?.page ?? null;
  const fresh = placed !== null && set !== null && placed.key === set.key;
  const current = useMemo(() => (whole === null || typeof gate !== 'number' ? whole : cutAt(whole, gate)), [whole, gate]);
  const gated = current !== null && typeof gate === 'number' && current.end >= gate;
  // the pages either side, drawn beside the shown one in the page strip; none past the gate
  const next = useMemo(
    () => (set === null || !fresh || whole === null || gate === undefined || gated ? null : set.next(whole)),
    [set, fresh, whole, gate, gated],
  );
  const previous = useMemo(() => (set === null || !fresh || whole === null ? null : set.previous(whole)), [set, fresh, whole]);
  return {
    shown: current,
    position: placed === null || current === null ? null : Math.max(current.start, Math.min(placed.at, current.end - 1)),
    show,
    showPage,
    next,
    previous,
    gated,
  };
}
