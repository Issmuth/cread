import { DEMO_NOW } from '../../../jest/demoDate';

import { loadBundledBook } from '@/books';
import { createMemoryKeyValueStore, type KeyValueStore } from '@/data/keyValueStore';
import { PARAGRAPH_SEPARATOR } from '@/domain';
import { rng } from '@/engines/rng';

import { missingMethods, REPO_NAMES } from '../repositories/contract/methods';
import { createPinnedClock, type PinnedClock } from './clock';
import { createMockBackend } from './createMockBackend';
import { TEST_LATENCY } from './latency';
import { seedSeals } from './seed/seals';
import { DAY } from './seed/seedTime';

const CRIME_CHECKPOINT = 'cp-crime-120-iris';

async function backend(clock: PinnedClock = createPinnedClock(DEMO_NOW), kv: KeyValueStore = createMemoryKeyValueStore()) {
  return createMockBackend({ kv, clock, latency: TEST_LATENCY, rng: rng(7) });
}

describe('createMockBackend', () => {
  it('builds every method of every repository interface', async () => {
    const { repositories } = await backend();
    for (const name of REPO_NAMES) expect([name, missingMethods(name, repositories[name])]).toEqual([name, []]);
  });

  it('serves Seed_Data: 3 unread inbox items, 7th of 30 in the Cloth League', async () => {
    const { repositories } = await backend();
    expect(await repositories.inbox.unreadCount()).toBe(3);
    expect(await repositories.league.getStanding()).toEqual({ league: 'cloth', rank: 7, size: 30 });
  });

  it('keeps changes in the KeyValueStore across launches (76.5)', async () => {
    const kv = createMemoryKeyValueStore();
    const first = await backend(createPinnedClock(DEMO_NOW), kv);
    await first.repositories.streak.buyFreeze();
    await first.store.flush();
    const second = await backend(createPinnedClock(DEMO_NOW), kv);
    expect((await second.repositories.streak.getStreak()).freezes).toBe(3);
  });

  it('computes the 24 seals to the Seed_Data progress (62.5)', async () => {
    const { repositories } = await backend();
    await expect(repositories.seal.list()).resolves.toEqual(seedSeals());
  });
});

describe('AuthRepo', () => {
  it('logs in with the seeded account, ignoring case and outer spaces in the email (21.7, 76.7)', async () => {
    const { auth } = (await backend()).repositories;
    await expect(auth.logIn('  Corvid@Mail.Example ', 'ravenquill9')).resolves.toEqual({
      signedIn: true,
      onboardingDone: true,
      email: 'corvid@mail.example',
    });
  });

  it('rejects other credentials and empty fields with invalid_input (21.8)', async () => {
    const { auth } = (await backend()).repositories;
    await expect(auth.logIn('corvid@mail.example', 'Ravenquill9')).rejects.toMatchObject({ code: 'invalid_input' });
    await expect(auth.logIn('', 'ravenquill9')).rejects.toMatchObject({ code: 'invalid_input' });
    await expect(auth.logIn('corvid@mail.example', '')).rejects.toMatchObject({ code: 'invalid_input' });
  });

  it('refuses a taken email with conflict and logs in to a device account (21.14, 76.7)', async () => {
    const { auth } = (await backend()).repositories;
    await expect(auth.signUp(' CORVID@mail.example', 'longenough')).rejects.toMatchObject({ code: 'conflict' });
    await expect(auth.signUp('new@mail.example', 'longenough')).resolves.toMatchObject({ onboardingDone: false });
    await expect(auth.signUp('New@Mail.Example', 'otherpass')).rejects.toMatchObject({ code: 'conflict' });
    await expect(auth.logIn('new@mail.example', 'longenough')).resolves.toMatchObject({ signedIn: true });
  });

  it('signs in with the simulated providers, onboarding unfinished (21.5, 76.9)', async () => {
    const { auth } = (await backend()).repositories;
    await expect(auth.signInWithProvider('apple')).resolves.toMatchObject({ signedIn: true, onboardingDone: false });
    await expect(auth.requestPasswordReset('corvid@mail.example')).resolves.toBeUndefined();
  });
});

describe('ProfileRepo Name_Check (22.4, 22.5, 26.8)', () => {
  it('reports the seeded names as taken, ignoring case, and others as free', async () => {
    const { profile } = (await backend()).repositories;
    await expect(profile.checkName('IrisFTW')).resolves.toEqual({ free: false });
    await expect(profile.checkName('havisham')).resolves.toEqual({ free: false });
    await expect(profile.checkName('Corvid_Reads')).resolves.toEqual({ free: true });
    await expect(profile.checkName('night_owl')).resolves.toEqual({ free: true });
    await expect(profile.checkName('ab')).rejects.toMatchObject({ code: 'invalid_input' });
  });

  it('refuses to stamp a taken name with conflict and saves a free one', async () => {
    const { profile } = (await backend()).repositories;
    const face = { kind: 'colour', colour: 'moss' } as const;
    await expect(profile.saveCard({ name: 'Clerval', face })).rejects.toMatchObject({ code: 'conflict' });
    await profile.saveCard({ name: '  night_owl ', face });
    await expect(profile.getCard()).resolves.toMatchObject({ name: 'night_owl', face });
  });
});

describe('StreakRepo freezes (28.4, 28.6, 28.7)', () => {
  it('buys a Freeze for 200 XP while the balance allows, leaving league XP alone', async () => {
    const { streak, league } = (await backend()).repositories;
    await expect(streak.buyFreeze()).resolves.toEqual({ freezes: 3, xpBalance: 188 });
    await expect(streak.buyFreeze()).rejects.toMatchObject({ code: 'limit_reached' });
    const me = (await league.getLeague()).rows.find((r) => r.you);
    expect(me?.xp).toBe(388);
  });

  it('spends a Freeze only on the Open_Missed_Day', async () => {
    const clock = createPinnedClock(DEMO_NOW);
    const { streak } = (await backend(clock)).repositories;
    await expect(streak.spendFreeze()).rejects.toMatchObject({ code: 'invalid_input' });
    // A day later the Demo_Date (8 of 20 pages) is the Open_Missed_Day after a 14-day run.
    clock.advance(DAY);
    const info = await streak.spendFreeze();
    expect(info).toMatchObject({ freezes: 1, current: 15, openMissedDay: null });
    expect(info.frozen).toContain('2027-04-13');
    await expect(streak.spendFreeze()).rejects.toMatchObject({ code: 'invalid_input' });
  });
});

describe('Checkpoint gating (41.8, 41.9, 43.6)', () => {
  it("holds the User at Irisftw's Checkpoint until it is passed, then counts the pages and adds 30 XP", async () => {
    const { reading, race, checkpoint, quest, streak } = (await backend()).repositories;
    await reading.recordPageTurn('crime', 125);
    const held = (await race.get('race-crime')).readers.find((r) => r.reader.id === 'corvid');
    expect(held).toMatchObject({ furthestPage: 125, racePosition: 120, heldAt: 120 });

    await expect(checkpoint.answer(CRIME_CHECKPOINT, 0)).resolves.toEqual({ right: false, answerPage: 117 });
    await expect(checkpoint.answer(CRIME_CHECKPOINT, 1)).resolves.toEqual({ right: true, xp: 30 });
    const free = (await race.get('race-crime')).readers.find((r) => r.reader.id === 'corvid');
    expect(free).toMatchObject({ furthestPage: 125, racePosition: 125 });
    expect(free?.heldAt).toBeUndefined();
    expect((await streak.getStreak()).xpBalance).toBe(418);
    const pass = (await quest.getBoard()).daily.find((q) => q.kind === 'passCheckpoint');
    expect(pass).toMatchObject({ progress: 1, target: 1 });
    // A second right answer passes nothing new.
    await expect(checkpoint.answer(CRIME_CHECKPOINT, 1)).resolves.toEqual({ right: true, xp: 0 });
  });
});

describe('QuestRepo hunt (29.2)', () => {
  it('seeds 5 Hunt_Lines, the first 2 found, the third current', async () => {
    const { hunt } = await (await backend()).repositories.quest.getBoard();
    const text = loadBundledBook('crime').paragraphs.join(PARAGRAPH_SEPARATOR);
    const current = hunt.lines.find((l) => l.id === hunt.currentId);
    expect(hunt.lines.map((l) => l.found)).toEqual([true, true, false, false, false]);
    expect(current && text.slice(current.start, current.end)).toBe(
      'His garret was under the roof of a high, five-storied house and was more like a cupboard than a room.'
    );
  });
});

describe('ExchangeRepo under the Exchange_Rules (58.7, 58.9, 58.13)', () => {
  it('refuses a fourth open request, then frees the place and adds an inbox item when one lapses', async () => {
    const clock = createPinnedClock(DEMO_NOW);
    const { exchange, inbox } = (await backend(clock)).repositories;
    await exchange.ask('iris', 'paper-iris-emma');
    expect(await exchange.outgoing()).toHaveLength(3);
    await expect(exchange.ask('pixel', 'paper-pixel-willows')).rejects.toMatchObject({ code: 'limit_reached' });
    await expect(exchange.ask('iris', 'paper-iris-emma')).rejects.toMatchObject({ code: 'conflict' });
    // The request to Marlow_reads has 2 days left.
    clock.advance(2 * DAY);
    const items = await inbox.list();
    expect(items[0]).toMatchObject({
      kind: 'request_lapsed',
      read: false,
      message: [{ text: 'Marlow_reads', bold: true }, { text: ' did not answer your request for The Beetle in 7 days.' }],
      detail: 'Your request place is free again',
    });
    expect(await inbox.unreadCount()).toBe(4);
    expect((await exchange.outgoing()).map((r) => r.request.to)).toEqual(['ishmael', 'iris']);
    await expect(exchange.ask('pixel', 'paper-pixel-willows')).resolves.toMatchObject({ from: 'corvid', to: 'pixel' });
  });
});
describe('NoteRepo note visibility (51.6, 51.7)', () => {
  it('shows the notes up to the User’s page and counts the rest as waiting', async () => {
    const { note } = (await backend()).repositories;
    const dracula = await note.forBook('dracula');
    expect(dracula.shown.map((v) => [v.writer.id, v.note.page, v.chapter])).toEqual([
      ['iris', 61, 5],
      ['pixel', 74, 6],
    ]);
    expect(dracula).toMatchObject({ waiting: 5, waitingChapter: 7 });
    const crime = await note.forBook('crime');
    expect(crime.shown.map((v) => v.note.page)).toEqual([1, 34, 61]);
    expect(crime.waiting).toBe(8);
    await expect(note.add({ bookId: 'crime', page: 112, audience: 'race', text: '   ' })).rejects.toMatchObject({
      code: 'invalid_input',
    });
    await note.add({ bookId: 'crime', page: 112, audience: 'race', text: ' A garret. ' });
    const after = await note.forBook('crime');
    expect(after.shown[0].note).toMatchObject({ author: 'corvid', page: 112, text: 'A garret.' });
    expect(after.shown.length + after.waiting).toBe(crime.shown.length + crime.waiting + 1);
  });
});
describe('ChatRepo simulation (60.5, 60.14, 60.17)', () => {
  it('types for 1.5 s on the Mock_Clock, then replies in turn and agrees to a proposal', async () => {
    const clock = createPinnedClock(DEMO_NOW);
    const { exchange, chat, swap: swaps, place: places } = (await backend(clock)).repositories;
    const swap = await exchange.answer('req-pixel-dracula', { accept: true, pickedBookId: 'paper-pixel-willows' });
    if (!swap) throw new Error('The swap was not agreed');
    expect(swap.no).toBe('0007');
    const opened = await chat.get(swap.id);
    expect(opened).toMatchObject({ open: true, typing: false });
    expect(opened.entries.map((e) => e.kind)).toEqual(['system', 'message', 'message', 'proposal']);
    await chat.send(swap.id, 'Hello');
    clock.advance(1499);
    const typing = await chat.get(swap.id);
    expect(typing.typing).toBe(true);
    expect(typing.entries.at(-1)).toMatchObject({ kind: 'message', from: 'corvid', text: 'Hello' });
    clock.advance(1);
    const replied = await chat.get(swap.id);
    expect(replied.typing).toBe(false);
    expect(replied.entries.at(-1)).toMatchObject({ kind: 'message', from: 'pixel', text: 'See you then.' });
    const [place] = await places.search('Reading Room');
    const proposed = await chat.propose(swap.id, { day: '2027-04-17', time: '11:00', place, saveToMyPlaces: false });
    const card = proposed.entries.at(-1);
    clock.advance(1500);
    const agreed = await chat.get(swap.id);
    expect(agreed.entries.find((e) => e.id === card?.id)).toMatchObject({ kind: 'proposal', state: 'agreed' });
    expect(agreed.entries.slice(-2)).toMatchObject([
      { kind: 'message', from: 'pixel', text: 'Works for me. See you there.' },
      { kind: 'system', event: { kind: 'meetUpSet' } },
    ]);
    expect((await swaps.get(swap.id)).swap.meetUp).toEqual({ day: '2027-04-17', time: '11:00', place });
    await swaps.callOff(swap.id);
    await expect(chat.send(swap.id, 'Still there?')).rejects.toMatchObject({ code: 'conflict' });
  });

  it('replies after 1.5 s on the device clock while the Mock_Clock stays pinned (76.4)', async () => {
    let device = 0;
    const clock = createPinnedClock(DEMO_NOW);
    const { exchange, chat } = (
      await createMockBackend({ kv: createMemoryKeyValueStore(), clock, latency: TEST_LATENCY, rng: rng(7), deviceNow: () => device })
    ).repositories;
    const swap = await exchange.answer('req-pixel-dracula', { accept: true, pickedBookId: 'paper-pixel-willows' });
    if (!swap) throw new Error('The swap was not agreed');
    await chat.send(swap.id, 'Hello');
    device = 1499;
    expect((await chat.get(swap.id)).typing).toBe(true);
    device = 1500;
    const replied = await chat.get(swap.id);
    expect(replied.typing).toBe(false);
    // the answer arrives at the pinned moment, not 1.5 s after it
    expect(replied.entries.at(-1)).toMatchObject({ kind: 'message', from: 'pixel', text: 'See you then.', at: DEMO_NOW });
    expect(clock.now()).toBe(DEMO_NOW);
  });
});
describe('PlaceRepo search (60.12, 64.3)', () => {
  it('finds only Public_Places by name, street or type and saves a place once', async () => {
    const { place } = (await backend()).repositories;
    expect((await place.search(' LIBRARY ')).map((p) => p.name)).toEqual(['Central Library', 'Riverside Library']);
    expect(await place.search('home address')).toEqual([]);
    const [cafe] = await place.search('Station Road');
    expect(cafe).toEqual({ name: 'Corner Café', street: 'Station Road', type: 'café' });
    await place.save(cafe);
    await place.save(cafe);
    expect((await place.saved()).map((p) => p.place.name)).toEqual(['The library steps', 'Corner Café']);
  });
});
