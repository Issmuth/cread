/**
 * The Reader_Menu (`#menu`, screen 20; 39.1 to 39.3, 17.9) around the Reader_Screen's zoomed-out
 * pages: the top row ("Close the book", the title, "Search in the book", "Reading aids", "About this
 * book") with "Checkpoint in {k} pages" under it at the top, and the race Track when the book is in
 * a race with the actions Contents, "Notes · {n}", "Words · {n}" and Hunt at the foot. It fades in with the
 * zoom (`zoom` 0 to 1) and takes touches only while the menu is open, as the earlier reader's chrome
 * does (`cread-original/src/components/reader/reader-chrome.tsx`).
 */
import { memo } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Track } from '@/components/cards';
import { IconButton } from '@/components/controls';
import { frameMetrics } from '@/components/frame/frameLayout';
import { useCopy } from '@/copy';
import { GuideTarget } from '@/guide/GuideTarget';
import type { BookId } from '@/domain';
import { trackMarkers } from '@/engines/raceViews';
import { nextCheckpoint, percentOf } from '@/engines/readerLayout';
import { useOpen } from '@/navigation';
import { useNotesForBook, useSavedWords } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { useReaderPicture, useSelfPicture } from '../reading/readerPicture';
import { useReadingBook } from '../reading/useReadingBook';
import { MenuActions, MenuGoTo, MenuNext } from './MenuActions';
import { raceTrackLabel } from './raceTrackLabel';

export interface MenuChromeProps {
  readonly bookId: BookId;
  /** The Canonical_Page shown and the book's page count. */
  readonly page: number;
  readonly pages: number;
  /** 0 reading, 1 zoomed out. */
  readonly zoom: SharedValue<number>;
  /** Whether the menu is open; it takes no touches otherwise. */
  readonly open: boolean;
  /** Opens the Go_To_Sheet (user review, 30 Nov); absent while the book's text loads. */
  readonly onGoTo?: () => void;
}

export const MenuChrome = memo(function MenuChrome({ bookId, page, pages, zoom, open: shown, onGoTo }: MenuChromeProps) {
  const t = useCopy();
  const tokens = useTokens();
  const { size, text: type } = tokens;
  const insets = useSafeAreaInsets();
  // The reader opens with the status bar hidden, so the inset reads 0 until it shows; on Android the
  // bar's own height stands in, so the top row clears the bar from the first frame it shows.
  const top = Math.max(insets.top, StatusBar.currentHeight ?? 0);
  // the Reader_Menu_Screen's frame: its padding inside the area clear of the system bars
  const frame = frameMetrics('readerMenu', size, { ...insets, top });
  const padding = {
    paddingTop: frame.area.top + frame.padding.top,
    paddingBottom: frame.area.bottom + frame.padding.bottom,
    paddingHorizontal: frame.padding.horizontal,
  };
  const iconSize = type.rmTopIconBtn.fontSize;
  const open = useOpen();
  const { book: catalogue, marks, race } = useReadingBook(bookId);
  const notes = useNotesForBook(bookId);
  const saved = useSavedWords();
  const picture = useReaderPicture();
  const self = useSelfPicture();
  const fade = useAnimatedStyle(() => ({ opacity: zoom.value }));

  const percent = percentOf(page, pages);
  const next = nextCheckpoint(marks, page);
  const words = (saved.data ?? []).filter((w) => w.bookId === bookId).length;
  const withBook = (screen: 'booksearch' | 'book' | 'contents') => () => open(screen, { book: bookId });
  const others = race?.readers.filter((r) => r.reader.avatar.kind !== 'self') ?? [];
  const pins =
    race === null
      ? []
      : [
          ...others.map((r) => ({ key: r.reader.id, at: percentOf(r.furthestPage, pages), picture: picture(r.reader.avatar) })),
          { key: 'me', at: percent, me: true, picture: self },
        ];

  return (
    <Animated.View
      // hidden from screen readers while reading, as it takes no touches then
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      pointerEvents={shown ? 'box-none' : 'none'}
      testID="reader-menu"
      style={[styles.rm, padding, fade]}
    >
      <View>
        <GuideTarget id="menuTop" style={[styles.top, { marginHorizontal: size.rmTopMarginHorizontal }]}>
          <IconButton
            icon="caret-left"
            accessibilityLabel={t('readerMenu.close')}
            colour="rmTopIconBtnColor"
            iconSize={iconSize}
            onPress={() => open('today')}
          />
          <ThemedText textStyle="rmTopB" colour="phoneDarkColor" numberOfLines={1} accessibilityRole="header" style={styles.title}>
            {catalogue.data?.title ?? ''}
          </ThemedText>
          <IconButton
            icon="magnifying-glass"
            accessibilityLabel={t('readerMenu.search')}
            colour="rmTopIconBtnColor"
            iconSize={iconSize}
            onPress={withBook('booksearch')}
          />
          <IconButton
            icon="text-aa"
            accessibilityLabel={t('readerMenu.aids')}
            colour="rmTopIconBtnColor"
            iconSize={iconSize}
            onPress={() => open('aids')}
          />
          <IconButton
            icon="dots-three-vertical"
            accessibilityLabel={t('readerMenu.about')}
            colour="rmTopIconBtnColor"
            iconSize={iconSize}
            onPress={withBook('book')}
          />
        </GuideTarget>
        <GuideTarget id="menuLinks">
          {next !== null ? <MenuNext pages={next.pagesTo} onPress={() => open('checkpoint', { book: bookId, checkpoint: next.mark.id })} /> : null}
          {onGoTo !== undefined && pages > 0 ? <MenuGoTo page={page} pages={pages} onPress={onGoTo} /> : null}
        </GuideTarget>
      </View>
      <View pointerEvents="box-none">
        {race !== null ? (
          <GuideTarget id="menuTrack">
            <Track
              fillPct={percent}
              checkpoints={trackMarkers(race, { pages }).map((page) => percentOf(page, pages))}
              pins={pins}
              // no `.rm .track` top margin: it spaced the track from the page above it in the column,
              // and here the foot is anchored to the bottom under the zoomed-out pages
              accessibilityLabel={raceTrackLabel(t, others, page)}
            />
          </GuideTarget>
        ) : null}
        <GuideTarget id="menuActions">
          <MenuActions
            notes={notes.data?.shown.length ?? 0}
            words={words}
            onContents={withBook('contents')}
            onNotes={() => open('contents', { book: bookId, tab: 'notes' })}
            onWords={() => open('words')}
            onHunt={() => open('quests')}
          />
        </GuideTarget>
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  // the top row at the top, the track and actions at the foot, the pages between
  rm: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, justifyContent: 'space-between' },
  // .rm-top { display: grid; grid-template-columns: 44px 1fr 44px 44px 44px; align-items: center }
  top: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1, minWidth: 0 },
});
