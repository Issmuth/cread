/**
 * Hunt_Mode on the Reader_Screen (29.4 to 29.8, 29.10, 29.12, app.js:622-632). It starts when the
 * Reader_Screen is opened with `hunt` on the book of the Current_Hunt_Line and ends when the screen
 * stops being the current screen. A tap on the target sentence adds the found line once (taps while
 * that call is pending are ignored); a tap elsewhere in a paragraph shows the miss hint.
 */
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useCopy } from '@/copy';
import type { BookId, HuntLine } from '@/domain';
import { useMarkHuntLineFoundMutation, useQuestBoard } from '@/query';

type Say = 'none' | 'found' | 'miss' | 'failed';

export interface Hunt {
  /** The quest board has loaded or failed, so the hunt sentence is known (or there is none). */
  readonly ready: boolean;
  readonly active: boolean;
  readonly line: HuntLine | null;
  /** Whether the target sentence shows the `#huntLine.found` highlight. */
  readonly found: boolean;
  /** The message line, or '' for none (it then takes no space). */
  readonly message: string;
  readonly hit: () => void;
  /** A miss inside a paragraph: shows the hint. */
  readonly miss: () => void;
}

export function useHunt(bookId: BookId | null, requested: boolean): Hunt {
  const t = useCopy();
  const board = useQuestBoard({ enabled: requested || bookId !== null });
  const mark = useMarkHuntLineFoundMutation();
  const [active, setActive] = useState(requested);
  const [say, setSay] = useState<Say>('none');
  const hunt = board.data?.hunt;
  const line = hunt?.lines.find((l) => l.id === hunt.currentId) ?? null;
  const onBook = line !== null && line.bookId === bookId;

  // Each request starts Hunt_Mode afresh (state derived from the params while rendering).
  const [wasRequested, setWasRequested] = useState(requested);
  if (requested !== wasRequested) {
    setWasRequested(requested);
    if (requested) {
      setActive(true);
      setSay('none');
    }
  }

  // Leaving the screen in any way ends Hunt_Mode (29.8).
  useFocusEffect(
    useCallback(
      () => () => {
        setActive(false);
        setSay('none');
      },
      [],
    ),
  );

  const lines = mark.data?.lines ?? hunt?.lines ?? [];
  const foundCount = lines.filter((l) => l.found).length;
  const found = line !== null && (line.found || lines.some((l) => l.id === line.id && l.found));
  const { mutate, isPending } = mark;

  const hit = useCallback(() => {
    if (line === null) return;
    if (found) {
      setSay('found');
      return;
    }
    if (isPending) return;
    mutate(line.id, { onSuccess: () => setSay('found'), onError: () => setSay('failed') });
  }, [line, found, isPending, mutate]);

  const miss = useCallback(() => setSay('miss'), []);

  let message = '';
  if (line !== null) {
    if (say === 'miss') message = line.missHint;
    else if (say === 'failed') message = t('reader.hunt.notSaved');
    else if (say === 'found' || found) message = t('reader.hunt.found', { n: foundCount });
  }

  return {
    ready: board.status !== 'pending',
    active: active && onBook, line: onBook ? line : null, found: found && say !== 'failed', message, hit, miss };
}
