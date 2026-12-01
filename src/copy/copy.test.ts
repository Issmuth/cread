import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { defineCopy, mergeCopy, type CopyEntry, type CopyTable } from './define';
import { COPY } from './entries';
import { errorCopy } from './errorCopy';
import { copyFor, lookup, type CopyKey } from './lookup';
import { fillPlaceholders, lookupEntry, placeholders } from './placeholders';

const DESIGN = path.resolve(__dirname, '../../../design');
const withPrototype = existsSync(path.join(DESIGN, 'index.html')) ? it : it.skip;

type Values = Readonly<Record<string, string | number>>;

/** A Prototype day / night text pair, the entry that holds it and the sample values that fill it. */
interface PrototypePair {
  readonly day: string;
  readonly night: string;
  readonly key: CopyKey;
  readonly dayValues?: Values;
  readonly nightValues?: Values;
}

const pair = (key: CopyKey, day: string, night: string, dayValues?: Values, nightValues = dayValues): PrototypePair => ({
  key,
  day,
  night,
  dayValues,
  nightValues,
});

/** The 36 `data-spooky` attributes of index.html's screens and sheets, in file order (5.1). */
const DATA_SPOOKY: readonly PrototypePair[] = [
  pair('welcome.wordmark', 'CREAD', 'Cread'),
  pair('welcome.line', 'Read the classics with friends, ten minutes a day.', 'Read the dark classics with friends, ten minutes a night.'),
  pair('welcome.fine', 'Free to read. Every book is in the public domain.', 'Free to read. Every author here is long dead.'),
  pair('room.lead', 'The same library by day or after dark. You can change it in Settings.', 'The lights are out. Settings brings them back.'),
  pair(
    'reminder.notificationBody',
    'Your book is open where you left it. Ten minutes keep your candle lit.',
    'Something waits where you left off. Ten minutes keep your candle lit.'
  ),
  pair('firstBook.title', 'Start with one you can finish tonight', 'Start with one to finish before midnight'),
  pair('firstBook.lead', 'Three short stories, each with a few checkpoints.', 'Three short horrors, each with a few checkpoints.'),
  pair('today.currentBookEyebrow', 'Your current book', "Tonight's reading"),
  pair('today.shelfPlate', '3 open · 5 finished', '3 open · 5 laid to rest', { o: 3, f: 5 }),
  pair('streak.days', '14 days', '14 nights', { s: 14 }),
  pair('lapsed.title', 'Your candle went out', 'The candle is out'),
  pair('lapsed.longestLabel', 'Days, your longest yet', 'Nights, your longest yet'),
  pair('library.finishedPlate', 'Finished · 5', 'Laid to rest · 5', { n: 5 }),
  pair('library.upNextPlate', 'Up next · 9', 'Waiting · 10', { n: 9 }, { n: 10 }),
  pair('library.paperPlate', 'On paper · 6', 'In the flesh · 6', { n: 6 }),
  pair('library.drawer.shortReads', 'Short reads', 'Ghost stories'),
  pair('library.drawer.gothic', 'Gothic', 'Vampires'),
  pair('library.drawer.russianNovels', 'Russian novels', 'Haunted houses'),
  pair('library.drawer.mystery', 'Mystery', 'Mad science'),
  pair('library.drawer.adventure', 'Adventure', 'Weird tales'),
  pair('library.drawer.poetry', 'Poetry', 'Graveyard verse'),
  pair('shelf.title', 'Finished', 'Laid to rest'),
  pair('library.drawer.shortReads', 'Short reads', 'Ghost stories'),
  pair('drawer.shortReadsLead', '38 stories under 20 minutes. Shortest first.', '24 tales under 20 minutes. Shortest first, lights on.'),
  pair('bookSearch.lockedTitle', '11 more past your page', '11 more lie ahead', { m: 11 }),
  pair('chapterDone.litDays', '15 days.', '15 nights.', { s: 15 }),
  pair('exchange.title', 'Exchange', 'Bargains'),
  pair(
    'exchange.lead',
    'Swap the paper books you own with other readers. One of yours for one of theirs.',
    'Trade the books you own in the flesh. One of yours for one of theirs.'
  ),
  pair(
    'addPaper.bookplateFine',
    "Your bookplate goes in the book. After a swap the next reader's goes beside it.",
    'Your plate goes in the book. Whoever takes it pastes theirs over your name.'
  ),
  pair('swapOffer.title', 'An offer', 'A bargain'),
  pair('swapOffer.pickHeading', 'Pick one of theirs', 'Name your price'),
  pair('swapOffer.accept', 'Agree to the swap', 'Strike the bargain'),
  pair('swapDone.title', 'Swap agreed', 'Bargain struck'),
  pair('swapDone.stampAgreed', 'Agreed', 'Bound'),
  pair(
    'swapChat.systemLine',
    'This chat is for arranging the swap. Propose a time and place with the calendar button. It closes a week after the books change hands.',
    'This chat is for the bargain alone. Name a time with the calendar. It falls silent a week after the books change hands.'
  ),
  pair('deleteSheet.title', 'Delete your account?', 'Burn the card?'),
];

/** The 3 night wordings app.js sets (5.1). */
const APP_JS: readonly PrototypePair[] = [
  pair('tabs.today', 'Today', 'Tonight'),
  pair('swapDone.stampExchanged', 'Exchanged', 'Sealed'),
  pair('library.paperPlate', 'On paper · 6', 'In the flesh · 6', { n: 6 }),
];

const entries: [string, CopyEntry][] = Object.entries(COPY satisfies CopyTable);

describe('Copy_Table entries', () => {
  it.each([...DATA_SPOOKY, ...APP_JS])('$key reads as the Prototype by day and after dark', (p) => {
    const entry = COPY[p.key];
    expect(lookupEntry(entry, 'day', p.dayValues)).toBe(p.day);
    expect(lookupEntry(entry, 'spooky', p.nightValues)).toBe(p.night);
  });

  it('has 35 distinct data-spooky pairs', () => {
    expect(DATA_SPOOKY).toHaveLength(36);
    expect(new Set(DATA_SPOOKY.map((p) => `${p.day}|${p.night}`)).size).toBe(35);
  });

  withPrototype('covers every data-spooky attribute inside the Prototype screens', () => {
    const html = readFileSync(path.join(DESIGN, 'index.html'), 'utf8');
    const found = [...html.matchAll(/<[a-z0-9]+[^>]*?\sdata-spooky="([^"]*)"[^>]*>([^<]*)</g)]
      .filter((m) => !html.slice(Math.max(0, (m.index ?? 0) - 40), m.index).includes('group-head'))
      .map((m) => ({ night: m[1], day: m[2].trim() }));
    expect(found).toEqual(DATA_SPOOKY.map(({ day, night }) => ({ day, night })));
  });

  withPrototype('covers the night wordings app.js sets', () => {
    const js = readFileSync(path.join(DESIGN, 'app.js'), 'utf8');
    expect(js).toContain(`id==='today'?' data-spooky="Tonight"'`);
    expect(js).toContain(`stamp.dataset.day='Exchanged'; stamp.dataset.spooky='Sealed'`);
    expect(js).toContain(`lib.dataset.day='On paper · '+sp.length; lib.dataset.spooky='In the flesh · '+sp.length`);
  });

  it.each(entries)('%s names the same placeholders in both wordings, written {name}', (_key, entry) => {
    const spooky = entry.spooky ?? entry.day;
    expect(new Set(placeholders(spooky))).toEqual(new Set(placeholders(entry.day)));
    for (const s of [entry.day, spooky]) {
      const braces = (s.match(/[{}]/g) ?? []).length;
      expect(braces).toBe(2 * [...s.matchAll(/\{\w+\}/g)].length);
    }
  });
});

describe('lookup', () => {
  it('returns the day wording in the Day_Theme and the spooky one in the Spooky_Theme', () => {
    expect(lookup('tabs.today', 'day')).toBe('Today');
    expect(lookup('tabs.today', 'spooky')).toBe('Tonight');
  });

  it('returns the day wording in the Spooky_Theme when the entry has no spooky wording', () => {
    expect(lookup('tabs.library', 'spooky')).toBe('Library');
    expect(lookup('error.loadFailed', 'spooky')).toBe('This did not load.');
  });

  it('fills every placeholder', () => {
    expect(lookup('today.shelfPlate', 'spooky', { o: 2, f: 11 })).toBe('2 open · 11 laid to rest');
    expect(copyFor('day')('library.upNextPlate', { n: '9' })).toBe('Up next · 9');
  });

  it('rejects a missing or unknown placeholder at compile time', () => {
    // @ts-expect-error `n` is required
    expect(lookup('library.upNextPlate', 'day', {})).toBe('Up next · {n}');
    // @ts-expect-error the entry has no placeholders
    expect(lookup('tabs.club', 'day', { n: 1 })).toBe('Club');
  });
});

describe('placeholders', () => {
  it('lists distinct names in order of first appearance', () => {
    expect(placeholders('{b} and {a}, {b}')).toEqual(['b', 'a']);
    expect(placeholders('no names')).toEqual([]);
  });

  it('fills in one pass, so values are written as they are', () => {
    expect(fillPlaceholders('{a} {b}', { a: '{b}', b: 2 })).toBe('{b} 2');
    expect(fillPlaceholders('{a} {b}', { a: 1 })).toBe('1 {b}');
  });
});

describe('defineCopy and mergeCopy', () => {
  it('rejects a spooky wording with other placeholders at compile time', () => {
    // @ts-expect-error `{m}` is not `{n}`
    const table = defineCopy({ 'x.plate': { day: 'Up next · {n}', spooky: 'Waiting · {m}' } });
    expect(table['x.plate'].day).toBe('Up next · {n}');
  });

  it('rejects a key defined in two files', () => {
    const a = defineCopy({ 'x.same': { day: 'A' } });
    const b = defineCopy({ 'x.same': { day: 'B' } });
    // @ts-expect-error duplicate key
    expect(() => mergeCopy({ a, b })).toThrow('Copy key "x.same" is defined in both "a" and "b"');
  });
});

describe('errorCopy', () => {
  it('maps codes and contexts to error lines', () => {
    expect(errorCopy('unavailable', 'action')).toBe('error.actionFailed');
    expect(errorCopy('not_found', 'load')).toBe('error.notFound');
    expect(errorCopy('unavailable', 'load')).toBe('error.loadFailed');
    expect(errorCopy('unavailable', 'kudos')).toBe('error.kudosFailed');
    expect(errorCopy('invalid_input', 'logIn')).toBe('error.logInRejected');
    expect(errorCopy('unavailable', 'logIn')).toBe('error.actionFailed');
    expect(errorCopy('conflict', 'signUp')).toBe('error.emailTaken');
    expect(errorCopy('unavailable', 'signUp')).toBe('error.actionFailed');
    expect(errorCopy('not_found', 'provider')).toBe('error.providerNoAccount');
    expect(errorCopy('conflict', 'provider')).toBe('error.providerHasPassword');
    expect(errorCopy('invalid_input', 'provider')).toBe('error.actionFailed');
  });

  it('gives a key the Copy_Table holds', () => {
    expect(lookup(errorCopy('conflict', 'signUp'), 'spooky')).toBe('This email already has an account.');
  });
});
