/**
 * The checkpoint and session-end screens on Seed_Data (Requirements 43 to 46): the Checkpoint_Screen's
 * answers, the Write_Screen's verification, the Chapter_Done_Screen's stats, the Finished_Screen's
 * card and the Words_Screen's review pass. The route tree mirrors `src/app/` with stand-ins for the
 * screens they open.
 */
// The screens load first, so they take jest.setup.ts's Reanimated stand-in.
import { ChapterDoneScreen } from '@/screens/done/ChapterDoneScreen';
import { RacesScreen } from '@/screens/race/RacesScreen';
import { FinishedScreen } from '@/screens/finished/FinishedScreen';
import { WordsScreen } from '@/screens/words/WordsScreen';
import { WriteScreen } from '@/screens/write/WriteScreen';

import { CheckpointScreen } from './CheckpointScreen';

import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import type { Repositories } from '@/data/repositories';
import { installTestRepositories, testQueryClient } from '@/query/testing';
import { useAccessStore } from '@/state/access';
import { useOnboardingStore } from '@/state/onboarding';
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
  checkpoint: CheckpointScreen,
  write: WriteScreen,
  done: ChapterDoneScreen,
  finished: FinishedScreen,
  words: WordsScreen,
  reader: leaf('reader'),
  race: RacesScreen,
  today: leaf('today'),
  library: leaf('library'),
  profile: leaf('profile'),
  book: leaf('book'),
  note: leaf('note'),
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
  repos = await installTestRepositories();
  useThemeStore.getState().reset();
  useAccessStore.getState().reset();
  useAccessStore.getState().update({ reduceMotion: true, readQuizAloud: false });
  useOnboardingStore.getState().reset();
});

describe('Checkpoint_Screen (43)', () => {
  const url = '/checkpoint?book=crime&checkpoint=cp-crime-120-iris';

  it('stages the question with who set it and the race stakes', async () => {
    await open(url);
    expect(await screen.findByText('Checkpoint at page 120', ALL)).toBeTruthy();
    expect(screen.getByText('Crime and Punishment · set by Irisftw', ALL)).toBeTruthy();
    expect(screen.getByText('Irisftw is 46 pages ahead.', ALL)).toBeTruthy();
    expect(screen.getByText('The things are hidden under the stone. Whose room does Raskolnikov climb to next?', ALL)).toBeTruthy();
    expect(screen.getByText('Fyodor Dostoevsky', ALL)).toBeTruthy();
    expect(screen.getByText('A miss costs no XP. It opens the page that holds the answer.', ALL)).toBeTruthy();
  });

  it('reads the question aloud only when its speaker button is pressed (user, 4 Dec)', async () => {
    const Speech = jest.requireMock<typeof import('expo-speech')>('expo-speech');
    (Speech.speak as jest.Mock).mockClear();
    await open(url);
    expect(await screen.findByText('Checkpoint at page 120', ALL)).toBeTruthy();
    expect(Speech.speak).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByLabelText('Read the question aloud'));
    await settle();
    expect((Speech.speak as jest.Mock).mock.calls[0][0]).toBe(
      'The things are hidden under the stone. Whose room does Raskolnikov climb to next?',
    );
    expect(screen.getByLabelText('Stop reading aloud')).toBeTruthy();
  });

  it('names the page with the answer after a miss, and rereads it', async () => {
    const view = await open(url);
    await fireEvent.press(await screen.findByLabelText("A Sonia's"));
    await settle();
    expect(screen.getByText('Not that. Page 117 has it. Read it again and come back to me.', ALL)).toBeTruthy();
    expect(screen.getByText('No XP lost.', ALL)).toBeTruthy();
    expect(screen.getByLabelText("A Sonia's").props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(screen.getByText('Reread page 117', ALL));
    await settle();
    expect(view.getPathnameWithParams()).toBe('/reader?book=crime&page=117');
  });

  it('passes on the right answer: explanation, XP and the quest', async () => {
    const view = await open(url);
    await fireEvent.press(await screen.findByLabelText("B Razumikhin's"));
    await settle();
    expect(screen.getByText("Razumikhin's. His old friend from the university, who offers him work he is too ill to take.", ALL)).toBeTruthy();
    expect(screen.getByText('+30 XP.', ALL)).toBeTruthy();
    expect(screen.getByText('Through the gate.', ALL)).toBeTruthy();
    for (const label of ["A Sonia's", 'C The police office']) {
      expect(screen.getByLabelText(label).props.accessibilityState).toMatchObject({ disabled: true });
    }
    const board = await repos.quest.getBoard();
    expect(board.daily.find((q) => q.kind === 'passCheckpoint')?.progress).toBe(1);
    await fireEvent.press(screen.getByText('Keep reading', ALL));
    await settle();
    expect(view.getPathnameWithParams()).toBe('/reader?book=crime');
  });

  it('shows the answer picked when the Checkpoint comes masked, as the Cread_API sends it (backend decision I51)', async () => {
    const get = repos.checkpoint.get.bind(repos.checkpoint);
    // the right answer and the explanation stay hidden, before and after the pass
    repos.checkpoint.get = async (id) => ({ ...(await get(id)), rightIndex: 0, explanation: '' });
    await open(url);
    await fireEvent.press(await screen.findByLabelText("B Razumikhin's"));
    await settle();
    // the picked answer's button and the line under it; the masked index's answer on its button only
    expect(screen.getAllByText("Razumikhin's", ALL)).toHaveLength(2);
    expect(screen.getAllByText("Sonia's", ALL)).toHaveLength(1);
  });
});

describe('Write_Screen (44)', () => {
  it('checks the question against each passage', async () => {
    await open('/write?race=race-crime');
    await settle(10);
    expect(await screen.findByText('Pages 104 to 108', ALL)).toBeTruthy();
    expect(screen.getByText('Set by you for PixelPioneer and Marlow_reads.', ALL)).toBeTruthy();
    expect(screen.getByText('Checked against the text.', ALL)).toBeTruthy();
    expect(screen.getByText('Set the checkpoint at page 108', ALL)).toBeTruthy();
    await fireEvent.press(screen.getByText('Change', ALL));
    await settle(10);
    expect(screen.getByText('Pages 100 to 103', ALL)).toBeTruthy();
    expect(screen.getByText('No answer on these pages.', ALL)).toBeTruthy();
    expect(screen.getByText('Nothing to set yet', ALL)).toBeTruthy();
  });

  it('sets the checkpoint for the readers behind and returns to the races', async () => {
    const view = await open('/write?race=race-crime');
    await settle(10);
    await fireEvent.press(await screen.findByText('Set the checkpoint at page 108', ALL));
    await settle();
    expect(view.getPathnameWithParams()).toBe('/race');
    const race = await repos.race.get('race-crime');
    expect(race.markers.some((m) => m.page === 108)).toBe(true);
    await settle();
    expect(await screen.findByText('Checkpoint set at page 108.', ALL)).toBeTruthy();
    expect(screen.getByText('PixelPioneer and Marlow_reads meet it on their way. Their pages past it count once they answer.', { ...ALL, exact: false })).toBeTruthy();
    expect(screen.getByText('Write another', ALL)).toBeTruthy();
  });
});

describe('Chapter_Done_Screen (45.1 to 45.5)', () => {
  it('shows the day so far and the way on', async () => {
    const view = await open('/done?book=crime&chapter=2');
    expect(await screen.findByText('Chapter 2 done', ALL)).toBeTruthy();
    expect(screen.getByText('2 pages left today', ALL)).toBeTruthy();
    expect(screen.getByText('Pages today', ALL)).toBeTruthy();
    expect(screen.getByText('8', ALL)).toBeTruthy();
    await fireEvent.press(screen.getByText('Read chapter 3', ALL));
    await settle();
    expect(view.getPathnameWithParams()).toBe('/reader?book=crime&chapter=3');
  });

  it('lights the candle once the goal is met', async () => {
    useOnboardingStore.getState().update({ dailyGoal: 5 });
    await open('/done?book=crime&chapter=2');
    expect(await screen.findByText('Your candle is lit again.', { ...ALL, exact: false })).toBeTruthy();
  });
});

describe('Finished_Screen (45.6 to 45.10)', () => {
  it('shows the card of a book the reader finished', async () => {
    // The reader marks the book finished on the last page turn, then opens this screen.
    await repos.shelf.markFinished('crime');
    await open('/finished?book=crime');
    await settle();
    expect(await screen.findByText('You finished it', ALL)).toBeTruthy();
    expect(screen.getByText('Crime and Punishment', ALL)).toBeTruthy();
    expect(screen.getByText('Borrowed 30 Mar 2027', ALL)).toBeTruthy();
    expect(screen.getByText('430 pages in 14 days', ALL)).toBeTruthy();
    expect(screen.getByText('Finished 13 Apr 2027', ALL)).toBeTruthy();
    expect(screen.getByText('2nd of 4 in the race', ALL)).toBeTruthy();
    const library = await repos.shelf.getLibrary('day');
    expect(library.finished.some((f) => f.bookId === 'crime')).toBe(true);
    await fireEvent.press(screen.getByText('Share my card', ALL));
    await settle();
    expect(screen.getByText('Card copied to share', ALL)).toBeTruthy();
  });

  it('finishes nothing by being opened', async () => {
    await open('/finished?book=pride');
    await settle();
    const library = await repos.shelf.getLibrary('day');
    expect(library.finished.some((f) => f.bookId === 'pride')).toBe(false);
    expect(library.reading).toContain('pride');
  });
});

describe('Words_Screen (46)', () => {
  it('reviews the words due today in one pass', async () => {
    await open('/words');
    expect(await screen.findByText('Card 1 of 4', ALL)).toBeTruthy();
    expect(screen.getByTestId('words-word')).toHaveTextContent('garret');
    expect(screen.getByText('4 due today', ALL)).toBeTruthy();
    expect(screen.getByText('Pride and Prejudice, page 12', ALL)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('words-card'));
    expect(screen.getByText('A small room right under the roof of a house, usually the cheapest one to rent.', ALL)).toBeTruthy();
    expect(screen.getByText('noun', ALL)).toBeTruthy();
    await fireEvent.press(screen.getByText('Still learning', ALL));
    for (let i = 0; i < 3; i++) await fireEvent.press(screen.getByText('I know it', ALL));
    await settle();
    expect(screen.getByText('All 4 reviewed', ALL)).toBeTruthy();
    expect(screen.getByText('1 word comes back tomorrow. The rest in a week.', ALL)).toBeTruthy();
    expect(screen.getByText('Review again', ALL)).toBeTruthy();
    const saved = await repos.word.listSaved();
    expect(saved.find((w) => w.word === 'garret')?.due).toBe('2027-04-14');
  });
});

describe('after dark (43.8, 5.2)', () => {
  it('opens each screen in the Spooky_Theme', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    useAccessStore.getState().update({ reduceMotion: false });
    await open('/checkpoint?book=crime&checkpoint=cp-crime-120-iris');
    expect(await screen.findByTestId('checkpoint-stage-fog', ALL)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('C The police office'));
    await settle();
    expect(screen.getByText('Not that. Page 117 has it. Read it again and come back to me.', ALL)).toBeTruthy();
    await repos.shelf.markFinished('crime');
    for (const url of ['/write?race=race-crime', '/done?book=crime&chapter=2', '/finished?book=crime', '/words']) {
      await open(url);
      expect(screen.getByTestId(`screen-${url.slice(1).split('?')[0]}`, ALL)).toBeTruthy();
    }
  });
});
