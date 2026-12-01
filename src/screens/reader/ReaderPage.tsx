/**
 * The text area of the Reader_Screen's `.page` (37.1, 38.1, 38.5, 29.7): the shown Screen_Page's
 * lines, grouped by paragraph so a missed hunt guess shakes its paragraph (`miss`, 300 ms: 4 pt left
 * at 25 %, 4 pt right at 75 %), and the margin note buttons beside the lines that hold a note.
 */
import { memo, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import type { NoteView } from '@/domain';
import type { ScreenLine } from '@/engines/pagination';
import { noteAnchor, type LineMarks, type TextSpan } from '@/engines/readerLayout';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

import type { ReaderBook } from '../reading/useReaderBook';
import { useReaderPicture } from '../reading/readerPicture';
import { MarginNote } from './MarginNote';
import type { ShownPage } from './pagination/pagerSet';
import type { ReaderFit } from './pagination/usePageFit';
import { PageLine, type PressedWord } from './PageLine';

/** `@keyframes miss{25%{translate:-4px 0}75%{translate:4px 0}}` over `.3s`. */
const MISS_SHIFT = 4;
const MISS_QUARTER_MS = 75;

export interface ReaderPageProps {
  readonly book: ReaderBook;
  readonly page: ShownPage;
  readonly fit: ReaderFit;
  readonly ink: string;
  readonly notes: readonly NoteView[];
  readonly openNote: string | null;
  /** The word being looked up, highlighted while its sheet is open (decision I84). */
  readonly selected: PressedWord | null;
  readonly hunt: TextSpan | null;
  readonly huntFound: boolean;
  readonly hunting: boolean;
  readonly say: TextSpan | null;
  readonly writerName: (note: NoteView) => string;
  readonly onWord: (word: PressedWord) => void;
  /** A plain tap on a line, passed on to the page. */
  readonly onTap?: (e: GestureResponderEvent) => void;
  readonly onNote: (id: string) => void;
  /** A tap on the hunt sentence, with the touch in screen points (null from a screen reader). */
  readonly onHit: (at: { readonly x: number; readonly y: number } | null) => void;
  readonly onMiss: () => void;
  /** The screen-reader page turns on the lines (37.3); absent on the pages beside the shown one. */
  readonly onNext?: () => void;
  readonly onPrevious?: () => void;
}

interface Paragraph {
  readonly id: number;
  readonly lines: readonly ScreenLine[];
}

function paragraphIndex(starts: readonly number[], offset: number): number {
  let lo = 0;
  let hi = starts.length - 1;
  let ans = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (starts[mid] <= offset) {
      ans = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return ans;
}

export const ReaderPage = memo(function ReaderPage(props: ReaderPageProps) {
  const { book, page, fit, notes, hunt, say, onMiss, selected } = props;
  const calm = useMotionPolicy();
  const picture = useReaderPicture();
  const shake = useSharedValue(0);
  const [shaking, setShaking] = useState<number | null>(null);

  const paragraphs = useMemo(() => {
    const out: { id: number; lines: ScreenLine[] }[] = [];
    for (const line of page.lines) {
      const id = paragraphIndex(book.paragraphStarts, line.start);
      const last = out[out.length - 1];
      if (last !== undefined && last.id === id) last.lines.push(line);
      else out.push({ id, lines: [line] });
    }
    return out as readonly Paragraph[];
  }, [book.paragraphStarts, page.lines]);

  const marks = useMemo<LineMarks>(() => ({ words: selected === null ? [] : [selected], hunt, say }), [selected, hunt, say]);

  // one note button per line, for the first note pinned to it
  const ghosts = useMemo(() => {
    const byLine = new Map<number, NoteView>();
    for (const note of notes) {
      const anchor = noteAnchor(book.canonicalOffsets, note.note.page, book.paragraphStarts, book.headingOffsets);
      if (anchor < page.start || anchor >= page.end) continue;
      const line = [...page.lines].reverse().find((l) => l.start <= anchor) ?? page.lines[0];
      if (line !== undefined && !byLine.has(line.top)) byLine.set(line.top, note);
    }
    return [...byLine.entries()];
  }, [notes, book, page]);

  const missIn = (id: number) => () => {
    onMiss();
    if (calm) return;
    setShaking(id);
    shake.set(
      withSequence(
        withTiming(-MISS_SHIFT, { duration: MISS_QUARTER_MS }),
        withTiming(MISS_SHIFT, { duration: 2 * MISS_QUARTER_MS }),
        withTiming(0, { duration: MISS_QUARTER_MS }),
      ),
    );
  };
  useEffect(() => setShaking(null), [page.start]);
  const shaken = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() }] }));

  return (
    <View pointerEvents="box-none" style={[styles.area, { top: fit.top, left: fit.left, width: fit.width, height: fit.height }]}>
      {paragraphs.map((p) => (
        <Animated.View key={p.id} pointerEvents="box-none" style={[StyleSheet.absoluteFill, shaking === p.id && shaken]}>
          {p.lines.map((line) => (
            <PageLine
              key={line.start}
              text={book.text}
              line={line}
              marks={marks}
              fit={fit}
              ink={props.ink}
              selected={selected?.start ?? null}
              hunting={props.hunting}
              huntFound={props.huntFound}
              onWord={props.onWord}
              onTap={props.onTap}
              onHit={props.onHit}
              onMiss={missIn(p.id)}
              onNext={props.onNext}
              onPrevious={props.onPrevious}
            />
          ))}
        </Animated.View>
      ))}
      {ghosts.map(([top, note]) => (
        <MarginNote
          key={note.note.id}
          top={top}
          writer={props.writerName(note)}
          text={note.note.text}
          picture={picture(note.writer.avatar)}
          open={props.openNote === note.note.id}
          disabled={props.hunting}
          onToggle={() => props.onNote(note.note.id)}
        />
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  area: { position: 'absolute' },
});
