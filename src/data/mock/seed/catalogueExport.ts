/**
 * The catalogue as data for the backend's Ingest_Tool (backend decision I31): the books with their
 * Spine fields, the drawers, the featured shelves, the first-book options and the bundled texts, from
 * the same Seed_Data tables the Mock_Backend serves. `scripts/generated/catalogue.json` holds it;
 * `npm run catalogue:export` rewrites it and the test fails while it is stale.
 */
import { BUNDLED_BOOKS } from '@/books/manifest';
import type { ContentVariant, DictionaryEntry, DrawerId, Hex, HuntLine, IndexCard, PublicPlace, Seal } from '@/domain';
import { DRAWER_IDS } from '@/domain';

import { BOOKS, CATALOGUE_KEYS, catalogue } from './books';
import { seedHunt } from './hunt';
import { DRAWER_BOOKS, DRAWERS, FEATURED, FEATURED_THEME, FIRST_BOOKS } from './library';
import { VENUES } from './places';
import { seedSeals } from './seals';
import { WORDS } from './words';

export interface ExportBook {
  id: string;
  title: string;
  author: string;
  surname: string;
  year: number;
  pages: number;
  readMinutes: number;
  description: string;
  chapters?: number;
  /** The short title printed on the Spine, its height in points, and its cloth and title colours. */
  spineTitle: string;
  spineHeight: number;
  colours: [Hex, Hex];
  /** True when the app bundles a photographed spine (`assets/spines/<id>.jpg`). */
  pictured: boolean;
}

export type ExportDrawerEntry = { bookId: string } | { card: IndexCard };

export interface CatalogueExport {
  books: ExportBook[];
  drawers: { id: DrawerId; variant: ContentVariant; entries: ExportDrawerEntry[] }[];
  featured: { variant: ContentVariant; theme: string; bookIds: string[] }[];
  firstBooks: { variant: ContentVariant; bookIds: string[] }[];
  bundled: { id: string; gutenbergId: number; pages: number }[];
  /** The 24 Wax_Seals in family order, without a reader's progress. */
  seals: Omit<Seal, 'progress' | 'pressed'>[];
  /** The curated weekly hunt (Hunt_Lines in reading order), without a reader's finds. */
  hunt: Omit<HuntLine, 'found'>[];
  /** The dictionary entries the Prototype has, until a dictionary dataset is chosen (backend open question 2). */
  dictionary: DictionaryEntry[];
  /** The public places a place search finds, until a places service is chosen (backend open question 3). */
  venues: PublicPlace[];
}

const VARIANTS: readonly ContentVariant[] = ['day', 'night'];

export function catalogueExport(): CatalogueExport {
  const books = catalogue();
  return {
    books: CATALOGUE_KEYS.map((key, i) => {
      const b = books[i];
      const fields = BOOKS[key] as { t: string; h: number; c: readonly [Hex, Hex] };
      return {
        id: b.id,
        title: b.title,
        author: b.author,
        surname: b.surname,
        year: b.year,
        pages: b.pages,
        readMinutes: b.readMinutes,
        description: b.description,
        ...(b.chapters !== undefined ? { chapters: b.chapters } : {}),
        spineTitle: fields.t,
        spineHeight: fields.h,
        colours: [fields.c[0], fields.c[1]],
        pictured: b.spine.art?.kind === 'spine',
      };
    }),
    drawers: DRAWER_IDS.flatMap((id) =>
      VARIANTS.map((variant) => {
        const printed = DRAWERS[id]?.[variant];
        const entries: ExportDrawerEntry[] =
          printed !== undefined
            ? printed.map((card) => ({ card }))
            : (id === 'short' ? [] : DRAWER_BOOKS[id]).map((bookId) => ({ bookId }));
        return { id, variant, entries };
      })
    ),
    featured: VARIANTS.map((variant) => ({ variant, theme: FEATURED_THEME[variant], bookIds: [...FEATURED[variant]] })),
    firstBooks: VARIANTS.map((variant) => ({ variant, bookIds: [...FIRST_BOOKS[variant]] })),
    bundled: BUNDLED_BOOKS.map((b) => ({ id: b.id, gutenbergId: b.gutenbergId, pages: b.pages })),
    seals: seedSeals().map(({ id, family, emblem, tone, target }) => ({ id, family, emblem, tone, target })),
    hunt: seedHunt().lines.map(({ id, bookId, start, end, clue, missHint }) => ({ id, bookId, start, end, clue, missHint })),
    dictionary: WORDS.map((w) => ({ ...w })),
    venues: VENUES.map((v) => ({ ...v })),
  };
}
