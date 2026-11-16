import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { FONT_ASSETS } from '../../theme/fontAssets';
import { BUNDLED_FACES } from '../../theme/fonts';
import { COVER_KEYS, COVERS, isCoverKey } from './covers';
import { MEMBER_PHOTOS } from './memberPhotos';
import { portraitOf, PORTRAITS } from './portraits';

const APP = path.resolve(__dirname, '../../..');
const ASSETS = path.join(APP, 'assets');
const DESIGN = path.resolve(APP, '../design');

const filesIn = (dir: string): string[] => readdirSync(path.join(ASSETS, dir)).sort();

describe('bundled fonts (6.1, 6.2, 6.3)', () => {
  it('ships one TrueType file per bundled face, named after its registered name', () => {
    const names = BUNDLED_FACES.map((f) => f.name).sort();
    expect(Object.keys(FONT_ASSETS).sort()).toEqual(names);
    expect(filesIn('fonts').filter((f) => f.endsWith('.ttf'))).toEqual(names.map((n) => `${n}.ttf`));
    for (const n of names) {
      const head = readFileSync(path.join(ASSETS, 'fonts', `${n}.ttf`)).subarray(0, 4);
      expect(head.toString('hex')).toBe('00010000');
    }
  });

  it('resolves every font asset to a Metro asset', () => {
    for (const id of Object.values(FONT_ASSETS)) expect(id).toBeDefined();
  });
});

describe('cover images, portraits and member photos (8.7, 35.7, 35.8)', () => {
  it('maps every cover key to a shipped file and leaves out the unreferenced images', () => {
    expect(COVER_KEYS).toHaveLength(47);
    expect(filesIn('covers').map((f) => f.replace(/\.(jpg|png)$/, '')).sort()).toEqual([...COVER_KEYS].sort());
    for (const k of COVER_KEYS) expect(COVERS[k]).toBeDefined();
    const shipped = ['covers', 'portraits', 'avatars'].flatMap(filesIn);
    expect(shipped).not.toContain('kafka.png');
    expect(shipped).not.toContain('shelf skull.jpg');
  });

  it('knows cover keys', () => {
    expect(isCoverKey('crime')).toBe(true);
    expect(isCoverKey('kafka')).toBe(false);
    expect(isCoverKey('toString')).toBe(false);
  });

  it('ships the Dostoevsky portrait and nothing for an author without one (35.8, 35.9)', () => {
    expect(PORTRAITS.Dostoevsky).toBeDefined();
    expect(portraitOf('Dostoevsky')).toBe(PORTRAITS.Dostoevsky);
    expect(portraitOf('Stoker')).toBeUndefined();
    expect(MEMBER_PHOTOS.iris).toBeDefined();
    expect(MEMBER_PHOTOS.pixel).toBeDefined();
  });

  const withPrototype = existsSync(path.join(DESIGN, 'app.js')) ? it : it.skip;

  withPrototype('uses the BOOKS keys of the Prototype, in order, with byte-identical images', () => {
    const appJs = readFileSync(path.join(DESIGN, 'app.js'), 'utf8');
    const books = [...appJs.matchAll(/^ {2}(\w+):\{t:'.*$/gm)].map((m) => ({
      key: m[1],
      ext: m[0].includes("x:'png'") ? 'png' : 'jpg',
    }));
    expect(COVER_KEYS).toEqual(books.map((b) => b.key));
    const same = (from: string, to: string) =>
      expect(readFileSync(path.join(ASSETS, to)).equals(readFileSync(path.join(DESIGN, 'img', from)))).toBe(true);
    for (const b of books) same(`${b.key}.${b.ext}`, `covers/${b.key}.${b.ext}`);
    same('dostoevsky.png', 'portraits/dostoevsky.png');
    same('iris.png', 'avatars/iris.png');
    same('pixel.png', 'avatars/pixel.png');
  });
});
