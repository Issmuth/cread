/**
 * Read aloud on the Reader_Screen (42.6): while the aid is on and the screen is current, the shown
 * Screen_Page is spoken from its first word with the device speech engine, the word being spoken is
 * highlighted (`.say`) from the engine's word boundaries, and at the end of the page the reader
 * turns on, until the aid is turned off or the chapter ends.
 */
import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { speak, stopSpeaking } from '@/device/speech';
import { wordAt, wordSpans, type TextSpan } from '@/engines/readerLayout';
import { useAidsStore } from '@/state/aids';

import type { ShownPage } from './pagination/pagerSet';

export function useReadAloud(text: string | null, page: ShownPage | null, turn: () => void): TextSpan | null {
  const on = useAidsStore((s) => s.readAloud);
  const update = useAidsStore((s) => s.update);
  const focused = useIsFocused();
  // the word spoken, with the page it was spoken on
  const [say, setSay] = useState<{ readonly page: number; readonly span: TextSpan | null } | null>(null);
  // the turn changes with every page; the page bounds are what start the speech again
  const turnRef = useRef(turn);
  useEffect(() => {
    turnRef.current = turn;
  }, [turn]);
  const start = page?.start ?? -1;
  const end = page?.end ?? -1;
  const last = page?.lastOfChapter ?? false;

  useEffect(() => {
    if (!on || !focused || text === null || start < 0) return;
    let live = true;
    const words = wordSpans(text, start, end);
    void speak(text.slice(start, end), {
      onWord: (charIndex) => {
        if (live) setSay({ page: start, span: wordAt(words, start + charIndex) });
      },
    }).then((result) => {
      if (!live) return;
      setSay(null);
      if (result.kind !== 'done') return;
      if (last) update({ readAloud: false });
      else turnRef.current();
    });
    return () => {
      live = false;
      void stopSpeaking();
    };
  }, [on, focused, text, start, end, last, update]);

  return on && focused && say !== null && say.page === start ? say.span : null;
}
