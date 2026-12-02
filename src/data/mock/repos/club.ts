/**
 * ClubRepo on the Mock_Backend (Requirements 27.6, 50, 52 to 54).
 *
 * Joining counts the User among a club's members (`CLUBS` counts them once joined) and adds them to
 * its Track where the club has one; leaving undoes both. A new club has the User as founder and the
 * chosen readers as members, and its meeting place joins the club places offered for Meet_Ups once
 * per place name (53.7, design/app.js line 915). Club notes follow the note visibility rule.
 *
 * Joining a club puts its book on the User's Reading shelf, so the club's Track and the shelves agree
 * (UI review). A read-along belongs to its host club: joining it joins the club, its reader count is
 * the club's, and each entry is found in the bundled text by the heading that opens it.
 */
import { isBundledBookId, loadBundledBook } from '@/books';
import type { Club, ClubDetail, ClubId, ClubMember, ClubPace, ISODate, NewClub, ReadAlong, ReadAlongEntry, ReadAlongId, ReaderId, ReaderSummary } from '@/domain';
import { PARAGRAPH_SEPARATOR } from '@/domain';
import type { ClubRepo } from '../../repositories';
import { chapterOf, chapterStarts } from '../chapters';
import { fail, found, mutate, newId, type MockContext } from '../context';
import { catalogueBook, isFriend, readerSummary } from '../derive';
import type { ClubMemberRecord, MockGraph } from '../graph';
import { notesForReader } from './note';
const PACES: readonly ClubPace[] = ['chapterADay', 'fourChaptersAWeek'];
/**
 * A new club's week and due line by Pace. The Prototype's one new club (`slowburn`, design/app.js
 * line 811) reads "Letters 1 to 4" and "Starts Monday · four chapters a week"; other books start on
 * chapters, and a chapter a day has the same form.
 */
const NEW_CLUB_LINES: Readonly<Record<ClubPace, { week: string; due: string }>> = {
  fourChaptersAWeek: { week: 'Chapters 1 to 4', due: 'Starts Monday · four chapters a week' },
  chapterADay: { week: 'Chapter 1', due: 'Starts Monday · a chapter a day' },
};
const clubIn = (g: MockGraph, id: ClubId): Club =>
  found(
    g.clubs.all.find((c) => c.id === id),
    `Club "${id}"`
  );
const myClub = (g: MockGraph, id: ClubId): Club => {
  const club = clubIn(g, id);
  if (!g.clubs.mine.includes(id)) fail('not_found', `The User is not in club "${id}"`);
  return club;
};
/** A reader's Furthest_Page in a book. */
function pageOf(g: MockGraph, readerId: ReaderId, bookId: string): number {
  const states = readerId === g.userId ? g.reading : (g.readerReading[readerId] ?? []);
  return states.find((s) => s.bookId === bookId)?.furthestPage ?? 0;
}
function member(g: MockGraph, club: Club, m: ClubMemberRecord): ClubMember {
  return {
    reader: readerSummary(g, m.readerId),
    chapter: m.chapter,
    page: pageOf(g, m.readerId, club.bookId),
    status: m.status,
    friend: isFriend(g, m.readerId),
  };
}
const readAlongIn = (g: MockGraph, id: ReadAlongId): ReadAlong =>
  found(
    g.readAlongs.find((r) => r.id === id),
    `Read-along "${id}"`
  );

/** A dated diary or letter heading in the text: "_3 May._", "_9 May._". */
// the italics underscore, or the zero-width space the Text_Pipeline now prints for it (device review)
const DATED_HEADING = /^\W?[_\u200B]\d{1,2} [A-Z][a-z]+\./;
/** A mark as written (`_3 May.`) and as the typeset text holds it. */
const markForms = (mark: string): string[] => [mark, mark.replace(/_/g, '\u200B')];

/**
 * Each entry's place in the bundled text: from the paragraph its heading opens to the next dated heading,
 * or to the next chapter when that comes first (a chapter-a-day read-along has no dated headings).
 */
function placeEntries(bookId: string, entries: readonly ReadAlongEntry[]): ReadAlongEntry[] {
  if (!isBundledBookId(bookId)) return entries.map((e) => ({ ...e }));
  const { paragraphs, headings } = loadBundledBook(bookId);
  const starts: number[] = [];
  let offset = 0;
  for (const p of paragraphs) {
    starts.push(offset);
    offset += p.length + PARAGRAPH_SEPARATOR.length;
  }
  const textEnd = Math.max(0, offset - PARAGRAPH_SEPARATOR.length);
  return entries.map((e) => {
    if (e.mark === undefined) return { ...e };
    const forms = markForms(e.mark);
    const i = paragraphs.findIndex((p) => forms.some((m) => p.slice(0, m.length + 2).includes(m)));
    if (i < 0) return { ...e };
    const at = starts[i] ?? 0;
    const next = paragraphs.findIndex((p, j) => j > i && DATED_HEADING.test(p));
    const dated = next < 0 ? textEnd : (starts[next] ?? textEnd);
    const chapter = headings.find((h) => h.level === 'chapter' && h.offset > at)?.offset ?? textEnd;
    return { ...e, at, end: Math.min(dated, chapter) };
  });
}

/** The read-along as the screens see it: entries placed in the text, the host club's readers and name. */
function readAlongView(g: MockGraph, r: ReadAlong): ReadAlong {
  const host = r.clubId === undefined ? undefined : g.clubs.all.find((c) => c.id === r.clubId);
  return {
    ...r,
    clubJoined: host?.memberCount ?? r.clubJoined,
    ...(host ? { clubName: host.name } : {}),
    entries: placeEntries(r.bookId, r.entries),
  };
}

/**
 * Joins a club: the User is counted, put on its Track, and its book goes on the Reading shelf. A club
 * that hosts a read-along takes the User into it too (device check: the read-along still said "Join").
 */
function joinClub(g: MockGraph, club: Club): void {
  if (g.clubs.mine.includes(club.id)) return;
  g.clubs.mine.push(club.id);
  club.memberCount += 1;
  const hosted = g.readAlongs.find((r) => r.clubId === club.id);
  if (hosted) hosted.joined = true;
  const track = g.clubs.members[club.id];
  if (track && !track.some((m) => m.readerId === g.userId)) {
    track.push({ readerId: g.userId, chapter: chapterOf(club.bookId, pageOf(g, g.userId, club.bookId)), status: { kind: 'onPace' } });
  }
  putOnReading(g, club.bookId);
}

/** The club's book onto Reading (off Up next), most recent first; a finished book stays where it is. */
function putOnReading(g: MockGraph, bookId: string): void {
  if (g.library.reading.includes(bookId)) return;
  if (g.library.finished.some((f) => f.bookId === bookId)) return;
  g.library.reading = [bookId, ...g.library.reading];
  g.library.upNext = {
    day: g.library.upNext.day.filter((id) => id !== bookId),
    night: g.library.upNext.night.filter((id) => id !== bookId),
  };
}

/** The last entry's date: a joined read-along runs until then, and while any entry is unread. */
function stillRunning(r: ReadAlong, today: ISODate): boolean {
  const last = r.entries.at(-1)?.date ?? r.startsOn;
  return r.startsOn <= today && (last >= today || r.entries.some((e) => e.date <= today && e.read !== true));
}
export function createClubRepo(ctx: MockContext): ClubRepo {
  return {
    async listMine(): Promise<Club[]> {
      const g = ctx.store.get();
      return g.clubs.mine.map((id) => clubIn(g, id));
    },
    async get(id: ClubId): Promise<ClubDetail> {
      const g = ctx.store.get();
      const club = clubIn(g, id);
      const members = (g.clubs.members[id] ?? []).filter((m) => !g.blocked.includes(m.readerId));
      return {
        club,
        members: members.map((m) => member(g, club, m)),
        chapterPages: [...chapterStarts(club.bookId)],
        // the club's notes are its members' (device check: two clubs on one book showed each other's notes)
        notes: notesForReader(g, club.bookId, [g.userId, ...members.map((m) => m.readerId)]),
        notifyNewNotes: g.clubs.notifyNewNotes[id] ?? false,
      };
    },
    async listOpen(): Promise<Club[]> {
      const g = ctx.store.get();
      return g.clubs.all.filter((c) => c.openToAnyone && !g.clubs.mine.includes(c.id));
    },
    async join(id: ClubId): Promise<Club> {
      return mutate(ctx, (g) => {
        const club = clubIn(g, id);
        if (g.clubs.mine.includes(id)) return club;
        if (!club.openToAnyone) fail('conflict', `Club "${id}" is not open to join`);
        joinClub(g, club);
        return club;
      });
    },
    async leave(id: ClubId): Promise<void> {
      await mutate(ctx, (g) => {
        const club = myClub(g, id);
        g.clubs.mine = g.clubs.mine.filter((c) => c !== id);
        club.memberCount = Math.max(0, club.memberCount - 1);
        const track = g.clubs.members[id];
        if (track) g.clubs.members[id] = track.filter((m) => m.readerId !== g.userId);
        // leaving the host club leaves its read-along
        for (const r of g.readAlongs) if (r.clubId === id) r.joined = false;
      });
    },
    async create(input: NewClub): Promise<Club> {
      const name = input.name.trim();
      if (name.length === 0) fail('invalid_input', 'A club needs a name');
      if (!PACES.includes(input.pace)) fail('invalid_input', 'Unknown pace');
      const g0 = ctx.store.get();
      catalogueBook(g0, input.bookId);
      const readers = [...new Set(input.readers)].filter((r) => r !== g0.userId);
      if (readers.length === 0) fail('invalid_input', 'A club needs a reader');
      for (const r of readers) readerSummary(g0, r);
      const id = newId(ctx, 'club');
      const place = input.meetingPlace?.trim();
      return mutate(ctx, (g) => {
        const lines = NEW_CLUB_LINES[input.pace];
        const club: Club = {
          id,
          name,
          bookId: input.bookId,
          memberCount: readers.length + 1,
          week: lines.week,
          due: { kind: 'note', text: lines.due },
          founder: g.userId,
          ...(place ? { meeting: { place: { name: place } } } : {}),
          openToAnyone: input.openToAnyone,
        };
        const chapter = (readerId: ReaderId) => chapterOf(input.bookId, pageOf(g, readerId, input.bookId));
        g.clubs.all.push(club);
        g.clubs.members[id] = [
          { readerId: g.userId, chapter: chapter(g.userId), status: { kind: 'founder' } },
          ...readers.map((r): ClubMemberRecord => ({ readerId: r, chapter: chapter(r), status: { kind: 'onPace' } })),
        ];
        g.clubs.mine.push(id);
        // As the seeded club the User is in (seed/clubs.ts), a new club tells the User about new notes.
        g.clubs.notifyNewNotes[id] = true;
        if (place && !g.places.clubPlaces.some((c) => c.place.name === place)) {
          g.places.clubPlaces.push({ clubId: id, clubName: name, place: { name: place } });
        }
        return club;
      });
    },
    async setNotifyNewNotes(id: ClubId, on: boolean): Promise<void> {
      await mutate(ctx, (g) => {
        myClub(g, id);
        g.clubs.notifyNewNotes[id] = on;
      });
    },
    async getReadAlong(id: ReadAlongId): Promise<ReadAlong> {
      const g = ctx.store.get();
      return readAlongView(g, readAlongIn(g, id));
    },
    async nextReadAlong(): Promise<ReadAlong | null> {
      const g = ctx.store.get();
      const today = ctx.clock.today();
      const byStart = (a: ReadAlong, b: ReadAlong) => (a.startsOn < b.startsOn ? -1 : a.startsOn > b.startsOn ? 1 : 0);
      // A joined read-along that is running comes first: it keeps its place on Today once it starts.
      const running = g.readAlongs.filter((r) => r.joined && stillRunning(r, today)).sort(byStart);
      const upcoming = g.readAlongs.filter((r) => r.startsOn >= today).sort(byStart);
      const pick = running[0] ?? upcoming[0];
      return pick === undefined ? null : readAlongView(g, pick);
    },
    async joinReadAlong(id: ReadAlongId): Promise<ReadAlong> {
      return mutate(ctx, (g) => {
        const readAlong = readAlongIn(g, id);
        readAlong.joined = true;
        const host = readAlong.clubId === undefined ? undefined : g.clubs.all.find((c) => c.id === readAlong.clubId);
        if (host) joinClub(g, host);
        else putOnReading(g, readAlong.bookId);
        return readAlongView(g, readAlong);
      });
    },
    async mates(): Promise<ReaderSummary[]> {
      const g = ctx.store.get();
      const seen = new Set<ReaderId>([g.userId]);
      const out: ReaderSummary[] = [];
      for (const id of g.clubs.mine) {
        for (const m of g.clubs.members[id] ?? []) {
          if (seen.has(m.readerId) || isFriend(g, m.readerId) || g.blocked.includes(m.readerId)) continue;
          seen.add(m.readerId);
          out.push(readerSummary(g, m.readerId));
        }
      }
      return out;
    },
    async markEntryRead(id: ReadAlongId, date: ISODate): Promise<ReadAlong> {
      return mutate(ctx, (g) => {
        const readAlong = readAlongIn(g, id);
        const entry = found(
          readAlong.entries.find((e) => e.date === date),
          `An entry on ${date}`
        );
        entry.read = true;
        return readAlongView(g, readAlong);
      });
    },
  };
}
