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
import { Dimensions, Text } from 'react-native';

import type { Repositories } from '@/data/repositories';
import { setRemoteBookLoader } from '@/books/remote';
import { installTestRepositories, testQueryClient } from '@/query/testing';
import { useAccessStore } from '@/state/access';
import { useAidsStore } from '@/state/aids';
import { useOnboardingStore, type DailyGoal } from '@/state/onboarding';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';

jest.setTimeout(60_000);

let client = testQueryClient();
let repos: Repositories;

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
const FOOT = /^Checkpoint (in \d+ pages?|on this page)$/;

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
  repos = await installTestRepositories();
  useThemeStore.getState().reset();
  useAidsStore.getState().reset();
  useAccessStore.getState().reset();
  useAccessStore.getState().update({ reduceMotion: true });
});

describe('Reader_Screen (37)', () => {
  it('opens the book at its saved page with the next checkpoint and the percentage', async () => {
    await open('/reader?book=crime');
    // the foot, counted to the end of the screen page (Jest's zero-width text packs more of the book on it);
    // the menu's own count is hidden while reading
    expect(await screen.findByText(FOOT)).toBeTruthy();
    expect(screen.getByText(/^p\. \d+ · 26%$/, ALL)).toBeTruthy();
    expect(screen.getByLabelText(/^Page \d+ of \d+, 26 percent read$/)).toBeTruthy();
    expect(screen.getByLabelText(/^You are at 26 percent\. One reader is ahead, two are behind\.$/)).toBeTruthy();
  });
});

describe('the page strip and the zoomed-out menu (37.2, 39.1)', () => {
  const { width } = Dimensions.get('window');
  /** A tap on the pages at `x` across the screen. */
  async function tapAt(x: number) {
    await fireEvent.press(screen.getByTestId('reader-pages', ALL), { nativeEvent: { pageX: x } });
    await settle();
  }

  it('zooms out to the menu with a tap in the middle and back in with a tap on the pages', async () => {
    await open('/reader?book=crime');
    await screen.findByText(FOOT);
    expect(screen.queryByText('Contents')).toBeNull();
    await tapAt(width / 2);
    expect(screen.getByText('Contents')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Back to the page' })).toBeTruthy();
    await tapAt(width * 0.9);
    expect(screen.queryByText('Contents')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Back to the page' })).toBeNull();
  });

  it('turns on with a tap on the right of the page, as far as a checkpoint', async () => {
    const view = await open('/reader?book=crime&page=120');
    await settle(5);
    // the checkpoint's page is read to its end first; the turn past it opens the checkpoint
    for (let i = 0; i < 3 && view.getPathnameWithParams().startsWith('/reader'); i++) await tapAt(width * 0.9);
    expect(view.getPathnameWithParams()).toMatch(/^\/checkpoint\?book=crime&checkpoint=cp-crime-120-iris/);
  });

  it('lights the candle over the page on the turn that meets the daily goal', async () => {
    const today = await repos.reading.todaySummary();
    // one page short of the goal
    useOnboardingStore.setState({ dailyGoal: (today.pagesRead + 1) as DailyGoal });
    // past the checkpoints, which a turn would stop at first
    for (const mark of await repos.checkpoint.forBook('crime')) await repos.checkpoint.answer(mark.checkpoint.id, mark.checkpoint.rightIndex);
    await open('/reader?book=crime&page=121');
    await settle(5);
    expect(screen.queryByTestId('reader-goal-lit', ALL)).toBeNull();
    await tapAt(width * 0.9);
    expect(screen.getByTestId('reader-goal-lit', ALL)).toBeTruthy();
    expect(screen.getByText('Goal met', ALL)).toBeTruthy();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(6000);
    });
    expect(screen.queryByTestId('reader-goal-lit', ALL)).toBeNull();
  });

  it('opens zoomed out on the Reader_Menu_Screen route', async () => {
    await open('/menu?book=crime');
    expect(await screen.findByText('Contents')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Back to the page' })).toBeTruthy();
  });
});

describe('turning on from the last page (17.5, 17.6, 37.8)', () => {
  /** The screen-reader "Next page" action on the page's first line (37.3). */
  async function nextPage() {
    const hasTurns = (node: { props: { accessibilityActions?: readonly { name: string }[] } }) =>
      node.props.accessibilityActions?.some((a) => a.name === 'next') === true;
    const line = screen.container.queryAll(hasTurns)[0];
    if (line === undefined) throw new Error('No line with the page turns');
    await fireEvent(line, 'accessibilityAction', { nativeEvent: { actionName: 'next' } });
    await settle();
  }

  it('opens the Finished_Screen from the last page of a book once its checkpoint is passed', async () => {
    const [mark] = await repos.checkpoint.forBook('reddeath');
    await repos.checkpoint.answer(mark.checkpoint.id, mark.checkpoint.rightIndex);
    const view = await open('/reader?book=reddeath&at=13700');
    await settle(5);
    await nextPage();
    expect(view.getPathnameWithParams()).toBe('/finished?book=reddeath');
  });

  it('opens the Checkpoint_Screen the first time a page with one is turned past', async () => {
    const view = await open('/reader?book=crime&page=120');
    await settle(5);
    for (let i = 0; i < 3 && view.getPathnameWithParams().startsWith('/reader'); i++) await nextPage();
    expect(view.getPathnameWithParams()).toMatch(/^\/checkpoint\?book=crime&checkpoint=cp-crime-120-iris/);
  });

  it('never shows text past an unpassed checkpoint: a place past it opens at the gate, with its leaf next', async () => {
    await open('/reader?book=crime&page=200');
    await settle(5);
    // page 120's checkpoint is unpassed: the reader stops there and the gate's leaf lies beyond
    for (let i = 0; i < 3 && screen.queryByTestId('reader-gate-leaf', ALL) === null; i++) await nextPage().catch(() => undefined);
    expect(screen.getByTestId('reader-gate-leaf', ALL)).toBeTruthy();
    expect(screen.getByText('p. 120 · 28%', ALL)).toBeTruthy();
  });
});

describe('looking up any word with a long press (38.2, decision I84)', () => {
  type Line = { props: { accessibilityLabel?: string; accessibilityActions?: readonly { name: string; label?: string }[] } };
  // a line of the shown page: the pages beside it have no page turns and take no presses
  const lookUps = (node: Line) =>
    node.props.accessibilityActions?.some((a) => a.name === 'next') === true &&
    node.props.accessibilityActions.some((a) => a.name.startsWith('word:'));

  it('opens the Word_Sheet for a word from its screen-reader action, with the sentence it stands in', async () => {
    await open('/reader?book=crime');
    await settle(5);
    const line = screen.container.queryAll(lookUps)[0] as unknown as Line | undefined;
    if (line === undefined) throw new Error('No line with look-up actions');
    const action = line.props.accessibilityActions!.find((a) => a.name.startsWith('word:'))!;
    expect(action.label).toMatch(/^Look up /);
    await fireEvent(line as never, 'accessibilityAction', { nativeEvent: { actionName: action.name } });
    await settle(5);
    const word = action.label!.replace(/^Look up /, '');
    // its dictionary form, or as printed when the dictionary has no entry for it
    expect(screen.getByRole('header', { name: new RegExp(`^${word}$`, 'i'), ...ALL })).toBeTruthy();
    expect(screen.getByText('On this page:', ALL)).toBeTruthy();
    expect(screen.getByText('Save word for review', ALL)).toBeTruthy();
    // looked up on demand: a definition, or the line for a word the dictionary lacks
    expect(screen.queryByText('Looking it up…')).toBeNull();
  });
  // the long press itself is tested on PageLine, measured: Jest has no fonts, so the page measures 0 wide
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
    // Crime and Punishment is not finished yet, so the row opens its last page.
    expect(view.getPathname()).toBe('/reader');
    expect(view.getPathnameWithParams()).toContain('book=crime');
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

describe("a book's text while it comes down (user review, 2 Dec)", () => {
  afterEach(() => setRemoteBookLoader(null));

  it('says the book is being fetched, then offers to try again when it cannot be', async () => {
    let answer: (book: null) => void = () => undefined;
    const loader = jest.fn(() => new Promise<null>((resolve) => (answer = resolve)));
    setRemoteBookLoader(loader);
    await open('/reader?book=annakarenina');
    expect(await screen.findByText('Fetching the book', ALL)).toBeTruthy();
    await act(async () => answer(null));
    await settle();
    expect(screen.getByText('This book did not open', ALL)).toBeTruthy();
    fireEvent.press(screen.getByTestId('reader-text-retry', ALL));
    await settle();
    expect(loader).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Fetching the book', ALL)).toBeTruthy();
  });
});
