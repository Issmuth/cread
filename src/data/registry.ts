/**
 * The repository registry (74.4): chooses the Repository_Layer implementations once at start-up: the
 * Cread_API through the Client_Adapter, or the Mock_Backend in a development build that asks for it
 * (backend Requirement 36.2, `./backendConfig`).
 * Screens and components reach the repositories only through the Query_Layer, which reads them from
 * here (74.5).
 */
import { fileBookTextCache } from '@/books/fileTextCache';
import { apiBookTextSource, loadRemoteBook, setRemoteBookLoader } from '@/books/remote';
import { useDailyPartsStore } from '@/state/dailyParts';
import { useOnboardingStore } from '@/state/onboarding';
import { useSessionStore } from '@/state/session';
import { useUiStore } from '@/state/ui';

import { backendConfig, type BackendConfig } from './backendConfig';
import { createHttpRepositories, type HttpClient } from './http';
import { secureTokenStore } from './http/secureTokenStore';
import { withUploads } from './http/uploads';
import { unregisterPush } from '@/device/push';
import { googleIdToken, googleSignOut } from '@/device/googleSignIn';
import { RepoError } from './repositories/errors';

import { createMockClock, createServerFollowingClock, type ClockMode, type MockClock } from './mock/clock';
import type { MockBackend, MockBackendOptions } from './mock/createMockBackend';
import { DEFAULT_LATENCY } from './mock/latency';
import type { Repositories } from './repositories';
import { appKeyValueStore } from './sqliteKeyValueStore';

/**
 * The Mock_Backend, loaded only in a development build that asks for it (`backendConfig`). The require
 * sits behind `__DEV__`, so a release bundle leaves the Mock_Backend and its Seed_Data out.
 */
function createMockBackend(options: MockBackendOptions): Promise<MockBackend> {
  if (__DEV__) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mock = require('./mock/createMockBackend') as typeof import('./mock/createMockBackend');
    return mock.createMockBackend(options);
  }
  return Promise.reject(new RepoError('unavailable', 'The Mock_Backend is not in release builds'));
}

let current: Repositories | null = null;
let starting: Promise<Repositories> | null = null;
let clock: MockClock | null = null;
let backend: MockBackend | null = null;
let http: HttpClient | null = null;
const clockListeners = new Set<() => void>();

/** Calls `listener` when the app clock jumps (the server's clock differs from the phone's); returns the unsubscribe. */
export function onAppClockMoved(listener: () => void): () => void {
  clockListeners.add(listener);
  return () => clockListeners.delete(listener);
}

function serverNow(at: number): void {
  if (serverClock?.observe(at) === true) for (const listener of clockListeners) listener();
}

/** The backend chosen for this build. */
export const BACKEND: BackendConfig = backendConfig();

/** Against the Cread_API, the clock follows the server's replies. */
const serverClock = BACKEND.kind === 'http' ? createServerFollowingClock() : null;

/** The Client_Adapter when the app talks to the Cread_API, for the Live_Channel, push and uploads; else null. */
export function appHttpClient(): HttpClient | null {
  return http;
}

/**
 * Log-out against the Cread_API: the phone's push token is removed, then the session ends on the server
 * and the token is forgotten (backend Requirement 6.5). With the Mock_Backend it does nothing.
 */
export async function appSignOut(): Promise<void> {
  if (http === null) return;
  await unregisterPush(http);
  await http.signOut();
  await googleSignOut();
}

/** The Client_Adapter on the phone: its keychain token store, the phone's zone, and the reader's daily goal. */
function createAppHttpClient(config: Extract<BackendConfig, { kind: 'http' }>): HttpClient {
  return createHttpRepositories({
    baseUrl: config.apiUrl,
    fetch: (url, init) => fetch(url, init),
    tokens: secureTokenStore(),
    coreCommit: config.coreCommit,
    timeZone: () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    dailyGoal: () => useOnboardingStore.getState().dailyGoal,
    dailyPartTime: () => useDailyPartsStore.getState().morning,
    // a 401 sends the reader back to sign in; the session store's guard opens the Log_In_Screen
    onSignedOut: () => useSessionStore.setState({ signedIn: false }),
    onServerNow: serverNow,
    // "Continue with Google": the ID token Google issues to the Web client the server checks
    providerToken: async (provider) => {
      const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() ?? '';
      if (provider !== 'google' || webClientId === '') throw new RepoError('unavailable', `${provider} sign-in is not set up in this build`);
      return googleIdToken(webClientId);
    },
  });
}

/**
 * The Mock_Clock the repositories read (76.3), and the one source of "now" for screens, so a screen's
 * times ("14 h left", "10 min ago", the Candle's wax) agree with its data. Screens reach it through
 * the Query_Layer's `useClock`.
 */
export function appClock(): MockClock {
  // against the Cread_API the screens read the server's clock: real time, or Staging's pinned Demo_Date
  clock ??= serverClock ?? createMockClock();
  return clock;
}

/** Builds the repositories once; later calls return the same ones. Called at start-up. */
export function initRepositories(): Promise<Repositories> {
  if (current) return Promise.resolve(current);
  if (BACKEND.kind === 'http') {
    http = createAppHttpClient(BACKEND);
    // books the app does not bundle come from the Cread_API and are kept on the phone (task 16.3)
    const texts = apiBookTextSource(BACKEND.apiUrl);
    const kept = fileBookTextCache();
    setRemoteBookLoader((id) => loadRemoteBook(id, texts, kept));
    // pictures go up through pre-signed URLs on the way (task 16.5)
    current = withUploads(http.repositories, http, { keptFacePath: () => useUiStore.getState().keptPhotoPath });
    return Promise.resolve(current);
  }
  starting ??= createMockBackend({
    kv: appKeyValueStore,
    clock: appClock(),
    dailyGoal: () => useOnboardingStore.getState().dailyGoal,
  })
    .then((made) => {
      backend = made;
      current = made.repositories;
      return current;
    })
    .finally(() => {
      starting = null;
    });
  return starting;
}

/** The repositories chosen at start-up. Throws before `initRepositories` has finished. */
export function getRepositories(): Repositories {
  if (!current) throw new Error('The repositories are not ready: await initRepositories() at start-up');
  return current;
}

/** Test only: puts repositories in place of the registry's, or clears them with null. */
export function setRepositoriesForTesting(repositories: Repositories | null): void {
  current = repositories;
  starting = null;
}

/** The Mock_Backend switches the Screen_Gallery offers (84.3). */
export interface GalleryBackendSettings {
  readonly clockMode: ClockMode;
  readonly yearOn: boolean;
  /** The share of calls, from 0 to 1, that reject with `unavailable`. */
  readonly failureShare: number;
}

let gallery: GalleryBackendSettings | null = null;

/** The switches as they are: the start-up clock, the usual seed and no failures until changed. */
export function galleryBackendSettings(): GalleryBackendSettings {
  return gallery ?? { clockMode: appClock().mode, yearOn: false, failureShare: DEFAULT_LATENCY.failureShare };
}

/**
 * Development only (84.3): applies the Screen_Gallery's switches. A new clock mode or seed builds a
 * new Mock_Backend on that clock and puts Seed_Data in place; a new failure share changes the running
 * one. `reset` puts Seed_Data back either way.
 */
export async function applyGalleryBackendSettings(next: GalleryBackendSettings, reset = false): Promise<void> {
  // the Screen_Gallery's switches drive the Mock_Backend only
  if (BACKEND.kind === 'http') return;
  const was = galleryBackendSettings();
  await initRepositories();
  if (next.clockMode !== was.clockMode || next.yearOn !== was.yearOn || backend === null) {
    clock = createMockClock(next.clockMode);
    backend = await createMockBackend({
      kv: appKeyValueStore,
      clock,
      dailyGoal: () => useOnboardingStore.getState().dailyGoal,
      yearOn: next.yearOn,
      latency: { ...DEFAULT_LATENCY, failureShare: next.failureShare },
    });
    current = backend.repositories;
    reset = true;
  }
  backend.dev.setFailureShare(next.failureShare);
  if (reset) await backend.dev.reset();
  gallery = next;
}

/**
 * Development only (UI review): the Screen_Gallery's "Next day". A pinned clock moves on a day and the
 * other readers live it (`nextDay.ts`); with the live clock it does nothing. The day lasts until the
 * app restarts, when the pinned clock is back at the Demo_Date.
 */
export async function galleryNextDay(): Promise<void> {
  if (BACKEND.kind === 'http') return;
  await applyGalleryBackendSettings(galleryBackendSettings());
  await backend?.dev.nextDay();
}
