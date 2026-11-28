/**
 * The phone's end of the Live_Channel (backend Requirements 28, 36.4; backend decision I65): a WebSocket
 * to `{apiUrl}/live`, signed in by a first `{ token }` message, that hands each `{ areas }` event to
 * `onAreas`. It reconnects with backoff (1 s doubling to 30 s) after a drop or when no heartbeat came for
 * 60 seconds, and calls `onReconnect` once a later connection is up, so the caller refetches what it
 * missed. A refusal for the token (close code 4401) stops it: the reader has to sign in again.
 *
 * React Native has no EventSource, so the phone uses the WebSocket alone; the server's server-sent events
 * serve clients that cannot open one.
 */

/** The WebSocket surface the channel uses; React Native's global `WebSocket` has it. */
export interface SocketLike {
  readonly readyState: number;
  onopen: (() => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
  onclose: ((event: { code: number }) => void) | null;
  onerror: (() => void) | null;
  send(data: string): void;
  close(code?: number): void;
}

export interface LiveChannelOptions {
  readonly apiUrl: string;
  readonly token: () => Promise<string | null>;
  readonly onAreas: (areas: readonly string[]) => void;
  readonly onReconnect: () => void;
  readonly connect?: (url: string) => SocketLike;
  readonly setTimer?: (fn: () => void, ms: number) => unknown;
  readonly clearTimer?: (timer: unknown) => void;
}

export interface LiveChannel {
  start(): void;
  /** Closes the connection and stops reconnecting, as when the app goes to the background. */
  stop(): void;
}

export const UNAUTHORISED = 4401;
export const SILENCE_MS = 60_000;
const BACKOFF_FIRST_MS = 1000;
const BACKOFF_MAX_MS = 30_000;

/** `https://api` → `wss://api/live`. */
export const liveUrlOf = (apiUrl: string): string => `${apiUrl.replace(/^http/, 'ws').replace(/\/+$/, '')}/live`;

export function createLiveChannel(options: LiveChannelOptions): LiveChannel {
  const connect = options.connect ?? ((url: string) => new WebSocket(url) as unknown as SocketLike);
  const setTimer = options.setTimer ?? ((fn: () => void, ms: number) => setTimeout(fn, ms));
  const clearTimer = options.clearTimer ?? ((t: unknown) => clearTimeout(t as ReturnType<typeof setTimeout>));
  let socket: SocketLike | null = null;
  let running = false;
  let backoff = BACKOFF_FIRST_MS;
  let retry: unknown = null;
  let silence: unknown = null;
  let connectedBefore = false;
  let generation = 0;

  const quiet = () => {
    if (silence !== null) clearTimer(silence);
    silence = setTimer(() => socket?.close(), SILENCE_MS);
  };

  const again = () => {
    if (!running || retry !== null) return;
    retry = setTimer(() => {
      retry = null;
      void open();
    }, backoff);
    backoff = Math.min(backoff * 2, BACKOFF_MAX_MS);
  };

  async function open(): Promise<void> {
    if (!running) return;
    const mine = ++generation;
    const token = await options.token();
    if (!running || mine !== generation) return;
    if (token === null) return void (running = false);
    const ws = connect(liveUrlOf(options.apiUrl));
    socket = ws;
    let up = false;
    ws.onopen = () => {
      ws.send(JSON.stringify({ token }));
      quiet();
    };
    ws.onmessage = (event) => {
      if (socket !== ws) return;
      quiet();
      let message: { areas?: unknown; heartbeat?: unknown };
      try {
        message = JSON.parse(String(event.data)) as typeof message;
      } catch {
        return;
      }
      if (!up) {
        // the first message after sign-in means the connection holds
        up = true;
        backoff = BACKOFF_FIRST_MS;
        if (connectedBefore) options.onReconnect();
        connectedBefore = true;
      }
      if (Array.isArray(message.areas)) options.onAreas(message.areas.filter((a): a is string => typeof a === 'string'));
    };
    ws.onerror = () => undefined;
    ws.onclose = (event) => {
      if (socket !== ws) return;
      socket = null;
      if (silence !== null) clearTimer(silence);
      silence = null;
      if (event.code === UNAUTHORISED) return void (running = false);
      again();
    };
  }

  return {
    start() {
      if (running) return;
      running = true;
      backoff = BACKOFF_FIRST_MS;
      void open();
    },
    stop() {
      running = false;
      generation += 1;
      if (retry !== null) clearTimer(retry);
      if (silence !== null) clearTimer(silence);
      retry = null;
      silence = null;
      const ws = socket;
      socket = null;
      ws?.close();
    },
  };
}
