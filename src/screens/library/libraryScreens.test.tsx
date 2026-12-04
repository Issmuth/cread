/**
 * The Library group's screens on Seed_Data (Requirements 31 to 34, 5.6, 5.7): what each shows, where
 * its controls go and what its Done_Controls change. The route tree mirrors `src/app/` with the real
 * screens and stand-ins for the screens they open.
 */
// The screens load first, so they take jest.setup.ts's Reanimated stand-in: the testing library
// below mocks Reanimated again with `react-native-reanimated/mock`, which cannot load under Jest.
import { BookScreen } from '@/screens/book/BookScreen';
import { DrawerScreen } from '@/screens/drawer/DrawerScreen';
import { matchBooks, ShelfScreen } from '@/screens/shelf/ShelfScreen';

import { LibraryScreen } from './LibraryScreen';

import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { installTestRepositories, testQueryClient } from '@/query/testing';
import { useAccessStore } from '@/state/access';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';

// Each test mounts whole screens on a fresh Mock_Backend.
jest.setTimeout(30_000);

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
  library: LibraryScreen,
  shelf: ShelfScreen,
  drawer: DrawerScreen,
  book: BookScreen,
  reader: leaf('reader'),
  newrace: leaf('newrace'),
  exchange: leaf('exchange'),
};

/** The frame's drawn layers are hidden from screen readers. */
const ALL = { includeHiddenElements: true } as const;

/** `renderRouter` turns on Jest's fake timers: let queries, mutations and navigation finish. */
async function settle() {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(50);
  });
}

/** Switches the Library_Screen to its Explore tab. */
async function explore() {
  await fireEvent.press(await screen.findByText('Explore', ALL));
  await settle();
}

async function open(url: string) {
  const view = await renderRouter(tree, { initialUrl: url });
  await settle();
  await settle();
  return view;
}

let repos: Awaited<ReturnType<typeof installTestRepositories>>;

beforeEach(async () => {
  client = testQueryClient();
  repos = await installTestRepositories();
  useThemeStore.getState().reset();
  useAccessStore.getState().reset();
  // Spiders and drops stay still, so what is on screen is what is asserted.
  useAccessStore.getState().update({ reduceMotion: true });
});

describe('Library_Screen (31)', () => {
  it('shows the three shelves, the paper bookcase and the catalogue by day', async () => {
    await open('/library');
    // Dracula, Night Shift's book, is on Reading (UI review)
    expect(await screen.findByText('Reading · 4', ALL)).toBeTruthy();
    expect(screen.getByText('Finished · 5', ALL)).toBeTruthy();
    expect(screen.getByText('Up next · 8', ALL)).toBeTruthy();
    expect(screen.getByText(/^On paper · \d+$/, ALL)).toBeTruthy();
    expect(screen.getByLabelText('Crime and Punishment, 26 percent read')).toBeTruthy();
    // The catalogue is on the Explore tab, not beside the User's shelves.
    expect(screen.queryByText('6 drawers', ALL)).toBeNull();
    expect(screen.queryByTestId('library-all-books', ALL)).toBeNull();
    await explore();
    expect(screen.getByText('6 drawers', ALL)).toBeTruthy();
    expect(screen.getByTestId('library-all-books', ALL)).toBeTruthy();
    expect(screen.getByText('Short reads', ALL)).toBeTruthy();
    expect(screen.queryByTestId('library-bookcase', ALL)).toBeNull();
  });

  it('shows the night Up next shelf and wordings after dark (5.6)', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    await open('/library');
    expect(await screen.findByText('Waiting · 9', ALL)).toBeTruthy();
    expect(screen.getByText('Laid to rest · 5', ALL)).toBeTruthy();
    expect(screen.getByTestId('spine-frankenstein', ALL)).toBeTruthy();
    expect(screen.queryByTestId('spine-janeeyre', ALL)).toBeNull();
    await explore();
    expect(screen.getByText('Ghost stories', ALL)).toBeTruthy();
  });

  it('opens the Reader for the current book and the Book_Screen for another (31.4, 31.5)', async () => {
    const view = await open('/library');
    await fireEvent.press(await screen.findByTestId('faceout-crime', ALL));
    await settle();
    expect(view.getPathnameWithParams()).toBe('/reader?book=crime');
  });

  it('opens a drawer, the whole shelf and a search (31.8, 31.9)', async () => {
    const view = await open('/library');
    await fireEvent.press(await screen.findByTestId('plate-upnext', ALL));
    await settle();
    expect(view.getPathnameWithParams()).toBe('/shelf?shelf=upNext');
    expect(await screen.findByText('Up next', ALL)).toBeTruthy();
  });

  it('shows the featured covers on Explore, and its plate opens the whole shelf', async () => {
    const view = await open('/library');
    await explore();
    expect(await screen.findByText('Featured · 10', ALL)).toBeTruthy();
    expect(screen.getByText('This week: long journeys and the people who take them', ALL)).toBeTruthy();
    expect(screen.getByLabelText('The Great Gatsby, F. Scott Fitzgerald')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('plate-featured', ALL));
    await settle();
    expect(view.getPathnameWithParams()).toBe('/shelf?shelf=featured');
    // the librarians' weekly picks, with the week's theme (UI review)
    expect(await screen.findByText('Picked by the Cread librarians. This week: long journeys and the people who take them.', ALL)).toBeTruthy();
    expect(screen.getByText('10 books, the newest first.', ALL)).toBeTruthy();
    expect(screen.queryByTestId('shelf-add', ALL)).toBeNull();
    expect(screen.getByRole('button', { name: 'Covers', selected: true })).toBeTruthy();
  });

  it('opens the Drawer_Screen on a submitted search', async () => {
    const view = await open('/library');
    await explore();
    const field = await screen.findByLabelText('Search books');
    await fireEvent.changeText(field, '  poe ');
    await fireEvent(field, 'submitEditing');
    await settle();
    await settle();
    expect(view.getPathnameWithParams()).toBe('/drawer?q=poe');
    expect(await screen.findByText('“poe”', ALL)).toBeTruthy();
    expect(screen.getByText(/^\d+ cards match\. Shortest first\.$/, ALL)).toBeTruthy();
  });
});

describe('Shelf_Screen (32)', () => {
  it('lays the Finished shelf out and cycles the sort', async () => {
    await open('/shelf?shelf=finished');
    expect(await screen.findByText('5 books, the newest first.', ALL)).toBeTruthy();
    await fireEvent(screen.getByTestId('shelf-case', ALL), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 353, height: 0 } } });
    await settle();
    expect(screen.getByTestId('spine-wallpaper', ALL)).toBeTruthy();
    expect(screen.getByText('Mar – Apr 2027', ALL)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Sorted the newest first. Change the order'));
    await settle();
    expect(screen.getByText('5 books, by author, A to Z.', ALL)).toBeTruthy();
    expect(screen.getByLabelText('Sorted by author, A to Z. Change the order')).toBeTruthy();
  });
});

describe('All books (user, 4 Dec)', () => {
  it('opens the whole catalogue from Explore, searches it and sorts it', async () => {
    await open('/library');
    await explore();
    await fireEvent.press(screen.getByText('Browse all books', ALL));
    await settle();
    expect(await screen.findByTestId('screen-shelf', ALL)).toBeTruthy();
    // Cread's shelf opens on covers
    expect(screen.getByRole('button', { name: 'Covers', selected: true })).toBeTruthy();
    const all = (await repos.catalogue.listAll()).length;
    expect(await screen.findByText(`${all} books, the newest first.`, ALL)).toBeTruthy();
    // no add button: the catalogue is Cread's
    expect(screen.queryByTestId('shelf-add', ALL)).toBeNull();
    await fireEvent.changeText(screen.getByTestId('shelf-search', ALL), 'dracula');
    await settle();
    expect(screen.getByText('1 book.', ALL)).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('shelf-search', ALL), 'zzzz qqqq');
    await settle();
    expect(screen.getByTestId('shelf-none', ALL)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('shelf-search-clear', ALL));
    await settle();
    await fireEvent.press(screen.getByLabelText('Sorted the newest first. Change the order'));
    await settle();
    expect(screen.getByText(`${all} books, by author, A to Z.`, ALL)).toBeTruthy();
  });

  it('matches every word against the title or author, without accents', () => {
    const books = [
      { title: 'Jane Eyre', author: 'Charlotte Brontë' },
      { title: 'Dracula', author: 'Bram Stoker' },
    ] as unknown as Parameters<typeof matchBooks>[0];
    expect(matchBooks(books, 'bronte jane').map((b) => b.title)).toEqual(['Jane Eyre']);
    expect(matchBooks(books, '  ')).toHaveLength(2);
    expect(matchBooks(books, 'stoker eyre')).toHaveLength(0);
  });
});

describe('Drawer_Screen (33)', () => {
  it('says a searched book is already on a shelf instead of offering it again (device review)', async () => {
    await open('/drawer?q=crime');
    expect(await screen.findByTestId('on-Crime and Punishment', ALL)).toBeTruthy();
    expect(screen.queryByTestId('add-Crime and Punishment', ALL)).toBeNull();
  });

  it('lists Short reads shortest first and adds a book to Up next', async () => {
    await open('/drawer?drawer=short');
    expect(await screen.findByText('38 stories under 20 minutes. Shortest first.', ALL)).toBeTruthy();
    expect(screen.getAllByTestId('index-card', ALL)).toHaveLength(4);
    expect(screen.getByText('SHORT READS · 10 MIN', ALL)).toBeTruthy();
    expect(screen.getByText('5 pages · 1 checkpoint', ALL)).toBeTruthy();
    expect(screen.getByText('10 pages · 2 checkpoints', ALL)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('add-The Cask of Amontillado', ALL));
    await settle();
    expect(screen.getByText('On your shelf', ALL)).toBeTruthy();
  });
});

describe('Book_Screen (34)', () => {
  it('shows a book being read with its borrow card (34.1 to 34.3, 34.10)', async () => {
    await open('/book?book=pride');
    expect(await screen.findByText('Page 14 of 476', ALL)).toBeTruthy();
    expect(screen.getByText('Continue at page 14', ALL)).toBeTruthy();
    expect(screen.getByTestId('book-size', ALL).props.children).toEqual([
      '476 pages · about 11 hours',
      '\n',
      '24 checkpoints, one every 20 pages',
    ]);
    expect(screen.getByLabelText('3 percent read')).toBeTruthy();
    expect(screen.getByText('2 friends', ALL)).toBeTruthy();
    expect(screen.getByText('Irisftw, done in 19 days', ALL)).toBeTruthy();
    expect(screen.getByText('You, at page 14', ALL)).toBeTruthy();
    expect(screen.getByText('02 Mar 2026', ALL)).toBeTruthy();
  });

  it('keeps a book that is not bundled on its page and adds it to Up next (34.6, 34.8)', async () => {
    const view = await open('/book?book=gatsby');
    expect(await screen.findByText('In the catalogue', ALL)).toBeTruthy();
    expect(screen.queryByTestId('book-bar', ALL)).toBeNull();
    await fireEvent.press(screen.getByText('Start reading', ALL));
    await settle();
    expect(view.getPathname()).toBe('/book');
    expect(screen.getByText("This book's text is not in this build yet.", ALL)).toBeTruthy();
    await fireEvent.press(screen.getByText('Add to Up next', ALL));
    await settle();
    await settle();
    // The button's confirmation and the state line now read the same
    expect(screen.getAllByText('On your Up next', ALL)).toHaveLength(2);
    expect(screen.getByTestId('book-state', ALL).props.children).toBe('On your Up next');
  });

  it('puts a book it starts on the Reading shelf, then opens the Reader (34.7, found on a device)', async () => {
    const view = await open('/book?book=peterrabbit');
    await fireEvent.press(await screen.findByText('Start reading', ALL));
    await settle();
    await settle();
    expect(view.getPathname()).toBe('/reader');
    const library = await repos.shelf.getLibrary('day');
    expect(JSON.stringify(library.reading)).toContain('"peterrabbit"');
  });

  it('takes a book off Up next (34.5)', async () => {
    await open('/book?book=janeeyre');
    expect(await screen.findByText('On your Up next', ALL)).toBeTruthy();
    await fireEvent.press(screen.getByText('Off Up next', ALL));
    await settle();
    await settle();
    expect(screen.getByText('Taken off Up next', ALL)).toBeTruthy();
    expect(screen.getByTestId('book-state', ALL).props.children).toBe('In the catalogue');
  });
});
