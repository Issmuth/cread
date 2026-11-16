/**
 * The Navigation_History derived from the navigator state (16.8, 16.14, 17.9), back actions (16.9,
 * 16.13) and the launch rules (2.4, 2.8, 16.11, 28.15).
 */
import * as fc from 'fast-check';

import { ANDROID_FALLBACK, BACK_TARGET, backAction } from './backTargets';
import { findSameSubject, navigationHistory, positionChanged, screenOfRouteName, subjectOf, type HistoryEntry, type NavState } from './history';
import { firstScreen, lapsedDue, SPLASH_CAP_MS, splashMayHide, splashTimeLeft } from './launch';
import { SCREEN_IDS, type ScreenId } from './screens';

const leaf = (name: string, params: object = {}) => ({ key: `${name}:k`, name, params });

/** The shape Expo Router keeps: Today, then Library → Swap_Done, then Swap_Chat over the tabs. */
const state: NavState = {
  type: 'stack',
  index: 0,
  routes: [
    {
      key: '__root:0',
      name: '__root',
      state: {
        type: 'stack',
        index: 1,
        routes: [
          {
            key: 'tabs',
            name: '(tabs)',
            state: {
              type: 'tab',
              index: 1,
              history: [
                { type: 'route', key: 'today-tab' },
                { type: 'route', key: 'library-tab' },
              ],
              routes: [
                { key: 'today-tab', name: '(today)', state: { type: 'stack', index: 0, routes: [leaf('today')] } },
                {
                  key: 'library-tab',
                  name: '(library)',
                  state: { type: 'stack', index: 1, routes: [leaf('library'), leaf('swapdone', { swap: '7' })] },
                },
                // Never visited: not in the tab history, so not in the Navigation_History.
                { key: 'club-tab', name: '(club)', state: { type: 'stack', index: 0, routes: [leaf('club')] } },
              ],
            },
          },
          leaf('(full)/swapchat', { swap: '7' }),
        ],
      },
    },
  ],
};

describe('navigationHistory', () => {
  it('lists the screens a back press returns to, oldest first, ending with the current screen', () => {
    expect(navigationHistory(state)).toEqual([
      { screen: 'today', params: {} },
      { screen: 'library', params: {} },
      { screen: 'swapdone', params: { swap: '7' } },
      { screen: 'swapchat', params: { swap: '7' } },
    ]);
  });

  it('follows the tab history order, not the declared tab order', () => {
    const tabs: NavState = {
      type: 'tab',
      index: 0,
      history: [
        { type: 'route', key: 'b' },
        { type: 'route', key: 'a' },
      ],
      routes: [leaf('today'), leaf('race')].map((route, i) => ({ ...route, key: i === 0 ? 'a' : 'b' })),
    };
    expect(navigationHistory(tabs).map((entry) => entry.screen)).toEqual(['race', 'today']);
  });

  it('keeps routes that are not screens as entries, so back steps still count right', () => {
    expect(navigationHistory({ type: 'stack', index: 1, routes: [leaf('index'), leaf('(onboarding)/welcome')] })).toEqual([
      { screen: null, params: {} },
      { screen: 'welcome', params: {} },
    ]);
  });

  it('is empty without a state', () => {
    expect(navigationHistory(undefined)).toEqual([]);
  });
});

describe('screenOfRouteName', () => {
  it('reads the screen from a route name or pathname', () => {
    expect(screenOfRouteName('(full)/streak')).toBe('streak');
    expect(screenOfRouteName('/today')).toBe('today');
    expect(screenOfRouteName('/')).toBeNull();
    expect(screenOfRouteName('_sitemap')).toBeNull();
  });
});

describe('subjects', () => {
  it('compares params whatever their order, leaving out the Reader_Screen position (17.9)', () => {
    expect(subjectOf('swapdone', { swap: '7', a: '1' })).toBe(subjectOf('swapdone', { a: '1', swap: '7' }));
    expect(subjectOf('reader', { book: 'dracula', page: '3' })).toBe(subjectOf('reader', { book: 'dracula', page: '36' }));
    expect(subjectOf('book', { book: 'dracula' })).not.toBe(subjectOf('book', { book: 'carmilla' }));
  });

  it('finds the entry with the same screen and subject (16.14)', () => {
    const history = navigationHistory(state);
    expect(findSameSubject(history, 'swapdone', { swap: '7' })).toBe(2);
    expect(findSameSubject(history, 'swapdone', { swap: '8' })).toBe(-1);
    expect(findSameSubject(history, 'swapchat', { swap: '7' })).toBe(3);
  });

  it('moves a Reader_Screen only to a position that the control names', () => {
    expect(positionChanged('reader', { book: 'b', page: '3' }, { book: 'b', page: '36' })).toBe(true);
    expect(positionChanged('reader', { book: 'b', page: '3' }, { book: 'b' })).toBe(false);
    expect(positionChanged('book', { book: 'b' }, { book: 'b', page: '9' })).toBe(false);
  });

  it('returns the earliest entry with the same screen and subject, for any history', () => {
    const screens = fc.constantFrom<ScreenId>('book', 'friend', 'reader', 'swapdone');
    const params = fc.dictionary(fc.constantFrom('book', 'page', 'swap'), fc.constantFrom('1', '2'), { maxKeys: 3 });
    const entry = fc.record({ screen: screens, params });
    fc.assert(
      fc.property(fc.array(entry, { maxLength: 12 }), screens, params, (history: HistoryEntry[], screen, wanted) => {
        const at = findSameSubject(history, screen, wanted);
        const same = (e: HistoryEntry) => e.screen === screen && subjectOf(screen, e.params) === subjectOf(screen, wanted);
        expect(at).toBe(history.findIndex(same));
        if (at !== -1) expect(history.slice(0, at).some(same)).toBe(false);
      }),
    );
  });
});

describe('backAction', () => {
  it('goes to the previous screen whenever there is one (16.8)', () => {
    for (const id of SCREEN_IDS) expect(backAction(id, true)).toEqual({ kind: 'back' });
  });

  it('opens the Flow_Map Back target without history (16.9)', () => {
    expect(backAction('book', false)).toEqual({ kind: 'open', screen: 'library' });
    expect(backAction('note', false)).toEqual({ kind: 'open', screen: 'club' });
    for (const [id, target] of Object.entries(BACK_TARGET)) {
      expect(backAction(id as ScreenId, false)).toEqual({ kind: 'open', screen: target });
    }
  });

  it('uses the Android fallbacks of 16.13, leaving Today and Welcome to the system', () => {
    for (const id of ['library', 'lapsed', 'reader', 'menu', 'aids', 'checkpoint', 'done', 'finished', 'race', 'club'] as const) {
      expect(backAction(id, false)).toEqual({ kind: 'open', screen: 'today' });
    }
    expect(backAction('today', false)).toEqual({ kind: 'system' });
    expect(backAction('welcome', false)).toEqual({ kind: 'system' });
    expect(backAction(null, false)).toEqual({ kind: 'system' });
  });

  it('gives every screen either a Back target or a fallback', () => {
    for (const id of SCREEN_IDS) expect(id in BACK_TARGET || id in ANDROID_FALLBACK).toBe(true);
  });
});

describe('launch', () => {
  it('opens Today only for a session signed in with onboarding finished (16.11)', () => {
    expect(firstScreen({ signedIn: true, onboardingDone: true })).toBe('today');
    expect(firstScreen({ signedIn: true, onboardingDone: false })).toBe('welcome');
    expect(firstScreen({ signedIn: false, onboardingDone: true })).toBe('welcome');
    expect(firstScreen({ signedIn: false, onboardingDone: false })).toBe('welcome');
  });

  it('keeps the splash for the first screen and its queries, at most 5 s (2.4, 2.8)', () => {
    expect(splashMayHide({ firstScreenShown: false, queriesSettled: true, capReached: false })).toBe(false);
    expect(splashMayHide({ firstScreenShown: true, queriesSettled: false, capReached: false })).toBe(false);
    expect(splashMayHide({ firstScreenShown: true, queriesSettled: true, capReached: false })).toBe(true);
    expect(splashMayHide({ firstScreenShown: false, queriesSettled: false, capReached: true })).toBe(true);
    expect(splashTimeLeft(1000, 1000)).toBe(SPLASH_CAP_MS);
    expect(splashTimeLeft(1000, 1000 + SPLASH_CAP_MS + 1)).toBe(0);
  });

  it('opens the Lapsed_Screen once per Open_Missed_Day (28.15)', () => {
    expect(lapsedDue('2027-04-13', null)).toBe('2027-04-13');
    expect(lapsedDue('2027-04-13', '2027-04-13')).toBeNull();
    expect(lapsedDue('2027-04-14', '2027-04-13')).toBe('2027-04-14');
    expect(lapsedDue(null, null)).toBeNull();
  });
});
