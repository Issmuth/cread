import { act, renderHook, waitFor } from '@testing-library/react-native';

import { setRepositoriesForTesting } from '@/data/registry';
import { RepoError, type Repositories } from '@/data/repositories';
import type { Kudos } from '@/domain';

import { installTestRepositories, queryWrapper, seedRepositories, testQueryClient } from '../testing';
import { kudosFailedOn, toggledKudos, useFeedKudosMutation } from './feed';
import { useFeed } from './social';

interface Deferred {
  readonly promise: Promise<Kudos>;
  resolve(value: Kudos): void;
  reject(error: Error): void;
}

function deferred(): Deferred {
  let resolve!: (value: Kudos) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<Kudos>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** Seed_Data repositories whose `feed.setKudos` answers only when the test says so. */
async function heldKudos(): Promise<{ repos: Repositories; held: Deferred[] }> {
  const seed = await seedRepositories();
  const held: Deferred[] = [];
  const repos: Repositories = {
    ...seed,
    feed: {
      ...seed.feed,
      setKudos: () => {
        const d = deferred();
        held.push(d);
        return d.promise;
      },
    },
  };
  return { repos, held };
}

async function drawFeed(repos: Repositories) {
  await installTestRepositories(repos);
  const client = testQueryClient();
  const hook = await renderHook(() => ({ feed: useFeed(3), kudos: useFeedKudosMutation() }), {
    wrapper: queryWrapper(client),
  });
  await waitFor(() => expect(hook.result.current.feed.data).toBeDefined());
  return { ...hook, client };
}

afterEach(() => setRepositoriesForTesting(null));

describe('toggledKudos (27.7)', () => {
  test('pressing adds 1 and releasing takes 1 away', () => {
    expect(toggledKudos({ given: false, count: 3 }, true)).toEqual({ given: true, count: 4 });
    expect(toggledKudos({ given: true, count: 4 }, false)).toEqual({ given: false, count: 3 });
  });

  test('the same state leaves the count alone', () => {
    expect(toggledKudos({ given: true, count: 7 }, true)).toEqual({ given: true, count: 7 });
  });
});

describe('optimistic kudos (27.7, 27.13)', () => {
  test('the press shows at once, before the Repository_Layer answers', async () => {
    const { repos, held } = await heldKudos();
    const { result, client } = await drawFeed(repos);
    const item = result.current.feed.data![0];
    const next = !item.kudos.given;

    await act(async () => {
      result.current.kudos.mutate({ id: item.id, given: next });
    });
    await waitFor(() => expect(result.current.feed.data![0].kudos).toEqual(toggledKudos(item.kudos, next)));
    expect(held).toHaveLength(1);

    await act(async () => {
      held[0].resolve(toggledKudos(item.kudos, next));
    });
    await waitFor(() => expect(result.current.kudos.isSuccess).toBe(true));
    expect(kudosFailedOn(result.current.kudos)).toBeNull();
    client.clear();
  });

  test('a rejected change returns the button to its state and count before the press', async () => {
    const { repos, held } = await heldKudos();
    const { result, client } = await drawFeed(repos);
    const [first, second] = result.current.feed.data!;

    await act(async () => {
      result.current.kudos.mutate({ id: first.id, given: !first.kudos.given });
    });
    await waitFor(() => expect(held).toHaveLength(1));
    // the optimistic change lands once onMutate's cancelQueries settles, which may be after the call
    await waitFor(() => expect(result.current.feed.data![0].kudos).toEqual(toggledKudos(first.kudos, !first.kudos.given)));

    await act(async () => {
      held[0].reject(new RepoError('unavailable'));
    });
    await waitFor(() => expect(result.current.kudos.isError).toBe(true));
    expect(result.current.feed.data![0].kudos).toEqual(first.kudos);
    expect(result.current.feed.data![1].kudos).toEqual(second.kudos);
    expect(kudosFailedOn(result.current.kudos)).toBe(first.id);
    client.clear();
  });

  test('the change is stored by the Mock_Backend and the feed refetches it', async () => {
    const repos = await seedRepositories();
    const { result, client } = await drawFeed(repos);
    const item = result.current.feed.data![0];
    await act(async () => {
      await result.current.kudos.mutateAsync({ id: item.id, given: !item.kudos.given });
    });
    const stored = (await repos.feed.list(3)).find((x) => x.id === item.id);
    expect(stored?.kudos).toEqual(toggledKudos(item.kudos, !item.kudos.given));
    expect(result.current.feed.data![0].kudos).toEqual(stored?.kudos);
    client.clear();
  });
});
