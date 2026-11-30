import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { FailedNote } from '@/components/states';
import { setRepositoriesForTesting } from '@/data/registry';
import { unreachableError } from '@/data/repositories/errors';
import { RepoError, type Repositories } from '@/data/repositories';
import { useStreak } from '@/query/hooks/progress';
import { installTestRepositories, queryWrapper, seedRepositories, testQueryClient } from '@/query/testing';
import { ThemedText } from '@/theme/ThemedText';
import { ThemeProvider } from '@/theme/ThemeProvider';

import { QuerySection } from './QuerySection';

/** Seed_Data repositories whose `streak.getStreak` rejects the first `failures` calls. */
async function failingStreak(failures: number): Promise<Repositories> {
  const seed = await seedRepositories();
  let left = failures;
  return {
    ...seed,
    streak: {
      ...seed.streak,
      getStreak: () => (left-- > 0 ? Promise.reject(new RepoError('unavailable')) : seed.streak.getStreak()),
    },
  };
}

function StreakSection() {
  const query = useStreak();
  return (
    <QuerySection testID="streak" query={query} placeholderHeight={60}>
      {(streak) => <ThemedText textStyle="note" testID="streak-days">{String(streak.current)}</ThemedText>}
    </QuerySection>
  );
}

async function draw(repos: Repositories) {
  await installTestRepositories(repos);
  const client = testQueryClient();
  await render(<StreakSection />, { wrapper: queryWrapper(client) });
  return client;
}

afterEach(() => setRepositoriesForTesting(null));

describe('QuerySection', () => {
  test('shows the placeholder while loading, then the content (74.8)', async () => {
    const seed = await seedRepositories();
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const held: Repositories = {
      ...seed,
      streak: { ...seed.streak, getStreak: () => gate.then(() => seed.streak.getStreak()) },
    };
    const client = await draw(held);
    expect(screen.getByTestId('streak-loading')).toBeTruthy();
    expect(screen.queryByTestId('streak-days')).toBeNull();
    await act(async () => release());
    await waitFor(() => expect(screen.getByTestId('streak-days')).toBeTruthy());
    expect(screen.queryByTestId('streak-loading')).toBeNull();
    client.clear();
  });

  test('a failed query shows "Something went wrong" and "Try again" refetches it (74.9)', async () => {
    const client = await draw(await failingStreak(1));
    await waitFor(() => expect(screen.getByText('Something went wrong')).toBeTruthy());
    expect(screen.queryByTestId('streak-days')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.getByTestId('streak-days')).toBeTruthy());
    expect(screen.queryByText('Something went wrong')).toBeNull();
    client.clear();
  });

  test('a retry that fails again shows the failure again', async () => {
    const client = await draw(await failingStreak(2));
    await waitFor(() => expect(screen.getByText('Something went wrong')).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.getByText('Something went wrong')).toBeTruthy());
    expect(screen.queryByTestId('streak-days')).toBeNull();
    client.clear();
  });
});

describe('QuerySection retrying', () => {
  test('a failed section stays failed while it tries again, with no loading tray', async () => {
    const seed = await seedRepositories();
    let release = () => {};
    let calls = 0;
    const repos: Repositories = {
      ...seed,
      streak: {
        ...seed.streak,
        getStreak: () => {
          calls += 1;
          if (calls === 1) return Promise.reject(new RepoError('unavailable'));
          return new Promise((resolve) => {
            release = () => resolve(seed.streak.getStreak());
          });
        },
      },
    };
    const client = await draw(repos);
    await waitFor(() => expect(screen.getByText('Something went wrong')).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.getByText('Trying…')).toBeTruthy());
    expect(screen.queryByTestId('streak-loading')).toBeNull();
    await act(async () => release());
    await waitFor(() => expect(screen.getByTestId('streak-days')).toBeTruthy());
    client.clear();
  });
});

describe('FailedNote', () => {
  test('a call that never reached the server says the phone is offline', async () => {
    const retry = jest.fn();
    await render(<FailedNote error={unreachableError()} onRetry={retry} />, { wrapper: ThemeProvider });
    expect(screen.getByText('You are offline')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalled();
  });

  test('something that is gone offers no retry', async () => {
    await render(<FailedNote error={new RepoError('not_found')} onRetry={() => undefined} />, { wrapper: ThemeProvider });
    expect(screen.getByText('Gone from the shelf')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });
});
