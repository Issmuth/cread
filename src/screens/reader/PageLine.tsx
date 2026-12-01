/**
 * One laid-out line of the Reader_Screen's `.page` (37.1, 38.1, 38.2, 29.6, 29.7, 42.6). The line is
 * drawn from the pieces its measurement used, so it draws as wide as it was measured: text runs,
 * gaps of one space plus the word spacing, the word being looked up (`.w.sel`), the hunt sentence
 * (`#huntLine.found` once found) and the word read aloud (`.say`). In Hunt_Mode the line is a guess:
 * the target sentence is a hit, the rest a miss.
 *
 * Any word opens the Word_Sheet with a long press (decision I84): the line finds the word under the
 * finger by measuring its own pieces, so no word needs a touch area of its own; a plain tap passes on
 * to the page (the menu strip). To screen readers the line is one text element with the page-turn
 * actions (37.3) and a "look up" action for each of its words.
 */
import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View, type AccessibilityActionEvent, type GestureResponderEvent, type TextStyle } from 'react-native';

import { useCopy } from '@/copy';
import type { ScreenLine } from '@/engines/pagination';
import { linePieces, offsetAtX, wordAround, type LineMarks, type LinePiece, type TextSpan } from '@/engines/readerLayout';
import { useTokens } from '@/theme/ThemeProvider';

import type { ReaderFit } from './pagination/usePageFit';

/** A word pressed on the page: where it is, as printed, and the word to look up. */
export interface PressedWord extends TextSpan {
  readonly word: string;
  readonly lookup: string;
}

/** How long a press must last to open the Word_Sheet. */
export const LONG_PRESS_MS = 400;

export interface PageLineProps {
  readonly text: string;
  readonly line: ScreenLine;
  readonly marks: LineMarks;
  readonly fit: ReaderFit;
  readonly ink: string;
  /** Start offset of the word being looked up. */
  readonly selected: number | null;
  readonly hunting: boolean;
  readonly huntFound: boolean;
  readonly onWord: (word: PressedWord) => void;
  /** A plain tap on the line, passed on to the page. */
  readonly onTap?: (e: GestureResponderEvent) => void;
  readonly onHit: (at: { readonly x: number; readonly y: number } | null) => void;
  readonly onMiss: () => void;
  /** The screen-reader page turns; a preview line without them has no turn actions. */
  readonly onNext?: () => void;
  readonly onPrevious?: () => void;
}

/** The words of `[start, end)`, for the screen reader's look-up actions. */
function lineWords(text: string, start: number, end: number): PressedWord[] {
  const out: PressedWord[] = [];
  let at = start;
  while (at < end) {
    const w = wordAround(text, at);
    // a word starts here: `wordAround` on a space or a mark answers the word before it
    if (w === null || w.start < at) {
      at++;
      continue;
    }
    if (w.end > end) break;
    out.push(w);
    at = w.end;
  }
  return out;
}

export const PageLine = memo(function PageLine(props: PageLineProps) {
  const { text, line, marks, fit, ink, selected, hunting, huntFound, onWord, onTap, onHit, onMiss } = props;
  const t = useCopy();
  const { colour, size } = useTokens();
  const pieces = useMemo(
    () => linePieces(text, line.start, line.end, hunting ? { ...marks, words: [] } : marks, fit.wordSpacing === 0),
    [text, line.start, line.end, marks, hunting, fit.wordSpacing],
  );
  const type: TextStyle = {
    fontFamily: fit.fontFamily,
    fontSize: fit.fontSize,
    lineHeight: fit.lineHeight,
    letterSpacing: fit.letterSpacing,
    color: ink,
  };
  const words = useMemo(() => (hunting ? [] : lineWords(text, line.start, line.end)), [hunting, text, line.start, line.end]);
  const turns = props.onNext !== undefined && props.onPrevious !== undefined;
  const actions = [
    ...(turns
      ? [
          { name: 'next', label: t('reader.nextPage') },
          { name: 'previous', label: t('reader.previousPage') },
        ]
      : []),
    ...words.map((w) => ({ name: `word:${w.start}`, label: t('reader.lookUp', { word: w.word }) })),
    ...(hunting ? [{ name: 'activate' }] : []),
  ];
  const onAction = (e: AccessibilityActionEvent) => {
    const name = e.nativeEvent.actionName;
    if (name === 'next') props.onNext?.();
    else if (name === 'previous') props.onPrevious?.();
    else if (name === 'activate') {
      if (pieces.some((p) => p.hunt)) onHit(null);
      else onMiss();
    }
    else {
      const w = words.find((x) => `word:${x.start}` === name);
      if (w !== undefined) onWord(w);
    }
  };

  /** The word under the finger, measured along the line's own pieces. */
  const onLongPress = (e: GestureResponderEvent) => {
    const offset = offsetAtX(text, pieces, e.nativeEvent.locationX, (s) => fit.measurer.measureLine(s), fit.measurer.gapWidth);
    if (offset === null) return;
    const w = wordAround(text, offset);
    if (w !== null && w.start >= line.start && w.end <= line.end) onWord(w);
  };

  const piece = (p: LinePiece) => {
    const content = text.slice(p.start, p.end);
    const found = p.hunt && huntFound;
    const look: TextStyle[] = [type];
    if (found) look.push({ backgroundColor: colour.huntLineFoundBackground, borderRadius: size.huntLineFoundBorderRadius });
    if (p.say) look.push({ backgroundColor: colour.sayBackground, borderRadius: size.sayBorderRadius });
    if (p.kind === 'gap') {
      return <View key={p.start} style={{ width: fit.measurer.gapWidth, height: fit.lineHeight, backgroundColor: found ? colour.huntLineFoundBackground : undefined }} />;
    }
    if (p.word !== undefined && selected === p.start) {
      // the word being looked up (`.w.sel`)
      look.push({
        backgroundColor: colour.wSelBackground,
        borderRadius: size.wBorderRadius,
        paddingHorizontal: size.wPaddingHorizontal,
        marginHorizontal: -size.wPaddingHorizontal,
      });
    }
    const run = (
      <Text key={p.start} allowFontScaling={false} style={look}>
        {content}
      </Text>
    );
    return hunting && p.hunt ? (
      <Pressable key={p.start} onPress={(e) => onHit({ x: e.nativeEvent.pageX, y: e.nativeEvent.pageY })}>
        {run}
      </Pressable>
    ) : (
      run
    );
  };

  const row = [styles.row, { top: line.top, left: line.indent, height: fit.lineHeight }];
  const a11y = {
    accessible: true,
    accessibilityLabel: text.slice(line.start, line.end),
    accessibilityActions: actions,
    onAccessibilityAction: onAction,
  };
  return hunting ? (
    <Pressable {...a11y} style={row} onPress={onMiss}>
      {pieces.map(piece)}
    </Pressable>
  ) : (
    // read as text, not a button: its words are looked up through the actions (decision I84)
    <Pressable {...a11y} accessibilityRole="text" style={row} onLongPress={onLongPress} delayLongPress={LONG_PRESS_MS} onPress={onTap}>
      {pieces.map(piece)}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: { position: 'absolute', flexDirection: 'row', alignItems: 'flex-start' },
});
