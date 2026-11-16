import { createMemoryKeyValueStore } from '@/data/keyValueStore';

import { accessSchema } from './access';
import { aidsSchema } from './aids';
import type { StoreSchema } from './envelope';
import { isRecord } from './guards';
import { storesHydrated } from './hydration';
import { onboardingSchema } from './onboarding';
import { createPersistedStore } from './persistedStore';
import { sessionSchema } from './session';
import { themeSchema } from './theme';
import { uiSchema } from './ui';

interface CountV2 {
  pages: number;
  unit: 'pages';
}

/** A two-version schema: v1 stored `{ count }`, v2 stores `{ pages, unit }`. */
const countSchema: StoreSchema<CountV2> = {
  key: 'test.count',
  version: 2,
  defaults: { pages: 0, unit: 'pages' },
  migrations: {
    1: (state) => ({ pages: isRecord(state) ? state.count : undefined, unit: 'pages' }),
  },
  isValid: (state): state is CountV2 =>
    isRecord(state) && typeof state.pages === 'number' && state.unit === 'pages',
};

describe('persisted stores', () => {
  let log: jest.Mock;
  beforeEach(() => {
    log = jest.fn();
  });

  test('a store with nothing saved starts from defaults, already hydrated', () => {
    const store = createPersistedStore(accessSchema, createMemoryKeyValueStore(), log);
    expect(store.persist.hasHydrated()).toBe(true);
    expect(store.getState()).toMatchObject(accessSchema.defaults);
    expect(log).not.toHaveBeenCalled();
  });

  test('saving then loading gives back the same state, in a { version, state } envelope', () => {
    const kv = createMemoryKeyValueStore();
    const first = createPersistedStore(onboardingSchema, kv, log);
    const answers = {
      readerName: 'corvid_reads',
      face: { kind: 'colour', colour: 'moss' },
      dailyGoal: 20,
      reminder: { on: true, time: '21:00' },
    } as const;
    first.getState().update(answers);
    expect(JSON.parse(kv.getItemSync('cread.onboarding') ?? '')).toEqual({
      version: 1,
      state: { ...onboardingSchema.defaults, ...answers },
    });
    const second = createPersistedStore(onboardingSchema, kv, log);
    expect(second.getState()).toMatchObject({ ...onboardingSchema.defaults, ...answers });
    expect(log).not.toHaveBeenCalled();
  });

  test('aids updates keep the text size between 15 and 26 pt', () => {
    const store = createPersistedStore(aidsSchema, createMemoryKeyValueStore(), log);
    store.getState().update({ size: 30 });
    expect(store.getState().size).toBe(26);
    store.getState().update({ size: 3 });
    expect(store.getState().size).toBe(15);
  });

  test('an older version is migrated and saved back at the current version', () => {
    const kv = createMemoryKeyValueStore({ 'test.count': JSON.stringify({ version: 1, state: { count: 7 } }) });
    const store = createPersistedStore(countSchema, kv, log);
    expect(store.getState()).toMatchObject({ pages: 7, unit: 'pages' });
    expect(JSON.parse(kv.getItemSync('test.count') ?? '')).toEqual({ version: 2, state: { pages: 7, unit: 'pages' } });
    expect(log).not.toHaveBeenCalled();
  });

  test.each([
    ['unparsable JSON', '{nope'],
    ['no envelope', JSON.stringify({ name: 'spooky' })],
    ['a newer version', JSON.stringify({ version: 2, state: { name: 'spooky' } })],
    ['an invalid state', JSON.stringify({ version: 1, state: { name: 'dusk' } })],
  ])('%s loads as defaults with a logged error, and the store still hydrates', (_case, raw) => {
    const kv = createMemoryKeyValueStore({ 'cread.theme': raw });
    const store = createPersistedStore(themeSchema, kv, log);
    expect(store.getState().name).toBe('day');
    expect(store.persist.hasHydrated()).toBe(true);
    expect(log).toHaveBeenCalledTimes(1);
  });

  test('a failed migration loads as defaults with a logged error', () => {
    const kv = createMemoryKeyValueStore({ 'test.count': JSON.stringify({ version: 1, state: 'garbage' }) });
    const store = createPersistedStore(countSchema, kv, log);
    expect(store.getState()).toMatchObject(countSchema.defaults);
    expect(log).toHaveBeenCalledTimes(1);
  });

  test('a storage read that throws loads as defaults with a logged error', () => {
    const kv = createMemoryKeyValueStore();
    kv.getItemSync = () => {
      throw new Error('disk');
    };
    const store = createPersistedStore(sessionSchema, kv, log);
    expect(store.getState()).toMatchObject(sessionSchema.defaults);
    expect(store.persist.hasHydrated()).toBe(true);
    expect(log).toHaveBeenCalledTimes(1);
  });

  test('reset puts the defaults back and saves them', () => {
    const kv = createMemoryKeyValueStore();
    const store = createPersistedStore(uiSchema, kv, log);
    store.getState().update({ lapsedShownFor: '2027-04-13' });
    store.getState().reset();
    expect(createPersistedStore(uiSchema, kv, log).getState().lapsedShownFor).toBeNull();
  });

  test('the six app stores are hydrated before any screen renders', () => {
    expect(storesHydrated()).toBe(true);
  });
});
