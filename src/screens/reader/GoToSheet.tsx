/**
 * The Go_To_Sheet over the Reader_Screen (user review, 30 Nov: "a way to skip to a page or chapter"),
 * opened from the page number at the reader's foot or "Go to page" on the Reader_Menu:
 *
 * - Page: a number field with the place it lands in ("Part 1, chapter 3") and "Go to page {n}";
 * - Chapter: the chapters as rows with their place and first page, the one being read marked.
 *
 * Only pages the User has read (or is on) can be gone to (`goToLimit`): a jump further would skip
 * unread pages, past checkpoints and into what the Book_Search and the hunt keep hidden. Chapters
 * after the limit fold into one locked line.
 */
import { memo, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, FieldHint, FieldInput, Segmented } from '@/components/controls';
import { BottomSheet } from '@/components/sheets';
import { Icon } from '@/components/vector';
import { useCopy } from '@/copy';
import { placeAt } from '@/engines/hunt';
import { bodyHeadings, pageAt } from '@/engines/readerLayout';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { placeLabel } from '../reading/placeLabel';
import type { ReaderBook } from '../reading/useReaderBook';
import { FieldLabel } from '../newrace/NewRaceParts';

type Mode = 'page' | 'chapter';

export interface GoToSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly book: ReaderBook;
  /** The Canonical_Page on screen. */
  readonly page: number;
  /** The furthest page that may be gone to. */
  readonly limit: number;
  readonly onPage: (page: number) => void;
  readonly onChapter: (chapter: number) => void;
}

export const GoToSheet = memo(function GoToSheet({ open, onClose, book, page, limit, onPage, onChapter }: GoToSheetProps) {
  const t = useCopy();
  const { size: s, colour } = useTokens();
  const [mode, setMode] = useState<Mode>('page');
  const [typed, setTyped] = useState('');
  const headings = useMemo(() => bodyHeadings(book.headings), [book.headings]);

  const chapters = useMemo(
    () =>
      book.chapters.map((c) => {
        const at = c.heading ?? c.start;
        return { number: c.number, start: c.start, end: c.end, page: pageAt(book.canonicalOffsets, at), place: placeAt(headings, at) };
      }),
    [book, headings],
  );
  const open_ = chapters.filter((c) => c.page <= limit);
  const shut = chapters.length - open_.length;
  const here = book.canonicalOffsets[page - 1] ?? 0;

  const n = Number(typed);
  const whole = typed !== '' && Number.isInteger(n);
  const valid = whole && n >= 1 && n <= limit;
  const landing = valid ? placeLabel(t, placeAt(headings, book.canonicalOffsets[n - 1])) : '';
  let hint: string | null = null;
  if (whole && n > book.pages) hint = t('goTo.pastEnd', { pages: book.pages });
  else if (whole && n > limit) hint = t('goTo.notRead', { n, limit });
  else if (typed !== '' && !valid) hint = t('goTo.wrong', { limit });

  const go = () => {
    if (!valid) return;
    setTyped('');
    onPage(n);
  };

  return (
    <BottomSheet open={open} onClose={onClose} accessibilityLabel={t('goTo.title')} kind="options" testID="goto-sheet">
      <ThemedText textStyle="optsSheetH3" colour="wellColor" accessibilityRole="header" style={{ marginBottom: s.optsSheetH3MarginBottom }}>
        {t('goTo.title')}
      </ThemedText>
      <ThemedText textStyle="optsSheetP" colour="optsSheetPColor" style={{ marginBottom: s.optsSheetPMarginBottom }}>
        {limit >= book.pages ? t('goTo.allOpen', { pages: book.pages, page }) : t('goTo.someOpen', { limit, pages: book.pages, page })}
      </ThemedText>
      <Segmented<Mode>
        accessibilityLabel={t('goTo.title')}
        value={mode}
        onChange={setMode}
        options={[
          { value: 'page', label: t('goTo.page') },
          { value: 'chapter', label: t('goTo.chapter') },
        ]}
        testID="goto-mode"
      />
      {mode === 'page' ? (
        <>
          <FieldLabel text={t('goTo.pageLabel', { limit })} />
          <FieldInput
            bare
            value={typed}
            onChangeText={(v) => setTyped(v.replace(/[^0-9]/g, ''))}
            keyboardType="number-pad"
            returnKeyType="go"
            onSubmitEditing={go}
            placeholder={String(page)}
            maxLength={5}
            accessibilityLabel={t('goTo.pageLabel', { limit })}
            testID="goto-page"
          />
          {hint !== null ? <FieldHint text={hint} tone="bad" live /> : landing !== '' ? <FieldHint text={landing} /> : null}
          <Button
            variant="cream"
            label={valid ? t('goTo.goPage', { n }) : t('goTo.go')}
            unavailable={!valid}
            onPress={go}
            style={{ marginTop: s.optsSheetBtnMarginTop }}
            testID="goto-go"
          />
        </>
      ) : (
        <View style={{ marginTop: s.flabelMarginTop }} testID="goto-chapters">
          {open_.map((c, i) => {
            const current = here >= c.start && here < c.end;
            const name = placeLabel(t, c.place) || t('goTo.chapterN', { n: c.number });
            return (
              <Pressable
                key={c.number}
                accessibilityRole="button"
                accessibilityState={{ selected: current }}
                accessibilityLabel={t('goTo.chapterRow', { name, page: c.page })}
                onPress={() => onChapter(c.number)}
                style={({ pressed }) => [
                  styles.row,
                  { minHeight: s.rowMinHeight, gap: s.rowGap },
                  i > 0 && { borderTopWidth: s.rowNextRowBorderTopWidth, borderTopColor: colour.wellBorderColor },
                  pressed && { opacity: PRESSED },
                ]}
              >
                <ThemedText textStyle="optsSheetP" colour={current ? 'huntBarHuntSayColor' : 'wellColor'} style={styles.name}>
                  {name}
                </ThemedText>
                <ThemedText textStyle="optsSheetP" colour="optsSheetPColor">
                  {current ? t('goTo.here') : t('goTo.pageShort', { page: c.page })}
                </ThemedText>
              </Pressable>
            );
          })}
          {shut > 0 ? (
            <View style={[styles.row, { minHeight: s.rowMinHeight, gap: s.rowGap, borderTopWidth: s.rowNextRowBorderTopWidth, borderTopColor: colour.wellBorderColor }]}>
              <Icon name="lock-simple" size={s.rowIconFontSize} colour="optsSheetPColor" />
              <ThemedText textStyle="optsSheetP" colour="optsSheetPColor" style={styles.name}>
                {shut === 1 ? t('goTo.shutOne') : t('goTo.shut', { n: shut })}
              </ThemedText>
            </View>
          ) : null}
        </View>
      )}
    </BottomSheet>
  );
});

/** A pressed chapter row dims a little, as the sheet's other plain rows do. */
const PRESSED = 0.6;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  name: { flex: 1, minWidth: 0 },
});
