/**
 * The reading screens on Seed_Data (Requirements 37, 39, 40, 42): the Reader_Screen's foot, the
 * Book_Search_Screen's spoiler-free results, the Contents_Screen's panels and the Aids_Screen's
 * controls. The route tree mirrors `src/app/` with stand-ins for the screens they open.
 */
// The screens load first, so they take jest.setup.ts's Reanimated stand-in.
import { AidsScreen } from '@/screens/aids/AidsScreen';
import { BookSearchScreen } from '@/screens/booksearch/BookSearchScreen';
import { ContentsScreen } from '@/screens/contents/ContentsScreen';
import { ReaderMenuScreen } from '@/screens/menu/ReaderMenuScreen';
import { ReaderScreen } from '@/screens/reader/ReaderScreen';

import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { installTestRepositories, testQueryClient } from '@/query/testing';
import { useAccessStore } from '@/state/access';
import { useAidsStore } from '@/state/aids';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';

jest.setTimeout(60_000);

let client = testQueryClient();

function RootLayout() {
  return (
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </ThemeProvider>
    </QueryClientProvider>
  );
}

const leaf = (name: string) =>
  function Leaf() {
    return <Text>{name}</Text>;
  };

const tree = {
  _layout: RootLayout,
  reader: ReaderScreen,
  menu: ReaderMenuScreen,
  booksearch: BookSearchScreen,
  contents: ContentsScreen,
  aids: AidsScreen,
  checkpoint: leaf('checkpoint'),
  finished: leaf('finished'),
  words: leaf('words'),
  note: leaf('note'),
  today: leaf('today'),
  quests: leaf('quests'),
  book: leaf('book'),
};

const ALL = { includeHiddenElements: true } as const;

async function settle(times = 3) {
  for (let i = 0; i < times; i++) {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(50);
    });
  }
}

async function open(url: string) {
  const view = await renderRouter(tree, { initialUrl: url });
  await settle();
  return view;
}

beforeEach(async () => {
  client = testQueryClient();
  await installTestRepositories();
  useThemeStore.getState().reset();
  useAidsStore.getState().reset();
  useAccessStore.getState().reset();
  useAccessStore.getState().update({ reduceMotion: true });
});

describe('Reader_Screen (37)', () => {
  it('opens the book at its saved page with the next checkpoint and the percentage', async () => {
    await open('/reader?book=crime');
    expect(await screen.findByText('Checkpoint in 8 pages', ALL)).toBeTruthy();
    expect(screen.getByText('26%', ALL)).toBeTruthy();
    expect(screen.getByLabelText(/^You are at 26 percent\. One reader is ahead, two are behind\.$/)).toBeTruthy();
  });
});

describe('Book_Search_Screen (39)', () => {
  it('lists the places up to the Furthest_Page and only counts the rest', async () => {
    await open('/booksearch?book=crime');
    await fireEvent.changeText(await screen.findByLabelText('Search in Crime and Punishment'), 'landlady');
    await settle();
    expect(await screen.findByText(/^\d+ places up to page 112\.$/, ALL)).toBeTruthy();
    expect(screen.getByText(/^\d+ more past your page$/, ALL)).toBeTruthy();
    expect(screen.getByText('They appear as you reach them.', ALL)).toBeTruthy();
  });
});

describe('Contents_Screen (40)', () => {
  it('shows the chapters with the last page, and the notes panel', async () => {
    const view = await open('/contents?book=crime');
    expect(await screen.findByText('The last page', ALL)).toBeTruthy();
    expect(screen.getByText('Page 430 · the book is stamped on your card', ALL)).toBeTruthy();
    await fireEvent.press(screen.getByText('The last page', ALL));
    await settle();
    expect(view.getPathnameWithParams()).toBe('/finished?book=crime');
  });

  it('opens on the notes panel with the locked count and the note link', async () => {
    await open('/contents?book=crime&tab=notes');
    expect(await screen.findByText('8 notes wait past page 112', ALL)).toBeTruthy();
    expect(screen.getByText('Leave a note on page 112', ALL)).toBeTruthy();
  });
});

describe('Aids_Screen (42)', () => {
  it('steps the text size and saves each aid', async () => {
    await open('/aids');
    expect(await screen.findByText('19 pt', ALL)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Larger text'));
    expect(screen.getByText('20 pt', ALL)).toBeTruthy();
    expect(useAidsStore.getState().size).toBe(20);
    await fireEvent.press(screen.getByLabelText('Wide'));
    expect(useAidsStore.getState().spacing).toBe('wide');
    await fireEvent.press(screen.getByLabelText('Line focus'));
    expect(useAidsStore.getState().lineFocus).toBe(true);
  });

  it('walks the preview words when Read aloud is turned on, then turns it off', async () => {
    await open('/aids');
    await fireEvent.press(await screen.findByLabelText('Read aloud'));
    expect(useAidsStore.getState().readAloud).toBe(true);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(60 * 300);
    });
    expect(useAidsStore.getState().readAloud).toBe(false);
  });
});
