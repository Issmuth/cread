/**
 * One laid-out line of the Reader_Screen's `.page` (37.1, 38.1, 38.2, 29.6, 29.7, 42.6). The line is
 * drawn from the pieces its measurement used, so it draws as wide as it was measured: text runs,
 * gaps of one space plus the word spacing, dictionary words (`.w`, dotted underline, `.w.sel` while
 * looked up, a 44 pt touch area), the hunt sentence (`#huntLine.found` once found) and the word read
 * aloud (`.say`). In Hunt_Mode the line is a guess: the target sentence is a hit, the rest a miss.
 *
 * To screen readers the line is one text element with the page-turn actions (37.3) and a "look up"
 * action per dictionary word.
 */
import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View, type AccessibilityActionEvent, type TextStyle } from 'react-native';

import { hitSlopFor } from '@/components/controls';
import { useCopy } from '@/copy';
import type { ScreenLine } from '@/engines/pagination';
import { linePieces, type LineMarks, type LinePiece } from '@/engines/readerLayout';
import { useTokens } from '@/theme/ThemeProvider';

import type { ReaderFit } from './pagination/usePageFit';

export interface PageLineProps {
  readonly text: string;
  readonly line: ScreenLine;
  readonly marks: LineMarks;
  readonly fit: ReaderFit;
  readonly ink: string;
  /** Start offset of the dictionary word being looked up. */
  readonly selected: number | null;
  readonly hunting: boolean;
  readonly huntFound: boolean;
  readonly onWord: (word: string, start: number) => void;
  readonly onHit: () => void;
  readonly onMiss: () => void;
  /** The screen-reader page turns; a preview line without them has no turn actions. */
  readonly onNext?: () => void;
  readonly onPrevious?: () => void;
}

export const PageLine = memo(function PageLine(props: PageLineProps) {
  const { text, line, marks, fit, ink, selected, hunting, huntFound, onWord, onHit, onMiss } = props;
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
  const words = hunting ? [] : (marks.words ?? []).filter((w) => w.start < line.end && w.end > line.start);
  const turns = props.onNext !== undefined && props.onPrevious !== undefined;
  const actions = [
    ...(turns
      ? [
          { name: 'next', label: t('reader.nextPage') },
          { name: 'previous', label: t('reader.previousPage') },
        ]
      : []),
    ...words.map((w) => ({ name: `word:${w.start}`, label: w.word })),
    ...(hunting ? [{ name: 'activate' }] : []),
  ];
  const onAction = (e: AccessibilityActionEvent) => {
    const name = e.nativeEvent.actionName;
    if (name === 'next') props.onNext?.();
    else if (name === 'previous') props.onPrevious?.();
    else if (name === 'activate') (pieces.some((p) => p.hunt) ? onHit : onMiss)();
    else {
      const w = words.find((x) => `word:${x.start}` === name);
      if (w !== undefined) onWord(w.word, w.start);
    }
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
    if (p.word !== undefined) {
      const word = p.word;
      const sel = selected === p.start;
      const width = fit.measurer.measureLine(content);
      return (
        <Pressable key={p.start} hitSlop={hitSlopFor({ width, height: fit.lineHeight })} onPress={() => onWord(word, p.start)}>
          <Text
            allowFontScaling={false}
            style={[
              ...look,
              styles.word,
              { borderRadius: size.wBorderRadius, paddingHorizontal: size.wPaddingHorizontal, marginHorizontal: -size.wPaddingHorizontal },
              sel ? { backgroundColor: colour.wSelBackground } : { textDecorationColor: colour.wTextDecorationColor },
              sel && styles.noLine,
            ]}
          >
            {content}
          </Text>
        </Pressable>
      );
    }
    const run = (
      <Text key={p.start} allowFontScaling={false} style={look}>
        {content}
      </Text>
    );
    return hunting && p.hunt ? (
      <Pressable key={p.start} onPress={onHit}>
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
    <View {...a11y} style={row} pointerEvents="box-none">
      {pieces.map(piece)}
    </View>
  );
});

const styles = StyleSheet.create({
  row: { position: 'absolute', flexDirection: 'row', alignItems: 'flex-start' },
  // .w { text-decoration: underline dotted }
  word: { textDecorationLine: 'underline', textDecorationStyle: 'dotted' },
  noLine: { textDecorationLine: 'none' },
});
