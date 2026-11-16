import { partitionNotes, type NoteReader, type VisibleNote } from './noteVisibility';
import { isDue, nextDue } from './wordScheduler';

describe('nextDue', () => {
  it('brings a saved or still-learning word back the next day and a known word in 7 days', () => {
    expect(nextDue('saved', '2025-10-30')).toBe('2025-10-31');
    expect(nextDue('learning', '2025-12-31')).toBe('2026-01-01');
    expect(nextDue('known', '2025-10-28')).toBe('2025-11-04');
  });

  it('counts a word due today or earlier as due', () => {
    expect(isDue('2025-10-30', '2025-10-30')).toBe(true);
    expect(isDue('2025-10-29', '2025-10-30')).toBe(true);
    expect(isDue('2025-10-31', '2025-10-30')).toBe(false);
  });
});

describe('partitionNotes', () => {
  const reader: NoteReader = {
    id: 'me',
    friends: ['iris'],
    clubmates: { dracula: ['pixel'] },
    racers: { crime: ['iris'] },
    furthest: { dracula: 78, crime: 40 },
    finished: ['frank'],
  };
  const note = (n: Partial<VisibleNote> & Pick<VisibleNote, 'author' | 'audience'>): VisibleNote => ({
    bookId: 'dracula',
    page: 78,
    ...n,
  });

  it('shows notes the reader has reached and keeps the rest waiting', () => {
    const club = note({ author: 'pixel', audience: 'club' });
    const ahead = note({ author: 'pixel', audience: 'club', page: 90 });
    const race = note({ author: 'iris', audience: 'race', bookId: 'crime', page: 112 });
    const last = note({ author: 'iris', audience: 'friends', bookId: 'frank', page: 220, lastPage: true });
    const lastUnfinished = note({ author: 'iris', audience: 'friends', lastPage: true, page: 1 });
    expect(partitionNotes([club, ahead, race, last, lastUnfinished], reader)).toEqual({
      shown: [club, last],
      waiting: [ahead, race, lastUnfinished],
    });
  });

  it('leaves out notes whose audience does not hold the reader', () => {
    const notes = [
      note({ author: 'iris', audience: 'me' }),
      note({ author: 'pixel', audience: 'friends' }),
      note({ author: 'iris', audience: 'club' }),
      note({ author: 'pixel', audience: 'race' }),
    ];
    expect(partitionNotes(notes, reader)).toEqual({ shown: [], waiting: [] });
  });

  it('counts the author in every audience, everyone in "everyone"', () => {
    const own = note({ author: 'me', audience: 'me' });
    const open = note({ author: 'stranger', audience: 'everyone', page: 10 });
    expect(partitionNotes([own, open], reader).shown).toEqual([own, open]);
  });
});
