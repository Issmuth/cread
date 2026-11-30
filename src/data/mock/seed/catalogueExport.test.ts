import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { catalogueExport } from './catalogueExport';

const FILE = path.resolve(__dirname, '../../../../scripts/generated/catalogue.json');
const text = () => `${JSON.stringify(catalogueExport(), null, 1)}\n`;

describe('the catalogue export for the backend (backend decision I31)', () => {
  it('matches scripts/generated/catalogue.json (npm run catalogue:export rewrites it)', () => {
    if (process.env.npm_lifecycle_event === 'catalogue:export') {
      mkdirSync(path.dirname(FILE), { recursive: true });
      writeFileSync(FILE, text(), 'utf8');
    }
    expect(existsSync(FILE)).toBe(true);
    // Git may check the file out with CRLF line ends
    expect(readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n')).toBe(text());
  });

  it('holds the 64 books, 10 bundled texts and every drawer by day and night', () => {
    const data = catalogueExport();
    expect(data.books).toHaveLength(64);
    expect(data.bundled).toHaveLength(10);
    expect(data.drawers).toHaveLength(12);
    expect(data.seals).toHaveLength(24);
    expect(data.hunt).toHaveLength(5);
    const ids = new Set(data.books.map((b) => b.id));
    for (const d of data.drawers) for (const e of d.entries) if ('bookId' in e) expect(ids.has(e.bookId)).toBe(true);
  });
});
