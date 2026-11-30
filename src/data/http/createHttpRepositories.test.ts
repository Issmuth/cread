import { REPO_METHODS, REPO_NAMES, missingMethods } from '../repositories/contract/methods';
import { isOfflineError, RepoError } from '../repositories/errors';

import { createHttpRepositories, type FetchLike } from './createHttpRepositories';
import { REPO_READS } from './reads';
import { memoryTokenStore } from './tokenStore';

interface Sent {
  url: string;
  headers: Record<string, string>;
  body?: unknown;
}

function json(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });
}

/** A fake Cread_API answering each call with the next queued response. */
function server(...replies: (Response | Error)[]) {
  const sent: Sent[] = [];
  const fetch: FetchLike = async (url, init) => {
    sent.push({ url, headers: init.headers, body: init.body === undefined ? undefined : JSON.parse(init.body) });
    const next = replies.shift();
    if (next === undefined) throw new Error('no reply queued');
    if (next instanceof Error) throw next;
    return next;
  };
  return { fetch, sent };
}

function client(
  fetch: FetchLike,
  token: string | null = 'tok-1',
  extra: {
    onSignedOut?: () => void;
    onServerNow?: (serverNow: number) => void;
    providerToken?: () => Promise<string>;
    dailyGoal?: () => number | undefined;
    dailyPartTime?: () => string | undefined;
  } = {}
) {
  const tokens = memoryTokenStore(token);
  const slept: number[] = [];
  const http = createHttpRepositories({
    baseUrl: 'https://api.example',
    fetch,
    tokens,
    coreCommit: 'abc1234',
    timeZone: () => 'Africa/Addis_Ababa',
    sleep: async (ms) => void slept.push(ms),
    ...extra,
  });
  return { http, tokens, slept };
}

describe('Client_Adapter (backend Requirement 36.1)', () => {
  it('builds every method of every interface from REPO_METHODS', () => {
    const { http } = client(server().fetch);
    for (const name of REPO_NAMES) expect([name, missingMethods(name, http.repositories[name])]).toEqual([name, []]);
  });

  it('names only real methods as reads', () => {
    for (const name of REPO_NAMES)
      for (const m of REPO_READS[name] as readonly string[]) expect(Object.keys(REPO_METHODS[name])).toContain(m);
  });

  it('posts the arguments with the core, zone and bearer headers, and resolves the value', async () => {
    const api = server(json(200, { ok: true, value: { current: 14 } }));
    const { http } = client(api.fetch);
    await expect(http.repositories.streak.friendStreak('pixel')).resolves.toEqual({ current: 14 });
    expect(api.sent[0]).toEqual({
      url: 'https://api.example/rpc/streak/friendStreak',
      headers: {
        'content-type': 'application/json',
        'x-cread-core': 'abc1234',
        'x-time-zone': 'Africa/Addis_Ababa',
        authorization: 'Bearer tok-1',
      },
      body: { args: ['pixel'] },
    });
  });

  it('resolves undefined for a void method, and keeps a null value', async () => {
    const { http } = client(server(json(200, { ok: true }), json(200, { ok: true, value: null })).fetch);
    await expect(http.repositories.inbox.markRead(['a'])).resolves.toBeUndefined();
    await expect(http.repositories.catalogue.bestMatch('zzz')).resolves.toBeNull();
  });

  it('rejects with the server’s RepoError code and message', async () => {
    const { http } = client(server(json(409, { ok: false, error: { code: 'conflict', message: 'Another member has this name' } })).fetch);
    const error = await http.repositories.profile.saveCard({ name: 'Iris', face: { kind: 'photo' } }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(RepoError);
    expect(error).toMatchObject({ code: 'conflict', message: 'Another member has this name' });
  });

  it('retries a read on unavailable with backoff, then gives up', async () => {
    const down = () => json(503, { ok: false, error: { code: 'unavailable', message: 'down' } });
    const { http, slept } = client(server(down(), new Error('offline'), json(200, { ok: true, value: 3 })).fetch);
    await expect(http.repositories.inbox.unreadCount()).resolves.toBe(3);
    expect(slept).toEqual([300, 900]);

    const failing = client(server(down(), down(), down(), down()).fetch);
    await expect(failing.http.repositories.inbox.unreadCount()).rejects.toMatchObject({ code: 'unavailable' });
    expect(failing.slept).toEqual([300, 900, 2700]);
  });

  it('never retries a change', async () => {
    const api = server(json(503, { ok: false, error: { code: 'unavailable', message: 'down' } }));
    const { http, slept } = client(api.fetch);
    await expect(http.repositories.shelf.addToUpNext('dracula')).rejects.toMatchObject({ code: 'unavailable' });
    expect(api.sent).toHaveLength(1);
    expect(slept).toEqual([]);
  });

  it('signs the reader out on 401', async () => {
    let signedOut = 0;
    const { http, tokens } = client(
      server(json(401, { ok: false, error: { code: 'invalid_input', message: 'Sign in again' } })).fetch,
      'old',
      {
        onSignedOut: () => void (signedOut += 1),
      }
    );
    await expect(http.repositories.streak.getStreak()).rejects.toMatchObject({ code: 'invalid_input' });
    expect(await tokens.get()).toBeNull();
    expect(signedOut).toBe(1);
  });

  it('keeps the Session_Token of a sign-in and sends no bearer before it', async () => {
    const api = server(
      json(200, { ok: true, value: { signedIn: true, onboardingDone: false, email: 'a@b.example' } }, { 'set-auth-token': 'tok-new' })
    );
    const { http, tokens } = client(api.fetch, null);
    await http.repositories.auth.signUp('a@b.example', 'a long password');
    expect(api.sent[0]?.headers.authorization).toBeUndefined();
    expect(await tokens.get()).toBe('tok-new');
  });

  it('sends the Google ID token beside a provider sign-in', async () => {
    const api = server(
      json(200, { ok: true, value: { signedIn: true, onboardingDone: true, email: 'a@b.example' } }, { 'set-auth-token': 't' })
    );
    const { http } = client(api.fetch, null, { providerToken: async () => 'google-id-token' });
    await http.repositories.auth.signInWithProvider('google', 'logIn');
    expect(api.sent[0]?.headers['x-provider-token']).toBe('google-id-token');
  });

  it('forgets the token after deleting the account', async () => {
    const { http, tokens } = client(server(json(200, { ok: true, value: null })).fetch);
    await http.repositories.auth.deleteAccount();
    expect(await tokens.get()).toBeNull();
  });

  it('signs out on the server and forgets the token, even offline', async () => {
    const api = server(json(200, {}));
    const { http, tokens } = client(api.fetch);
    await http.signOut();
    expect(api.sent[0]?.url).toBe('https://api.example/auth/sign-out');
    expect(api.sent[0]?.headers.authorization).toBe('Bearer tok-1');
    expect(await tokens.get()).toBeNull();

    const offline = client(server(new Error('offline')).fetch);
    await offline.http.signOut();
    expect(await offline.tokens.get()).toBeNull();
  });

  it('exchanges a sign-in link code for the Session_Token', async () => {
    const api = server(json(200, {}, { 'set-auth-token': 'from-link' }), json(400, { message: 'Invalid token' }));
    const { http, tokens } = client(api.fetch, null);
    await http.exchangeSignInCode('code-1');
    expect(api.sent[0]).toMatchObject({ url: 'https://api.example/auth/one-time-token/verify', body: { token: 'code-1' } });
    expect(await tokens.get()).toBe('from-link');
    await expect(http.exchangeSignInCode('code-1')).rejects.toMatchObject({ code: 'invalid_input' });
  });

  it('reports an unknown error code as unavailable', async () => {
    const { http } = client(server(json(500, { ok: false, error: { code: 'teapot', message: 'odd' } })).fetch);
    await expect(http.repositories.shelf.markFinished('crime')).rejects.toMatchObject({ code: 'unavailable' });
  });
});

describe('Client_Adapter extensions (backend decisions I39, I56, I64, I67)', () => {
  it('sends the daily goal on every call once it is known', async () => {
    const { fetch, sent } = server(json(200, { ok: true, value: 1 }), json(200, { ok: true, value: 1 }));
    let goal: number | undefined;
    const { http } = client(fetch, 'tok-1', { dailyGoal: () => goal });
    await http.repositories.inbox.unreadCount();
    goal = 30;
    await http.repositories.inbox.unreadCount();
    expect(sent.map((s) => s.headers['x-daily-goal'])).toEqual([undefined, '30']);
  });

  it('sends the Daily parts morning time (backend decision I70)', async () => {
    const { fetch, sent } = server(json(200, { ok: true, value: 1 }));
    const { http } = client(fetch, 'tok-1', { dailyPartTime: () => '07:00' });
    await http.repositories.inbox.unreadCount();
    expect(sent[0]?.headers['x-daily-part-time']).toBe('07:00');
  });

  it('calls the uploads and push extensions in the RPC envelope, without retrying', async () => {
    const { fetch, sent } = server(
      json(200, { ok: true, value: { ref: 'upload:k' } }),
      json(503, { ok: false, error: { code: 'unavailable', message: 'down' } })
    );
    const { http, slept } = client(fetch);
    expect(await http.extension('uploads', 'confirm', ['upload:k'])).toEqual({ ref: 'upload:k' });
    await expect(http.extension('push', 'register', ['ExponentPushToken[x]', 'android'])).rejects.toMatchObject({ code: 'unavailable' });
    expect(sent.map((s) => [s.url, s.body])).toEqual([
      ['https://api.example/rpc/uploads/confirm', { args: ['upload:k'] }],
      ['https://api.example/rpc/push/register', { args: ['ExponentPushToken[x]', 'android'] }],
    ]);
    expect(slept).toEqual([]);
  });

  it('redeems an invite link, and hands the Live_Channel the session token', async () => {
    const { fetch, sent } = server(json(200, { ok: true, value: { friend: 'r-2' } }));
    const { http } = client(fetch);
    expect(await http.redeemInvite('abc def')).toEqual({ friend: 'r-2' });
    expect(sent[0]?.url).toBe('https://api.example/invites/abc%20def');
    expect(await http.sessionToken()).toBe('tok-1');
  });
});

describe("the server's clock (found on a device)", () => {
  it('hands on the x-cread-now of each reply, answered or refused, and ignores a missing one', async () => {
    const seen: number[] = [];
    const api = server(
      json(200, { ok: true, value: [] }, { 'x-cread-now': '1807598460000' }),
      json(409, { ok: false, error: { code: 'conflict', message: 'no' } }, { 'x-cread-now': '1807598520000' }),
      json(200, { ok: true, value: [] }),
    );
    const { http } = client(api.fetch, 'tok-1', { onServerNow: (t) => void seen.push(t) });
    await http.repositories.catalogue.getBooks([]);
    await expect(http.repositories.profile.checkName('x')).rejects.toBeInstanceOf(RepoError);
    await http.repositories.catalogue.getBooks([]);
    expect(seen).toEqual([1807598460000, 1807598520000]);
  });
});

describe('a server that never answers', () => {
  it('gives up after the timeout, as offline, without retrying', async () => {
    let calls = 0;
    const hanging: FetchLike = (_url, init) => {
      calls += 1;
      return new Promise((_resolve, reject) => init.signal?.addEventListener('abort', () => reject(new Error('aborted'))));
    };
    const client = createHttpRepositories({
      baseUrl: 'https://api.example',
      fetch: hanging,
      tokens: { get: async () => null, set: async () => undefined },
      coreCommit: 'abc',
      timeZone: () => 'UTC',
      sleep: async () => undefined,
      timeoutMs: 10,
    });
    const error = await client.repositories.streak.getStreak().catch((e: unknown) => e);
    expect(isOfflineError(error)).toBe(true);
    expect(calls).toBe(1);
  });
});
