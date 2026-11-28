import { createLiveChannel, liveUrlOf, SILENCE_MS, UNAUTHORISED, type SocketLike } from './liveChannel';

class FakeSocket implements SocketLike {
  readyState = 0;
  sent: string[] = [];
  closed: number | undefined;
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onclose: ((event: { code: number }) => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(readonly url: string) {}
  send(data: string) {
    this.sent.push(data);
  }
  close(code = 1000) {
    this.closed = code;
    this.onclose?.({ code });
  }
  /** The server's side. */
  open() {
    this.readyState = 1;
    this.onopen?.();
  }
  say(message: unknown) {
    this.onmessage?.({ data: JSON.stringify(message) });
  }
  drop(code = 1006) {
    this.onclose?.({ code });
  }
}

function harness(token: string | null = 'tok') {
  const sockets: FakeSocket[] = [];
  const timers: { fn: () => void; ms: number; id: number }[] = [];
  let next = 0;
  const areas: string[][] = [];
  let reconnects = 0;
  const channel = createLiveChannel({
    apiUrl: 'https://api.example',
    token: async () => token,
    onAreas: (a) => void areas.push([...a]),
    onReconnect: () => void (reconnects += 1),
    connect: (url) => {
      const s = new FakeSocket(url);
      sockets.push(s);
      return s;
    },
    setTimer: (fn, ms) => {
      const id = ++next;
      timers.push({ fn, ms, id });
      return id;
    },
    clearTimer: (id) => {
      const i = timers.findIndex((t) => t.id === id);
      if (i >= 0) timers.splice(i, 1);
    },
  });
  /** Runs the earliest timer of `ms`. */
  const fire = async (ms: number) => {
    const i = timers.findIndex((t) => t.ms === ms);
    if (i < 0) throw new Error(`no ${ms} ms timer in ${JSON.stringify(timers.map((t) => t.ms))}`);
    const [t] = timers.splice(i, 1);
    t?.fn();
    await flush();
  };
  return { channel, sockets, timers, areas, reconnects: () => reconnects, fire };
}

const flush = () => new Promise((resolve) => setImmediate(resolve));

describe('Live_Channel client (backend Requirements 28, 36.4)', () => {
  it('signs in with the first message and hands on each event’s areas', async () => {
    const h = harness();
    h.channel.start();
    await flush();
    const [s] = h.sockets;
    expect(s?.url).toBe('wss://api.example/live');
    s?.open();
    expect(s?.sent).toEqual([JSON.stringify({ token: 'tok' })]);
    s?.say({ heartbeat: 1 });
    s?.say({ areas: ['feed', 'inbox'] });
    s?.say('not json at all');
    expect(h.areas).toEqual([['feed', 'inbox']]);
    expect(h.reconnects()).toBe(0);
  });

  it('reconnects with doubling backoff after a drop, and refetches once back', async () => {
    const h = harness();
    h.channel.start();
    await flush();
    h.sockets[0]?.open();
    h.sockets[0]?.say({ heartbeat: 1 });
    h.sockets[0]?.drop();
    await h.fire(1000);
    h.sockets[1]?.drop();
    await h.fire(2000);
    h.sockets[2]?.open();
    expect(h.reconnects()).toBe(0);
    h.sockets[2]?.say({ heartbeat: 2 });
    expect(h.reconnects()).toBe(1);
    // a connection that held resets the backoff
    h.sockets[2]?.drop();
    await h.fire(1000);
    expect(h.sockets).toHaveLength(4);
  });

  it('closes and reconnects after 60 seconds without a heartbeat', async () => {
    const h = harness();
    h.channel.start();
    await flush();
    h.sockets[0]?.open();
    await h.fire(SILENCE_MS);
    expect(h.sockets[0]?.closed).toBe(1000);
    await h.fire(1000);
    expect(h.sockets).toHaveLength(2);
  });

  it('stops for a refused token, without a token, and when stopped', async () => {
    const refused = harness();
    refused.channel.start();
    await flush();
    refused.sockets[0]?.open();
    refused.sockets[0]?.drop(UNAUTHORISED);
    expect(refused.timers).toEqual([]);

    const signedOut = harness(null);
    signedOut.channel.start();
    await flush();
    expect(signedOut.sockets).toEqual([]);

    const h = harness();
    h.channel.start();
    await flush();
    h.sockets[0]?.open();
    h.sockets[0]?.say({ heartbeat: 0 });
    h.channel.stop();
    expect(h.sockets[0]?.closed).toBe(1000);
    expect(h.timers).toEqual([]);
    // started again in the foreground, it refetches what it missed
    h.channel.start();
    await flush();
    expect(h.sockets).toHaveLength(2);
    h.sockets[1]?.open();
    h.sockets[1]?.say({ heartbeat: 1 });
    expect(h.reconnects()).toBe(1);
  });

  it('turns the API URL into the channel’s', () => {
    expect(liveUrlOf('http://localhost:3000/')).toBe('ws://localhost:3000/live');
  });
});
