/**
 * The Screen_Page shown on the Reader_Screen (36.3 to 36.8). Pages are laid out outside render:
 * the first page after the screen's interactions settle, the next pages in idle time after each
 * turn (`PREFETCH_AHEAD` ahead), so a turn shows text in the frame it is made. When the reading aids
 * or the screen size change, the book is laid out again at the first character the User was reading
 * (36.6): the place the book was opened at, or the first character of the page turned to.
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
}

interface Shown {
  readonly key: string;
  readonly page: ShownPage;
  readonly at: number;
}

export function useScreenPages(book: ReaderBook | null, fit: ReaderFit): ScreenPages {
  // `pagerSetFor` returns the cached set while the layout key stays the same
  const set: PagerSet | null = useMemo(() => (book === null ? null : pagerSetFor(book, fit)), [book, fit]);
  const [shown, setShown] = useState<Shown | null>(null);
  const anchor = useRef<number | null>(null);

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
      if (set !== null) display(set.pageFor(offset), offset);
    },
    [set, display],
  );

  // A new layout: the page holding the first character read before.
  useEffect(() => {
    if (set === null || anchor.current === null) return;
    const at = anchor.current;
    return whenIdle(() => display(set.pageFor(at), at));
  }, [set, display]);

  // A page of the previous layout stays shown until the new layout is ready, but cannot be turned.
  const current = shown?.page ?? null;
  const fresh = shown !== null && set !== null && shown.key === set.key;
  // the pages either side, drawn beside the shown one in the page strip
  const next = useMemo(() => (set === null || !fresh || current === null ? null : set.next(current)), [set, fresh, current]);
  const previous = useMemo(() => (set === null || !fresh || current === null ? null : set.previous(current)), [set, fresh, current]);
  return {
    shown: current,
    position: shown === null ? null : Math.max(shown.page.start, Math.min(shown.at, shown.page.end - 1)),
    show,
    showPage,
    next,
    previous,
  };
}
