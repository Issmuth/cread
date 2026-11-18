/**
 * Parts shared by the Their_Shelf_Screen and the Swap_Offer_Screen (index.html:1324-1333, 1358-1364):
 * - `PickShelf`: another member's paper Spines in a short Niche, the chosen one pulled out, over the
 *   plate "{name} · {n} on paper";
 * - `BookPanel`: the chosen book in a well, a 76 × 116 pt cover beside its tag, title, "{author} ·
 *   {year}" and "{condition} · {edition}";
 * - `PickRow`: the same book as a `.press.pick` row with the tag at its end;
 * - `useUpNextTag`: "On your Up next" for a book on the User's Up next shelf.
 */
import { memo, type ReactNode } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Eyebrow } from '@/components/controls';
import { BrassPlate, Ledge, Niche, Spine } from '@/components/shelf';
import { useCopy } from '@/copy';
import type { PaperBook, PaperBookId } from '@/domain';
import { useLibrary } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { coverSource, useContentVariant } from '../library/parts/covers';
import { Press, Well } from '../today/parts/Well';

export interface PickShelfProps {
  readonly books: readonly PaperBook[];
  readonly chosen: PaperBookId | null;
  readonly onChoose: (id: PaperBookId) => void;
  readonly label: string;
  readonly plate: string;
  readonly testID: string;
}

export const PickShelf = memo(function PickShelf({ books, chosen, onChoose, label, plate, testID }: PickShelfProps) {
  return (
    <View testID={testID}>
      <Niche variant="short" accessibilityLabel={label}>
        {books.map((book) => (
          <Spine
            key={book.id}
            book={book.spine}
            pulled={book.id === chosen}
            accessibilityRole="button"
            accessibilityState={{ selected: book.id === chosen }}
            accessibilityLabel={book.title}
            onPress={() => onChoose(book.id)}
            testID={`${testID}-${book.id}`}
          />
        ))}
      </Niche>
      <Ledge>
        <BrassPlate label={plate} testID={`${testID}-plate`} />
      </Ledge>
    </View>
  );
});

/** "On your Up next" for a book whose catalogue entry is on the User's Up next shelf; undefined otherwise. */
export function useUpNextTag(): (book: PaperBook) => string | undefined {
  const t = useCopy();
  const library = useLibrary(useContentVariant()).data;
  return (book) =>
    book.catalogueId !== undefined && library?.upNext.includes(book.catalogueId) === true ? t('theirShelf.upNext') : undefined;
}

/** "{condition} · {edition}", or the condition alone. */
export function useConditionLine(): (book: PaperBook) => string {
  const t = useCopy();
  const word = { Good: t('own.good'), Worn: t('own.worn'), 'Well loved': t('own.wellLoved') } as const;
  return (book) => (book.edition === undefined ? word[book.condition] : t('theirShelf.condition', { condition: word[book.condition], edition: book.edition }));
}

/** "{author} · {year}", or the author alone. */
function byLine(book: PaperBook, t: ReturnType<typeof useCopy>): string {
  return book.year === undefined ? book.author : t('addPaper.meta', { author: book.author, year: book.year });
}

const Cover = memo(function Cover({ book, size }: { readonly book: PaperBook; readonly size: { width: number; height: number } }) {
  const tokens = useTokens();
  const source = coverSource(book.cover);
  const box = [size, { borderRadius: tokens.size.coverBorderRadius }];
  return source !== undefined ? (
    <Image accessible={false} source={source} resizeMode="cover" style={[...box, { boxShadow: [...tokens.shadow.cover] }]} />
  ) : (
    <View style={[...box, { backgroundColor: book.spine.cloth }]} />
  );
});

/** `<img class="cover" width="76" height="116">` in the book panel (index.html:1330). */
const PANEL_COVER = { width: 76, height: 116 } as const;
/** `<img class="cover" width="40" height="60">` in a pick row (index.html:1362). */
const PICK_COVER = { width: 40, height: 60 } as const;

export interface BookPanelProps {
  readonly book: PaperBook;
  readonly children?: ReactNode;
  readonly testID?: string;
}

export const BookPanel = memo(function BookPanel({ book, children, testID }: BookPanelProps) {
  const t = useCopy();
  const s = useTokens().size;
  const tag = useUpNextTag()(book);
  const condition = useConditionLine()(book);
  return (
    <Well block testID={testID}>
      <View accessibilityLiveRegion="polite" style={[styles.row, { gap: s.eventGap }]}>
        <Cover book={book} size={PANEL_COVER} />
        <View style={styles.text}>
          {tag !== undefined ? <Eyebrow text={tag} /> : null}
          <ThemedText textStyle="eventH3" colour="wellColor" accessibilityRole="header" style={{ marginTop: s.eventH3MarginTop }}>
            {book.title}
          </ThemedText>
          <ThemedText textStyle="eventPD" colour="eventPDColor" style={{ marginTop: s.eventPDMarginTop }}>
            {byLine(book, t)}
          </ThemedText>
          <ThemedText textStyle="eventPD" colour="eventPDColor" style={{ marginTop: s.eventPDMarginTop }}>
            {condition}
          </ThemedText>
        </View>
      </View>
      {children}
    </Well>
  );
});

/** `.press.pick` with the tag at its end (index.html:1362, app.css:693). */
export const PickRow = memo(function PickRow({ book, style, testID }: { readonly book: PaperBook; readonly style?: StyleProp<ViewStyle>; readonly testID?: string }) {
  const t = useCopy();
  const s = useTokens().size;
  const tag = useUpNextTag()(book);
  const condition = useConditionLine()(book);
  return (
    <Press style={[styles.row, { gap: s.pickGap, paddingVertical: s.pickPaddingVertical, paddingHorizontal: s.pickPaddingHorizontal }, style]} testID={testID}>
      <Cover book={book} size={PICK_COVER} />
      <View style={styles.text} accessibilityLiveRegion="polite">
        <ThemedText textStyle="pickB">{book.title}</ThemedText>
        <ThemedText textStyle="pickSmall" colour="pickSmallColor">
          {byLine(book, t)}
        </ThemedText>
        <ThemedText textStyle="pickSmall" colour="pickSmallColor">
          {condition}
        </ThemedText>
      </View>
      {tag !== undefined ? (
        <ThemedText textStyle="pickTag" colour="pickTagColor" style={[styles.tag, { maxWidth: s.pickTagMaxWidth }]}>
          {tag.toUpperCase()}
        </ThemedText>
      ) : null}
    </Press>
  );
});

/** A row of the User's open books' covers (`.thumbs`, app.css:690-691). */
export const Thumbs = memo(function Thumbs({ books }: { readonly books: readonly PaperBook[] }) {
  const s = useTokens().size;
  return (
    <View style={[styles.thumbs, { gap: s.thumbsGap }]} testID="thumbs">
      {books.map((b) => (
        <View key={b.id} accessible accessibilityLabel={b.title}>
          <Cover book={b} size={{ width: s.thumbsCoverWidth, height: s.thumbsCoverHeight }} />
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
  tag: { textAlign: 'right' },
  thumbs: { flexDirection: 'row', flexWrap: 'wrap' },
});
