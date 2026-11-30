/**
 * The Client_Adapter (backend Requirement 36.1): the Repository_Contract over the Cread_API's RPC_Routes.
 * Every method of every interface becomes `POST {baseUrl}/rpc/{repo}/{method}` with `{ args }`, built from
 * `REPO_METHODS`, so the adapter follows the contract without a line per method.
 *
 * - `{ ok: true, value }` resolves; `{ ok: false, error }` rejects with a `RepoError` of the server's code.
 * - Reads (`REPO_READS`) are retried on `unavailable` with backoff; changes are never retried.
 * - A `401` clears the Session_Token and calls `onSignedOut`, which sends the reader to the Log_In_Screen.
 * - Every call sends `X-Cread-Core` and `X-Time-Zone`; signed-in calls send the bearer Session_Token.
 * - A sign-in's `Set-Auth-Token` reply header is kept in the TokenStore (backend decision I17), and
 *   Google sign-in sends the native ID token in `X-Provider-Token`.
 *
 * Imports nothing native, so tests and the backend's contract runner use it with their own `fetch`.
 */
import type { AuthProvider } from '../../domain';
import type { Repositories, RepoName } from '../repositories';
import { REPO_METHODS } from '../repositories/contract/methods';
import { isRepoErrorCode, RepoError, unreachableError } from '../repositories/errors';

import { isRead } from './reads';
import type { TokenStore } from './tokenStore';

export type FetchLike = (
  url: string,
  init: { method: string; headers: Record<string, string>; body?: string; signal?: AbortSignal },
) => Promise<Response>;

export interface HttpRepositoriesOptions {
  /** The Cread_API's base URL, without a trailing slash. */
  readonly baseUrl: string;
  readonly fetch: FetchLike;
  readonly tokens: TokenStore;
  /** The Shared_Core commit the app was built from (backend Requirement 4.7). */
  readonly coreCommit: string;
  /** The phone's IANA time zone, read on each call so a change of zone follows at once. */
  readonly timeZone: () => string;
  /** Called after a `401`, once the token is cleared. */
  readonly onSignedOut?: () => void;
  /** Called on `426`: this build is too old for the Cread_API. */
  readonly onUpgradeRequired?: () => void;
  /** The server's clock from a reply's `x-cread-now`, so the app's screens read the same clock. */
  readonly onServerNow?: (serverNow: number) => void;
  /** The native Google sign-in: resolves with the ID token, or rejects when the reader cancels. */
  readonly providerToken?: (provider: AuthProvider) => Promise<string>;
  /** Waits between read retries; tests pass their own. */
  readonly sleep?: (ms: number) => Promise<void>;
  /** How long one try may wait for the server before it counts as unreachable; 15 s by default. */
  readonly timeoutMs?: number;
  /** Read retries after the first try, at 300 ms, 900 ms, 2.7 s. */
  readonly readRetries?: number;
  /** The reader's daily goal, sent as `X-Daily-Goal` so the server's quests and streak use it (backend decision I39). */
  readonly dailyGoal?: () => number | undefined;
  /** The Daily parts morning time, `07:00`, `08:00` or `09:00`, sent as `X-Daily-Part-Time` (backend decision I70). */
  readonly dailyPartTime?: () => string | undefined;
}

export interface HttpClient {
  readonly repositories: Repositories;
  /** "Log out": ends the session on the server (backend Requirement 6.5) and forgets the token. */
  signOut(): Promise<void>;
  /** The `cread://signed-in?code=…` deep link of an emailed sign-in link (backend decision I18). */
  exchangeSignInCode(code: string): Promise<void>;
  /** True while a Session_Token is stored. */
  signedIn(): Promise<boolean>;
  /** The stored Session_Token, for the Live_Channel's sign-in. */
  sessionToken(): Promise<string | null>;
  /** The RPC extensions beside the contract: `uploads.*` and `push.*` (backend decisions I64, I67). Never retried. */
  extension(repo: 'uploads' | 'push', method: string, args: unknown[]): Promise<unknown>;
  /** Redeems an opened `cread://invite/{code}` link (backend decision I56); the friend made, or null for one's own. */
  redeemInvite(code: string): Promise<{ friend: string | null }>;
}

const TOKEN_HEADER = 'set-auth-token';
/** The server's now on every RPC reply (backend dispatch). */
const NOW_HEADER = 'x-cread-now';
const RETRY_BASE_MS = 300;
/** A try that hears nothing for this long counts as unreachable: a dropped connection never answers. */
const TIMEOUT_MS = 15_000;
/** Calls that end with the reader signed out of this phone. */
const SIGNS_OUT = new Set(['auth.deleteAccount']);

/** An unreachable try that waited out the timeout (not retried). */
class TimedOut extends RepoError {
  readonly offline = true;
  constructor() {
    super('unavailable', 'The Cread service did not answer in time');
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

interface Envelope {
  ok?: unknown;
  value?: unknown;
  error?: { code?: unknown; message?: unknown };
}

export function createHttpRepositories(options: HttpRepositoriesOptions): HttpClient {
  const sleep = options.sleep ?? defaultSleep;
  const retries = options.readRetries ?? 3;
  const timeoutMs = options.timeoutMs ?? TIMEOUT_MS;

  async function headers(extra: Record<string, string> = {}): Promise<Record<string, string>> {
    const token = await options.tokens.get();
    const goal = options.dailyGoal?.();
    const partTime = options.dailyPartTime?.();
    return {
      'content-type': 'application/json',
      'x-cread-core': options.coreCommit,
      'x-time-zone': options.timeZone(),
      ...(goal === undefined ? {} : { 'x-daily-goal': String(goal) }),
      ...(partTime === undefined ? {} : { 'x-daily-part-time': partTime }),
      ...(token === null ? {} : { authorization: `Bearer ${token}` }),
      ...extra,
    };
  }

  /** One HTTP try: resolves the value or throws a RepoError. */
  async function attempt(repo: RepoName, method: string, args: unknown[]): Promise<unknown> {
    const extra: Record<string, string> = {};
    if (repo === 'auth' && method === 'signInWithProvider' && args[0] === 'google' && options.providerToken) {
      extra['x-provider-token'] = await options.providerToken('google');
    }
    return post(`/rpc/${repo}/${method}`, { args }, `${repo}.${method}`, extra);
  }

  /** One POST in the RPC envelope: resolves the value or throws a RepoError. */
  async function post(path: string, body: unknown, name: string, extra: Record<string, string> = {}): Promise<unknown> {
    let res: Response;
    // a network that drops packets never answers: give up after the timeout, as when offline
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), timeoutMs);
    try {
      res = await options.fetch(`${options.baseUrl}${path}`, {
        method: 'POST',
        headers: await headers(extra),
        body: JSON.stringify(body),
        signal: abort.signal,
      });
    } catch {
      throw abort.signal.aborted ? new TimedOut() : unreachableError();
    } finally {
      clearTimeout(timer);
    }
    const serverNow = Number(res.headers.get(NOW_HEADER));
    if (Number.isSafeInteger(serverNow) && serverNow > 0) options.onServerNow?.(serverNow);
    if (res.status === 401) {
      await options.tokens.set(null);
      options.onSignedOut?.();
      throw new RepoError('invalid_input', 'Sign in again');
    }
    if (res.status === 426) {
      options.onUpgradeRequired?.();
      throw new RepoError('unavailable', 'This version of the app is no longer supported');
    }
    let reply: Envelope;
    try {
      reply = (await res.json()) as Envelope;
    } catch {
      throw new RepoError('unavailable', `The Cread service answered ${res.status}`);
    }
    if (reply.ok === true) {
      const token = res.headers.get(TOKEN_HEADER);
      if (token !== null) await options.tokens.set(token);
      if (SIGNS_OUT.has(name)) await options.tokens.set(null);
      // a void method's reply has no value; null is a value (bestMatch, dailyPart, a declined answer)
      return reply.value;
    }
    const code = reply.error?.code;
    const message = typeof reply.error?.message === 'string' ? reply.error.message : undefined;
    throw new RepoError(isRepoErrorCode(code) ? code : 'unavailable', message);
  }

  async function call(repo: RepoName, method: string, args: unknown[]): Promise<unknown> {
    const read = isRead(repo, method);
    for (let tries = 0; ; tries += 1) {
      try {
        return await attempt(repo, method, args);
      } catch (error) {
        // a try that timed out already waited long enough: it is not tried again
        const retry = read && tries < retries && error instanceof RepoError && error.code === 'unavailable' && !(error instanceof TimedOut);
        if (!retry) throw error;
        await sleep(RETRY_BASE_MS * 3 ** tries);
      }
    }
  }

  const repositories = Object.fromEntries(
    (Object.keys(REPO_METHODS) as RepoName[]).map((repo) => [
      repo,
      Object.fromEntries(Object.keys(REPO_METHODS[repo]).map((method) => [method, (...args: unknown[]) => call(repo, method, args)])),
    ])
  ) as unknown as Repositories;

  return {
    repositories,
    async signOut() {
      const token = await options.tokens.get();
      if (token !== null) {
        // the token is forgotten even when the server cannot be told
        await options
          .fetch(`${options.baseUrl}/auth/sign-out`, { method: 'POST', headers: await headers(), body: '{}' })
          .catch(() => undefined);
      }
      await options.tokens.set(null);
    },
    async exchangeSignInCode(code) {
      let res: Response;
      try {
        res = await options.fetch(`${options.baseUrl}/auth/one-time-token/verify`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ token: code }),
        });
      } catch {
        throw unreachableError();
      }
      const token = res.headers.get(TOKEN_HEADER);
      if (!res.ok || token === null) throw new RepoError('invalid_input', 'This sign-in link has expired');
      await options.tokens.set(token);
    },
    async signedIn() {
      return (await options.tokens.get()) !== null;
    },
    sessionToken: () => options.tokens.get(),
    extension: (repo, method, args) => post(`/rpc/${repo}/${method}`, { args }, `${repo}.${method}`),
    redeemInvite: async (code) => (await post(`/invites/${encodeURIComponent(code)}`, {}, 'invites.redeem')) as { friend: string | null },
  };
}
