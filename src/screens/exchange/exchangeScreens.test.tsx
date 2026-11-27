/**
 * The Exchange group's screens on Seed_Data (Requirements 56 to 60): the Exchange_Screen and its
 * Own_Book_Sheet, the Add_Paper_Screen, the Add_Own_Screen, the Their_Shelf_Screen, the
 * Swap_Offer_Screen, the Swap_Done_Screen and the Swap_Chat_Screen with its Meet_Sheet. The route tree
 * mirrors `src/app/` with stand-ins for the screens these open.
 */
// The screens load first, so they take jest.setup.ts's Reanimated stand-in.
import { AddOwnScreen } from '@/screens/addown/AddOwnScreen';
import { AddPaperScreen } from '@/screens/addpaper/AddPaperScreen';
import { ExchangeScreen } from '@/screens/exchange/ExchangeScreen';
import { SwapChatScreen } from '@/screens/swapchat/SwapChatScreen';
import { SwapDoneScreen } from '@/screens/swapdone/SwapDoneScreen';
import { SwapOfferScreen } from '@/screens/swapoffer/SwapOfferScreen';
import { TheirShelfScreen } from '@/screens/theirshelf/TheirShelfScreen';

import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import type { Repositories } from '@/data/repositories';
import { installTestRepositories, testQueryClient } from '@/query/testing';
import { useAccessStore } from '@/state/access';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';

jest.setTimeout(90_000);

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
  exchange: ExchangeScreen,
  addpaper: AddPaperScreen,
  addown: AddOwnScreen,
  theirshelf: TheirShelfScreen,
  swapoffer: SwapOfferScreen,
  swapdone: SwapDoneScreen,
  swapchat: SwapChatScreen,
  find: leaf('find'),
  library: leaf('library'),
};

const ALL = { includeHiddenElements: true } as const;

async function settle(times = 4) {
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

async function press(testID: string) {
  await fireEvent.press(screen.getByTestId(testID, ALL));
  await settle();
}

/** Agrees to PixelPioneer's request for the User's Dracula, as the Swap_Offer_Screen does. */
async function agreeSwap(): Promise<string> {
  const [req] = await repos.exchange.incoming();
  const theirs = await repos.exchange.theirShelf(req.from.id);
  const pick = theirs.books.find((b) => b.openToSwap);
  if (pick === undefined) throw new Error('No open book to pick');
  const swap = await repos.exchange.answer(req.request.id, { accept: true, pickedBookId: pick.id });
  if (swap === null) throw new Error('No swap');
  return swap.id;
}

beforeEach(async () => {
  client = testQueryClient();
  repos = await installTestRepositories();
  useThemeStore.getState().reset();
  useAccessStore.getState().reset();
  useAccessStore.getState().update({ reduceMotion: true });
});

describe('Exchange_Screen (56)', () => {
  it('shows the shelf, the offers and the shelves to browse', async () => {
    await open('/exchange');
    const shelf = await repos.exchange.myShelf();
    const openCount = shelf.filter((b) => b.openToSwap).length;
    expect(await screen.findByText(`${openCount} open to swap`, ALL)).toBeTruthy();
    expect(screen.getByText(`On paper · ${shelf.length}`, ALL)).toBeTruthy();
    expect(screen.getByText('2 of 3 requests out', ALL)).toBeTruthy();
    // the request came 2 h ago (the inbox's "2 h ago"): 6 days 22 hours to go, rounded up
    expect(screen.getByText('Pick one of theirs or decline · 7 days left', ALL)).toBeTruthy();
    expect(screen.getByText('Asked of Ishmael_at_sea · 5 days left', ALL)).toBeTruthy();
    expect(screen.getByText('Three requests at a time. One frees up when it is answered, withdrawn or 7 days old.', ALL)).toBeTruthy();
    expect(screen.getByText('Friend · 7 on paper · 2 on your Up next', ALL)).toBeTruthy();
    expect(screen.queryByTestId('exchange-underway', ALL)).toBeNull();
  });

  it('withdraws a request and lowers the count', async () => {
    await open('/exchange');
    await screen.findByTestId('exchange-withdraw-req-corvid-kidnapped', ALL);
    await press('exchange-withdraw-req-corvid-kidnapped');
    await settle();
    expect(screen.getByText('1 of 3 requests out', ALL)).toBeTruthy();
    expect(screen.queryByTestId('exchange-out-req-corvid-kidnapped', ALL)).toBeNull();
  });

  it('closes a book to swaps from the Own_Book_Sheet', async () => {
    await open('/exchange');
    const shelf = await repos.exchange.myShelf();
    const book = shelf.find((b) => b.openToSwap);
    if (book === undefined) throw new Error('No open book');
    await screen.findByTestId(`exchange-own-${book.id}`, ALL);
    await press(`exchange-own-${book.id}`);
    expect(screen.getByTestId('own-meta', ALL)).toBeTruthy();
    await press('own-open');
    await settle();
    const after = (await repos.exchange.myShelf()).find((b) => b.id === book.id);
    expect(after?.openToSwap).toBe(false);
  });
});

describe('Add_Paper_Screen and Add_Own_Screen (57)', () => {
  it('finds the catalogue match and puts it on the shelf', async () => {
    const before = (await repos.exchange.myShelf()).length;
    const view = await open('/addpaper');
    expect(screen.getByTestId('addpaper-put', ALL).props.accessibilityState?.disabled).toBe(true);
    await fireEvent.changeText(screen.getByTestId('addpaper-search', ALL), 'Frankenstein');
    await settle(6);
    expect(await screen.findByText('Mary Shelley · 1818', ALL)).toBeTruthy();
    expect(screen.getByTestId('addpaper-exlibris', ALL)).toBeTruthy();
    await press('addpaper-put');
    await settle();
    expect(view.getPathname()).toBe('/exchange');
    expect((await repos.exchange.myShelf()).length).toBe(before + 1);
  });

  it('shows the typed title on the Spine and puts the book on the shelf once', async () => {
    const before = (await repos.exchange.myShelf()).length;
    const view = await open('/addown');
    // the Spine says "Title" until one is typed (beside the field's label of the same word)
    expect(screen.getAllByText('Title', ALL).length).toBeGreaterThan(1);
    await fireEvent.changeText(screen.getByTestId('addown-title', ALL), 'The Secret History');
    await fireEvent.changeText(screen.getByTestId('addown-author', ALL), 'Donna Tartt');
    await settle();
    expect(screen.getAllByText('The Secret History', ALL).length).toBeGreaterThan(0);
    await press('addown-put');
    await settle();
    expect(view.getPathname()).toBe('/exchange');
    const after = await repos.exchange.myShelf();
    expect(after.length).toBe(before + 1);
    const own = after.find((b) => b.title === 'The Secret History');
    expect(own?.spine.cloth.toLowerCase()).toBe('#4f3f31');
  });
});

describe('Their_Shelf_Screen (58)', () => {
  it('opens on the first Spine, asks for it and then says it is asked', async () => {
    await open('/theirshelf?who=iris');
    expect(await screen.findByText("Irisftw's shelf", ALL)).toBeTruthy();
    expect(screen.getByText('Ask for this book', ALL)).toBeTruthy();
    expect(screen.getByText('2 of 3 requests out', ALL)).toBeTruthy();
    await press('theirshelf-ask');
    await settle();
    expect(screen.getByText(/^Asked\. Irisftw has 7 days to choose$/, ALL)).toBeTruthy();
    expect(screen.getByText('3 of 3 requests out. None left', ALL)).toBeTruthy();
  });

  it('opens on the book already asked of the reader', async () => {
    await open('/theirshelf?who=ishmael');
    expect(await screen.findByText(/^Asked\. Ishmael_at_sea has 5 days to choose$/, ALL)).toBeTruthy();
  });
});

describe('Swap_Offer_Screen and Swap_Done_Screen (59)', () => {
  it('agrees to the swap and opens the slip', async () => {
    const [req] = await repos.exchange.incoming();
    const view = await open(`/swapoffer?request=${req.request.id}`);
    expect(await screen.findByText('PixelPioneer asks for', ALL)).toBeTruthy();
    expect(screen.getByText('Your Dracula', ALL)).toBeTruthy();
    await press('swapoffer-accept');
    await settle(6);
    expect(view.getPathname()).toBe('/swapdone');
    expect(await screen.findByText('EXCHANGE SLIP · NO. 0007', ALL)).toBeTruthy();
    expect(screen.getByText('No time or place yet', ALL)).toBeTruthy();
  });

  it('declines with the done words and leaves the agree button disabled', async () => {
    const [req] = await repos.exchange.incoming();
    await open(`/swapoffer?request=${req.request.id}`);
    await screen.findByTestId('swapoffer-decline', ALL);
    await press('swapoffer-decline');
    await settle();
    expect(screen.getByText('Declined. PixelPioneer is told kindly', ALL)).toBeTruthy();
    expect(screen.getByTestId('swapoffer-accept', ALL).props.accessibilityState?.disabled).toBe(true);
  });

  it('each reader confirms the book they received; both done stamps "Exchanged" and presses the seal', async () => {
    const id = await agreeSwap();
    await open(`/swapdone?swap=${id}`);
    await screen.findByTestId('swapdone-have', ALL);
    // the User cannot confirm for PixelPioneer: their own book's row is a status (UI review)
    expect(screen.getByText('Waiting for PixelPioneer', ALL)).toBeTruthy();
    await press('swapdone-have');
    await settle();
    expect(screen.getByText('In your hands', ALL)).toBeTruthy();
    // PixelPioneer confirms receiving the User's book in their own app
    await act(async () => {
      await repos.exchange.recordHandover(id, 'me');
      await client.invalidateQueries();
    });
    await open(`/swapdone?swap=${id}`);
    await settle(6);
    expect(await screen.findByText('Exchanged', ALL)).toBeTruthy();
    expect(screen.getByText('New wax seal: First exchange', ALL)).toBeTruthy();
  });
});

describe('Swap_Chat_Screen (60)', () => {
  it('shows the pin, the system line and the seeded chat, and sends a message', async () => {
    const id = await agreeSwap();
    await open(`/swapchat?swap=${id}`);
    expect(await screen.findByText('Swap no. 0007', ALL)).toBeTruthy();
    expect(screen.getByTestId('chat-sys-intro', ALL)).toBeTruthy();
    expect(screen.getByText('PixelPioneer proposed a meet-up', ALL)).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('chat-input', ALL), 'Bringing it on Sunday.');
    await press('chat-send');
    await settle();
    expect(screen.getByText('Bringing it on Sunday.', ALL)).toBeTruthy();
  });

  it('agrees to the proposal: an Agreed Stamp and the meet-up line', async () => {
    const id = await agreeSwap();
    await open(`/swapchat?swap=${id}`);
    const agree = await screen.findAllByTestId(/^chat-agree-/, ALL);
    await fireEvent.press(agree[0]);
    await settle(6);
    expect(screen.getByText('Agreed', ALL)).toBeTruthy();
    expect(screen.getByTestId('chat-sys-meetUpSet', ALL)).toBeTruthy();
    const swap = await repos.swap.get(id);
    expect(swap.swap.meetUp?.time).toBe('15:00');
  });

  it('opens the Meet_Sheet from the calendar with 15:00 chosen', async () => {
    const id = await agreeSwap();
    await open(`/swapchat?swap=${id}`);
    await screen.findByTestId('chat-cal', ALL);
    await press('chat-cal');
    await settle();
    expect(screen.getByText('Propose a meet-up', ALL)).toBeTruthy();
    expect(screen.getByLabelText('15:00').props.accessibilityState?.selected).toBe(true);
    expect(screen.getAllByTestId(/^meet-place-/, ALL).length).toBeGreaterThan(0);
  });
});
