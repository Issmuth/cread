/**
 * ClubRepo on the Mock_Backend (Requirements 27.6, 50, 52 to 54).
 *
 * Joining counts the User among a club's members (`CLUBS` counts them once joined) and adds them to
 * its Track where the club has one; leaving undoes both. A new club has the User as founder and the
 * chosen readers as members, and its meeting place joins the club places offered for Meet_Ups once
 * per place name (53.7, design/app.js line 915). Club notes follow the note visibility rule.
 */
import type { Club, ClubDetail, ClubId, ClubMember, ClubPace, NewClub, ReadAlong, ReadAlongId, ReaderId } from '@/domain';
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
        notes: notesForReader(g, club.bookId),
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
        g.clubs.mine.push(id);
        club.memberCount += 1;
        const track = g.clubs.members[id];
        if (track && !track.some((m) => m.readerId === g.userId)) {
          track.push({ readerId: g.userId, chapter: chapterOf(club.bookId, pageOf(g, g.userId, club.bookId)), status: { kind: 'onPace' } });
        }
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
      return readAlongIn(ctx.store.get(), id);
    },
    async nextReadAlong(): Promise<ReadAlong | null> {
      const today = ctx.clock.today();
      const upcoming = ctx.store
        .get()
        .readAlongs.filter((r) => r.startsOn >= today)
        .sort((a, b) => (a.startsOn < b.startsOn ? -1 : a.startsOn > b.startsOn ? 1 : 0));
      return upcoming[0] ?? null;
    },
    async joinReadAlong(id: ReadAlongId): Promise<ReadAlong> {
      return mutate(ctx, (g) => {
        const readAlong = readAlongIn(g, id);
        readAlong.joined = true;
        return readAlong;
      });
    },
  };
}
