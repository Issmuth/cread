/**
 * Seed_Data: the User's account and every Other_Reader.
 *
 * Sources:
 * - The User: design/index.html lines 1471-1474 (#profile card: corvid_reads, Reader no. 004217,
 *   Member since March 2027), lines 99-100 (#card "Admitted 30 Mar 2027", Requirement 22.1),
 *   lines 60 and 79 (#signup, #login: corvid@mail.example); the password is Requirement 76.7's
 *   `ravenquill9`. The face is the first colour of the Face picker (22.6) until onboarding sets it.
 * - Reader numbers and member-since months: design/app.js lines 731-740 (`const FRIENDS`).
 * - Avatars: design/app.js lines 714-719 (`SHELVES`, `avImg`, `avLetter`) and the `.av` markup of
 *   #today, #race, #league, #members, #find and #friends in design/index.html (lines 238-990,
 *   1057-1118, 1500-1522); the tints are `.av.c`, `.av.i`, `.av.q`, `.av.t`, `.av.d` of app.css.
 * - `TAKEN`: design/app.js line 258 (`const TAKEN`).
 */
import type { MemberPhotoKey } from '@/data/assets/memberPhotos';
import type { ReaderId, ReaderSummary } from '@/domain';
import type { ReaderRecord, SeedAccount } from '../graph';
import type { SeedTime } from './seedTime';

/** The User, `corvid_reads`. */
export const USER_ID: ReaderId = 'corvid';

/** Keys of the Other_Readers, as `FRIENDS`, `SHELVES` and `PAPER` key them where they do. */
export const R = {
  iris: 'iris',
  pixel: 'pixel',
  marlow: 'marlow',
  clerval: 'clerval',
  ishmael: 'ishmael',
  quillon: 'quillon',
  thornfield: 'thornfield',
  bartleby: 'bartleby',
  havisham: 'havisham',
} as const satisfies Record<string, ReaderId>;

const photo = (key: MemberPhotoKey) => ({ kind: 'photo', photo: key }) as const;

/** design/app.js line 258. Names the Name_Check reports as taken (22.4). */
export const TAKEN = [
  'irisftw',
  'pixelpioneer',
  'marlow_reads',
  'clerval',
  'thornfield',
  'quillon',
  'ishmael_at_sea',
  'bartleby',
  'havisham',
] as const;

export function seedReaders(time: SeedTime): ReaderRecord[] {
  return [
    { id: USER_ID, name: 'corvid_reads', avatar: { kind: 'self' }, readerNo: 4217, memberSince: time.shift('2027-03-30') },
    { id: R.iris, name: 'Irisftw', avatar: photo('iris'), readerNo: 1982, memberSince: time.shiftMonth('2026-01') },
    { id: R.pixel, name: 'PixelPioneer', avatar: photo('pixel'), readerNo: 3305, memberSince: time.shiftMonth('2026-06') },
    { id: R.marlow, name: 'Marlow_reads', avatar: { kind: 'letter', letter: 'M' }, readerNo: 2741, memberSince: time.shiftMonth('2026-10') },
    { id: R.clerval, name: 'Clerval', avatar: { kind: 'letter', letter: 'C', tone: 'c' } },
    { id: R.ishmael, name: 'Ishmael_at_sea', avatar: { kind: 'letter', letter: 'I', tone: 'i' } },
    { id: R.quillon, name: 'Quillon', avatar: { kind: 'letter', letter: 'Q', tone: 'q' } },
    { id: R.thornfield, name: 'Thornfield', avatar: { kind: 'letter', letter: 'T', tone: 't' } },
    // #league: Bartleby wears the letter D on `.av.d` and Havisham the letter T on `.av.t`.
    { id: R.bartleby, name: 'Bartleby', avatar: { kind: 'letter', letter: 'D', tone: 'd' } },
    { id: R.havisham, name: 'Havisham', avatar: { kind: 'letter', letter: 'T', tone: 't' } },
  ];
}

/** The `ReaderSummary` of a seeded reader. */
export function summary(readers: readonly ReaderRecord[], id: ReaderId): ReaderSummary {
  const r = readers.find((x) => x.id === id);
  if (!r) throw new Error(`Seed_Data has no reader "${id}"`);
  return { id: r.id, name: r.name, avatar: r.avatar };
}

export function seedAccount(time: SeedTime): SeedAccount {
  return {
    email: 'corvid@mail.example',
    password: 'ravenquill9',
    card: {
      name: 'corvid_reads',
      readerNo: 4217,
      memberSince: time.shift('2027-03-30'),
      admitted: time.shift('2027-03-30'),
      face: { kind: 'colour', colour: 'coal' },
    },
  };
}
