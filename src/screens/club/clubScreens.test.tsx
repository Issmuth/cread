/**
 * The Club group's screens on Seed_Data (Requirements 50 to 55): the Club_Screen and its sheet, the
 * Note_Screen, the Members_Screen, the Find_Screen, the New_Club_Screen, the Read_Along_Screen and
 * the Friend_Screen with its sheet. The route tree mirrors `src/app/` with stand-ins for the screens
 * these open.
 */
// The screens load first, so they take jest.setup.ts's Reanimated stand-in.
import { ClubScreen } from '@/screens/club/ClubScreen';
import { FindScreen } from '@/screens/find/FindScreen';
import { FriendScreen } from '@/screens/friend/FriendScreen';
import { MembersScreen } from '@/screens/members/MembersScreen';
import { NewClubScreen } from '@/screens/newclub/NewClubScreen';
import { NoteScreen } from '@/screens/note/NoteScreen';
import { ReadAlongScreen } from '@/screens/readalong/ReadAlongScreen';

import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import type { Repositories } from '@/data/repositories';
import { installTestRepositories, testQueryClient } from '@/query/testing';
import { useAccessStore } from '@/state/access';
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
  club: ClubScreen,
  note: NoteScreen,
  members: MembersScreen,
  find: FindScreen,
  newclub: NewClubScreen,
  readalong: ReadAlongScreen,
  friend: FriendScreen,
  friends: leaf('friends'),
  profile: leaf('profile'),
  newrace: leaf('newrace'),
  race: leaf('race'),
  theirshelf: leaf('theirshelf'),
  swapoffer: leaf('swapoffer'),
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

beforeEach(async () => {
  client = testQueryClient();
  repos = await installTestRepositories();
  useThemeStore.getState().reset();
  useAccessStore.getState().reset();
  useAccessStore.getState().update({ reduceMotion: true });
});

describe('Club_Screen (50)', () => {
  it('shows Night Shift: the line, stack, week, track, ticks, nudge row and notes', async () => {
    await open('/club');
    // the name heads the screen as the Club_Sheet's button (the sheet lists it too)
    expect(await screen.findByLabelText('Your clubs: Night Shift')).toBeTruthy();
    expect(screen.getByText('Club of 6 · reading Dracula', ALL)).toBeTruthy();
    expect(screen.getByLabelText('The 6 members of Night Shift')).toBeTruthy();
    expect(screen.getByText('Chapters 5 to 8', ALL)).toBeTruthy();
    expect(screen.getByText('Due Sunday · 4 of 6 readers on pace', ALL)).toBeTruthy();
    expect(screen.getByTestId('club-track', ALL)).toBeTruthy();
    expect(screen.getByText('Ch. 5', ALL)).toBeTruthy();
    expect(screen.getByText('Ch. 8', ALL)).toBeTruthy();
    expect(screen.getByTestId('club-nudge-marlow', ALL)).toBeTruthy();
    expect(screen.getByText('Up to your page', ALL)).toBeTruthy();
    expect(screen.getByTestId('club-note-note-dracula-iris-61', ALL)).toBeTruthy();
  });

  it('sends a nudge once', async () => {
    await open('/club');
    await screen.findByTestId('club-nudge-send-marlow', ALL);
    await press('club-nudge-send-marlow');
    expect(screen.getByText('Nudge sent', ALL)).toBeTruthy();
  });

  it('switches club from the sheet and hides the track and notes for a club without them', async () => {
    await repos.club.join('russians');
    await open('/club');
    await press('club-pick');
    await press('club-sheet-russians');
    expect(await screen.findByText('Part 1, chapters 1 to 12', ALL)).toBeTruthy();
    expect(screen.getByText('10 pages a day · due Sunday', ALL)).toBeTruthy();
    expect(screen.queryByTestId('club-track', ALL)).toBeNull();
    expect(screen.queryByTestId('club-notes', ALL)).toBeNull();
    expect(screen.getByText('No notes yet', ALL)).toBeTruthy();
  });

  it('opens the Note_Screen on the User page in the club book', async () => {
    const view = await open('/club');
    await screen.findByTestId('club-leave-note', ALL);
    await press('club-leave-note');
    expect(view.getPathname()).toBe('/note');
    expect(view.getSearchParams()).toMatchObject({ book: 'dracula', club: 'nightshift' });
  });
});

describe('Note_Screen (51)', () => {
  it('offers the club first, waits for text and leaves the note', async () => {
    await open('/club');
    await screen.findByTestId('club-leave-note', ALL);
    await press('club-leave-note');
    await settle();
    expect(screen.getByTestId('note-post', ALL).props.accessibilityState?.disabled).toBe(true);
    expect(screen.getByLabelText('Night Shift')).toBeTruthy();
    // the field holds at most what the Cread_API keeps (backend Requirement 31.3)
    expect(screen.getByTestId('note-text', ALL).props.maxLength).toBe(500);
    await fireEvent.changeText(screen.getByTestId('note-text', ALL), 'A test note on the page.');
    await settle();
    await press('note-post');
    await settle();
    const notes = await repos.note.forBook('dracula');
    expect(notes.shown.some((n) => n.note.text === 'A test note on the page.' && n.note.audience === 'club')).toBe(true);
  });

  it('offers Friends, Only me and Everyone with the finish hint from the last page', async () => {
    await open('/note?book=crime&page=430&lastPage=1');
    expect(await screen.findByText('Readers see it when they finish the book.', ALL)).toBeTruthy();
    expect(screen.getByLabelText('Everyone')).toBeTruthy();
  });
});

describe('Members_Screen (52)', () => {
  it('shows the lead, the on-pace count, the rows and the club block', async () => {
    await open('/members?club=nightshift');
    expect(await screen.findByText('Six readers on Dracula. They meet on Sundays at the Corner Café.', ALL)).toBeTruthy();
    expect(screen.getByText('4 of 6 on pace', ALL)).toBeTruthy();
    expect(screen.getByText('Chapter 8 · started the club', ALL)).toBeTruthy();
    expect(screen.getByText('Chapter 5 · two chapters behind', ALL)).toBeTruthy();
    expect(screen.getByTestId('members-add-ishmael', ALL)).toBeTruthy();
    expect(screen.getByTestId('members-nudge-marlow', ALL)).toBeTruthy();
    expect(screen.getByText('Corner Café, Sundays 16:00', ALL)).toBeTruthy();
  });

  it('leaves the club on the second press', async () => {
    await open('/members?club=nightshift');
    await screen.findByTestId('members-leave', ALL);
    await press('members-leave');
    expect(screen.getByText('Tap again to leave Night Shift', ALL)).toBeTruthy();
    await press('members-leave');
    await settle();
    expect((await repos.club.listMine()).some((c) => c.id === 'nightshift')).toBe(false);
  });
});

describe('Find_Screen and New_Club_Screen (53)', () => {
  it('suggests readers, searches by name and joins a club', async () => {
    await open('/find');
    expect(await screen.findByText('In Night Shift with you · 412 XP', ALL)).toBeTruthy();
    expect(screen.getByText('1st in your league · 904 XP', ALL)).toBeTruthy();
    expect(screen.getByText('12 readers · 10 pages a day', ALL)).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('find-search', ALL), 'THORN');
    await settle();
    expect(await screen.findByTestId('find-reader-thornfield', ALL)).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('find-search', ALL), '');
    await settle();
    await press('find-join-whitby');
    expect((await repos.club.listMine()).some((c) => c.id === 'whitby')).toBe(true);
  });

  it('names the paces, counts readers and starts the club', async () => {
    const view = await open('/newclub');
    expect(await screen.findByText('Mary Shelley · 280 pages', ALL)).toBeTruthy();
    expect(screen.getByText('Done in 24 days', ALL)).toBeTruthy();
    expect(screen.getByText('Done in 6 weeks', ALL)).toBeTruthy();
    expect(screen.getByText('Pick a reader first', ALL)).toBeTruthy();
    const chips = screen.getAllByTestId(/^newclub-reader-/, ALL);
    await fireEvent.press(chips[0]);
    await settle();
    expect(screen.getByText('Start the club with 1 reader', ALL)).toBeTruthy();
    expect(screen.getByTestId('newclub-start', ALL).props.accessibilityState?.disabled).toBe(true);
    await fireEvent.changeText(screen.getByTestId('newclub-name', ALL), 'The Slow Burn');
    await settle();
    await press('newclub-start');
    await settle();
    expect(view.getPathname()).toBe('/club');
    // the new club is shown, and with two clubs it also has its chip (UI review)
    expect((await screen.findAllByText('The Slow Burn', ALL)).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByTestId('club-chips', ALL)).toBeTruthy();
  });
});

describe('Read_Along_Screen (54)', () => {
  it('shows the start, joins and locks the entries ahead', async () => {
    await open('/readalong?readalong=readalong-dracula');
    expect(await screen.findByText('Dracula by the calendar', ALL)).toBeTruthy();
    // Whitby Watch hosts it: its readers are the read-along's (UI review).
    expect(screen.getByText('9 readers in Whitby Watch', ALL)).toBeTruthy();
    expect(screen.getAllByTestId('readalong-lock', ALL)).toHaveLength(5);
    await press('readalong-join');
    expect(await screen.findByText(/^You are in\. First entry on 3 May$/, ALL)).toBeTruthy();
    // Joining joins the host club, counts the User and puts Dracula on the Reading shelf.
    expect(await screen.findByText('10 readers in Whitby Watch', ALL)).toBeTruthy();
    expect((await repos.club.listMine()).map((c) => c.name)).toContain('Whitby Watch');
    expect((await repos.shelf.getLibrary('day')).reading).toContain('dracula');
  });
});

describe('Friend_Screen (55)', () => {
  it('shows Irisftw card, stats, reading now, paper shelf and seals', async () => {
    await open('/friend?who=iris');
    expect(await screen.findByText('Reader no. 001982', ALL)).toBeTruthy();
    expect(screen.getByText('Member since January 2026', ALL)).toBeTruthy();
    expect(screen.getByText('Cloth League', ALL)).toBeTruthy();
    expect(screen.getByText('Races, you to Irisftw', ALL)).toBeTruthy();
    expect(screen.getByText('Page 158 · 46 ahead of you', ALL)).toBeTruthy();
    expect(screen.getByText('Chapter 8 · Night Shift club', ALL)).toBeTruthy();
    expect(screen.getByText('7 books open to swap · 2 on your Up next', ALL)).toBeTruthy();
    expect(screen.getByText('11 of 24', ALL)).toBeTruthy();
    expect(screen.getByText('Gothic II', ALL)).toBeTruthy();
  });

  it('starts a race with the friend chosen', async () => {
    const view = await open('/friend?who=iris');
    await screen.findByTestId('friend-race', ALL);
    await press('friend-race');
    expect(view.getPathname()).toBe('/newrace');
    expect(view.getSearchParams().readers).toBe('iris');
  });

  it('blocks the friend from the sheet on the second press', async () => {
    await open('/friend?who=iris');
    await screen.findByTestId('friend-more', ALL);
    await press('friend-more');
    await press('friend-block');
    expect(screen.getByText('Tap again to block Irisftw', ALL)).toBeTruthy();
    await press('friend-block');
    await settle();
    expect((await repos.friend.blocked()).some((b) => b.id === 'iris')).toBe(true);
  });
});
