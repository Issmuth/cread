import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { BookMeta, Note } from '.';
import { partitionNotes } from '../engines/noteVisibility';
import { deal } from '../engines/shelfLayout';

describe('domain module', () => {
  it('holds no React, React Native or DOM import (74.2)', () => {
    const files = readdirSync(__dirname).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const source = readFileSync(join(__dirname, file), 'utf8');
      const imports = [...source.matchAll(/from\s+'([^']+)'/g)].map((m) => m[1]);
      expect({ file, imports: imports.filter((i) => !i.startsWith('./')) }).toEqual({ file, imports: [] });
    }
  });

  it('feeds BOOKS-shaped entries straight into the Shelf_Layout', () => {
    const books: BookMeta[] = [
      { key: 'dracula', t: 'Dracula', a: 'Stoker', w: 38, h: 142, b: 'gilt', orn: '0', c: ['#eaca4a', '#c62a00'] },
      { key: 'carol', t: 'Christmas Carol', a: 'Dickens', w: 32, h: 144, c: ['#7a604a', '#dec7a8'] },
    ];
    const rows = deal(books, 353, 'spines');
    expect(rows[0].stand.map((b) => b.key)).toEqual(['dracula', 'carol']);
    expect(rows[0].free).toBe(313 - 41 - 35);
  });

  it('feeds domain notes straight into the note visibility rule', () => {
    const note: Note = { id: 'n1', bookId: 'dracula', page: 70, author: 'iris', audience: 'friends', text: 'x', createdAt: 0 };
    const reader = { id: 'me', friends: ['iris'], clubmates: {}, racers: {}, furthest: { dracula: 69 }, finished: [] };
    expect(partitionNotes([note], reader)).toEqual({ shown: [], waiting: [note] });
  });
});
