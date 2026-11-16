/**
 * The Reader_Menu_Screen (`#menu`, screen 20; 39.1 to 39.3, 17.9): on the dark phone, the top row
 * ("Close the book", the title, "Search in the book", "Reading aids", "About this book"), the
 * zoomed-out page between two side pages, the race Track when the book is in a race, the actions
 * Contents, "Notes · {n}", "Words · {n}" and Hunt, and "Checkpoint in {k} pages".
 */
import { StyleSheet, View } from 'react-native';

import { Track } from '@/components/cards';
import { IconButton } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { useCopy } from '@/copy';
import { nextCheckpoint, pageAt, percentOf } from '@/engines/readerLayout';
import { useOpen } from '@/navigation';
import { useNotesForBook, useSavedWords } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { useReaderPicture, useSelfPicture } from '../reading/readerPicture';
import { useReaderBook } from '../reading/useReaderBook';
import { useBookParam, useReadingBook } from '../reading/useReadingBook';
import { MenuActions } from './MenuActions';
import { MiniPage } from './MiniPage';
import { raceTrackLabel } from './raceTrackLabel';

/** Enough text to fill the zoomed-out page; the rest is clipped at its foot. */
const MINI_CHARS = 1400;

export function ReaderMenuScreen() {
  const t = useCopy();
  const { size, text: type } = useTokens();
  const iconSize = type.rmTopIconBtn.fontSize;
  const open = useOpen();
  const bookId = useBookParam();
  const book = useReaderBook(bookId);
  const { book: catalogue, state, marks, race } = useReadingBook(bookId);
  const notes = useNotesForBook(bookId ?? '', { enabled: bookId !== null });
  const saved = useSavedWords();
  const picture = useReaderPicture();
  const self = useSelfPicture();

  const pages = catalogue.data?.pages ?? book?.pages ?? 0;
  const at = state.data?.positionOffset ?? 0;
  const page = book !== null ? pageAt(book.canonicalOffsets, at) : Math.max(1, state.data?.furthestPage ?? 1);
  const percent = percentOf(page, pages);
  const next = nextCheckpoint(marks, page);
  const text = book === null ? '' : book.text.slice(at, at + MINI_CHARS);
  const paragraphs = text.split('\n').filter((p) => p.length > 0);
  const words = (saved.data ?? []).filter((w) => w.bookId === bookId).length;
  const withBook = (screen: 'booksearch' | 'book' | 'reader' | 'contents') => () => {
    if (bookId !== null) open(screen, { book: bookId });
  };

  const others = race?.readers.filter((r) => r.reader.avatar.kind !== 'self') ?? [];
  const pins = race === null ? [] : [
    ...others.map((r) => ({ key: r.reader.id, at: percentOf(r.furthestPage, pages), picture: picture(r.reader.avatar) })),
    { key: 'me', at: percent, me: true, picture: self },
  ];

  return (
    <CreadScreen layout="readerMenu" dark spooky="menu" testID="screen-menu">
      <View style={styles.rm}>
        <View style={[styles.top, { marginHorizontal: size.rmTopMarginHorizontal }]}>
          <IconButton icon="caret-left" accessibilityLabel={t('readerMenu.close')} colour="rmTopIconBtnColor" iconSize={iconSize} onPress={() => open('today')} />
          <ThemedText textStyle="rmTopB" colour="phoneDarkColor" numberOfLines={1} accessibilityRole="header" style={styles.title}>
            {catalogue.data?.title ?? ''}
          </ThemedText>
          <IconButton icon="magnifying-glass" accessibilityLabel={t('readerMenu.search')} colour="rmTopIconBtnColor" iconSize={iconSize} onPress={withBook('booksearch')} />
          <IconButton icon="text-aa" accessibilityLabel={t('readerMenu.aids')} colour="rmTopIconBtnColor" iconSize={iconSize} onPress={() => open('aids')} />
          <IconButton icon="dots-three-vertical" accessibilityLabel={t('readerMenu.about')} colour="rmTopIconBtnColor" iconSize={iconSize} onPress={withBook('book')} />
        </View>
        <MiniPage paragraphs={paragraphs} page={page} pages={pages} percent={percent} onPress={withBook('reader')} />
        {race !== null ? (
          <Track
            fillPct={percent}
            checkpoints={race.markers.map((m) => percentOf(m.page, pages))}
            pins={pins}
            accessibilityLabel={raceTrackLabel(t, others, page)}
            style={{ marginTop: size.rmTrackMarginTop }}
          />
        ) : null}
        <MenuActions
          notes={notes.data?.shown.length ?? 0}
          words={words}
          next={next === null ? null : next.pagesTo}
          onContents={withBook('contents')}
          onNotes={() => {
            if (bookId !== null) open('contents', { book: bookId, tab: 'notes' });
          }}
          onWords={() => open('words')}
          onHunt={() => open('quests')}
          onCheckpoint={() => {
            if (bookId !== null && next !== null) open('checkpoint', { book: bookId, checkpoint: next.mark.id });
          }}
        />
      </View>
    </CreadScreen>
  );
}

const styles = StyleSheet.create({
  // .rm { display: flex; flex-direction: column }
  rm: { flex: 1 },
  // .rm-top { display: grid; grid-template-columns: 44px 1fr 44px 44px 44px; align-items: center }
  top: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1, minWidth: 0 },
});
